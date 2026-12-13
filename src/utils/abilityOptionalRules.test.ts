import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { migrateCharacter } from '../types/character';
import { backgrounds } from '../data';
import { getClassIdByName as rawClassId } from '../data/classMetadata';
import { getEffectiveAncestryBoosts, isAlternateBoostsRedundant, sanitizeVoluntaryFlaws } from './ancestryBoosts';
import { recalculateAbilityScores } from './recalcAbilitiesSkills';
import { getAppliedLevelUpBoosts } from './levelUpBoosts';
import { getLevelOneBoostProgress } from './levelOneBoosts';
import { getPsychicSuggestedClassBoost, withPsychicMindBoost } from './psychicKeyBoost';

const classId = (name: string): string => rawClassId(name)!;
const JOTUNBORN = 'gayvFCiQcGNCA7aM'; // boosts: str, wis, free; flaw cha
const HUMAN = 'IiG7DgeLWYrSNXuX';
const BG = 'FKHut73XDUGTnKkP';

const make = (extra: Partial<Character> = {}): Character => ({
    id: 't', name: 't', ancestryId: JOTUNBORN, backgroundId: BG, classId: classId('Fighter'), level: 1,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp: {} },
    variantRules: { gradualAbilityBoosts: false },
    equipment: [], feats: [], ...extra,
} as unknown as Character);

describe('D: level-up boosts at levels the active variant has no boost for', () => {
    const levelUp = { 2: ['int'], 5: ['int', 'int'], 6: ['con'] } as Character['abilityBoosts']['levelUp'];
    const base = (gradual: boolean, level = 10) => make({
        ancestryId: HUMAN, level,
        abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp },
        variantRules: { gradualAbilityBoosts: gradual } as Character['variantRules'],
    });

    it('classic boosts: only levels 5/10/15/20 count', () => {
        expect(getAppliedLevelUpBoosts(base(false)).map(([l]) => l)).toEqual([5]);
        // int 10 -> 12 -> 14 from the two boosts at level 5; level 2 and 6 ignored
        const s = recalculateAbilityScores(base(false)).abilityScores;
        expect(s.int).toBe(14);
        expect(s.con).toBe(10);
    });
    it('turning the variant back on restores them, nothing was deleted', () => {
        const off = base(false);
        expect(off.abilityBoosts.levelUp[2]).toEqual(['int']);
        const on = base(true);
        expect(getAppliedLevelUpBoosts(on).map(([l]) => l)).toEqual([2, 5]); // 6 is a pause level
        expect(recalculateAbilityScores(on).abilityScores.int).toBe(16);
    });
    it('boosts above the character level and the level-1 key follow their own rules', () => {
        const c = make({ ancestryId: HUMAN, level: 4, abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp: { 1: ['dex'], 5: ['wis'], 3: ['int'] } as never } });
        expect(getAppliedLevelUpBoosts(c).map(([l]) => l)).toEqual([1]);
    });
});

describe('E1: background boost counter', () => {
    const boosts = { ancestry: [], background: ['con'], class: 'str', free: ['str', 'dex', 'wis', 'int'], levelUp: {} } as unknown as Character['abilityBoosts'];
    it('a background with a single boost needs one entry', () => {
        const single = getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['con', 'dex', 'str'] });
        expect(single.max).toBe(2 + 1 + 1 + 4);
        const fixed = getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['con'] });
        expect(fixed.max).toBe(8);
    });
    it('the usual option + free background still needs two', () => {
        expect(getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['int', 'wis', 'free'] }).max).toBe(9);
        expect(getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['int', 'free'] }).max).toBe(9);
    });
    it('data sanity: some real backgrounds have a single boost', () => {
        expect(backgrounds.some(b => b.abilityBoosts.length > 0 && !b.abilityBoosts.includes('free'))).toBe(true);
    });
});

describe('E2: Alternate Ancestry Boosts', () => {
    it('replaces the boosts and flaws with two free boosts', () => {
        expect(getEffectiveAncestryBoosts({ abilityBoosts: ['str', 'wis', 'free'], abilityFlaws: ['cha'] }, true)).toEqual({ boosts: ['free', 'free'], flaws: [] });
        expect(getEffectiveAncestryBoosts({ abilityBoosts: ['str', 'wis', 'free'], abilityFlaws: ['cha'] }, false))
            .toEqual({ boosts: ['str', 'wis', 'free'], flaws: ['cha'] });
    });
    it('is redundant for an ancestry that already gives two free boosts and no flaw', () => {
        expect(isAlternateBoostsRedundant({ abilityBoosts: ['free', 'free'], abilityFlaws: [] })).toBe(true);
        expect(isAlternateBoostsRedundant({ abilityBoosts: ['str', 'wis', 'free'], abilityFlaws: ['cha'] })).toBe(false);
    });
    it('Jotunborn with the rule: no Str/Wis fixed boosts and no Cha flaw, the two picks apply', () => {
        const c = make({ alternateAncestryBoosts: true, abilityBoosts: { ancestry: ['dex', 'con'], background: [], class: 'str', free: [], levelUp: {} } });
        const s = recalculateAbilityScores(c).abilityScores;
        expect(s).toEqual({ str: 12, dex: 12, con: 12, int: 10, wis: 10, cha: 10 });
    });
    it('without the rule the same character keeps the ancestry boosts and flaw', () => {
        const c = make({ abilityBoosts: { ancestry: ['str', 'wis', 'dex'], background: [], class: 'str', free: [], levelUp: {} } });
        const s = recalculateAbilityScores(c).abilityScores;
        expect(s).toEqual({ str: 14, dex: 12, con: 10, int: 10, wis: 12, cha: 8 });
    });
    it('a saved fixed+free list does not boost beyond the two free slots', () => {
        const c = make({ alternateAncestryBoosts: true, abilityBoosts: { ancestry: ['str', 'wis', 'dex'], background: [], class: 'str', free: [], levelUp: {} } });
        const s = recalculateAbilityScores(c).abilityScores;
        // only the first two picks (str, wis) count, plus the class boost on str: the third entry (dex) is stale
        expect(s).toEqual({ str: 14, dex: 10, con: 10, int: 10, wis: 12, cha: 10 });
    });
    it('badge counts two free ancestry slots', () => {
        const boosts = { ancestry: ['dex', 'con'], background: ['int', 'wis'], class: 'str', free: ['a', 'b', 'c', 'd'], levelUp: {} } as unknown as Character['abilityBoosts'];
        const r = getLevelOneBoostProgress({ abilityBoosts: boosts, alternateAncestryBoosts: true }, { abilityBoosts: ['str', 'wis', 'free'] }, { abilityBoosts: ['int', 'wis', 'free'] });
        expect(r).toEqual({ current: 9, max: 9 });
    });
});

