// Guardia della cecità (docs/certificazione/oracolo.md §3): l'oracolo non importa nulla dell'app né del resto del banco.
// Gli import si leggono dall'albero sintattico di TypeScript: stringhe e commenti non contano.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const CARTELLA = resolve(process.cwd(), 'src', 'certificazione', 'oracolo');
const SOLO_FS = 'datiGrezzi.ts';
const QUESTO = 'cecita.test.ts';

/** Ogni modulo importato, riesportato o richiesto da un sorgente, con la forma dell'import */
export function importDi(testo: string): Array<{ spec: string; forma: string }> {
    const sf = ts.createSourceFile('x.ts', testo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const out: Array<{ spec: string; forma: string }> = [];
    const letterale = (n: ts.Node | undefined) => n && ts.isStringLiteralLike(n) ? n.text : '<espressione>';
    const visita = (n: ts.Node) => {
        if (ts.isImportDeclaration(n)) out.push({ spec: letterale(n.moduleSpecifier), forma: n.importClause ? 'statico' : 'effetto' });
        else if (ts.isExportDeclaration(n) && n.moduleSpecifier) out.push({ spec: letterale(n.moduleSpecifier), forma: 'statico' });
        else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference)) {
            out.push({ spec: letterale(n.moduleReference.expression), forma: 'require' });
        } else if (ts.isImportTypeNode(n)) {
            const arg = n.argument;
            out.push({ spec: ts.isLiteralTypeNode(arg) ? letterale(arg.literal) : '<espressione>', forma: 'tipo' });
        } else if (ts.isCallExpression(n)) {
            const e = n.expression;
            if (e.kind === ts.SyntaxKind.ImportKeyword) out.push({ spec: letterale(n.arguments[0]), forma: 'dinamico' });
            else if (ts.isIdentifier(e) && e.text === 'require') out.push({ spec: letterale(n.arguments[0]), forma: 'require' });
            else if (ts.isPropertyAccessExpression(e) && e.name.text === 'glob' && ts.isMetaProperty(e.expression)) {
                out.push({ spec: letterale(n.arguments[0]), forma: 'glob' });
            }
        }
        ts.forEachChild(n, visita);
    };
    visita(sf);
    return out;
}

/** Violazioni di un file dell'oracolo; `nome` relativo alla cartella */
export function violazioni(nome: string, testo: string): string[] {
    const test = /\.test\.ts$/.test(nome);
    return importDi(testo).flatMap(({ spec, forma }) => {
        if (spec === 'vitest' && test) return [];
        // node:fs e node:path solo nel lettore dei dati e in questa guardia (Codex R15)
        if ((spec === 'node:fs' || spec === 'node:path') && (nome === SOLO_FS || nome === QUESTO)) return [];
        if (spec === 'typescript' && nome === QUESTO) return [];
        // Dentro la cartella: solo percorsi relativi che non risalgono.
        if (/^\.\/[^.]/.test(spec) && !spec.includes('..') && forma !== 'glob') return [];
        return [`${nome}: ${forma} ${spec}`];
    });
}

const LETTURE = new Set(['readFileSync', 'readdirSync', 'existsSync', 'statSync', 'openSync', 'readFile', 'readdir']);

/**
 * Aggiramenti che la sola forma degli import non vede (correttivo 1 della #819, C1):
 * - in ogni file: eval, Function, createRequire, module.require;
 * - in datiGrezzi.ts: letture con un percorso letterale e stringhe con `..`, `/` o `\`. I percorsi si costruiscono solo
 *   da RADICE con nomi di cartella senza separatori;
 * - in datiGrezzi.ts anche una seconda radice: `__dirname`, `__filename`, `import.meta` o più di un `process.cwd()`
 *   (Codex R15).
 */
