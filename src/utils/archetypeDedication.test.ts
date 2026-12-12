import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { isFeatOfArchetype, recalculateDedicationTracking, removeDedicationAndArchetypeFeats } from './archetypeDedication';

const feat = (name: string) => getFeats().find(f => f.name === name)!;

describe('archetype membership (6.1)', () => {
    it('class feats that share a class trait with the archetype are not archetype feats', () => {
        expect(isFeatOfArchetype(feat('Reach Spell'), 'cleric')).toBe(false);
        expect(isFeatOfArchetype(feat('Basic Cleric Spellcasting'), 'cleric')).toBe(true);
    });

    it('name prefixes only match whole words', () => {
        const fake = { ...feat('Basic Cleric Spellcasting'), name: 'Marshall Fiendish Forces', traits: ['archetype'], prerequisites: [] };
        expect(isFeatOfArchetype(fake, 'marshal')).toBe(false);
    });

    it('removing a dedication keeps the class own feats and other dedications', () => {
        const wizard = classes.find(c => c.name === 'Wizard')!.id;
        const ch = {
            ...createEmptyCharacter(), classId: wizard, level: 6,
            feats: [
                { featId: feat('Cleric Dedication').id, level: 2, source: 'class' },
                { featId: feat('Reach Spell').id, level: 2, source: 'class' },
                { featId: feat('Basic Cleric Spellcasting').id, level: 4, source: 'class' },
            ],
        } as unknown as Character;
        expect(recalculateDedicationTracking(ch).archetypeDedications?.cleric?.featsCount).toBe(2);
        const out = removeDedicationAndArchetypeFeats(ch, feat('Cleric Dedication').id);
        expect(out.character.feats.map(f => f.featId)).toEqual([feat('Reach Spell').id]);
    });
});
