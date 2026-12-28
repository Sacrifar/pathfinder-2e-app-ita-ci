import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { getAbilityModifier } from './abilityModifier';

/**
 * Guardia: il modificatore di caratteristica si calcola solo con `getAbilityModifier` (abilityModifier.ts). Prima la formula
 * `(punteggio - 10) / 2` era riscritta in oltre 40 file dell'app (docs/report/formule-uniche.md).
 * Restano fuori i test e le loro fixture, l'oracolo e il banco: rifanno i conti da soli apposta, per controllare l'app.
 * Ferma il copia-incolla delle forme solite, non ogni riscrittura possibile. Commenti e stringhe non contano.
 */
const SRC = path.resolve(process.cwd(), 'src');
const SKIPPED_DIRS = [
    'data/pf2e', 'data/generated', 'data/module', 'data/scripts', 'data/util',
    'audit', 'certificazione', 'utils/__reference__',
].map(dir => path.join(SRC, dir));
const HOME = 'utils/abilityModifier.ts';
/**
 * `(score - 10) / 2`, `((x ?? 10) - 10) / 2`, `(x - 10) * 0.5`, `(x - 10) >> 1`; `x / 2 - 5`, `Math.floor(x / 2) - 5`.
 * Gli spazi e gli a capo non contano.
 */
const FORMULA = /-\s*10\s*\)\s*(?:\/\s*2(?![\d.])|\*\s*0?\.5(?!\d)|>>\s*1(?!\d))|\/\s*2\s*\)?\s*-\s*5(?![\d.])/g;

interface Exception { file: string; /** Testo che sta sulla riga della formula */ code: string; reason: string }
/** Conti legittimi che somigliano al modificatore (per esempio una regola di livello `(level - 10) / 2`). Una voce si aggiunge solo col suo motivo. */
const EXCEPTIONS: Exception[] = [];

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (SKIPPED_DIRS.includes(full) || name === '__fixtures__') continue;
        if (statSync(full).isDirectory()) sourceFiles(full, out);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(full);
    }
    return out;
}

const TEXT_TOKENS = new Set([
    ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral, ts.SyntaxKind.RegularExpressionLiteral, ts.SyntaxKind.JsxText,
    ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail,
]);

/** Il sorgente con commenti e testi tolti (spazi al loro posto, righe invariate); il codice dentro `${…}` resta */
function codeOnly(source: string): string {
    const file = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
    const out = source.replace(/[^\n]/g, ' ').split('');
    const visit = (node: ts.Node): void => {
        if (ts.isJSDoc(node) || TEXT_TOKENS.has(node.kind)) return;
        const children = node.getChildren(file);
        if (children.length) { children.forEach(visit); return; }
        for (let i = node.getStart(file); i < node.getEnd(); i++) out[i] = source[i];
    };
    visit(file);
    return out.join('');
}

const linesOf = (source: string): number[] => [...source.matchAll(FORMULA)].map(match => source.slice(0, match.index).split('\n').length);
/** Righe con la formula. Il sorgente si analizza solo se la formula compare da qualche parte: su tutti i file sarebbe lento */
const findFormula = (source: string): number[] => (linesOf(source).length ? linesOf(codeOnly(source)) : []);

/** Copie della formula fuori dalle eccezioni, ed eccezioni che non corrispondono piu' a nulla */
function check(files: { name: string; source: string }[], exceptions: Exception[]): { copies: string[]; stale: Exception[] } {
    const used = new Set<Exception>();
    const copies = files.flatMap(({ name, source }) => findFormula(source).flatMap(line => {
        const exception = exceptions.find(e => e.file === name && source.split('\n')[line - 1].includes(e.code));
        if (exception) used.add(exception);
        return exception ? [] : [`${name}:${line}`];
    }));
    return { copies, stale: exceptions.filter(e => !used.has(e)) };
}

describe('modificatore di caratteristica in un posto solo', () => {
    it('la formula non torna nel codice dell\'app: usa getAbilityModifier', () => {
        const files = sourceFiles(SRC)
            .map(file => ({ name: path.relative(SRC, file).split(path.sep).join('/'), file }))
            .filter(({ name }) => name !== HOME)
            .map(({ name, file }) => ({ name, source: readFileSync(file, 'utf8') }));
        expect(files.length).toBeGreaterThan(500);
        expect(check(files, EXCEPTIONS)).toEqual({ copies: [], stale: [] });
        expect(EXCEPTIONS.filter(e => !e.reason.trim() || !e.code.trim())).toEqual([]);
    });

    it('riconosce le forme in cui la formula era scritta', () => {
        for (const text of [
            'Math.floor((score - 10) / 2)', 'Math.floor(((c.abilityScores?.int ?? 10) - 10) / 2)', '(x -10)/2', '(x - 10) * 0.5', '(x - 10) >> 1',
            'Math.floor(score / 2 - 5)', 'Math.floor(score / 2) - 5', 'const s = `${Math.floor((x - 10) / 2)}`;', 'const e = <b>l\'app {Math.floor((x - 10) / 2)}</b>;',
        ]) {
            expect(findFormula(text), text).toHaveLength(1);
        }
        for (const text of ['(level - 10) / 20', '(x - 1) / 2', '(level - 10) / 2.5', 'x / 2 - 50', 'x / 2 - 5.5', 'x / 20 - 5']) expect(findFormula(text), text).toHaveLength(0);
    });

    it('ignora commenti e stringhe', () => {
        for (const text of [
            '// (x - 10) / 2', 'f(); /* (x - 10) / 2 */', '/** (x - 10) / 2 */\nconst a = 1;', "const a = '(x - 10) / 2';", 'const a = "x / 2 - 5";',
            'const a = `(x - 10) / 2 ${b}`;', 'const a = <p>(x - 10) / 2</p>;',
        ]) {
            expect(findFormula(text), text).toEqual([]);
        }
        expect(findFormula('// (x - 10) / 2\nconst a = (x - 10) / 2;')).toEqual([2]);
    });

    it('un\'eccezione vale solo per la sua riga, e quella che non serve piu\' si segnala', () => {
        const files = [{ name: 'a.ts', source: 'const d = (level - 10) / 2;\nconst m = (str - 10) / 2;' }];
        const level: Exception = { file: 'a.ts', code: 'level - 10', reason: 'regola di livello' };
        const gone: Exception = { file: 'b.ts', code: 'level - 10', reason: 'file tolto' };
        expect(check(files, [level, gone])).toEqual({ copies: ['a.ts:2'], stale: [gone] });
    });

    it('i valori della regola', () => {
        expect([1, 8, 9, 10, 11, 12, 18, 19, 24].map(getAbilityModifier)).toEqual([-5, -1, -1, 0, 0, 1, 4, 4, 7]);
    });
});
