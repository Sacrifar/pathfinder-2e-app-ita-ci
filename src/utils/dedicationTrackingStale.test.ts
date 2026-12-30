import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { updateDedicationTrackingOnRemove, getOpenDedicationConstraints, findIrregularDedications } from './archetypeDedication';

const feat = (id: string, level: number, extra: object = {}) => ({ featId: id, level, source: 'class', ...extra } as unknown as Character['feats'][number]);

describe('stale archetypeDedications', () => {
    it('recalculateCharacter rebuilds the tracking from the feats actually owned', () => {
        const c = {
            ...createEmptyCharacter(), level: 10,
            feats: [feat('eldritch-archer-dedication', 6), feat('enchanting-shot', 8)],
            archetypeDedications: { 'pathfinder agent': { dedicationLevel: 2, featsCount: 3 }, scrollmaster: { dedicationLevel: 6, featsCount: 3 }, 'eldritch archer': { dedicationLevel: 6, featsCount: 4 } },
        } as Character;
        const r = recalculateCharacter(c);
        expect(Object.keys(r.archetypeDedications ?? {})).toEqual(['eldritch archer']);
        expect(r.archetypeDedications!['eldritch archer'].featsCount).toBe(2);
        expect(getOpenDedicationConstraints(r).map(o => o.archetypeName)).toEqual(['eldritch archer']);
        expect(findIrregularDedications(r)).toEqual([]);
    });
    it('updateDedicationTrackingOnRemove resolves a Foundry _id', () => {
        const dedication = getFeats().find(f => f.id === 'wizard-dedication')!;
        const c = { ...createEmptyCharacter(), archetypeDedications: { wizard: { dedicationLevel: 2, featsCount: 1 } } } as Character;
        const r = updateDedicationTrackingOnRemove(c, dedication.rawId!);
        expect(r.archetypeDedications?.wizard).toBeUndefined();
    });
});
