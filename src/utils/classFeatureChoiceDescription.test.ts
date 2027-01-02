import { describe, expect, it } from 'vitest';
import { ancestries, backgrounds, classes } from '../data';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { buildLevelSections } from '../components/desktop/levelSections';
import { CLASS_FEATURE_SPECIALIZATION_TYPE, getChosenSpecializationDescription } from './classFeatureChoiceDescription';

const human = ancestries.find(a => a.name === 'Human')!.id;
const cls = (name: string) => classes.find(c => c.name === name)!;
const strip = (s?: string) => (s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function featureRow(ch: Character, className: string, featureName: string, language: 'en' | 'it') {
    const sections = buildLevelSections({
        character: ch, t: (key: string) => key, language, getName: (entity: { name: string }) => entity.name,
        choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
        backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
        selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: cls(className),
        onOpenSelection: () => {}, openChoiceModal: () => {},
    });
    return sections.flatMap(s => s.choices).find(c => c.type === 'classFeature' && c.id.startsWith(`classFeature-${featureName}-`));
}

const characterWith = (className: string, specId: string) =>
    recalculateCharacter({ ...createEmptyCharacter(), level: 20, ancestryId: human, classId: cls(className).id, classSpecializationId: specId });

describe('plan description of a class feature that holds a specialization choice', () => {
    it('Esoterica Methodology explains Esoterica, not the generic list of methodologies (EN)', () => {
        const row = featureRow(characterWith('Investigator', 'method_esoterica'), 'Investigator', 'Methodology', 'en');
        expect(row?.description).toContain('Occultism or Religion');
        expect(row?.description).toContain('Quick Identification');
        expect(row?.description).not.toContain('The methodologies are as follows');
    });

    it('Esoterica Methodology is described in Italian', () => {
        const row = featureRow(characterWith('Investigator', 'method_esoterica'), 'Investigator', 'Methodology', 'it');
        expect(row?.description).toContain('Occultismo o Religione');
        expect(row?.description).toContain('Identificazione Rapida');
    });

    it('every other methodology shows its own text', () => {
        for (const opt of CLASS_SPECIALIZATIONS_BY_NAME.Investigator[0].options) {
            const row = featureRow(characterWith('Investigator', opt.id), 'Investigator', 'Methodology', 'en');
            expect(row?.description, opt.id).toBe(opt.description);
        }
    });

    it('keeps the feature text while nothing is chosen', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id });
        expect(getChosenSpecializationDescription(ch, 'Investigator', 'Methodology', 'en')).toBeUndefined();
        expect(featureRow(ch, 'Investigator', 'Methodology', 'en')?.description).toContain('The methodologies are as follows');
    });

    it('is undefined for a feature that is not a specialization container', () => {
        expect(getChosenSpecializationDescription({ classSpecializationId: 'method_esoterica' }, 'Investigator', 'On the Case', 'en')).toBeUndefined();
        expect(getChosenSpecializationDescription({ classSpecializationId: 'method_esoterica' }, 'Fighter', 'Methodology', 'en')).toBeUndefined();
    });

    // Scan: every option of every container feature of every class must reach the plan row, in EN and IT
    describe.each(Object.entries(CLASS_FEATURE_SPECIALIZATION_TYPE))('%s', (className, features) => {
        it.each(Object.entries(features))('%s: the chosen option text replaces the generic one', (featureName, typeId) => {
            const type = CLASS_SPECIALIZATIONS_BY_NAME[className].find(t => t.id === typeId);
            expect(type, `${className} has no specialization type ${typeId}`).toBeDefined();
            expect(cls(className).features.some(f => f.name === featureName), `${className} has no class feature ${featureName}`).toBe(true);
            for (const opt of type!.options) {
                if (!opt.description) continue;
                const ch = characterWith(className, opt.id);
                const en = featureRow(ch, className, featureName, 'en');
                expect(en, `${opt.id} EN row`).toBeDefined();
                expect(strip(en!.description), `${opt.id} EN`).toBe(strip(opt.description));
                const it = featureRow(ch, className, featureName, 'it');
                expect(strip(it!.description), `${opt.id} IT`).toBe(strip(opt.descriptionIt || opt.description));
            }
        });
    });
});
