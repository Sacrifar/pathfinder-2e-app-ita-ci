import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAbilityModifier } from './abilityModifier';

/**
 * Guardia: il modificatore di caratteristica si calcola solo con `getAbilityModifier` (abilityModifier.ts). Prima la formula
 * `(punteggio - 10) / 2` era riscritta in oltre 40 file dell'app (docs/report/formule-uniche.md).
 * Restano fuori i test e le loro fixture, l'oracolo e il banco: rifanno i conti da soli apposta, per controllare l'app.
 */
const SRC = path.resolve(process.cwd(), 'src');
const SKIPPED_DIRS = [
    'data/pf2e', 'data/generated', 'data/module', 'data/scripts', 'data/util',
    'audit', 'certificazione', 'utils/__reference__',
].map(dir => path.join(SRC, dir));
const HOME = 'utils/abilityModifier.ts';
/** `(score - 10) / 2`, `((x ?? 10) - 10) / 2`, `(x - 10) * 0.5`, `(x - 10) >> 1`: gli spazi e gli a capo non contano. */
const FORMULA = /-\s*10\s*\)\s*(?:\/\s*2(?![\d.])|\*\s*0?\.5(?!\d)|>>\s*1(?!\d))/g;

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (SKIPPED_DIRS.includes(full) || name === '__fixtures__') continue;
        if (statSync(full).isDirectory()) sourceFiles(full, out);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(full);
    }
    return out;
}

const findFormula = (source: string): number[] =>
    [...source.matchAll(FORMULA)].map(match => source.slice(0, match.index).split('\n').length);

describe('modificatore di caratteristica in un posto solo', () => {
    it('la formula non torna nel codice dell\'app: usa getAbilityModifier', () => {
        const files = sourceFiles(SRC);
        expect(files.length).toBeGreaterThan(500);
        const copies = files.flatMap(file => {
            const name = path.relative(SRC, file).split(path.sep).join('/');
            return name === HOME ? [] : findFormula(readFileSync(file, 'utf8')).map(line => `${name}:${line}`);
        });
        expect(copies).toEqual([]);
    });

    it('riconosce le forme in cui la formula era scritta', () => {
        for (const text of ['Math.floor((score - 10) / 2)', 'Math.floor(((c.abilityScores?.int ?? 10) - 10) / 2)', '(x -10)/2', '(x - 10) * 0.5', '(x - 10) >> 1']) {
            expect(findFormula(text), text).toHaveLength(1);
        }
        for (const text of ['(level - 10) / 20', '(x - 1) / 2', '(level - 10) / 2.5']) expect(findFormula(text), text).toHaveLength(0);
    });

    it('i valori della regola', () => {
        expect([1, 8, 9, 10, 11, 12, 18, 19, 24].map(getAbilityModifier)).toEqual([-5, -1, -1, 0, 0, 1, 4, 4, 7]);
    });
});
