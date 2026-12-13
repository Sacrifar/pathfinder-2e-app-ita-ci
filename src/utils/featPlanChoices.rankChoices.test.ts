import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

const dedications = [
    'dandy-dedication', 'captain-dedication', 'linguist-dedication',
    'kitharodian-actor-dedication', 'red-mantis-assassin-dedication',
];

const buildCharacter = (slug: string, choices?: unknown[]) => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
    feats: [{ featId: slug, level: 2, source: 'class' as const, ...(choices ? { choices: choices as string[] } : {}) }],
});

describe('Dedications with numeric or uuid ChoiceSet options', () => {
    it.each(dedications)('%s: parsed option values are always strings', slug => {
        for (const choice of parseFeatChoices(getFeatById(slug)!)) {
            for (const option of choice.options ?? []) expect(typeof option.value).toBe('string');
        }
    });

    describe.each(dedications)('%s', slug => {
        it.each(['en', 'it'] as const)('does not throw and labels every option (%s)', language => {
            const slots = getFeatPlanChoices(buildCharacter(slug), labels(language));
            for (const slot of slots) {
                for (const option of slot.options) {
                    expect(typeof option.value).toBe('string');
                    expect(option.value).not.toBe('');
                    expect(option.label).toBeTruthy();
                    expect(option.label.startsWith('PF2E.')).toBe(false);
                    expect(option.label.startsWith('Compendium.')).toBe(false);
                }
            }
        });

        it('survives saved values that are numbers or undefined (old/corrupt data)', () => {
            const character = buildCharacter(slug, [2, undefined, 1, null]);
            expect(() => getFeatPlanChoices(character, labels('it'))).not.toThrow();
        });
    });

    it('Captain Dedication offers Diplomacy and Intimidation, and the two feats by name', () => {
        const slots = getFeatPlanChoices(buildCharacter('captain-dedication'), labels('en'));
        const skill = slots.find(s => s.id.endsWith('-skill'))!;
        expect(skill.options.map(o => o.value)).toEqual(['diplomacy', 'intimidation']);
        expect(skill.options.map(o => o.label)).toEqual(['Diplomacy', 'Intimidation']);
        const feat = slots.find(s => s.id.endsWith('-feat'))!;
        expect(feat.options.map(o => o.label)).toEqual(['Group Coercion', 'Group Impression']);
    });

    it('Linguist Dedication labels the rank option with the skill and the proficiency reached', () => {
        const slot = getFeatPlanChoices(buildCharacter('linguist-dedication'), labels('it')).find(s => s.id.endsWith('-rank'))!;
        expect(slot.options.length).toBeGreaterThan(0);
        expect(slot.options[0].label).toBe(`Società: ${italian['proficiency.trained']}`);
    });

    it('Red Mantis Assassin Dedication labels its Stealth option as Stealth, not Diplomacy', () => {
        const feat = getFeatById('red-mantis-assassin-dedication')!;
        const rank = parseFeatChoices(feat).find(c => c.flag === 'rank')!;
        const slot = getFeatPlanChoices({ ...buildCharacter('red-mantis-assassin-dedication'), feats: [
            { featId: 'red-mantis-assassin-dedication', level: 2, source: 'class' as const, choices: ['2'], choiceMap: { rank: '2' } },
        ] }, labels('en')).find(s => s.id.endsWith('-rank'))!;
        expect(rank.options?.map(o => o.value)).toEqual(['1', '2']);
        expect(slot.options.find(o => o.value === '2')?.label).toBe('Stealth: Expert');
    });
});