export function aggiramenti(nome: string, testo: string): string[] {
    const sf = ts.createSourceFile('x.ts', testo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const out: string[] = [];
    let cwd = 0;
    // Percorsi del lettore (verifica 1, R15): ogni join/resolve parte da RADICE o da una variabile costruita così; le letture
    // prendono solo un percorso nominato (una variabile o un parametro). Le dichiarazioni si leggono in ordine di testo.
    const radici = new Set(['RADICE']);
    const daCwd = (a: ts.Node | undefined) => !!a && ts.isCallExpression(a) && ts.isPropertyAccessExpression(a.expression)
        && ts.isIdentifier(a.expression.expression) && a.expression.expression.text === 'process' && a.expression.name.text === 'cwd';
    const percorso = (n: ts.Node): n is ts.CallExpression => ts.isCallExpression(n) && ts.isIdentifier(n.expression)
        && (n.expression.text === 'join' || n.expression.text === 'resolve');
    const derivato = (c: ts.CallExpression) => {
        const primo = c.arguments[0];
        return (!!primo && ts.isIdentifier(primo) && radici.has(primo.text)) || ((c.expression as ts.Identifier).text === 'resolve' && daCwd(primo));
    };
    const visita = (n: ts.Node) => {
        if (nome === SOLO_FS) {
            if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && percorso(n.initializer) && derivato(n.initializer)) {
                radici.add(n.name.text);
            }
            if (percorso(n) && !derivato(n)) out.push(`${nome}: percorso non derivato da RADICE`);
            if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && LETTURE.has(n.expression.text)) {
                const primo = n.arguments[0];
                if (primo && !ts.isIdentifier(primo) && !ts.isStringLiteralLike(primo) && !ts.isTemplateExpression(primo) && !percorso(primo)) {
                    out.push(`${nome}: lettura da un percorso non nominato`);
                }
            }
            if (ts.isIdentifier(n) && (n.text === '__dirname' || n.text === '__filename')) out.push(`${nome}: ${n.text}`);
            if (ts.isMetaProperty(n) && n.keywordToken === ts.SyntaxKind.ImportKeyword) out.push(`${nome}: import.meta`);
            if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression)
                && n.expression.expression.text === 'process' && n.expression.name.text === 'cwd') cwd++;
        }
        if ((ts.isCallExpression(n) || ts.isNewExpression(n)) && ts.isIdentifier(n.expression)) {
            const f = n.expression.text;
            if (f === 'eval' || f === 'Function' || f === 'createRequire') out.push(`${nome}: ${f}`);
            const primo = n.arguments?.[0];
            if (nome === SOLO_FS && LETTURE.has(f) && primo && (ts.isStringLiteralLike(primo) || ts.isTemplateExpression(primo))) {
                out.push(`${nome}: lettura con percorso letterale`);
            }
        }
        if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'module' && n.name.text === 'require') {
            out.push(`${nome}: module.require`);
        }
        if (nome === SOLO_FS && ts.isStringLiteral(n) && !ts.isImportDeclaration(n.parent) && /\.\.|[/\\]/.test(n.text)) {
            out.push(`${nome}: percorso letterale ${n.text}`);
        }
        ts.forEachChild(n, visita);
    };
    visita(sf);
    if (cwd > 1) out.push(`${nome}: process.cwd() ${cwd} volte`);
    return out;
}

/** Ogni voce della cartella, file e sottocartelle, senza filtro per estensione (Codex R14) */
const voci = () => (readdirSync(CARTELLA, { recursive: true }) as string[]).map(f => f.replace(/\\/g, '/'));
/** I file, di ogni estensione: la guardia degli import li legge tutti */
const sorgenti = () => voci().filter(f => statSync(join(CARTELLA, f)).isFile());

/** Voci che non sono un sorgente .ts in cima alla cartella (.d.ts compresi: dichiarano moduli senza codice da guardare) */
export function fuoriFormato(elenco: string[]) {
    return elenco.filter(f => f.includes('/') || !f.endsWith('.ts') || f.endsWith('.d.ts'));
}

