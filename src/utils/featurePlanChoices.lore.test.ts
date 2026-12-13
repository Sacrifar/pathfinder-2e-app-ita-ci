import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { classes, ancestries, backgrounds } from '../data';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';

const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const labelsEn = { ...labelsIt, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const guard = () => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, backgroundId: backgrounds.find(b => b.name === 'Guard')!.id,
});

describe('piano livelli: le opzioni di Lore del background sono localizzate (S16)', () => {
    it('Guardia in italiano: «Conoscenza (Legge)» / «Conoscenza (Guerra)», valore salvato inglese', () => {
        const slot = getFeaturePlanChoices(guard(), labelsIt).find(s => s.id === 'background-lore')!;
        expect(slot).toBeTruthy();
        const byValue = Object.fromEntries(slot.options.map(o => [o.value, o.label]));
        expect(byValue['Legal Lore']).toBe('Conoscenza (Legge)');
        expect(byValue['Warfare Lore']).toBe('Conoscenza (Guerra)');
    });

    it('Guardia con scelta salvata: lo slot mostra la stessa etichetta della scheda', () => {
        const ch = { ...guard(), backgroundLoreChoice: 'Warfare Lore' };
        const slot = getFeaturePlanChoices(ch, labelsIt).find(s => s.id === 'background-lore')!;
        expect(slot.value).toBe('Warfare Lore');
        expect(slot.options.find(o => o.value === slot.value)?.label).toBe('Conoscenza (Guerra)');
    });

    it('Guardia in inglese: restano «Legal Lore» / «Warfare Lore»', () => {
        const slot = getFeaturePlanChoices(guard(), labelsEn).find(s => s.id === 'background-lore')!;
        expect(slot.options.map(o => o.label).sort()).toEqual(['Legal Lore', 'Warfare Lore']);
    });
});
