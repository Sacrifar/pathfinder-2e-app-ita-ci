import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { backgrounds } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { loreDisplayName } from '../components/desktop/levelSections';
import { backgroundHasFreeLoreChoice } from './ancestryBackgroundEffects';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { checkPrerequisites } from './prereqValidator';
import { getFeatById } from '../data';
import { localizeUnmetPrerequisites } from './spellText';

// "One Terrain Lore": Pathbuilder's own placeholder name for the free terrain Lore of the Scout background (Horatio export).
// In the app the same Lore is reached through the Scout background plan prompt (closed terrain list; a saved name outside it is kept), not through a dedicated screen.
beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});
const scout = (): Character => {
    const bg = backgrounds.find(b => b.name === 'Scout')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, backgroundId: bg.id } as Character);
};

describe('Scout background: terrain Lore reachable from the plan', () => {
    it('Scout names its Lore freely and the plan offers a closed terrain list on the background', () => {
        const bg = backgrounds.find(b => b.name === 'Scout')!;
        expect(backgroundHasFreeLoreChoice(bg.description, bg.loreOptions)).toBe(true);
        const slot = getFeaturePlanChoices(scout(), labels('it')).find(s => s.id === 'background-lore');
        expect(slot, 'background-lore slot').toBeDefined();
        expect(slot!.text).toBe(false);
    });

    it('typing "One Terrain" trains the Lore and shows it in Italian as "Conoscenza (Un Terreno)"', () => {
        const slot = getFeaturePlanChoices(scout(), labels('it')).find(s => s.id === 'background-lore')!;
        const ch = recalculateCharacter(slot.select(scout(), 'One Terrain'));
        expect(ch.backgroundLoreChoice).toBe('One Terrain');
        expect(ch.skills.find(s => s.name === 'One Terrain Lore')?.proficiency).toBe('trained');
        expect(loreDisplayName('One Terrain', 'it')).toBe('Conoscenza (Un Terreno)');
        expect(loreDisplayName('One Terrain', 'en')).toBe('One Terrain Lore');
    });

    it('the Scout terrain Lore satisfies "trained in Lore about a specific terrain" (Efficient Explorer)', () => {
        const feat = getFeatById('efficient-explorer')!;
        const slot = getFeaturePlanChoices(scout(), labels('en')).find(s => s.id === 'background-lore')!;
        const ch = { ...recalculateCharacter(slot.select(scout(), 'Plains')), level: 4 };
        expect(ch.skills.find(s => s.name === 'Plains Lore')?.proficiency).toBe('trained');
        expect(checkPrerequisites(feat, ch).met).toBe(true);
        const missing = checkPrerequisites(feat, scout());
        expect(missing.met).toBe(false);
        // the unmet text shown on the feat card is the original prerequisite, localized exactly as before (no Italian entry: kept as is)
        expect(localizeUnmetPrerequisites(missing.unmet, 'it')).toBe(localizeUnmetPrerequisites(['trained in Lore about a specific terrain'], 'it'));
        expect(localizeUnmetPrerequisites(missing.unmet, 'en')).toBe('trained in Lore about a specific terrain');
    });
});
