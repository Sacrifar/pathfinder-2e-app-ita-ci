import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { COMPANION_FEAT_IDS } from '../../utils/animalCompanion';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import { summaryPromptLabel } from '../../utils/planChoiceSummaryLabel';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
// The real `t` returns the key itself for a missing string, so a missing translation shows up as a raw key in the markup.
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);

describe('summaryPromptLabel', () => {
    it('replaces the generic prompt with the slot label, keeps a trailing number', () => {
        expect(summaryPromptLabel({ prompt: 'Choice', label: 'Companion type' }, 'Choice')).toBe('Companion type');
        expect(summaryPromptLabel({ prompt: 'Choice 2', label: 'Ikons' }, 'Choice')).toBe('Ikons 2');
    });

    it('keeps a specific prompt as it is', () => {
        expect(summaryPromptLabel({ prompt: 'Tradition', label: 'Whatever feat' }, 'Choice')).toBe('Tradition');
        expect(summaryPromptLabel({ prompt: 'Choice of path', label: 'Feat' }, 'Choice')).toBe('Choice of path');
    });

    it('falls back to the prompt when the slot has no label', () => {
        expect(summaryPromptLabel({ prompt: 'Choice', label: '' }, 'Choice')).toBe('Choice');
    });
});

describe('PlanChoiceSummary with two generic-prompt slots', () => {
    const ranger = (): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 10,
        feats: [
            { featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class' as const },
            { featId: COMPANION_FEAT_IDS.ranger.incredible, level: 10, source: 'class' as const },
        ],
    });

    for (const language of ['en', 'it'] as const) {
        it(`companion type and advancement rows have different labels (${language})`, () => {
            ui.language = language;
            const markup = render(<PlanChoiceSummary character={ranger()} ids={['companion-ranger-']} />);
            // exactly one ": " after the label, taken from the <strong> as a whole: a doubled colon ("::") would fail the match below
            const labels = [...markup.matchAll(/<strong>([^<]*?): <\/strong>/g)].map(m => m[1]);
            expect(labels).toHaveLength(2);
            expect(new Set(labels).size).toBe(2);
            for (const label of labels) expect(label).not.toMatch(/[:.]\s*$/);
            // the generic prompt is replaced by the slot label, shown without its trailing punctuation (CR10)
            const dict = language === 'it' ? italian : en;
            const bare = (key: string) => dict[key].replace(/[:.]\s*$/, '');
            expect(labels).toContain(bare('companion.chooseType'));
            expect(labels).toContain(bare('companion.chooseAdvancement'));
            expect(markup).not.toMatch(/companion\.choose\w+/);
        });
    }

    it('a slot with a specific prompt keeps its prompt', () => {
        ui.language = 'en';
        const c: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            feats: [{ featId: 'assurance', level: 2, source: 'skill' as const, choices: ['Athletics'] }],
        };
        const markup = render(<PlanChoiceSummary character={c} featSlugs={['assurance']} />);
        expect(markup).toContain('Athletics');
        expect(markup).not.toContain('<strong>Choice: </strong>');
    });
});
