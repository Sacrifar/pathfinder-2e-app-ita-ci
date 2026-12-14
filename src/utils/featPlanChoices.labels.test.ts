import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

const archetypes = [
    ['gunslinger-dedication', 'way', 'drifter', 'Way of the Drifter', 'Via del Vagabondo'],
    ['psychic-dedication', 'consciousMind', 'the-distant-grasp', 'The Distant Grasp', "L'Afferrare a Distanza"],
    ['swashbuckler-dedication', 'swashbucklersStyle', 'battledancer', 'Battledancer', 'Ballerino di Battaglia'],
    ['thaumaturge-dedication', 'implement', 'amulet', 'Amulet', 'Amuleto'],
    ['werecreature-dedication', 'werecreatureDedication', 'werebat', 'Werebat', 'Pipistrello Mannaro'],
] as const;

describe('archetype plan choice labels', () => {
    describe.each(['slug', 'rawId'] as const)('feat stored by %s', idKind => {
        it.each(archetypes)('%s switches option and saved-choice labels without changing the character', (slug, flag, value, english, translated) => {
            const feat = getFeatById(slug)!;
            const character = {
                ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
                feats: [{ featId: idKind === 'slug' ? slug : feat.rawId!, level: 2, source: 'class' as const,
                    choiceMap: { [`${slug}_${flag}_0`]: value }, choices: [value] }],
            };
            const before = structuredClone(character);
            for (const [language, expected] of [['en', english], ['it', translated]] as const) {
                const slot = getFeatPlanChoices(character, labels(language)).find(s => s.id === `feat-0-${flag}`)!;
                expect(slot.value).toBe(value);
                expect(slot.options.find(o => o.value === slot.value)?.label).toBe(expected);
                expect(slot.options.every(o => o.label !== 'Label' && !o.label.startsWith('PF2E.'))).toBe(true);
            }
            expect(character).toEqual(before);
        });
    });

    it('names all nine werecreature types in both languages, preserving option IDs, each list in its language order', () => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
            feats: [{ featId: 'werecreature-dedication', level: 2, source: 'class' as const }],
        };
        const expected = [
            ['werebat', 'Werebat', 'Pipistrello Mannaro'],
            ['werebear', 'Werebear', 'Orso Mannaro'],
            ['wereboar', 'Wereboar', 'Cinghiale Mannaro'],
            ['werecrocodile', 'Werecrocodile', 'Coccodrillo Mannaro'],
            ['weremoose', 'Weremoose', 'Alce Mannaro'],
            ['wererat', 'Wererat', 'Ratto Mannaro'],
            ['wereshark', 'Wereshark', 'Squalo Mannaro'],
            ['weretiger', 'Weretiger', 'Tigre Mannara'],
            ['werewolf', 'Werewolf', 'Lupo Mannaro'],
        ];
        for (const language of ['en', 'it'] as const) {
            const slot = getFeatPlanChoices(character, labels(language)).find(s => s.id === 'feat-0-werecreatureDedication')!;
            const rows = expected.map(([id, english, translated]) => [id, language === 'it' ? translated : english]);
            expect(slot.options.map(o => [o.value, o.label])).toEqual(rows.sort((a, b) => a[1].localeCompare(b[1], language)));
            expect(slot.options.every(o => !!o.description && !o.description.startsWith('PF2E.'))).toBe(true);
        }
    });
});
