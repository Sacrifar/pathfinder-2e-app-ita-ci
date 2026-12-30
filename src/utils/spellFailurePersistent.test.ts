/**
 * QA C5 (KO1): una riga di slot e' una copia «intensificata» dell'incantesimo con `rank` = rango dello slot e `baseRank` = rango originale
 * (SpellsPanel.getHeightenedDisplay, getHeightenedSpellData). Il persistente «solo su fallimento» deve partire dal rango originale:
 * con `spell.rank` come base i passi di intensificazione diventavano 0 (Dolore Fantasma R4: 1d4 invece di 4d4).
 * Mutazione: tornando a `spell.rank` i test sulla copia di slot diventano rossi.
 */
import { describe, expect, it } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getHeightenedSpellData } from './spellHeightening';
import { getSpellPersistentRolls } from './spellFailurePersistent';

/** Il persistente a quel rango dei soli incantesimi con persistente su fallimento, `null` se non ne hanno uno. */
const getFailurePersistentDamage = (s: Parameters<typeof getSpellPersistentRolls>[0], rank: number): string | null =>
    getSpellPersistentRolls(s, rank).find(r => r.on === 'failure')?.damage ?? null;

const spell = (name: string): LoadedSpell => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};
/** La copia che il pannello mostra per uno slot di rango `level` (come SpellsPanel.getHeightenedDisplay). */
const slotCopy = (base: LoadedSpell, level: number): LoadedSpell =>
    ({ ...base, baseRank: base.rank, rank: level, heightenedLevel: level, ...getHeightenedSpellData(base, level) }) as LoadedSpell;

describe('persistente solo su fallimento: la copia di uno slot parte dal rango originale', () => {
    it('Phantom Pain (rango 1, +1 per rango): R1 e R4', () => {
        const base = spell('Phantom Pain');
        expect(getFailurePersistentDamage(slotCopy(base, 1), 1)).toBe('1d4 persistent mental');
        expect(getFailurePersistentDamage(slotCopy(base, 4), 4)).toBe('4d4 persistent mental');
        expect(getFailurePersistentDamage(base, 4)).toBe('4d4 persistent mental');
    });
    it('Acid Grip (+1d6 ogni 2 ranghi): R2 e R4', () => {
        const base = spell('Acid Grip');
        expect(getFailurePersistentDamage(slotCopy(base, 2), 2)).toBe('1d6 persistent acid');
        expect(getFailurePersistentDamage(slotCopy(base, 4), 4)).toBe('2d6 persistent acid');
    });
    it('Combustion (rango 3, 2d6 persistente +1d6 per rango): R3 e R5', () => {
        const base = spell('Combustion');
        expect(getFailurePersistentDamage(slotCopy(base, base.rank), base.rank)).toBe('2d6 persistent fire');
        expect(getFailurePersistentDamage(slotCopy(base, base.rank + 2), base.rank + 2)).toBe('4d6 persistent fire');
    });
});
