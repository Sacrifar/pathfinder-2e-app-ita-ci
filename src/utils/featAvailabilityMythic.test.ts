import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { isArchetypeFeat, isFeatAvailableForCharacter } from './featAvailability';
import { updateDedicationTrackingOnAdd } from './archetypeDedication';

describe('mythic destiny archetype feats (class category, trait mythic, no archetype trait)', () => {
    const lord = getFeatById('lord-of-the-fiends')!;
    const dedication = getFeatById('archfiend-dedication')!;
    const base = { ...createEmptyCharacter(), level: 14 };

    it('are archetype feats, offered only once the Dedication is owned', () => {
        expect(lord.traits).not.toContain('archetype');
        expect(isArchetypeFeat(lord)).toBe(true);
        expect(isFeatAvailableForCharacter(base, lord, 14)).toEqual({ available: false, reason: 'missing-dedication' });
        const withDedication = updateDedicationTrackingOnAdd(base, dedication, 12);
        expect(isFeatAvailableForCharacter(withDedication, lord, 14).available).toBe(true);
    });

    it('count towards the two-feat rule', () => {
        const withDedication = updateDedicationTrackingOnAdd(base, dedication, 12);
        const after = updateDedicationTrackingOnAdd(withDedication, lord, 14);
        expect(after.archetypeDedications?.archfiend?.featsCount).toBe(2);
    });

    it('general mythic feats outside an archetype folder stay ordinary feats', () => {
        const general = getFeats().filter(f => f.traits.includes('mythic') && !f.archetypeFolder && f.category === 'class' && !f.traits.includes('destiny'));
        expect(general.length).toBeGreaterThan(0);
        expect(general.some(f => isArchetypeFeat(f))).toBe(false);
    });
});
