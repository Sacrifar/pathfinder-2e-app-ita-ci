import { describe, it, expect } from 'vitest';
import { getABPBonuses } from './pf2e-math';
import { migrateCharacter } from '../types/character';

describe('getABPBonuses (GM Core)', () => {
    it('follows the official thresholds', () => {
        expect(getABPBonuses(1)).toEqual({ potency: 0, striking: 0, defense: 0, resilient: 0, perception: 0 });
        expect(getABPBonuses(10)).toEqual({ potency: 2, striking: 1, defense: 1, resilient: 1, perception: 1 });
        expect(getABPBonuses(20)).toEqual({ potency: 3, striking: 3, defense: 3, resilient: 3, perception: 3 });
    });
});

describe('migrateCharacter', () => {
    it('fills arrays missing from old exports instead of leaving them undefined', () => {
        const migrated = migrateCharacter({ id: 'old', name: 'Old Hero', level: 3 });
        expect(migrated.id).toBe('old');
        expect(migrated.level).toBe(3);
        expect(Array.isArray(migrated.conditions)).toBe(true);
        expect(Array.isArray(migrated.feats)).toBe(true);
        expect(migrated.hitPoints).toBeDefined();
    });
});

describe('migrateCharacter repairs', () => {
    it('drops ChoiceSet values stored as "[object Object]" so the choice is asked again', () => {
        const migrated = migrateCharacter({
            feats: [{ featId: 'clan-lore', source: 'ancestry', level: 1, choices: ['[object Object]'], choiceMap: { 'clan-lore_lore_0': '[object Object]', other: 'kept' } }],
        });
        expect(migrated.feats[0].choiceMap).toEqual({ other: 'kept' });
        expect(migrated.feats[0].choices).toEqual([]);
    });

    it('lowercases manual resistance/immunity types but not derived ones', () => {
        const migrated = migrateCharacter({
            resistances: [{ id: 'a', type: 'Fire', value: 5 }, { id: 'b', type: 'Poison', value: 2, origin: 'derived' }],
            immunities: [{ id: 'c', type: 'Disease', origin: 'manual' }],
        });
        expect(migrated.resistances[0].type).toBe('fire');
        expect(migrated.resistances[1].type).toBe('Poison');
        expect(migrated.immunities[0].type).toBe('disease');
    });
});
