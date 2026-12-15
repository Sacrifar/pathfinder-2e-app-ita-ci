import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import type { Character } from '../types/character';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import { calculateSkills, getPerceptionMod, getInitiativeMod, getClassDC } from './sheetStats';

const base = (over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level: 3,
    ...over,
});
const none = calculateConditionPenalties([]);

describe('sheetStats', () => {
    it('omits the generic Lore placeholder, including in legacy character data', () => {
        const c = base({ skills: [
            { name: 'Lore', ability: 'int', proficiency: 'trained' },
            { name: 'Herbalism Lore', ability: 'int', proficiency: 'trained' },
        ] });
        const skills = calculateSkills(c, none, getArmorPenalties(0, null));
        expect(skills.some(s => s.id === 'lore' || s.name === 'Lore')).toBe(false);
        expect(skills.filter(s => /\blore$/i.test(s.name)).map(s => s.name)).toEqual(['Herbalism Lore']);
    });

    it.each([
        [1, 10, false, 3, 3],
        [20, 10, false, 22, 22],
        [20, 14, false, 24, 22],
        [20, 14, true, 4, 2],
    ])('trained Lore: level %i, INT %i, without level %s gives %i', (level, intelligence, withoutLevel, modifier, proficiency) => {
        const c = base({
            level,
            abilityScores: { ...createEmptyCharacter().abilityScores, int: intelligence },
            variantRules: { ...createEmptyCharacter().variantRules!, proficiencyWithoutLevel: withoutLevel },
            skills: [{ name: 'Herbalism Lore', ability: 'int', proficiency: 'trained' }],
        });
        const lore = calculateSkills(c, none, getArmorPenalties(0, null)).find(s => s.name === 'Herbalism Lore')!;
        expect(lore.proficiency).toBe('trained');
        expect(lore.modifier).toBe(modifier);
        expect(lore.breakdown).toEqual({ ability: (intelligence - 10) / 2, proficiency, item: 0, armor: 0, other: 0 });
    });

    it('exposes a skill breakdown that includes only the best item bonus and sums to the displayed total', () => {
        const c = base({
            abilityScores: { ...createEmptyCharacter().abilityScores, str: 14 },
            skills: [{ name: 'Athletics', ability: 'str', proficiency: 'trained' }],
            buffs: [
                { id: 'item-1', name: 'Item', bonus: 1, type: 'item', selector: 'skill-athletics' },
                { id: 'item-2', name: 'Better item', bonus: 2, type: 'item', selector: 'skill-athletics' },
                { id: 'status', name: 'Status', bonus: 1, type: 'status', selector: 'skill-athletics' },
            ],
        });
        const frightened = calculateConditionPenalties([{ id: 'frightened', value: 1 }]);
        const armor = { ...getArmorPenalties(0, null), checkPenalty: -2 };
        const athletics = calculateSkills(c, frightened, armor).find(skill => skill.id === 'athletics')!;
        expect(athletics.breakdown).toEqual({ ability: 2, proficiency: 5, item: 2, armor: -2, other: 0 });
        expect(Object.values(athletics.breakdown!).reduce((sum, value) => sum + value, 0)).toBe(athletics.modifier);
    });
    it('perception: WIS + proficiency, initiative adds the best bonus per type', () => {
        const c = base({
            abilityScores: { ...createEmptyCharacter().abilityScores, wis: 14 },
            perception: 'trained',
            buffs: [
                { id: 'a', name: 'a', bonus: 2, type: 'circumstance', selector: 'initiative', source: 'test' },
                { id: 'b', name: 'b', bonus: 1, type: 'circumstance', selector: 'initiative', source: 'test' },
            ],
        } as Partial<Character>);
        expect(getPerceptionMod(c, none)).toBe(2 + 2 + 3);
        expect(getInitiativeMod(c, none)).toBe(2 + 2 + 3 + 2);
    });

    it('skills: trained skill gets level + 2, frightened lowers it', () => {
        const c = base({ skills: [{ name: 'Athletics', ability: 'str', proficiency: 'trained' }] } as Partial<Character>);
        const armor = getArmorPenalties(0, null);
        const athletics = calculateSkills(c, none, armor).find(s => s.id === 'athletics')!;
        expect(athletics.modifier).toBe(5);
        expect(athletics.hasPenalty).toBe(false);
        const frightened = calculateConditionPenalties([{ id: 'frightened', value: 1 }]);
        const scared = calculateSkills(c, frightened, armor).find(s => s.id === 'athletics')!;
        expect(scared.modifier).toBe(4);
        expect(scared.hasPenalty).toBe(true);
    });

    it('class DC: no class and no dedications gives no class DC', () => {
        expect(getClassDC(base(), undefined, none)).toEqual([]);
    });

    it('Eclectic Skill does not stack with Untrained Improvisation on untrained skills', () => {
        const mk = (feats: string[]) => base({
            level: 20,
            feats: feats.map(featId => ({ featId, level: 1 })),
            buffs: [{ id: 'ui', name: 'Untrained Improvisation', bonus: 20, type: 'circumstance', selector: 'skill-*', source: 'feat:Untrained Improvisation' }],
        } as unknown as Partial<Character>);
        const armor = getArmorPenalties(0, null);
        const ath = (c: Character) => calculateSkills(c, none, armor).find(s => s.id === 'athletics')!.modifier;
        const strMod = Math.floor((base().abilityScores.str - 10) / 2);
        expect(ath(mk(['untrained-improvisation']))).toBe(strMod + 20);
        expect(ath(mk(['untrained-improvisation', 'eclectic-skill']))).toBe(strMod + 20);
    });
});
