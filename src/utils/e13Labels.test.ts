import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getClassArchetypeDedications } from './classArchetypeDedication';
import { getSpecializationsForClass } from '../data/classSpecializations';

beforeAll(async () => { await loadContentTranslations(); });

describe('E13 F: nota "Concessa dalla tua scelta di X" con il nome italiano di ogni class archetype', () => {
    it('ognuno dei class archetype ha un nome italiano diverso da quello inglese', () => {
        const all = getClassArchetypeDedications();
        expect(all.length).toBeGreaterThanOrEqual(13);
        for (const e of all) {
            const itName = getClassFeatureNameIt(e.featureName);
            expect(itName, e.featureName).toBeTruthy();
            expect(itName, e.featureName).not.toBe(e.featureName);
        }
    });
    it('quando la scelta compare in un selettore di specializzazione il nome coincide con quello del selettore', () => {
        for (const e of getClassArchetypeDedications()) {
            const spec = getSpecializationsForClass(e.classId).flatMap(t => t.options).find(o => o.name.toLowerCase() === e.featureName.toLowerCase());
            if (spec?.nameIt) expect(getClassFeatureNameIt(e.featureName), e.featureName).toBe(spec.nameIt);
        }
    });
});
