import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getAncestryFreePicks } from './ancestryBoosts';
import { recalculateAbilityScores } from './recalcAbilitiesSkills';
import { getLevelOneBoostProgress } from './levelOneBoosts';

const JOTUNBORN = 'gayvFCiQcGNCA7aM'; // boosts: str, wis, free; flaw cha
const FIGHTER = '8zn3cD6GSmoo1LW4';
const BG = 'FKHut73XDUGTnKkP';
const HUMAN = 'IiG7DgeLWYrSNXuX'; // 2 free boosts, no flaw

const make = (ancestryId: string, ancestry: string[], extra: Partial<Character> = {}): Character => ({
    id: 't', name: 't', ancestryId, backgroundId: BG, classId: FIGHTER, level: 1,
    abilityBoosts: { ancestry, background: ['con', 'str'], class: 'str', free: ['str', 'con', 'wis', 'dex'], levelUp: {} },
    equipment: [], feats: [], ...extra,
} as unknown as Character);

describe('getAncestryFreePicks', () => {
    it('keeps free picks of a free-only list', () => {
        expect(getAncestryFreePicks(['dex'], ['str', 'wis', 'free'])).toEqual(['dex']);
    });
    it('drops the fixed boosts from a fixed+free list', () => {
        expect(getAncestryFreePicks(['str', 'wis', 'dex'], ['str', 'wis', 'free'])).toEqual(['dex']);
        expect(getAncestryFreePicks(['str', 'wis'], ['str', 'wis', 'free'])).toEqual([]);
    });
    it('keeps all picks of an ancestry with only free boosts (Human)', () => {
        expect(getAncestryFreePicks(['con', 'int'], ['free', 'free'])).toEqual(['con', 'int']);
    });
    it('ignores blanks and stale picks beyond the free slots', () => {
        expect(getAncestryFreePicks(['', 'con', 'int'], ['str', 'wis', 'free'])).toEqual(['con']);
    });
    it('handles missing lists', () => {
        expect(getAncestryFreePicks(undefined, ['free'])).toEqual([]);
    });
});

describe('recalculateAbilityScores: ancestry boosts', () => {
    it('data sanity: Jotunborn has fixed str+wis and a free boost', () => {
        const a = ancestries.find(x => x.id === JOTUNBORN)!;
        expect(a.abilityBoosts).toEqual(['str', 'wis', 'free']);
        expect(a.abilityFlaws).toEqual(['cha']);
    });

    const expected = { str: 18, dex: 14, con: 14, int: 10, wis: 14, cha: 8 };

    it('Jotunborn Fighter saved by the modal (fixed + free) does not double the fixed boosts', () => {
        expect(recalculateAbilityScores(make(JOTUNBORN, ['str', 'wis', 'dex'])).abilityScores).toEqual(expected);
    });
    it('Jotunborn Fighter saved with free picks only gives the same scores', () => {
        expect(recalculateAbilityScores(make(JOTUNBORN, ['dex'])).abilityScores).toEqual(expected);
    });
    it('Jotunborn with no free pick yet', () => {
        const s = recalculateAbilityScores(make(JOTUNBORN, ['str', 'wis'])).abilityScores;
        expect(s.dex).toBe(12);
        expect(s.str).toBe(18);
    });
    it('Human (free boosts only) applies both picks', () => {
        const c = make(HUMAN, ['con', 'int'], { abilityBoosts: { ancestry: ['con', 'int'], background: [], class: 'str', free: [], levelUp: {} } } as Partial<Character>);
        const s = recalculateAbilityScores(c).abilityScores;
        expect(s.con).toBe(12);
        expect(s.int).toBe(12);
        expect(s.str).toBe(12);
    });
});

describe('getLevelOneBoostProgress with ancestry fixed boosts', () => {
    const anc = { abilityBoosts: ['str', 'wis', 'free'] };
    const bg = { abilityBoosts: ['con', 'str', 'free'] };
    it('counts the same for both saved formats', () => {
        const a = getLevelOneBoostProgress(make(JOTUNBORN, ['str', 'wis', 'dex']), anc, bg);
        const b = getLevelOneBoostProgress(make(JOTUNBORN, ['dex']), anc, bg);
        expect(a).toEqual(b);
        expect(a).toEqual({ current: 10, max: 10 });
    });
});
