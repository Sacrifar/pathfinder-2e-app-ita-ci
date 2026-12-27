import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { applyFeatSelection } from './featSelection';
import { isFeatAvailableForCharacter } from './featAvailability';
import { checkPrerequisites } from './prereqValidator';
import { getActiveDedicationConstraint, canSelectFeatWithDedicationConstraint, recalculateDedicationTracking } from './archetypeDedication';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const base = (level: number) => ({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level }) as Character;

const CASES: Array<{ entry: string; other: string; archetype: string }> = [
    { entry: 'First Frost', other: 'Snow Step', archetype: 'gelid shard' },
    { entry: 'Spectral Dagger', other: 'Lethal Edge', archetype: 'splinter of finality' },
    { entry: 'Ursine Avenger Form', other: 'Bear Hug', archetype: 'ursine avenger hood' },
];

describe('Item archetypes: selectable from the feat picker', () => {
    it.each(CASES)('$entry is available without a Dedication, $other only after it', ({ entry, other, archetype }) => {
        const ch = base(10);
        expect(isFeatAvailableForCharacter(ch, feat(entry), 2)).toEqual({ available: true });
        expect(isFeatAvailableForCharacter(ch, feat(other), 6)).toEqual({ available: false, reason: 'missing-dedication' });

        const withEntry = applyFeatSelection(ch, { feat: feat(entry), source: 'class', slotType: 'class', level: 2 }, 0)!;
        expect(withEntry.archetypeDedications?.[archetype]).toBeDefined();
        expect(isFeatAvailableForCharacter(withEntry, feat(other), 6).available).toBe(true);
        // taken entry feat is not offered again as available
        expect(isFeatAvailableForCharacter(withEntry, feat(entry), 2).reason).toBe('taken');
    });

    it.each(CASES)('$entry does not start the two-feat Dedication restriction', ({ entry, other }) => {
        const withEntry = applyFeatSelection(base(10), { feat: feat(entry), source: 'class', slotType: 'class', level: 2 }, 0)!;
        expect(getActiveDedicationConstraint(withEntry)).toBeNull();
        expect(canSelectFeatWithDedicationConstraint(withEntry, feat('Alchemist Dedication'), 4).allowed).toBe(true);
        expect(canSelectFeatWithDedicationConstraint(withEntry, feat(other), 6).allowed).toBe(true);
    });

    it('an item archetype entry feat is allowed while a Dedication is still unfinished', () => {
        const withDed = applyFeatSelection(base(10), { feat: feat('Alchemist Dedication'), source: 'class', slotType: 'class', level: 2 }, 0)!;
        expect(getActiveDedicationConstraint(withDed)).not.toBeNull();
        expect(canSelectFeatWithDedicationConstraint(withDed, feat('First Frost'), 4).allowed).toBe(true);
    });

    it('recalculateDedicationTracking rebuilds the item archetype entry from the feats', () => {
        const ch = { ...base(10), feats: [
            { featId: feat('First Frost').id, level: 2, source: 'class', slotType: 'class' },
            { featId: feat('Snow Step').id, level: 6, source: 'class', slotType: 'class' },
        ] } as unknown as Character;
        expect(recalculateDedicationTracking(ch).archetypeDedications?.['gelid shard']).toEqual({ dedicationLevel: 2, featsCount: 2 });
    });
});

describe('Item archetypes: situational prerequisites only warn', () => {
    it('Spectral Dagger ("you have a hand free and aren\'t already wielding a spectral dagger") is selectable with a warning', () => {
        const res = checkPrerequisites(feat('Spectral Dagger'), base(10));
        expect(res.met).toBe(true);
        expect(res.warnings?.length).toBeGreaterThan(0);
    });
});
