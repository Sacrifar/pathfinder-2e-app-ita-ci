import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { stripComments } from './stripComments.testhelper';

const SRC_DIR = path.resolve(__dirname, '..');
/** Dati e codice Foundry ereditato: nessuna prova li scansiona. */
const SKIP_DIRS = new Set(['data/pf2e', 'data/custom-items', 'data/module', 'data/scripts', 'data/util']);

function sources(dir = ''): string[] {
    return readdirSync(path.join(SRC_DIR, dir), { withFileTypes: true }).flatMap((entry) => {
        const relative = dir ? `${dir}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return SKIP_DIRS.has(relative) ? [] : sources(relative);
        return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [relative] : [];
    });
}

const blank = (text: string) => text.replace(/[^\n]/g, ' ');

/** Il riferimento: per il parser i commenti stanno solo nello spazio prima di un elemento. */
function stripWithParser(source: string, file: string): string {
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false);
    const parts: string[] = [];
    let end = 0;
    const visit = (node: ts.Node): void => {
        if (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode) return;
        const children = node.getChildren(tree);
        if (children.length > 0) return children.forEach(visit);
        const start = node.getStart(tree);
        parts.push(blank(source.slice(end, start)), source.slice(start, node.end));
        end = node.end;
    };
    visit(tree);
    return parts.join('') + blank(source.slice(end));
}

/** Righe (1-based) in cui i due testi differiscono, spazi a parte. */
function differentLines(a: string, b: string): number[] {
    const other = b.split('\n');
    return a.split('\n').flatMap((line, i) => (line.replace(/\s/g, '') === (other[i] ?? '').replace(/\s/g, '') ? [] : [i + 1]));
}

describe('stripComments', () => {
    it.each([
        ['un `/*` in un commento di riga', '// src/data/**\ncode();\n/* x */'],
        ['un `/*` in una stringa', "accept('image/*');\ncode();\n/* x */"],
        ['un `/*` in un template', 'glob(`../${dir}/**`);\ncode();\n/* x */'],
        ['un apice in un\'espressione regolare', "s.replace(/'/g, ''); /* x */ code();"],
        ['un `//` in un\'espressione regolare', 's.split(/[//]/); code();'],
        ['un indirizzo in una stringa', "open('https://x.it'); code();"],
        ['un apostrofo nel testo di un componente', "<p>L'utente</p>;\n// don't\ncode();"],
        ['una divisione', 'a / b; code(); // c / d'],
        ['un oggetto dentro `${}`', 'x(`${f({ a: 1 })}//`); code();'],
    ])('%s non nasconde il codice', (_name, source) => {
        expect(stripComments(source)).toContain('code();');
    });

    it('toglie i commenti, anche attaccati al codice, in coda a un template e con la fine riga CRLF', () => {
        expect(stripComments('a();// hidden\r\nb(`${c /* hidden */}`); // hidden\r\n/* hidden\r\nhidden */ d();')).not.toContain('hidden');
        expect(stripComments('a(); /* hidden, mai chiuso')).not.toContain('hidden');
        expect(stripComments('a(); // hidden')).toBe('a();          ');
    });

    it('righe e colonne restano quelle del file', () => {
        const source = 'a(); /* uno\ndue */ b(); // tre\nc();';
        const stripped = stripComments(source);
        expect(stripped).toHaveLength(source.length);
        expect(stripped.indexOf('b();')).toBe(source.indexOf('b();'));
        expect(stripped.split('\n')).toHaveLength(3);
    });

    it('su tutto src coincide col parser di TypeScript: nessuna riga di codice nascosta, nessun commento rimasto', () => {
        const files = sources();
        expect(files.length).toBeGreaterThan(3000);
        const different = files.flatMap((file) => {
            const source = readFileSync(path.join(SRC_DIR, file), 'utf8');
            return differentLines(stripWithParser(source, file), stripComments(source)).map((line) => `${file}:${line}`);
        });
        expect(different).toEqual([]);
    }, 120_000);
});
