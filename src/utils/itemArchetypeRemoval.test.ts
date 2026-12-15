import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { updateDedicationTrackingOnRemove, removeDedicationAndArchetypeFeats, ARCHETYPE_ENTRY_FEATS } from './archetypeDedication';

// Same path as the sheet's feat removal: an entry feat is removed like a Dedication
const removeFeatFromCharacter = (c: Character, featId: string) => removeDedicationAndArchetypeFeats(c, featId).character;

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const has = (c: Character, name: string) => c.feats.some(f => f.featId === feat(name).id || f.featId === feat(name).rawId);
const base = (level: number) => ({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level }) as Character;

const CASES: Array<{ entry: string; others: string[] }> = [
    { entry: 'First Frost', others: ['Snow Step', 'Icy Apotheosis'] },
    { entry: 'Spectral Dagger', others: ['Lethal Edge', 'Soul Bleed'] },
    { entry: 'Ursine Avenger Form', others: ['Bear Hug', 'Great Bear'] },
];

describe('Item archetypes: removing the entry feat removes the whole archetype', () => {
    it.each(CASES)('$entry', ({ entry, others }) => {
        expect(ARCHETYPE_ENTRY_FEATS[entry]).toBeDefined();
        const ch = { ...base(14), feats: [
            { featId: feat(entry).id, level: 2, source: 'class', slotType: 'class' },
            ...others.map(n => ({ featId: feat(n).id, level: 4, source: 'class', slotType: 'class' })),
            { featId: feat('Reach Spell').id, level: 2, source: 'class', slotType: 'class' },
        ] } as unknown as Character;
        expect(has(ch, entry) && others.every(n => has(ch, n))).toBe(true);
        const out = removeFeatFromCharacter(ch, feat(entry).id);
        expect(has(out, entry)).toBe(false);
        for (const n of others) expect(has(out, n), n).toBe(false);
        expect(has(out, 'Reach Spell')).toBe(true);
    });

    it('First Frost removal clears the cold immunity of Icy Apotheosis', () => {
        const ch = { ...base(20), feats: [
            { featId: feat('First Frost').id, level: 2, source: 'class', slotType: 'class' },
            { featId: feat('Icy Apotheosis').id, level: 20, source: 'class', slotType: 'class' },
        ] } as unknown as Character;
        const before = recalculateCharacter(ch);
        const out = recalculateCharacter(removeFeatFromCharacter(before, feat('First Frost').id));
        const cold = (c: Character) => JSON.stringify(c.immunities).toLowerCase().includes('cold');
        expect(cold(before)).toBe(true);
        expect(cold(out)).toBe(false);
    });

    it('updateDedicationTrackingOnRemove leaves a character without tracking untouched', () => {
        const ch = base(4);
        expect(updateDedicationTrackingOnRemove(ch, feat('First Frost').id).archetypeDedications).toBeUndefined();
    });
});
