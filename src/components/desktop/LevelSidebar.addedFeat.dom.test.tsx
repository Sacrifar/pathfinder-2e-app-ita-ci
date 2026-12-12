// @vitest-environment happy-dom
/** QA n254: a feat added from «Browse feats» with the slot taken has its own plan row, its choices indented under it. */
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ancestries, classes } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyFeatSelection } from '../../utils/featSelection';
import { buildLevelSections } from './levelSections';
import { LevelSidebar } from './LevelSidebar';
import { en } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const feat = (name: string) => getFeats().find(f => f.name === name)!;
afterEach(() => localStorage.clear());

describe('LevelSidebar, added feat', () => {
    it('draws the row «Added Feat» followed by its indented choices', () => {
        localStorage.setItem('pf2e-language', 'en');
        let ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 2, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            classId: classes.find(c => c.name === 'Fighter')!.id,
            feats: [{ featId: feat('Sudden Charge').id, level: 2, source: 'class', slotType: 'class' }],
        });
        ch = applyFeatSelection(ch, { feat: feat('Rogue Dedication'), source: 'class', slotType: undefined, level: 2 }, Number.MAX_SAFE_INTEGER)!;
        const sections = buildLevelSections({
            character: ch, language: 'en', t: key => (en as Record<string, string>)[key] || key, getName: e => e.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedBackground: undefined, selectedClass: classes.find(c => c.id === ch.classId),
            onOpenSelection: () => {}, openChoiceModal: () => {},
        });
        const container = document.createElement('div');
        const root = createRoot(container);
        act(() => root.render(<LanguageProvider><LevelSidebar sections={sections.filter(s => s.level === 2)} currentLevel={2} /></LanguageProvider>));
        const labels = Array.from(container.querySelectorAll('.choice-label'), el => el.textContent);
        const at = labels.indexOf('Added Feat');
        expect(at).toBeGreaterThanOrEqual(0);
        expect(labels[at + 1]).toMatch(/^Rogue Dedication —/);
        act(() => root.unmount());
    });
});