describe('cecità dell’oracolo', () => {
    it('nessun file importa da fuori della cartella', () => {
        const trovate = sorgenti().flatMap(f => violazioni(f, readFileSync(join(CARTELLA, f), 'utf8')));
        expect(trovate).toEqual([]);
    });


    it('solo datiGrezzi.ts legge file, con radice fissa src/data/pf2e', () => {
        const fs = sorgenti().filter(f => !/\.test\.ts$/.test(f)
            && importDi(readFileSync(join(CARTELLA, f), 'utf8')).some(i => i.spec.startsWith('node:')));
        expect(fs).toEqual([SOLO_FS]);
        const testo = readFileSync(join(CARTELLA, SOLO_FS), 'utf8');
        expect(testo.match(/resolve\(/g)).toHaveLength(1);
        expect(testo).toContain("resolve(process.cwd(), 'src', 'data', 'pf2e')");
    });

    it('la guardia vede ogni forma di import vietato', () => {
        const prova = [
            "import { x } from '../../utils/sheetStats';",
            "import type { Character } from '../../types';",
            "import type { Character as C } from '@/types/character';",
            "export { y } from '../banco/azioni';",
            "import '../../data';",
            "type T = import('../../types').Character;",
            "const m = await import('../../hooks/useX');",
            "const n = require('../atteso/rogue.json');",
            "const g = import.meta.glob('../../data/pf2e/feats/**/*.json');",
            "const d = await import(percorso);",
            "import { readFileSync } from 'node:fs';",
            "import { it } from 'vitest';",
            "import ts from 'typescript';",
        ].join('\n');
        expect(violazioni('calcola.ts', prova)).toEqual([
            'calcola.ts: statico ../../utils/sheetStats',
            'calcola.ts: statico ../../types',
            'calcola.ts: statico @/types/character',
            'calcola.ts: statico ../banco/azioni',
            'calcola.ts: effetto ../../data',
            'calcola.ts: tipo ../../types',
            'calcola.ts: dinamico ../../hooks/useX',
            'calcola.ts: require ../atteso/rogue.json',
            'calcola.ts: glob ../../data/pf2e/feats/**/*.json',
            'calcola.ts: dinamico <espressione>',
            'calcola.ts: statico node:fs',
            'calcola.ts: statico vitest',
            'calcola.ts: statico typescript',
        ]);
        expect(violazioni('calcola.ts', "import { totale } from './modificatori';\n// import x from '../../utils/y'\nconst s = \"import '../../utils'\";")).toEqual([]);
        // I moduli di Node solo nel lettore dei dati e in questa guardia (Codex R15), non in un test qualunque.
        expect(violazioni('x.test.ts', "import { it } from 'vitest';\nimport { join } from 'node:path';")).toEqual(['x.test.ts: statico node:path']);
        expect(violazioni(QUESTO, "import { join } from 'node:path';")).toEqual([]);
        // Un modulo locale con un'altra estensione è un file della cartella come gli altri: lo vede il controllo dei formati.
        expect(violazioni('calcola.ts', "import { x } from './ponte.mts';")).toEqual([]);
    });

    it('ogni voce della cartella è un .ts in cima, senza filtro preliminare (Codex R14)', () => {
        expect(fuoriFormato(['a.ts', 'b.mts', 'c.cts', 'd.js', 'sub/e.ts', 'f.test.ts', 'g.d.ts'])).toEqual(['b.mts', 'c.cts', 'd.js', 'sub/e.ts', 'g.d.ts']);
        expect(fuoriFormato(voci())).toEqual([]);
    });

    it('nessun aggiramento: eval, Function, require costruiti, letture fuori dalla radice (C1)', () => {
        const trovati = sorgenti().filter(f => f !== QUESTO).flatMap(f => aggiramenti(f, readFileSync(join(CARTELLA, f), 'utf8')));
        expect(trovati).toEqual([]);
    });

    it('la guardia vede gli aggiramenti', () => {
        const ovunque = [
            "eval(\"import('../../utils/x')\");",
            "const f = new Function('return 1');",
            "const r = createRequire(import.meta.url);",
            "module.require('../../data');",
        ].join('\n');
        expect(aggiramenti('calcola.ts', ovunque)).toEqual([
            'calcola.ts: eval', 'calcola.ts: Function', 'calcola.ts: createRequire', 'calcola.ts: module.require',
        ]);
        const letture = [
            "const a = readFileSync('src/certificazione/atteso/rogue.json', 'utf8');",
            "const b = join(RADICE, '..', 'generated');",
            "const c = readdirSync(`${RADICE}/x`);",
        ].join('\n');
        expect(aggiramenti(SOLO_FS, letture)).toEqual([
            `${SOLO_FS}: lettura con percorso letterale`, `${SOLO_FS}: percorso letterale src/certificazione/atteso/rogue.json`,
            `${SOLO_FS}: percorso letterale ..`, `${SOLO_FS}: lettura con percorso letterale`,
        ]);
        expect(aggiramenti(SOLO_FS, "const s = 'utf8'; const j = join(RADICE, cartella); const t = f.endsWith('.json');")).toEqual([]);
        // Una seconda radice o un percorso dal file stesso, lasciando invariata RADICE (Codex R15)
        expect(aggiramenti(SOLO_FS, "const RADICE = resolve(process.cwd(), 'src');\nconst altra = process.cwd();\nconst d = __dirname;"))
            .toEqual([`${SOLO_FS}: __dirname`, `${SOLO_FS}: process.cwd() 2 volte`]);
        // Un percorso costruito con join da cartelle relative, RADICE invariata (verifica 1, R15)
        expect(aggiramenti(SOLO_FS, "const x = readFileSync(join('src', 'certificazione', 'atteso', 'rogue.json'), 'utf8');"))
            .toEqual([`${SOLO_FS}: percorso non derivato da RADICE`]);
        expect(aggiramenti(SOLO_FS, "const p = join(altro, 'x');\nconst y = readFileSync(p);")).toEqual([`${SOLO_FS}: percorso non derivato da RADICE`]);
        expect(aggiramenti(SOLO_FS, "const y = readFileSync(dove() + 'x');")).toEqual([`${SOLO_FS}: lettura da un percorso non nominato`]);
        // Le forme del lettore: join da RADICE, o da una variabile che ne deriva
        expect(aggiramenti(SOLO_FS, "const dir = join(RADICE, cartella);\nconst f = join(dir, nome);\nconst t = readFileSync(f, 'utf8');")).toEqual([]);
    });
});
