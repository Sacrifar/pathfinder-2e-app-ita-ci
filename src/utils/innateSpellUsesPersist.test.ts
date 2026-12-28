import { describe, it, expect } from 'vitest';
import { recalculateCharacter } from './characterRecalculator';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';

// Summon Air Elemental (Sylph, level 13): innate Summon Elemental rank 5, once per day
const SUMMON_AIR_ELEMENTAL = '569SxRBvTCDiHlbW';
const SUMMON_ELEMENTAL = 'lpT6LotUaQPfinjj';

const makeCharacter = (level: number): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base,
        level,
        feats: [{ featId: SUMMON_AIR_ELEMENTAL, level: 13, source: 'ancestry' } as Character['feats'][number]],
    });
};

const usesOf = (c: Character) => c.spellcasting?.innateSpells?.find(s => s.spellId === SUMMON_ELEMENTAL);

const spend = (c: Character): Character => ({
    ...c,
    spellcasting: {
        ...c.spellcasting!,
        innateSpells: c.spellcasting!.innateSpells!.map(s => s.spellId === SUMMON_ELEMENTAL ? { ...s, uses: s.uses - 1 } : s),
    },
});

describe('innate spell uses survive recalculation', () => {
    it('starts at 1/1', () => {
        const c = makeCharacter(13);
        expect(usesOf(c)).toMatchObject({ uses: 1, maxUses: 1 });
    });

    it('a consumed use (0/1) is still 0/1 after recalculateCharacter', () => {
        const spent = spend(makeCharacter(13));
        expect(usesOf(spent)?.uses).toBe(0);
        const again = recalculateCharacter(spent);
        expect(usesOf(again)).toMatchObject({ uses: 0, maxUses: 1 });
        expect(usesOf(recalculateCharacter(again))?.uses).toBe(0);
    });

    it('survives a level change and back', () => {
        const spent = spend(makeCharacter(13));
        const up = recalculateCharacter({ ...spent, level: 14 });
        expect(usesOf(up)?.uses).toBe(0);
    });

    it('survives a JSON reload', () => {
        const spent = spend(makeCharacter(13));
        const reloaded = recalculateCharacter(JSON.parse(JSON.stringify(spent)) as Character);
        expect(usesOf(reloaded)?.uses).toBe(0);
    });
});
