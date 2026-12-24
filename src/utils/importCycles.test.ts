import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Import cycle guard (audit L8 / K3, bugs B263, B176, B297).
 *
 * A circular import between two modules is what made the production build crash with "Cannot access 'x' before initialization"
 * (blank page, B263) while Vitest stayed green. This test scans the static import graph of `src/` with the TypeScript parser
 * already in the repo (no extra dependency), finds the strongly connected components (= groups of files that import each other
 * in a loop) and compares them with `importCycles.baseline.json`:
 *  - a component that is not in the baseline (new cycle, or a known cycle that grew) makes the test red;
 *  - a baseline entry that no longer exists makes the test red too (ratchet: remove it so it cannot come back unnoticed).
 *
 * Edges that are erased or lazy at run time do not count: `import type`, `import { type X }`, `export type`, imports used only as
 * types, and dynamic `import()` (a lazy edge runs after the module finished initialising). Re-exports (`export * from`) count.
 *
 * Refresh the baseline after removing a cycle (never to hide a new one):  UPDATE_CYCLE_BASELINE=1 npx vitest run src/utils/importCycles.test.ts
 */

type Graph = Map<string, string[]>;

const SRC_ROOT = path.resolve(process.cwd(), 'src');
const BASELINE_FILE = new URL('./importCycles.baseline.json', import.meta.url);
// Legacy Foundry code (tsconfig excludes it), raw game data, tests and audit tooling are not part of the app bundle graph.
const SKIPPED_DIRS = [
    path.join(SRC_ROOT, 'data', 'module'),
    path.join(SRC_ROOT, 'data', 'scripts'),
    path.join(SRC_ROOT, 'data', 'util'),
    path.join(SRC_ROOT, 'data', 'pf2e'),
    path.join(SRC_ROOT, 'data', 'generated'),
    path.join(SRC_ROOT, 'audit'),
];
const SOURCE_FILE = /\.(ts|tsx)$/;
const TEST_FILE = /\.(test|spec|audit\.test)\.(ts|tsx)$/;
const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function toPosix(file: string): string {
    return path.relative(SRC_ROOT, file).split(path.sep).join('/');
}

function listSourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (SKIPPED_DIRS.includes(full) || name === '__fixtures__' || name === 'node_modules') continue;
        if (statSync(full).isDirectory()) listSourceFiles(full, out);
        else if (SOURCE_FILE.test(name) && !TEST_FILE.test(name) && !name.endsWith('.d.ts')) out.push(full);
    }
    return out;
}

/**
 * Specifiers still imported AFTER the TypeScript-to-JavaScript step: static imports and re-exports, minus everything the
 * compiler erases (`import type`, `import { type X }`, and also imports whose bindings are only used as types: the tsconfig has
 * no verbatimModuleSyntax, so esbuild drops those in the real build too). Dynamic `import()` is not a top-level statement
 * and is never listed. `.tsx` files are scanned with JSX preserved, so components used only in JSX still count as used.
 */
export function runtimeSpecifiers(source: string, fileName = 'module.ts'): string[] {
    const emitted = ts.transpileModule(source, {
        fileName,
        compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.Preserve, isolatedModules: true },
    }).outputText;
    const sourceFile = ts.createSourceFile('emitted.mjs', emitted, ts.ScriptTarget.Latest, false, ts.ScriptKind.JSX);
    const specifiers: string[] = [];
    for (const statement of sourceFile.statements) {
        if ((ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) {
            specifiers.push(statement.moduleSpecifier.text);
        }
    }
    return specifiers;
}

