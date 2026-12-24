// B723: la voce specchio del talento temporaneo deve essere la stessa dopo migrateCharacter e dopo il ricalcolo (il file si assesta).
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { setTemporaryFeat, COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';

const fighterId = classes.find(c => c.name === 'Fighter')!.id;
const own = (featId: string, level: number): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', choices: [] });

const build = (level: number, feats: CharacterFeat[]): Character => ({
    ...createEmptyCharacter(), classId: fighterId, level, feats,
} as Character);

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

describe('B723: Combat Flexibility si assesta (migrazione e ricalcolo danno la stessa voce)', () => {
    it('L9: voce specchio con slotType bonus, migrate dopo recalc e secondo recalc identici', () => {
        const base = build(9, [own('combat-flexibility', 9)]);
        const chosen = setTemporaryFeat(base, 0, 'exacting-strike');
        const slot = chosen.fighterFlexibility?.temporaryFeats ?? [];
        expect(slot.length).toBe(1);

        const r1 = recalculateCharacter(migrateCharacter(clone(chosen)));
        const mirror = r1.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirror).toHaveLength(1);
        expect(mirror[0].slotType).toBe('bonus');

        const reloaded = migrateCharacter(clone(r1));
        expect(reloaded.feats).toEqual(r1.feats);
        const r2 = recalculateCharacter(clone(reloaded));
        expect(r2.feats).toEqual(r1.feats);
    });
});
