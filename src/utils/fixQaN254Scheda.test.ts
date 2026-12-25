import { beforeAll, describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { summaryPromptLabel } from './planChoiceSummaryLabel';
import { localizeTrait } from './traitLabel';
import type { PlanChoiceLabels } from './planChoiceTypes';

const tIt = (k: string) => (itDict as Record<string, string>)[k] || k;
const labels: PlanChoiceLabels = { language: 'it', t: tIt, getName: e => e.nameIt || e.name };
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const withFeat = (cls: string, name: string, choices?: string[]) => ({
    ...createEmptyCharacter(), level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === cls)!.id,
    feats: [{ featId: feat(name).rawId!, level: 8, source: 'class' as const, slotType: 'class' as const, choices }],
});

describe('QA n254, scheda', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('the Thaumaturge Dedication summary names the implement choice', () => {
        const slot = getFeatPlanChoices(withFeat('Fighter', 'Thaumaturge Dedication'), labels)[0];
        expect(summaryPromptLabel(slot, tIt('builder.choice'))).toBe('Implemento');
    });

    it.each([['blessed-shield'], ['nonsense-value']])('Second Blessing never shows the raw slug %s', value => {
        const ch = withFeat('Champion', 'Second Blessing', [value]);
        const shown = getFeatChoiceDisplayLabels(ch, labels).get(0)![0];
        expect(shown).not.toContain('-');
        expect(shown).not.toMatch(/Blessed|Nonsense/);
        if (value === 'nonsense-value') expect(shown).toBe('scelta non riconosciuta');
        else expect(shown).toBe('Scudo Benedetto');
    });

    it('the mindshift trait is translated', () => {
        expect(localizeTrait('mindshift', 'it', tIt)).toBe('Mutamento Mentale');
        expect((en as Record<string, string>)['traits.mindshift']).toBe('Mindshift');
    });
});