function resolveSpecifier(from: string, specifier: string): string | undefined {
    let base: string;
    if (specifier.startsWith('.')) base = path.resolve(path.dirname(from), specifier);
    else if (specifier.startsWith('@/')) base = path.join(SRC_ROOT, specifier.slice(2));
    else return undefined; // package or virtual module
    for (const suffix of RESOLVE_SUFFIXES) {
        const candidate = base + suffix;
        if (SOURCE_FILE.test(candidate) && !candidate.endsWith('.d.ts') && existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    }
    return undefined;
}

function buildImportGraph(): Graph {
    const graph: Graph = new Map();
    for (const file of listSourceFiles(SRC_ROOT)) {
        const targets = new Set<string>();
        for (const specifier of runtimeSpecifiers(readFileSync(file, 'utf8'), file)) {
            const resolved = resolveSpecifier(file, specifier);
            if (resolved && !TEST_FILE.test(resolved)) targets.add(toPosix(resolved));
        }
        graph.set(toPosix(file), [...targets].sort());
    }
    return graph;
}

/** Tarjan: every strongly connected component with more than one node, or a node importing itself. Sorted, so output is stable. */
export function findCycles(graph: Graph): string[][] {
    let counter = 0;
    const index = new Map<string, number>();
    const low = new Map<string, number>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const components: string[][] = [];

    const visit = (start: string): void => {
        // iterative DFS: the graph has thousands of nodes and deep chains
        const work: { node: string; next: number }[] = [{ node: start, next: 0 }];
        index.set(start, counter); low.set(start, counter); counter++;
        stack.push(start); onStack.add(start);
        while (work.length > 0) {
            const frame = work[work.length - 1];
            const edges = graph.get(frame.node) ?? [];
            if (frame.next < edges.length) {
                const target = edges[frame.next++];
                if (!graph.has(target)) continue;
                if (!index.has(target)) {
                    index.set(target, counter); low.set(target, counter); counter++;
                    stack.push(target); onStack.add(target);
                    work.push({ node: target, next: 0 });
                } else if (onStack.has(target)) {
                    low.set(frame.node, Math.min(low.get(frame.node)!, index.get(target)!));
                }
            } else {
                work.pop();
                if (work.length > 0) {
                    const parent = work[work.length - 1].node;
                    low.set(parent, Math.min(low.get(parent)!, low.get(frame.node)!));
                }
                if (low.get(frame.node) === index.get(frame.node)) {
                    const component: string[] = [];
                    let member: string;
                    do {
                        member = stack.pop()!;
                        onStack.delete(member);
                        component.push(member);
                    } while (member !== frame.node);
                    const selfLoop = component.length === 1 && (graph.get(component[0]) ?? []).includes(component[0]);
                    if (component.length > 1 || selfLoop) components.push(component.sort());
                }
            }
        }
    };

    for (const node of [...graph.keys()].sort()) if (!index.has(node)) visit(node);
    return components.sort((a, b) => a[0].localeCompare(b[0]));
}

/** Il banco di certificazione (strumenti di prova, `docs/certificazione/progetto-banco.md`): l'app non lo importa mai. */
const CERT_DIR = path.join(SRC_ROOT, 'certificazione');
const isInCertification = (file: string) => file === CERT_DIR || file.startsWith(CERT_DIR + path.sep);

/** Ogni modulo nominato dal sorgente: import statici e di tipo, re-export, `import()` anche se pigro o di tipo. */
function allSpecifiers(source: string, fileName: string): string[] {
    const found: string[] = [];
    const visit = (node: ts.Node): void => {
        let specifier: ts.Node | undefined;
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier;
        else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) specifier = node.arguments[0];
        else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal;
        if (specifier && ts.isStringLiteralLike(specifier)) found.push(specifier.text);
        ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, false));
    return found;
}

/** `file -> specificatore` per ogni file fuori dal banco che ne importa qualcosa. */
export function certificationImports(files: Iterable<{ file: string; source: string }>): string[] {
    const found: string[] = [];
    for (const { file, source } of files) {
        if (isInCertification(file) || !source.includes('certificazione')) continue;
        for (const specifier of allSpecifiers(source, file)) {
            const target = specifier.startsWith('.') ? path.resolve(path.dirname(file), specifier)
                : specifier.startsWith('@/') ? path.join(SRC_ROOT, specifier.slice(2))
                    : specifier.startsWith('/src/') ? path.join(SRC_ROOT, specifier.slice(5))
                        : undefined;
            if (target && isInCertification(target)) found.push(`${toPosix(file)} -> ${specifier}`);
        }
    }
    return found;
}

/** `file -> specificatore` per ogni file che importa fast-check, anche passando dall'aiuto delle prove a sequenze casuali: sta solo nei test. */
export function fastCheckImports(files: Iterable<{ file: string; source: string }>): string[] {
    return [...files].filter(({ source }) => /fast-check|sequenzeCasuali/.test(source)).flatMap(({ file, source }) => allSpecifiers(source, file)
        .filter(specifier => /^fast-check(\/|$)|\/sequenzeCasuali$/.test(specifier)).map(specifier => `${toPosix(file)} -> ${specifier}`));
}

const key = (component: string[]) => component.join(' | ');

/** Components not in the baseline (new or grown) and baseline entries that disappeared. */
export function compareWithBaseline(current: string[][], baseline: string[][]): { added: string[][]; removed: string[][] } {
    const known = new Set(baseline.map(key));
    const now = new Set(current.map(key));
    return { added: current.filter(component => !known.has(key(component))), removed: baseline.filter(component => !now.has(key(component))) };
}

describe('runtimeSpecifiers', () => {
    it('keeps value imports and re-exports, drops type-only ones and dynamic import()', () => {
        const source = [
            "import a from './a';",
            "import { b, type T } from './b';",
            "import { OnlyAType } from './typesOnly';",
            "export const used: OnlyAType | undefined = undefined; console.log(a, b);",
            "import type { U } from './c';",
            "import { type V, type W } from './d';",
            "import './e';",
            "export * from './f';",
            "export { g } from './g';",
            "export type { X } from './h';",
            "export { type Y } from './i';",
            "const lazy = () => import('./lazy');",
        ].join('\n');
        expect(runtimeSpecifiers(source)).toEqual(['./a', './b', './e', './f', './g']);
    });
});

