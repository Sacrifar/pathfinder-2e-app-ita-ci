import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { isPlanChoiceRequired } from './planChoiceRequired';
import { getAnimalChoice } from './barbarianAnimalInstinct';

/** QA-insieme F-15: l'animale dell'Istinto Animale si sceglie dove si sceglie l'istinto (il piano), mai con un animale di partenza. */
const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const cls = (name: string) => classes.find(c => c.name === name)!.id;
const instinct = (name: string) => {
    const option = getSpecializationsForClass(cls('Barbarian')).flatMap(s => s.options).find(o => o.name === name);
    if (!option) throw new Error(`istinto ${name} assente`);
    return option.id;
};
const barbarian = (name: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: cls('Barbarian'), classSpecializationId: instinct(name), ...extra,
});
const fighterWithBarbarianSecond = (name: string): Character => {
    const c = createEmptyCharacter();
    return {
        ...c, level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        classId: cls('Fighter'), secondaryClassId: cls('Barbarian'), secondaryClassSpecializationId: instinct(name),
        variantRules: { ...c.variantRules, dualClass: true },
    };
};
const slotOf = (c: Character) => getFeaturePlanChoices(c, labelsIt).find(s => s.id === 'barbarian-animal');

describe('F-15: scelta dell\'animale nel piano', () => {
    it('Istinto Animale: compare sotto l\'istinto, vuota e «da scegliere», senza animale di partenza', () => {
        const slot = slotOf(barbarian('Animal Instinct'))!;
        expect(slot).toBeTruthy();
        expect(slot.parentId).toBe('classSpecialization');
        expect(slot.value).toBe('');
        expect(isPlanChoiceRequired(slot, 1)).toBe(true);
        expect(slot.options.length).toBeGreaterThanOrEqual(20);
        expect(slot.options.find(o => o.value === 'bear')?.label).toBe('Orso');
        expect(getAnimalChoice(barbarian('Animal Instinct'))).toBeUndefined();
    });

    it('scegliere l\'animale lo salva dove lo legge la Furia', () => {
        const c = barbarian('Animal Instinct');
        const next = slotOf(c)!.select(c, 'bear');
        expect(getAnimalChoice(next)).toBe('bear');
        expect(slotOf(next)!.value).toBe('bear');
    });

    it('altri istinti: nessuna scelta dell\'animale', () => {
        expect(slotOf(barbarian('Fury Instinct'))).toBeUndefined();
    });

    it('Classe Doppia, Barbaro seconda classe con Istinto Animale: la scelta sta sotto la seconda specializzazione', () => {
        const slot = slotOf(fighterWithBarbarianSecond('Animal Instinct'))!;
        expect(slot).toBeTruthy();
        expect(slot.parentId).toBe('secondaryClassSpecialization');
        expect(slotOf(fighterWithBarbarianSecond('Fury Instinct'))).toBeUndefined();
    });

    it('Guerriero senza Barbaro: nessuna scelta dell\'animale', () => {
        expect(slotOf({ ...createEmptyCharacter(), level: 1, classId: cls('Fighter') })).toBeUndefined();
    });
});
