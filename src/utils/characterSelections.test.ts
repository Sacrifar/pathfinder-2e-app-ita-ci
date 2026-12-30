import { describe, it, expect } from 'vitest';
import { ancestries, backgrounds } from '../data';
import type { Character } from '../types';
import { findBackgroundClassSkillOverlap, applyAncestrySelection, applyBackgroundSelection } from './characterSelections';

describe('findBackgroundClassSkillOverlap', () => {
    it('returns the first background skill the class also trains', () => {
        expect(findBackgroundClassSkillOverlap(['Stealth', 'Athletics'], ['athletics'], undefined))
            .toEqual({ skill: 'Athletics', bonusMatches: false });
    });

    it('reports when the bonus skill already matches the overlap', () => {
        expect(findBackgroundClassSkillOverlap(['Athletics'], ['Athletics'], 'athletics'))
            .toEqual({ skill: 'Athletics', bonusMatches: true });
    });

    it('returns null without overlap or without class skills', () => {
        expect(findBackgroundClassSkillOverlap(['Stealth'], ['Athletics'], undefined)).toBeNull();
        expect(findBackgroundClassSkillOverlap(['Stealth'], [], undefined)).toBeNull();
        expect(findBackgroundClassSkillOverlap(undefined, ['Athletics'], undefined)).toBeNull();
    });
});

describe('selezione stirpe/background e regole opzionali dei punteggi', () => {
    const base = (extra: Partial<Character> = {}): Character => ({
        id: 't', name: 't', ancestryId: '', backgroundId: '', classId: '', level: 1,
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        abilityBoosts: { ancestry: [], background: [], class: '' as never, free: [], levelUp: {} },
        variantRules: { gradualAbilityBoosts: false },
        equipment: [], feats: [], ...extra,
    } as unknown as Character);

    it('un background con un solo attributo applica subito il boost', () => {
        const single = backgrounds.find(b => b.abilityBoosts.filter(x => x !== 'free').length === 1 && !b.abilityBoosts.includes('free'));
        expect(single).toBeDefined();
        const updated = applyBackgroundSelection(base(), single!.id, undefined, undefined)!;
        const forced = single!.abilityBoosts[0];
        expect(updated.abilityBoosts.background[0]).toBe(forced);
        expect(updated.abilityScores[forced as 'con']).toBe(12);
    });

    it('un background con due attributi da scegliere non applica nulla finché non scegli', () => {
        const choice = backgrounds.find(b => b.abilityBoosts.filter(x => x !== 'free').length >= 2);
        const updated = applyBackgroundSelection(base(), choice!.id, undefined, undefined)!;
        expect(updated.abilityBoosts.background).toEqual([]);
    });

    it('cambiando stirpe il difetto volontario sul nuovo difetto di stirpe viene tolto', () => {
        const elf = ancestries.find(a => a.name === 'Elf')!;
        const jot = ancestries.find(a => a.name === 'Jotunborn')!;
        expect(elf.abilityFlaws).toContain('con');
        const c = base({ ancestryId: jot.id, voluntaryFlaws: ['con', 'int'] });
        const updated = applyAncestrySelection(c, elf.id);
        expect(updated.voluntaryFlaws).toEqual(['int']);
        const only = applyAncestrySelection(base({ ancestryId: jot.id, voluntaryFlaws: ['con'] }), elf.id);
        expect(only.voluntaryFlaws).toBeUndefined();
    });
});