describe('findCycles / compareWithBaseline (fake graphs)', () => {
    it('finds a two-file loop and a self import, ignores acyclic chains', () => {
        const graph: Graph = new Map([
            ['a.ts', ['b.ts']], ['b.ts', ['a.ts', 'c.ts']], ['c.ts', []], ['d.ts', ['d.ts']], ['e.ts', ['c.ts']],
        ]);
        expect(findCycles(graph)).toEqual([['a.ts', 'b.ts'], ['d.ts']]);
    });

    it('is red (reports an added component) when a new cycle appears or a known one grows', () => {
        const baseline = [['a.ts', 'b.ts']];
        const withNewCycle: Graph = new Map([
            ['a.ts', ['b.ts']], ['b.ts', ['a.ts']], ['x.ts', ['y.ts']], ['y.ts', ['x.ts']],
        ]);
        expect(compareWithBaseline(findCycles(withNewCycle), baseline).added).toEqual([['x.ts', 'y.ts']]);
        const grown: Graph = new Map([['a.ts', ['b.ts']], ['b.ts', ['c.ts']], ['c.ts', ['a.ts']]]);
        expect(compareWithBaseline(findCycles(grown), baseline).added).toEqual([['a.ts', 'b.ts', 'c.ts']]);
    });

    it('is green on the unchanged baseline and reports removed cycles', () => {
        const baseline = [['a.ts', 'b.ts']];
        const same: Graph = new Map([['a.ts', ['b.ts']], ['b.ts', ['a.ts']]]);
        expect(compareWithBaseline(findCycles(same), baseline)).toEqual({ added: [], removed: [] });
        const fixed: Graph = new Map([['a.ts', ['b.ts']], ['b.ts', []]]);
        expect(compareWithBaseline(findCycles(fixed), baseline)).toEqual({ added: [], removed: baseline });
    });
});

describe('il codice dell\'app non importa src/certificazione', { timeout: 120000 }, () => {
    const fake = (file: string, source: string) => ({ file: path.join(SRC_ROOT, file), source });

    it('è rossa su un import finto, in ogni forma', () => {
        expect(certificationImports([
            fake('utils/a.ts', "import { costruisci } from '../certificazione/misura/costruzione';"),
            fake('b.ts', "export * from './certificazione/setup';"),
            fake('pages/c.tsx', "const pigro = () => import('@/certificazione/misura/costruzione');"),
            fake('utils/d.ts', "import type { T } from '/src/certificazione/x'; let u: import('../certificazione/y').U;"),
        ])).toEqual([
            'utils/a.ts -> ../certificazione/misura/costruzione',
            'b.ts -> ./certificazione/setup',
            'pages/c.tsx -> @/certificazione/misura/costruzione',
            'utils/d.ts -> /src/certificazione/x',
            'utils/d.ts -> ../certificazione/y',
        ]);
    });

    it('ignora il banco stesso, i commenti e le cartelle dal nome simile', () => {
        expect(certificationImports([
            fake('certificazione/misura/altro.ts', "import { a } from './costruzione';"),
            fake('utils/e.ts', "// vedi ../certificazione/misura\nimport { b } from '../certificazioneAltro/b';"),
        ])).toEqual([]);
    });

    it('non ha import nel codice dell\'app', () => {
        expect(existsSync(CERT_DIR), 'cartella del banco spostata: aggiorna CERT_DIR').toBe(true);
        const files = listSourceFiles(SRC_ROOT).map(file => ({ file, source: readFileSync(file, 'utf8') }));
        expect(certificationImports(files)).toEqual([]);
        expect(fastCheckImports(files), 'fast-check si usa solo nei test').toEqual([]);
    });

    it('è rossa anche su fast-check, diretto o dall\'aiuto delle prove', () => {
        expect(fastCheckImports([
            fake('utils/a.ts', "import * as fc from 'fast-check';"),
            fake('b.ts', "const pigro = () => import('./utils/__fixtures__/sequenzeCasuali');"),
            fake('utils/c.ts', "// vedi fast-check\nimport { d } from './fast-check-altro';"),
        ])).toEqual(['utils/a.ts -> fast-check', 'b.ts -> ./utils/__fixtures__/sequenzeCasuali']);
    });
});

describe('import cycles of src/ against the baseline', { timeout: 120000 }, () => {
    it('has no import cycle outside importCycles.baseline.json', () => {
        const current = findCycles(buildImportGraph());
        if (process.env.UPDATE_CYCLE_BASELINE) {
            writeFileSync(BASELINE_FILE, JSON.stringify(current, null, 2) + '\n');
            return;
        }
        const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as string[][];
        const { added, removed } = compareWithBaseline(current, baseline);
        expect(
            added,
            `New (or grown) import cycle. Break it (move the shared constant/type to a leaf module, or use a lazy import()):\n${added.map(c => `  - ${c.join('\n    ')}`).join('\n')}`,
        ).toEqual([]);
        expect(
            removed,
            `Cycle fixed: remove it from importCycles.baseline.json (UPDATE_CYCLE_BASELINE=1 npx vitest run src/utils/importCycles.test.ts):\n${removed.map(c => `  - ${c.join(', ')}`).join('\n')}`,
        ).toEqual([]);
    });
});
