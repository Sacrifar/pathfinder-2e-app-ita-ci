import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter, migrateCharacter } from '../types';
import { recalculateCharacter, getSkillProficienciesBeforeIncrease } from './characterRecalculator';
import { getAllFeatSlotsUpToLevel } from './levelingSchedule';
import { getExtraAbilityModifier } from './customSlots';
import { withUsedCustomDefinitions } from './characterExport';

const mod = (score: number) => Math.floor((score - 10) / 2);
function base(level: number, extra: Partial<Character> = {}): Character {
    return { ...createEmptyCharacter(), level, ...extra } as Character;
}
const prof = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

describe('Custom Ability Increases', () => {
    it('adds the extra points directly to the modifier, only from the levels reached', () => {
        const plain = recalculateCharacter(base(5));
        const c = base(5, { extraAbilityIncreases: { 1: { dex: 2 }, 5: { dex: 1, str: 3 }, 10: { dex: 4 } } });
        const r = recalculateCharacter(c);
        expect(mod(r.abilityScores.dex)).toBe(mod(plain.abilityScores.dex) + 3);
        expect(mod(r.abilityScores.str)).toBe(mod(plain.abilityScores.str) + 3);
        expect(getExtraAbilityModifier(c, 'dex')).toBe(3);
    });

    it('survives going down and up: data is kept, effect follows the level', () => {
        const plain = recalculateCharacter(base(10));
        const high = recalculateCharacter(base(10, { extraAbilityIncreases: { 10: { con: 2 } } }));
        expect(mod(high.abilityScores.con)).toBe(mod(plain.abilityScores.con) + 2);
        const low = recalculateCharacter({ ...high, level: 4 });
        expect(low.extraAbilityIncreases?.[10]?.con).toBe(2);
        expect(mod(low.abilityScores.con)).toBe(mod(recalculateCharacter(base(4)).abilityScores.con));
        const again = recalculateCharacter({ ...low, level: 10 });
        expect(mod(again.abilityScores.con)).toBe(mod(high.abilityScores.con));
    });
});

describe('Custom Feat Choice slots', () => {
    it('adds the slot at its level after the standard ones, flagged custom', () => {
        const slots = getAllFeatSlotsUpToLevel(20, undefined, undefined, [{ type: 'general', level: 10 }]);
        const at10 = slots.filter(s => s.level === 10);
        expect(at10.filter(s => s.type === 'general')).toEqual([{ type: 'general', level: 10, custom: true }]);
        expect(slots.filter(s => s.custom)).toHaveLength(1);
        expect(getAllFeatSlotsUpToLevel(20).length).toBe(slots.length - 1);
    });

    it('lists the custom slot for a level above the current one too (builder invariant)', () => {
        const slots = getAllFeatSlotsUpToLevel(20, undefined, undefined, [{ type: 'skill', level: 18 }]);
        expect(slots.some(s => s.custom && s.level === 18 && s.type === 'skill')).toBe(true);
    });
});

describe('Custom Skill Increases', () => {
    const withChoice = (level: number, choices: string[], count = choices.length) =>
        base(level, { extraSkillIncreases: { 3: count }, extraSkillIncreaseChoices: { 3: choices }, skills: [] });

    it('an extra increase raises the chosen skill like a normal one', () => {
        const c = recalculateCharacter(base(3, { skillIncreases: { 3: 'Acrobatics' } }));
        expect(prof(c, 'Acrobatics')).toBe('trained');
        const r = recalculateCharacter(withChoice(3, ['Acrobatics', 'Athletics']));
        expect(prof(r, 'Acrobatics')).toBe('trained');
        expect(prof(r, 'Athletics')).toBe('trained');
    });

    it('respects the rank allowed by the level (expert max below level 7)', () => {
        const r = recalculateCharacter(withChoice(3, ['Acrobatics', 'Acrobatics', 'Acrobatics']));
        expect(prof(r, 'Acrobatics')).toBe('expert');
    });

    it('the picker sees the ranks before the slot: earlier extras of the level count, later ones do not', () => {
        const c = withChoice(3, ['Acrobatics', 'Acrobatics', 'Athletics']);
        const before0 = getSkillProficienciesBeforeIncrease(c, 3, 0).find(s => s.name === 'Acrobatics')?.proficiency;
        const before1 = getSkillProficienciesBeforeIncrease(c, 3, 1).find(s => s.name === 'Acrobatics')?.proficiency;
        expect(before0).toBe('untrained');
        expect(before1).toBe('trained');
    });

    it('survives level changes: choices are kept, effect only when the level is reached', () => {
        const high = recalculateCharacter(withChoice(5, ['Arcana']));
        expect(prof(high, 'Arcana')).toBe('trained');
        const low = recalculateCharacter({ ...high, level: 2 });
        expect(low.extraSkillIncreaseChoices?.[3]).toEqual(['Arcana']);
        expect(prof(low, 'Arcana')).toBe('untrained');
        expect(prof(recalculateCharacter({ ...low, level: 5 }), 'Arcana')).toBe('trained');
    });

    it('lowering the count keeps the choice but stops applying it', () => {
        const c = withChoice(5, ['Arcana', 'Crafting'], 1);
        const r = recalculateCharacter(c);
        expect(prof(r, 'Arcana')).toBe('trained');
        expect(prof(r, 'Crafting')).toBe('untrained');
        expect(r.extraSkillIncreaseChoices?.[3]).toEqual(['Arcana', 'Crafting']);
    });
});

describe('migrate / export', () => {
    it('keeps valid extra fields through migrateCharacter and JSON export, drops invalid ones', () => {
        const c = base(5, {
            extraAbilityIncreases: { 1: { dex: 2, str: 99 }, 30: { dex: 1 } },
            extraFeatSlots: [{ type: 'general', level: 10 }, { type: 'bogus' as 'general', level: 3 }, { type: 'class', level: 0 }],
            extraSkillIncreases: { 4: 2, 5: 0 },
            extraSkillIncreaseChoices: { 4: ['Arcana', 7 as unknown as string] },
        });
        const exported = JSON.parse(JSON.stringify(withUsedCustomDefinitions(c)));
        const m = migrateCharacter(exported);
        expect(m.extraAbilityIncreases).toEqual({ 1: { dex: 2, str: 10 } });
        expect(m.extraFeatSlots).toEqual([{ type: 'general', level: 10 }]);
        expect(m.extraSkillIncreases).toEqual({ 4: 2 });
        expect(m.extraSkillIncreaseChoices).toEqual({ 4: ['Arcana', ''] });
        expect(migrateCharacter({}).extraFeatSlots).toBeUndefined();
    });
});
