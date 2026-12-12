import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { applySubfeaturesProficiencies } from './featProficiencies';

describe('spellcastingFromFeats is rebuilt from the current feats', () => {
    it('drops the name of a spellcasting feat that was removed, and does not mutate the previous array', () => {
        const ded = getFeats().find(f => f.name === 'Wizard Dedication')!;
        const stale = ['Cleric Dedication'];
        const base = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4, spellcastingFromFeats: stale } as Character;
        const without = applySubfeaturesProficiencies(base);
        expect(without.spellcastingFromFeats ?? []).toEqual([]);
        expect(stale).toEqual(['Cleric Dedication']);
        const withFeat = applySubfeaturesProficiencies({ ...base, feats: [{ featId: ded.id, level: 2, source: 'class', slotType: 'class' }] } as Character);
        if (ded.subfeatures?.proficiencies?.spellcasting?.rank) expect(withFeat.spellcastingFromFeats).toEqual(['Wizard Dedication']);
        expect(withFeat.spellcastingFromFeats ?? []).not.toContain('Cleric Dedication');
    });
});
