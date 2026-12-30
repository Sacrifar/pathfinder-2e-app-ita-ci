import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { getCharacterSize } from './recalcMovementSenses';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getBuffBonus, withStrikeDamageBuffs } from './conditionModifiers';

// slot 'archetype': i talenti sono attivi solo con Archetipo Gratuito acceso: lo accende l'helper insieme ai talenti
const werewolf = (): Character => recalculateCharacter(withArchetypeFeats({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Barbarian')!.id, level: 6,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    werecreatureArchetype: { selectedType: 'werewolf', currentForm: 'humanoid', forcedTransformation: false, silverWeakness: 3,
        feats: { hasDedication: true, hasBeastkinResilience: false, hasRapidHybridization: false, hasWingsOfTheMoon: false, hasDireGrowth: true, hasFeralSenses: false, hasUndyingBeast: false } },
} as Character, [{ feat: 'Werecreature Dedication', level: 2 }, { feat: 'Dire Growth', level: 6 }]));
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

describe('Dire Growth (Werecreature) toggle', () => {
    it('turning it on also changes shape into the animal form, so the Large size applies', () => {
        const on = setSituationToggle(werewolf(), 'dire-growth', true);
        expect(getEffectiveToggles(on).has('change-shape:animal')).toBe(true);
        expect(getCharacterSize(on)).toBe('large');
    });
    it('replaces the hybrid shape (one shape at a time)', () => {
        const hybrid = setSituationToggle(werewolf(), 'change-shape:hybrid', true);
        const on = setSituationToggle(hybrid, 'dire-growth', true);
        expect(getEffectiveToggles(on).has('change-shape:hybrid')).toBe(false);
        expect(getEffectiveToggles(on).has('change-shape:animal')).toBe(true);
    });
    it('off leaves the size back to Medium', () => {
        const on = setSituationToggle(werewolf(), 'dire-growth', true);
        expect(getCharacterSize(setSituationToggle(on, 'dire-growth', false))).toBe('medium');
    });
    it('Dire Growth grants Enlarge while active, with no second tick', () => {
        const off = werewolf();
        const on = recalculateCharacter(setSituationToggle(off, 'dire-growth', true));
        const has = (c: Character, w: string) => getWeaponOptionalModifiers(c, weapon(w), undefined, undefined, 'k').some(m => m.source === 'Dire Growth' && m.bonus === 2 && m.bonusType === 'status');
        expect.soft(getBuffBonus(withStrikeDamageBuffs(on.buffs, true), 'damage')).toBe(2);
        expect.soft(getBuffBonus(withStrikeDamageBuffs(on.buffs, false), 'damage')).toBe(0);
        expect.soft(getBuffBonus(withStrikeDamageBuffs(off.buffs, true), 'damage')).toBe(0);
        expect(has(on, 'Longsword')).toBe(false);
        expect(has(on, 'Shortbow')).toBe(false);
        expect(has(off, 'Longsword')).toBe(false);
    });
});
