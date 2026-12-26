import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getClassIdByName as rawClassId } from '../data/classMetadata';
import { applyAncestrySelection, applyClassSelection } from './characterSelections';
import { getClassKeyAbilityOptions, sanitizeClassBoost } from './classKeyAbility';

const getClassIdByName = (name: string): string => rawClassId(name)!;
const ancestryId = (name: string) => ancestries.find(a => a.name === name)!.id;

const make = (extra: Partial<Character> = {}): Character => ({
    id: 't', name: 't', ancestryId: '', backgroundId: '', classId: '', level: 1,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp: {} },
    hitPoints: { current: 0, max: 0, temporary: 0 }, heroPoints: 1, skills: [],
    saves: { fortitude: 'untrained', reflex: 'untrained', will: 'untrained' }, perception: 'untrained',
    armorClass: { base: 10, proficiency: 'untrained', itemBonus: 0 }, speed: { land: 25 },
    weaponProficiencies: [], armorProficiencies: [], feats: [], skillIncreases: {}, intBonusSkills: {},
    equipment: [], equippedArmor: '', equippedShield: '', currency: { cp: 0, sp: 0, gp: 0, pp: 0 },
    conditions: [], buffs: [], activeConditionalDamage: [], resistances: [], immunities: [],
    customResources: [], pets: [], kineticistJunctions: {}, createdAt: '', updatedAt: '', ...extra,
} as unknown as Character);

describe('A: ancestry change resets the saved ancestry boosts', () => {
    it('Dwarf -> Anadi does not keep the Dwarf Constitution boost', () => {
        const dwarf = ancestryId('Dwarf');
        const anadi = ancestryId('Anadi');
        const c = make({ ancestryId: dwarf, abilityBoosts: { ancestry: ['con', 'wis', 'str'], background: [], class: 'str', free: [], levelUp: {} } });
        const next = applyAncestrySelection(c, anadi);
        expect(next.abilityBoosts.ancestry).toEqual([]);
        // Anadi: Con and Int are not both boosted: Con 10 or 12 only from Anadi's own data, never the stale Dwarf pick
        const fresh = applyAncestrySelection(make({ ancestryId: anadi }), anadi);
        expect(next.abilityScores).toEqual(fresh.abilityScores);
    });
    it('re-selecting the same ancestry keeps the picks', () => {
        const dwarf = ancestryId('Dwarf');
        const c = make({ ancestryId: dwarf, abilityBoosts: { ancestry: ['con', 'wis', 'str'], background: [], class: 'str', free: [], levelUp: {} } });
        expect(applyAncestrySelection(c, dwarf).abilityBoosts.ancestry).toEqual(['con', 'wis', 'str']);
    });
});

describe('B: class change validates the saved class boost', () => {
    const wizard = getClassIdByName('Wizard');
    const withClass = (classId: string, boost: string) =>
        make({ classId, abilityBoosts: { ancestry: [], background: [], class: boost as never, free: [], levelUp: {} } });

    it.each(['Champion', 'Fighter', 'Monk'])('Wizard (int) -> %s does not keep Intelligence', (name) => {
        const next = applyClassSelection(withClass(wizard, 'int'), getClassIdByName(name));
        expect(next.abilityBoosts.class).toBe('');
        expect(next.abilityScores.int).toBe(10);
    });
    it('Fighter keeps a still-valid choice (dex) when moving to Ranger', () => {
        const next = applyClassSelection(withClass(getClassIdByName('Fighter'), 'dex'), getClassIdByName('Ranger'));
        expect(next.abilityBoosts.class).toBe('dex');
    });
    it('Fighter (dex) -> Psychic clears Dexterity', () => {
        const next = applyClassSelection(withClass(getClassIdByName('Fighter'), 'dex'), getClassIdByName('Psychic'));
        expect(next.abilityBoosts.class).toBe('');
        expect(next.abilityScores.dex).toBe(10);
    });
    it('Fighter -> Wizard sets the single key attribute', () => {
        const next = applyClassSelection(withClass(getClassIdByName('Fighter'), 'str'), wizard);
        expect(next.abilityBoosts.class).toBe('int');
        expect(next.abilityScores.int).toBe(12);
    });
    it('sanitizeClassBoost handles the three cases', () => {
        expect(sanitizeClassBoost('str', ['int'])).toBe('int');
        expect(sanitizeClassBoost('dex', ['dex', 'str'])).toBe('dex');
        expect(sanitizeClassBoost('int', ['dex', 'str'])).toBe('');
        expect(sanitizeClassBoost('int', [])).toBe('int');
    });
});

describe('C: Psychic key attribute options', () => {
    it('the Foundry data lists none, only a chosen subconscious mind supplies a key', () => {
        const psychic = classes.find(c => c.name === 'Psychic')!;
        expect(psychic.keyAbility).toEqual([]);
        expect(getClassKeyAbilityOptions(psychic.id, psychic.keyAbility)).toEqual([]);
        expect(getClassKeyAbilityOptions(psychic.id, psychic.keyAbility, { psychicSubconsciousMind: 'gathered-lore' })).toEqual(['int']);
    });
    it('other classes keep their own list', () => {
        const fighter = classes.find(c => c.name === 'Fighter')!;
        expect(getClassKeyAbilityOptions(fighter.id, fighter.keyAbility)).toEqual(['dex', 'str']);
        expect(getClassKeyAbilityOptions(undefined, [])).toEqual([]);
    });
});