describe('E3: Voluntary flaws', () => {
    it('-2 on the chosen attribute', () => {
        const c = make({ ancestryId: HUMAN, voluntaryFlaws: ['int', 'dex'] });
        const s = recalculateAbilityScores(c).abilityScores;
        expect(s.int).toBe(8);
        expect(s.dex).toBe(8);
    });
    it('one flaw per attribute, none on an attribute with an ancestry flaw', () => {
        expect(sanitizeVoluntaryFlaws(['int', 'int', 'cha', 'wis'], ['cha'])).toEqual(['int', 'wis']);
        const c = make({ voluntaryFlaws: ['cha', 'cha', 'int'] }); // Jotunborn already has the Cha flaw
        const s = recalculateAbilityScores(c).abilityScores;
        expect(s.cha).toBe(8);
        expect(s.int).toBe(8);
    });
    it('with Alternate Ancestry Boosts the ancestry flaw is gone, so Cha can be a voluntary flaw', () => {
        const c = make({ alternateAncestryBoosts: true, voluntaryFlaws: ['cha'] });
        expect(recalculateAbilityScores(c).abilityScores.cha).toBe(8);
    });
    it('a flaw before a boost keeps the +2 rule (8 -> 10)', () => {
        const c = make({ ancestryId: HUMAN, voluntaryFlaws: ['str'] }); // class boost on str
        expect(recalculateAbilityScores(c).abilityScores.str).toBe(10);
    });
    it('migrateCharacter keeps valid values and drops garbage', () => {
        const m = migrateCharacter({ ...make(), voluntaryFlaws: ['int', 'int', 'xyz'], alternateAncestryBoosts: 'yes' } as never);
        expect(m.voluntaryFlaws).toEqual(['int']);
        expect(m.alternateAncestryBoosts).toBeUndefined();
        const ok = migrateCharacter({ ...make(), alternateAncestryBoosts: true } as never);
        expect(ok.alternateAncestryBoosts).toBe(true);
    });
});

describe('Psychic: key attribute follows the subconscious mind', () => {
    const psychic = () => make({ classId: classId('Psychic'), abilityBoosts: { ancestry: [], background: [], class: '' as never, free: [], levelUp: {} } });
    it('maps minds to Int / Cha', () => {
        expect(getPsychicSuggestedClassBoost({ classId: classId('Psychic'), psychicSubconsciousMind: 'gathered-lore' })).toBe('int');
        expect(getPsychicSuggestedClassBoost({ classId: classId('Psychic'), psychicSubconsciousMind: 'emotional-acceptance' })).toBe('cha');
        expect(getPsychicSuggestedClassBoost({ classId: classId('Psychic'), psychicSubconsciousMind: 'precise-discipline' })).toBe('int');
        expect(getPsychicSuggestedClassBoost({ classId: classId('Psychic'), psychicSubconsciousMind: 'wandering-reverie' })).toBe('cha');
    });
    it('choosing a mind sets the class boost; another class is untouched', () => {
        expect(withPsychicMindBoost(psychic(), 'emotional-acceptance').class).toBe('cha');
        expect(withPsychicMindBoost(psychic(), 'gathered-lore').class).toBe('int');
        const fighter = make();
        expect(withPsychicMindBoost(fighter, 'gathered-lore')).toBe(fighter.abilityBoosts);
        expect(getPsychicSuggestedClassBoost({ classId: classId('Fighter'), psychicSubconsciousMind: 'gathered-lore' })).toBeUndefined();
    });
    it('changing the mind moves the boost to the new key attribute', () => {
        const first = { ...psychic(), abilityBoosts: withPsychicMindBoost(psychic(), 'gathered-lore') } as Character;
        expect(first.abilityBoosts.class).toBe('int');
        expect(withPsychicMindBoost(first, 'wandering-reverie').class).toBe('cha');
    });
});
