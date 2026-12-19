import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getSpells } from '../data/pf2e-loader';
import {
    getAllInnateSpellsForCharacter, getInnateSpellsFromSource, INNATE_TRADITION_KEY, isPickOnTradition, registerInnateSpellSource, withInnateTradition,
} from '../data/innateSpellSources';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { isPlanChoiceRequired } from './planChoiceRequired';
import type { PlanChoiceLabels } from './planChoiceTypes';

const MINOR_MAGIC = 'FrlhErsjR6fEn6kX'; // minor-magic (rogue)

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };

const acidSplash = getSpells().find(s => s.name === 'Acid Splash')!;

/** Rogue level 2 with Minor Magic: tradition and first cantrip saved */
const rogue = (tradition: string): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
    feats: [{
        featId: MINOR_MAGIC, level: 2, source: 'class' as const,
        choiceMap: { [INNATE_TRADITION_KEY]: tradition, cantrip1: acidSplash.id },
    }],
});

const cantripSlot = (character: Character) => getFeatPlanChoices(character, labels).find(s => s.id.endsWith('-cantrip1'))!;
const grantedIds = (character: Character) => getAllInnateSpellsForCharacter(character).map(s => s.spellId);

describe('Minor Magic: cantrip saved on another tradition (D5)', () => {
    it('the fixture spell is arcane and not divine', () => {
        expect(acidSplash.traditions).toContain('arcane');
        expect(acidSplash.traditions).not.toContain('divine');
    });

    it('(a) arcane + Acid Splash is valid; switching to divine makes the sub-choice missing and grants nothing', () => {
        const arcane = rogue('arcane');
        expect(cantripSlot(arcane).value).toBe(acidSplash.id);
        expect(isPlanChoiceRequired(cantripSlot(arcane), 2)).toBe(false);
        expect(grantedIds(arcane)).toContain(acidSplash.id);

        const divine = rogue('divine');
        const slot = cantripSlot(divine);
        expect(slot.value).toBe('');
        expect(slot.staleLabel).toBe('Acid Splash');
        expect(slot.options.some(o => o.value === acidSplash.id)).toBe(false);
        expect(isPlanChoiceRequired(slot, 2)).toBe(true);
        expect(grantedIds(divine)).not.toContain(acidSplash.id);
    });

    it('(b) going back to arcane makes Acid Splash valid and granted again', () => {
        const back = rogue('arcane');
        expect(cantripSlot(back).value).toBe(acidSplash.id);
        expect(cantripSlot(back).staleLabel).toBeUndefined();
        expect(grantedIds(back)).toContain(acidSplash.id);
    });

    it('(c) choiceMap keeps the saved spell: the plan and the recalculation never write it away', () => {
        const divine = rogue('divine');
        cantripSlot(divine);
        const recalculated = recalculateCharacter(divine);
        expect(recalculated.feats[0].choiceMap?.cantrip1).toBe(acidSplash.id);
        expect(recalculated.feats[0].choiceMap?.[INNATE_TRADITION_KEY]).toBe('divine');
        const innateIds = (c: Character) => (c.spellcasting?.innateSpells || []).map(s => s.spellId);
        expect(innateIds(recalculated)).not.toContain(acidSplash.id);
        const back = recalculateCharacter({ ...recalculated, feats: [{ ...recalculated.feats[0], choiceMap: { ...recalculated.feats[0].choiceMap, [INNATE_TRADITION_KEY]: 'arcane' } }] });
        expect(innateIds(back)).toContain(acidSplash.id);
    });

    it('(b) the same character switched arcane → divine → arcane in the stored choices: invalid, then valid and granted again', () => {
        const withTradition = (character: Character, tradition: string): Character =>
            ({ ...character, feats: [{ ...character.feats[0], choiceMap: { ...character.feats[0].choiceMap, [INNATE_TRADITION_KEY]: tradition } }] });
        const arcane = rogue('arcane');
        const divine = withTradition(arcane, 'divine');
        const arcaneAgain = withTradition(divine, 'arcane');
        expect(grantedIds(divine)).not.toContain(acidSplash.id);
        expect(cantripSlot(divine).staleLabel).toBe('Acid Splash');
        expect(cantripSlot(arcaneAgain).value).toBe(acidSplash.id);
        expect(grantedIds(arcaneAgain)).toContain(acidSplash.id);
        expect(arcaneAgain.feats[0].choiceMap?.cantrip1).toBe(acidSplash.id);
    });

    it('two cantrips, only one off the tradition: the valid one is granted, only the other is missing', () => {
        const divineCantrip = getSpells().find(s => s.rank === 0 && s.rarity === 'common' && s.traditions.includes('divine') && !s.traditions.includes('arcane'))!;
        const character = rogue('divine');
        character.feats[0].choiceMap = { ...character.feats[0].choiceMap, cantrip2: divineCantrip.id };
        const slots = getFeatPlanChoices(character, labels);
        const slot = (key: string) => slots.find(s => s.id.endsWith(`-${key}`))!;
        expect(slot('cantrip1').value).toBe('');
        expect(isPlanChoiceRequired(slot('cantrip1'), 2)).toBe(true);
        expect(slot('cantrip2').value).toBe(divineCantrip.id);
        expect(isPlanChoiceRequired(slot('cantrip2'), 2)).toBe(false);
        expect(grantedIds(character)).toEqual([divineCantrip.id]);
    });

    it('a stored tradition outside the options falls back to the first option, in the plan and in the recalculation', () => {
        const character = rogue('not-a-tradition'); // options[0] = arcane
        expect(cantripSlot(character).value).toBe(acidSplash.id);
        expect(grantedIds(character)).toContain(acidSplash.id);
    });

    it('Otherworldly Acumen (single pick, kept in choices[0]): off the chosen tradition it is missing and not granted', () => {
        const feat = getFeats().find(f => f.name === 'Otherworldly Acumen')!;
        const rank2 = getSpells().find(s => s.rank === 2 && s.rarity === 'common' && s.traditions.includes('arcane') && !s.traditions.includes('divine'))!;
        const withTradition = (tradition: string): Character => ({
            ...createEmptyCharacter(), level: 5,
            feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'ancestry' as const, choices: [rank2.id], choiceMap: { [INNATE_TRADITION_KEY]: tradition } }],
        });
        const slotOf = (character: Character) => getFeatPlanChoices(character, labels).find(s => s.parentId === 'feat-0' && !s.id.endsWith('-tradition'))!;
        expect(slotOf(withTradition('arcane')).value).toBe(rank2.id);
        expect(grantedIds(withTradition('arcane'))).toContain(rank2.id);
        const divine = withTradition('divine');
        expect(slotOf(divine).value).toBe('');
        expect(slotOf(divine).staleLabel).toBe(rank2.name);
        expect(grantedIds(divine)).not.toContain(rank2.id);
        expect(divine.feats[0].choices).toEqual([rank2.id]);
    });

    it('fixed grants of a source are never filtered by the tradition', () => {
        const id = 'test-fixed-grants-source';
        const source = { id, type: 'feat' as const, name: 'X', spells: [{ spellId: acidSplash.id, frequency: 'at-will' as const, tradition: 'arcane' as const }],
            traditionChoice: ['divine' as const], spellsFollowTradition: true };
        expect(isPickOnTradition(source, 'divine', acidSplash.id)).toBe(false);
        // getInnateSpellsFromSource applies the filter to picks only: the fixed list is out of its reach
        registerInnateSpellSource(source);
        try {
            expect(getInnateSpellsFromSource(id, 'feat', undefined, { choiceMap: { [INNATE_TRADITION_KEY]: 'divine' } }).map(s => s.spellId)).toEqual([acidSplash.id]);
        } finally {
            (globalThis as { __innateSpellRegistry?: Map<string, unknown> }).__innateSpellRegistry?.delete(id);
        }
    });

    it('changing the tradition keeps every pick (nothing is deleted)', () => {
        const picks = { cantrip1: acidSplash.id, cantrip2: 'abc', [INNATE_TRADITION_KEY]: 'arcane' };
        expect(withInnateTradition(picks, 'divine')).toEqual({ ...picks, [INNATE_TRADITION_KEY]: 'divine' });
    });

    it('the stale note exists in both languages with the {name} placeholder', () => {
        expect(en['featChoice.staleSpell']).toContain('{name}');
        expect(italian['featChoice.staleSpell']).toContain('{name}');
    });
});
