import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { summaryPromptLabel } from './planChoiceSummaryLabel';

describe('summaryPromptLabel: heading without trailing punctuation (the summary adds ": ")', () => {
    for (const [language, dictionary] of [['en', en], ['it', italian]] as const) {
        for (const key of ['companion.chooseType', 'companion.chooseAdvancement']) {
            it(`${key} (${language}) gives a title with no ":" or "." at the end, and no "::" or ".:" once the row adds ": "`, () => {
                const prompt = dictionary[key];
                // as built in featurePlanChoices.ts: the sentence is the slot label, the prompt is the generic "Choice"
                const title = summaryPromptLabel({ prompt: dictionary['builder.choice'], label: prompt }, dictionary['builder.choice']);
                expect(title).not.toMatch(/[:.\s]$/);
                expect(title.length).toBeGreaterThan(5);
                expect(`${title}: `).not.toMatch(/::|\.:/);
                // the sentence itself is kept (only the closing punctuation goes)
                expect(prompt.startsWith(title)).toBe(true);
            });
        }
    }

    it('the generic prompt still gives the slot label, numbered or not', () => {
        expect(summaryPromptLabel({ prompt: 'Choice', label: 'Ikons' }, 'Choice')).toBe('Ikons');
        expect(summaryPromptLabel({ prompt: 'Choice 2', label: 'Ikons' }, 'Choice')).toBe('Ikons 2');
        expect(summaryPromptLabel({ prompt: 'Choice 2', label: 'Pick one:' }, 'Choice')).toBe('Pick one 2');
    });

    it('a specific prompt without punctuation is unchanged; with no label the prompt is cleaned too', () => {
        expect(summaryPromptLabel({ prompt: 'Tradition', label: 'Feat' }, 'Choice')).toBe('Tradition');
        expect(summaryPromptLabel({ prompt: 'Pick one:', label: '' }, 'Choice')).toBe('Pick one');
    });
});
