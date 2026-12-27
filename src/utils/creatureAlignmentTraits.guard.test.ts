/**
 * Guardia (QA n241 FL5, FL11): nel Remaster l'allineamento non c'è, e i tratti buono/malvagio/legale/caotico che i dati delle creature
 * conservano non si mostrano mai. Ogni vista che mostra i tratti di una creatura o dei suoi Colpi passa da `visibleCreatureTraits` /
 * `monsterTraitLabels` (monsterDisplay.ts).
 *
 * Scansione di src/components e src/pages:
 *  1. `monsterTraitLabel(` (il singolare, senza filtro) si usa solo dentro monsterDisplay.ts;
 *  2. nelle viste delle creature (statblock, selettore delle evocazioni, forme di battaglia) nessun `.traits.split(` e nessun `.traits.map(`
 *     diretto: l'elenco passa prima dal filtro.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOTS = ['src/components', 'src/pages'];
/** Le viste che mostrano i tratti di una creatura o dei suoi Colpi. */
const CREATURE_VIEWS = ['src/components/desktop/GMMonsterStatBlock.tsx', 'src/components/desktop/SummonPickerModal.tsx', 'src/components/desktop/BattleFormTab.tsx'];

function sourceFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) ? [full] : [];
    });
}

describe('guardia: tratti di allineamento delle creature', () => {
    it('monsterTraitLabel (senza filtro) non si usa nei componenti né nelle pagine', () => {
        const offenders = ROOTS.flatMap(sourceFiles).filter(file => /\bmonsterTraitLabel\(/.test(fs.readFileSync(file, 'utf8')));
        expect(offenders).toEqual([]);
    });

    it('le viste delle creature non mostrano un elenco di tratti senza passare dal filtro', () => {
        const offenders = CREATURE_VIEWS.flatMap(file => fs.readFileSync(file, 'utf8').split('\n')
            .map((line, index) => ({ line, at: `${file}:${index + 1}` }))
            // `.traits.split(` / `.traits.map(` / `.traits.filter(` diretti; il calcolo (agile, critico, mazzo) passa la stringa intera e non conta.
            // I tratti di un incantesimo (`spell.traits`, dettaglio dell'incantesimo dai dati Remaster) non sono tratti di creatura.
            .filter(({ line }) => /(?<!\bspell)\.traits\.(split|map|filter|slice)\(/.test(line))
            .map(({ at }) => at));
        expect(offenders).toEqual([]);
    });
});
