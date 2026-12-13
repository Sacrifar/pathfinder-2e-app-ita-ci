/**
 * QA n275: nel testo italiano di Fascinazione Macabra i quattro rimandi restavano «Blood / Bone / Flesh / Spirit».
 * I nomi sono quelli delle scelte nel resto dell'app (necromancerData.ts).
 */
import { describe, expect, it } from 'vitest';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { NECROMANCER_FEATURE_DESCRIPTIONS_IT } from '../data/classFeatureDescriptionsIt/necromancer';
import { GRIM_FASCINATIONS } from '../data/necromancerData';
import { featTranslations } from '../data/translations';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';

describe('Necromante: nomi italiani delle fascinazioni macabre', () => {
    it('il testo di Fascinazione Macabra elenca le quattro scelte in italiano', () => {
        const text = blocksToPlainText(parseDescriptionBlocks(NECROMANCER_FEATURE_DESCRIPTIONS_IT['Grim Fascination'], 'it'));
        for (const name of ['Sangue', 'Ossa', 'Carne', 'Spirito']) expect(text).toContain(name);
        expect(text).not.toMatch(/\b(Blood|Bone|Flesh|Spirit)\b/);
    });

    it('ogni fascinazione ha lo stesso nome nel registro dei privilegi e nelle scelte', () => {
        expect(GRIM_FASCINATIONS).toHaveLength(4);
        for (const fascination of GRIM_FASCINATIONS) {
            expect(getClassFeatureNameIt(fascination.name), fascination.name).toBe(fascination.nameIt);
        }
    });

    // Revisione #653: translations.ts diceva «Osso» e «Fascino Macabro»
    it.each(['Grim Fascination', 'Blood', 'Bone', 'Flesh', 'Spirit'])('%s: stesso nome anche in featTranslations', (name) => {
        expect(featTranslations[name].nameIt).toBe(getClassFeatureNameIt(name));
    });
});
