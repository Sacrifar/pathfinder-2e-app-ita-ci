/**
 * Etichette delle sotto-scelte delle migliorie dell'Automa (Lesser / Greater Augmentation, Locomozione Arcana):
 * il select del Piano non mostra più le chiavi Foundry umanizzate in inglese ("Magical Resistance All") in italiano.
 * L'inglese resta invariato.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const taken = (name: string, level: number, choices: string[]): CharacterFeat => {
    const f = byName(name);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' as CharacterFeat['slotType'], choices };
};
const build = (level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(c => c.name === 'Fighter')!.id,
        ancestryId: ancestries.find(a => a.name === 'Automaton')!.id,
        level,
        feats,
    } as Character);

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'it' ? italian : en) as Record<string, string>)[k] ?? k;
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language, t: dict(language), getName: e => (language === 'it' && e.nameIt) || e.name,
});
const MAGICAL = taken('Magical Resistance', 5, ['cold']);

/** Opzioni (valore -> etichetta) della sotto-scelta della miglioria, cioè dell'ultimo slot del talento al livello dato. */
const subChoiceOptions = (ch: Character, level: number, language: 'en' | 'it', slotIndex: number) => {
    const parent = `feat-${ch.feats.findIndex(f => f.level === level)}`;
    const slot = getFeatPlanChoices(ch, labels(language)).filter(s => s.parentId === parent)[slotIndex];
    return Object.fromEntries(slot.options.map(o => [o.value, o.label]));
};

describe('etichette delle sotto-scelte delle migliorie dell\'Automa', () => {
    // Lesser Augmentation: ChoiceSet 0 = miglioria, 1 = Automaton Lore, 2 = Magical Resistance (la 1 è nascosta)
    const lesser = build(10, [MAGICAL, taken('Lesser Augmentation', 9, ['magical-resistance', '', 'increase'])]);

    it('IT: Resistenza Magica (tutte / aumento) senza "Magical Resistance" né "Increase"', () => {
        const options = subChoiceOptions(lesser, 9, 'it', 1);
        expect(options).toEqual({ all: 'Tutte le resistenze', increase: 'Resistenza aumentata' });
        for (const label of Object.values(options)) expect(label).not.toMatch(/Magical Resistance|Increase|All/);
    });

    it('EN invariato: chiave Foundry umanizzata', () => {
        expect(subChoiceOptions(lesser, 9, 'en', 1)).toEqual({ all: 'Magical Resistance All', increase: 'Magical Resistance Increase' });
    });

    it('Greater Augmentation su Locomozione Arcana: Scalata / Nuoto / Velocità aumentata in IT, invariato in EN', () => {
        // Greater: ChoiceSet 0 = lista maggiore, 1 = lista minore, 2 = Automaton Lore, 3 = Magical Resistance, 4 = Locomozione Arcana
        const greater = build(17, [
            taken('Arcane Locomotion', 13, ['climb']),
            taken('Greater Augmentation', 17, ['arcane-locomotion', '', '', '', 'increase']),
        ]);
        const it = subChoiceOptions(greater, 17, 'it', 1);
        expect(Object.values(it)).toEqual(expect.arrayContaining(['Nuoto', 'Velocità aumentata']));
        for (const label of Object.values(it)) expect(label).not.toMatch(/Arcane Locomotion|Increase|Speed/);
        expect(Object.values(subChoiceOptions(greater, 17, 'en', 1))).toEqual(expect.arrayContaining(['Arcane Locomotion Swim Speed', 'Arcane Locomotion Increase Speed']));
    });

    it('Locomozione Arcana stessa: tipi di velocità tradotti in IT, EN invariato', () => {
        const ch = build(13, [taken('Arcane Locomotion', 13, [])]);
        const slotOptions = (language: 'en' | 'it') => getFeatPlanChoices(ch, labels(language)).find(s => s.options.some(o => o.value === 'swim'))!.options.map(o => o.label);
        expect(slotOptions('it')).toEqual(['Scalata', 'Nuoto']);
        expect(slotOptions('en')).toEqual(['Climb', 'Swim']);
    });
});
