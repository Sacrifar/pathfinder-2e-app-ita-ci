import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { FeatsPanel } from './FeatsPanel';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import { getFeatChoiceDisplayLabels } from '../../utils/featChoiceDisplay';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const character = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
    feats: [
        { featId: 'assurance', level: 2, source: 'skill' as const, choices: ['Athletics'] },
        { featId: 'double-slice', level: 2, source: 'class' as const },
    ],
});

describe('FeatsPanel stored choices (warm plan path)', () => {
    it('first render shows the same choice labels the synchronous plan gives', () => {
        const c = character();
        const labels = { t: (key: string) => key, language: 'en' as const, getName: (e: { name: string }) => e.name };
        const expected = getFeatChoiceDisplayLabels(c, labels as never, getFeatPlanChoices(c, labels as never));
        const text = expected.get(0)?.join(', ');
        expect(text).toBeTruthy();
        const markup = renderToStaticMarkup(<LanguageProvider><FeatsPanel character={c} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);
        expect(markup).toContain(`(${text})`);
    });

    it('renders feats without choices without computing a plan', () => {
        const c: Character = { ...character(), feats: [{ featId: 'double-slice', level: 2, source: 'class' as const }] };
        expect(renderToStaticMarkup(<LanguageProvider><FeatsPanel character={c} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>)).not.toContain('feat-choices');
    });

    it('PlanChoiceSummary lists the plan slots of the requested feat', () => {
        const c = character();
        const markup = renderToStaticMarkup(<LanguageProvider><PlanChoiceSummary character={c} featSlugs={['assurance']} /></LanguageProvider>);
        expect(markup).toContain('plan-choice-summary');
        expect(markup).toContain('Athletics');
    });
});
