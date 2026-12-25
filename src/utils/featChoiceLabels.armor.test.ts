import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { localizeFoundryOptionLabel } from './featChoiceLabels';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

const DEFENSE = 'PF2E.Actor.Character.Proficiency.Defense';

// B537: nella scelta di Competenza nelle Armature la UI IT mostrava «Medium Short» (la chiave Foundry spezzata)
describe('B537: etichette delle categorie di armatura nelle scelte (Competenza nelle Armature)', () => {
    it('localizeFoundryOptionLabel: IT tradotto, EN leggibile', () => {
        const t = (k: string) => k;
        const getName = (e: { name: string }) => e.name;
        expect(localizeFoundryOptionLabel(`${DEFENSE}.LightShort`, 'it', t, getName)).toBe('Armature leggere');
        expect(localizeFoundryOptionLabel(`${DEFENSE}.MediumShort`, 'it', t, getName)).toBe('Armature medie');
        expect(localizeFoundryOptionLabel(`${DEFENSE}.HeavyShort`, 'it', t, getName)).toBe('Armature pesanti');
        expect(localizeFoundryOptionLabel(`${DEFENSE}.MediumShort`, 'en', t, getName)).toBe('Medium armor');
    });

    it('slot del talento Competenza nelle Armature: nessuna opzione in inglese in IT, value invariati', () => {
        const character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1,
            feats: [{ featId: 'armor-proficiency', level: 1, source: 'general' as const, slotType: 'general' as const, choices: [] }],
        } as never;
        // Il predicato Foundry offre solo la categoria successiva: per un PG senza armature addestrate, la leggera
        const itSlot = getFeatPlanChoices(character, labels('it')).find(s => s.id === 'feat-0-armorProficiency');
        expect(itSlot).toBeDefined();
        expect(itSlot!.options).toEqual([{ value: 'light', label: 'Armature leggere' }]);
        const enSlot = getFeatPlanChoices(character, labels('en')).find(s => s.id === 'feat-0-armorProficiency')!;
        expect(enSlot.options).toEqual([{ value: 'light', label: 'Light armor' }]);
    });
});
