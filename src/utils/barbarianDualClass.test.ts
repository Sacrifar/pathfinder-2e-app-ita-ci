/**
 * Dual Class (Gamemastery Guide p. 192): il Barbaro come seconda classe ha il suo istinto e la sua Ira (danno dell'istinto, Brutality,
 * Animal Skin del Barbaro), come il Barbaro prima classe. L'Ira scrive sul personaggio, mai sulla vista.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRageInstinct, getRageDamageBonus, hasBestialRage, startRaging } from './barbarianRage';
import { isBarbarian, hasBrutalityCritSpec } from './barbarianFeatEffects';

function fighterBarbarian(level: number, instinct: string, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: 'fighter-barbarian', level,
        classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName('Barbarian')!, secondaryClassSpecializationId: instinct,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: on },
    });
}

describe('Barbaro come seconda classe', () => {
    it('Guerriero + Barbaro (istinto del gigante) al 5: istinto, Barbaro, Ira con il danno del gigante a scelta', () => {
        const c = fighterBarbarian(5, 'instinct_giant');
        expect(getRageInstinct(c)).toBe('giant');
        expect(isBarbarian(c)).toBe(true);
        const raging = startRaging(c);
        expect(getRageDamageBonus({ ...raging, activeRage: { ...raging.activeRage!, instinctEmpowered: true } })).toBe(6);
        // l'Ira scrive sul personaggio: classe, seconda classe e caratteristica chiave restano quelle del Guerriero + Barbaro
        expect(raging.classId).toBe(c.classId);
        expect(raging.secondaryClassId).toBe(c.secondaryClassId);
        expect(raging.classKeyAbility).toBe(c.classKeyAbility);
    });

    it('al 5 in Ira la specializzazione critica di Brutality con le armi da mischia', () => {
        const raging = startRaging(fighterBarbarian(5, 'instinct_fury'));
        expect(hasBrutalityCritSpec(raging, { range: null })).toBe(true);
    });

    it('istinto animale: Bestial Rage dalla seconda classe', () => {
        expect(hasBestialRage(fighterBarbarian(1, 'instinct_animal'))).toBe(true);
    });

    it('variante spenta: niente istinto né Barbaro', () => {
        const c = fighterBarbarian(5, 'instinct_giant', false);
        expect(getRageInstinct(c)).toBeNull();
        expect(isBarbarian(c)).toBe(false);
        expect(hasBestialRage(fighterBarbarian(1, 'instinct_animal', false))).toBe(false);
    });
});
