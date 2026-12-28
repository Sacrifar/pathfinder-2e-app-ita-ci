// @vitest-environment happy-dom
/**
 * Dedizione dello Stregone su abilità già scelte al 1° livello: la sostituzione sta sotto il talento, e le scelte del 1° restano scelte.
 * Guerriero con Intimidazione e Occultismo (le due della stirpe Aberrante) che al 2° prende la Dedizione.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { loadContentTranslations } from '../../data/i18n';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getSkillPicksOverLimit, getSkillTrainingPicks } from '../../utils/skillTrainingSlots';
import { getSecondClassTrainedSkills } from '../../utils/secondClassSkills';
import { SkillTrainingModal } from './SkillTrainingModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const PICKS = ['Intimidation', 'Occultism'];
const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const sheet = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2, manualSkillTraining: PICKS,
    feats: [{ featId: 'sorcerer-dedication', level: 2, slotType: 'class', source: 'class', choices: ['aberrant'] }],
} as unknown as Character);

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

// Dual Class: the second class's free skills are computed on a view that keeps the feats, the Dedication among them
const dual = (): Character => recalculateCharacter({
    ...sheet(), variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Rogue')!,
});

describe('Dedizione dello Stregone e posti del 1° livello', () => {
    it('Doppia Classe: le abilità della Dedizione non sono gratuite della seconda classe', async () => {
        const c = dual();
        expect(getSecondClassTrainedSkills(c).map(s => s.toLowerCase())).not.toContain('intimidation');
        expect(getSecondClassTrainedSkills(c).map(s => s.toLowerCase())).not.toContain('occultism');
        expect(getSkillTrainingPicks(c)).toEqual(PICKS);
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        let applied: string[] | undefined;
        await act(async () => { root.render(<LanguageProvider><SkillTrainingModal character={c} onClose={() => undefined} onApply={(_, manual) => { applied = manual; }} /></LanguageProvider>); });
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.click(); });
        expect(applied).toEqual(PICKS);
    });

    it('le due abilità scelte al 1° restano tra le scelte, nel piano e nel conteggio', () => {
        const c = sheet();
        expect(getSkillTrainingPicks(c)).toEqual(PICKS);
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        const rows = getFeaturePlanChoices(c, labels).filter(r => r.id.startsWith('class-training-'));
        expect(rows.slice(0, 2).map(r => r.value)).toEqual(PICKS);
        // changing one of them keeps the other
        const changed = rows[1].select(c, rows[1].options.find(o => o.value === 'Society')!.value);
        expect(changed.manualSkillTraining).toEqual(['Intimidation', 'Society']);
    });

    it('la finestra le mostra scelte e Applica non le toglie', async () => {
        let applied: string[] | undefined;
        await act(async () => { root.render(<LanguageProvider><SkillTrainingModal character={sheet()} onClose={() => undefined} onApply={(_, manual) => { applied = manual; }} /></LanguageProvider>); });
        expect(container.querySelectorAll('.skill-option.selected')).toHaveLength(2);
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.click(); });
        expect(applied).toEqual(PICKS);
    });
});
