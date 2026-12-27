import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getFuryBonusFeatOptions, FURY_INSTINCT_GRANT } from './barbarianFuryFeat';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const build = (spec: string, furyFeat?: string): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, level: 1, classSpecializationId: spec,
        barbarianInstinctChoice: furyFeat ? { furyFeat } : undefined,
    } as Character);
const granted = (c: Character) => (c.feats || []).filter(f => f.grantedBy === FURY_INSTINCT_GRANT);

describe('Fury Instinct bonus feat', () => {
    it('lists level-1 barbarian class feats without Draconic Arrogance', () => {
        const ids = getFuryBonusFeatOptions().map(f => f.id);
        expect(ids).toContain('sudden-charge');
        expect(ids).not.toContain('draconic-arrogance');
    });
    it('grants the chosen feat as a bonus class entry, only for Fury Instinct', () => {
        const c = build('instinct_fury', 'sudden-charge');
        expect(granted(c)).toMatchObject([{ featId: 'sudden-charge', source: 'bonus', slotType: 'class', level: 1 }]);
        expect(granted(build('instinct_animal', 'sudden-charge'))).toEqual([]);
        expect(granted(build('instinct_fury'))).toEqual([]);
    });
    it('swaps on a new choice, never duplicates, ignores invalid slugs', () => {
        const c = build('instinct_fury', 'sudden-charge');
        const again = recalculateCharacter(c);
        expect(granted(again)).toHaveLength(1);
        const swapped = recalculateCharacter({ ...c, barbarianInstinctChoice: { furyFeat: 'no-such-feat' } });
        expect(granted(swapped)).toEqual([]);
    });
});

import { getEffectiveConditions } from './conditionModifiers';
describe('Giant Instinct larger weapon: Clumsy 1', () => {
    const giant = (empowered: boolean, raging = true): Character => ({
        ...createEmptyCharacter(), classId, level: 3, classSpecializationId: 'instinct_giant',
        ...(raging ? { activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: empowered } } : {}),
    } as Character);
    it('derives Clumsy 1 only with the larger-weapon toggle on while raging', () => {
        expect(getEffectiveConditions(giant(true)).some(c => c.id === 'clumsy' && c.value === 1)).toBe(true);
        expect(getEffectiveConditions(giant(false))).toEqual([]);
        expect(getEffectiveConditions(giant(true, false))).toEqual([]);
    });
    it('keeps a higher Clumsy the player already has', () => {
        const c = { ...giant(true), conditions: [{ id: 'clumsy', value: 2 }] } as Character;
        expect(getEffectiveConditions(c)).toEqual([{ id: 'clumsy', value: 2 }]);
    });
});
