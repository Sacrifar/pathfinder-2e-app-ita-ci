import { describe, it, expect } from 'vitest';
import { getAllArcaneSchools, getArcaneSchoolDescription } from './wizardArcaneSchool';
import { getAllArcaneTheses, getArcaneThesisDescription } from './wizardArcaneThesis';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';
import type { PlanChoiceLabels } from './planChoiceTypes';

// Italian names and descriptions of the Wizard arcane schools (21) and theses (5): shown in the plan
// choice modal when the UI language is Italian. Every option must carry nameIt and descriptionIt.
describe('wizard arcane schools and theses: Italian text', () => {
    it('has 21 schools, each with an Italian name and description different from the English text', () => {
        const schools = getAllArcaneSchools();
        expect(schools.length).toBe(21);
        for (const school of schools) {
            expect(school.nameIt, school.name).toBeTruthy();
            expect(school.nameIt, school.name).not.toBe(school.name);
            expect(school.descriptionIt, school.name).toBeTruthy();
            expect(school.descriptionIt, school.name).not.toBe(school.description);
        }
    });

    it('gives the seven previously untranslated schools an Italian name', () => {
        const byName = Object.fromEntries(getAllArcaneSchools().map(s => [s.name, s.nameIt]));
        expect(byName['School of Breathtaking Influence']).toBe("Scuola dell'Influenza Mozzafiato");
        expect(byName['School of Corentyn Armada']).toBe("Scuola dell'Armata di Corentyn");
        expect(byName['School of Keen Inquiry']).toBe("Scuola dell'Indagine Acuta");
        expect(byName['School of Nexian Spaces']).toBe('Scuola degli Spazi Nexiani');
        expect(byName['School of Quantic Control']).toBe('Scuola del Controllo Quantico');
        expect(byName['School of Shadow Veils']).toBe("Scuola dei Veli d'Ombra");
        expect(byName['School of Thassilonian Rune Magic']).toBe('Scuola della Magia Runica Thassiloniana');
    });

    it('keeps the already translated school names unchanged', () => {
        const byName = Object.fromEntries(getAllArcaneSchools().map(s => [s.name, s.nameIt]));
        expect(byName['School of Battle Magic']).toBe('Scuola della Magia Bellica');
        expect(byName['School of Civic Wizardry']).toBe('Scuola della Magia Civile');
        expect(byName['Elemental School']).toBe('Scuola Elementale');
    });

    it('has 5 theses, each with an Italian name and description different from the English text', () => {
        const theses = getAllArcaneTheses();
        expect(theses.length).toBe(5);
        for (const thesis of theses) {
            expect(thesis.nameIt, thesis.name).not.toBe(thesis.name);
            expect(thesis.descriptionIt, thesis.name).toBeTruthy();
            expect(thesis.descriptionIt, thesis.name).not.toBe(thesis.description);
        }
    });

    it('description getters return the Italian text only for language it', () => {
        const school = getAllArcaneSchools()[0];
        expect(getArcaneSchoolDescription(school.id)).toBe(school.description);
        expect(getArcaneSchoolDescription(school.id, 'it')).toBe(school.descriptionIt);
        const thesis = getAllArcaneTheses()[0];
        expect(getArcaneThesisDescription(thesis.id)).toBe(thesis.description);
        expect(getArcaneThesisDescription(thesis.id, 'it')).toBe(thesis.descriptionIt);
    });

    it('plan choice shows the Italian descriptions in Italian and the English ones in English', () => {
        const character = {
            classId: getClassIdByName('Wizard') ?? '',
            level: 1,
            feats: [],
            abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
            skills: [],
        } as unknown as Character;
        const labelsFor = (language: 'en' | 'it'): PlanChoiceLabels => ({
            t: (key: string) => key,
            getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name),
            language,
        });
        const choices = (language: 'en' | 'it') => getFeaturePlanChoices(character, labelsFor(language));
        const wizardChoices = (language: 'en' | 'it') => ['wizard-school', 'wizard-thesis'].map(id => choices(language).find(c => c.id === id));
        const it = wizardChoices('it');
        const en = wizardChoices('en');
        for (let i = 0; i < 2; i++) {
            const itOptions = it[i]!.options;
            const enOptions = en[i]!.options;
            expect(itOptions.length).toBe(enOptions.length);
            itOptions.forEach((opt, idx) => {
                expect(opt.description, opt.value).toBeTruthy();
                expect(opt.description, opt.value).not.toBe(enOptions[idx].description);
            });
        }
    });
});

describe('plan choices of the background: Italian description', () => {
    it('background-lore (Scout) shows the Italian background description in Italian and the English one in English', async () => {
        const { backgrounds } = await import('../data');
        const scout = backgrounds.find(b => b.name === 'Scout');
        expect(scout?.descriptionIt).toBeTruthy();
        expect(scout?.descriptionIt).not.toBe(scout?.description);
        const character = {
            classId: getClassIdByName('Fighter') ?? '',
            level: 1,
            feats: [],
            skills: [],
            backgroundId: scout!.id,
            abilityScores: { str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        } as unknown as Character;
        const labelsFor = (language: 'en' | 'it'): PlanChoiceLabels => ({
            t: (key: string) => key,
            getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name),
            language,
        });
        const lore = (language: 'en' | 'it') => getFeaturePlanChoices(character, labelsFor(language)).find(c => c.id === 'background-lore');
        expect(lore('it')?.description).toBe(scout!.descriptionIt);
        expect(lore('en')?.description).toBe(scout!.description);
    });
});
