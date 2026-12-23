/**
 * Dedizioni e Archetipo Gratuito spento: i talenti d'archetipo INATTIVI (slot 'archetype' a mano, e figli concessi solo da loro)
 * non contano per il vincolo dei due talenti, per il tracking `archetypeDedications` e per i destini mitici (stessa regola dei
 * talenti sopra il livello). Nulla viene cancellato: riaccendendo la variante tutto torna come prima.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import {
    canSelectFeatWithDedicationConstraint, findIrregularDedications, recalculateDedicationTracking, reconcileDedicationTracking,
    getMythicDestinies, findExtraMythicDestinies, isMythicDestinyDedication, getArchetypeNameFromDedication,
} from './archetypeDedication';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return f;
};
const entry = (name: string, level: number, slotType: CharacterFeat['slotType']): CharacterFeat =>
    ({ featId: feat(name).id, level, source: 'class', slotType });
const hero = (feats: CharacterFeat[], freeArchetype: boolean): Character => ({
    ...createEmptyCharacter(), level: 10,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
// Dedizione A (Wizard) + un suo talento nello slot archetipo, poi la Dedizione B (Rogue) in uno slot di classe
const BUILD: CharacterFeat[] = [
    entry('Wizard Dedication', 2, 'archetype'),
    entry('Basic Wizard Spellcasting', 4, 'archetype'),
    entry('Rogue Dedication', 6, 'class'),
];

describe('vincolo dei due talenti (findIrregularDedications / canSelectFeatWithDedicationConstraint)', () => {
    it('Archetipo Gratuito spento: A non conta, la Dedizione B non e\' irregolare per colpa sua', () => {
        expect(findIrregularDedications(hero(BUILD, false))).toEqual([]);
        const prepared = reconcileDedicationTracking(hero(BUILD.slice(0, 2), false));
        expect(prepared.archetypeDedications?.wizard).toBeUndefined();
        expect(canSelectFeatWithDedicationConstraint(prepared, feat('Rogue Dedication'), 6)).toEqual({ allowed: true, irregular: false });
    });

    it('Archetipo Gratuito acceso: vincolo come prima (A ha solo 1 talento oltre la Dedizione)', () => {
        const irr = findIrregularDedications(hero(BUILD, true));
        expect(irr.map(d => d.featName)).toEqual(['Rogue Dedication']);
        expect(irr[0].constraints).toEqual([expect.objectContaining({ archetypeName: 'wizard', remainingFeatsNeeded: 1 })]);
        const prepared = reconcileDedicationTracking(hero(BUILD.slice(0, 2), true));
        expect(prepared.archetypeDedications?.wizard).toEqual({ dedicationLevel: 2, featsCount: 2 });
        const res = canSelectFeatWithDedicationConstraint(prepared, feat('Rogue Dedication'), 6);
        expect(res.irregular).toBe(true);
    });

    it('la Dedizione A in uno slot di classe conta anche con la variante spenta', () => {
        const classSlot = [entry('Wizard Dedication', 2, 'class'), entry('Basic Wizard Spellcasting', 4, 'class'), BUILD[2]];
        expect(findIrregularDedications(hero(classSlot, false)).map(d => d.featName)).toEqual(['Rogue Dedication']);
    });
});

describe('Dedizione CONCESSA (Eldritch Trickster) con Archetipo Gratuito spento: resta attiva', () => {
    // ensureEldritchTricksterDedication mette Wizard Dedication in slot 'archetype' con grantedBy 'eldritch-trickster' (nessun talento
    // ha quell'id: il concedente non e' una voce dei talenti, quindi la copia concessa non usa uno slot Archetipo Gratuito)
    const trickster = (freeArchetype: boolean, extra: CharacterFeat[]): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 8,
        classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard',
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        feats: extra,
    } as Character);

    it('la copia concessa a L1 resta tra i talenti attivi e conta nel tracking: wizard { 1, 2 } con Basic Wizard Spellcasting in slot di classe', () => {
        const c = trickster(false, [entry('Basic Wizard Spellcasting', 2, 'class')]);
        const granted = c.feats.find(f => f.grantedBy === 'eldritch-trickster');
        expect(granted?.slotType).toBe('archetype');
        expect(c.archetypeDedications?.wizard).toEqual({ dedicationLevel: 1, featsCount: 2 });
        // identico con la variante accesa
        expect(trickster(true, [entry('Basic Wizard Spellcasting', 2, 'class')]).archetypeDedications?.wizard).toEqual({ dedicationLevel: 1, featsCount: 2 });
    });

    it('una Dedizione successiva in slot di classe resta soggetta al vincolo (Wizard ha ancora bisogno di 1 talento)', () => {
        const c = trickster(false, [entry('Basic Wizard Spellcasting', 2, 'class'), entry('Rogue Dedication', 4, 'class')]);
        const irr = findIrregularDedications(c);
        expect(irr.map(d => d.featName)).toEqual(['Rogue Dedication']);
        expect(irr[0].constraints).toEqual([expect.objectContaining({ archetypeName: 'wizard', remainingFeatsNeeded: 1 })]);
        expect(canSelectFeatWithDedicationConstraint(c, feat('Bard Dedication'), 4).irregular).toBe(true);
    });
});

describe('tracking archetypeDedications (recalculateDedicationTracking)', () => {
    it('spento: solo le Dedizioni attive (B); acceso: A e B', () => {
        expect(recalculateDedicationTracking(hero(BUILD, false)).archetypeDedications).toEqual({ rogue: { dedicationLevel: 6, featsCount: 1 } });
        expect(recalculateDedicationTracking(hero(BUILD, true)).archetypeDedications)
            .toEqual({ wizard: { dedicationLevel: 2, featsCount: 2 }, rogue: { dedicationLevel: 6, featsCount: 1 } });
    });

    it('nessuna voce cancellata: `feats` resta intero e riaccendendo la variante il tracking torna', () => {
        const off = reconcileDedicationTracking(hero(BUILD, false));
        expect(off.feats).toHaveLength(3);
        const back = reconcileDedicationTracking({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        expect(back.archetypeDedications?.wizard).toEqual({ dedicationLevel: 2, featsCount: 2 });
    });
});

describe('destini mitici (getMythicDestinies / findExtraMythicDestinies)', () => {
    const [d1, d2] = getFeats().filter(f => isMythicDestinyDedication(f));
    it('esistono due Dedizioni di destino mitico nei dati', () => {
        expect(d1 && d2).toBeTruthy();
    });

    it('spento: un destino preso a mano nello slot archetipo non conta; acceso: conta', () => {
        const slot = (f: typeof d1, level: number): CharacterFeat => ({ featId: f.id, level, source: 'class', slotType: 'archetype' });
        const one = [slot(d1, 12)];
        expect(getMythicDestinies(hero(one, false))).toEqual([]);
        expect(getMythicDestinies(hero(one, true))).toEqual([getArchetypeNameFromDedication(d1.name)]);
    });

    it('spento: il secondo destino (inattivo) non fa scattare l\'avviso «un solo destino mitico»', () => {
        const feats: CharacterFeat[] = [
            { featId: d1.id, level: 10, source: 'class', slotType: 'class' },
            { featId: d2.id, level: 12, source: 'class', slotType: 'archetype' },
        ];
        expect(findExtraMythicDestinies(hero(feats, false))).toEqual([]);
        expect(findExtraMythicDestinies(hero(feats, true))).toHaveLength(2);
    });
});
