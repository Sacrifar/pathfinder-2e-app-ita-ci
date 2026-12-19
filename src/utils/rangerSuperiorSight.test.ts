import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';

const ranger = classes.find(c => c.name === 'Ranger')!;
const superiorSight = getFeats().find(f => f.name === 'Superior Sight')!;
const build = (ancestryName: string, withFeat = true): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: ranger.id, level: 20,
        ancestryId: ancestries.find(a => a.name === ancestryName)!.id,
        feats: withFeat ? [{ featId: superiorSight.rawId || superiorSight.id, level: 20, source: 'class' }] : [],
    } as unknown as Character);

describe('Superior Sight', () => {
    it('gives low-light vision, or darkvision to who already has low-light vision', () => {
        expect(build('Human', false).senses || []).not.toContain('low-light-vision');
        expect(build('Human').senses).toContain('low-light-vision');
        const elf = build('Elf');
        expect(elf.senses).toContain('darkvision');
        expect(elf.senses).not.toContain('low-light-vision');
    });
});
