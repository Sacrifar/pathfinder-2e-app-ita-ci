import { describe, expect, it } from 'vitest';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

describe('bloodline skills', () => {
    const ded = getFeats().find(f => f.id === 'sorcerer-dedication')!;
    it('Sorcerer Dedication trains the chosen bloodline skills (rawId or slug)', () => {
        for (const featId of [ded.rawId!, ded.id]) {
            const c = { classId: getClassIdByName('Wizard'), level: 2, feats: [{ featId, level: 2, source: 'class', choices: ['fey'] }] } as unknown as Character;
            expect(getBloodlineTrainedSkills(c).sort()).toEqual(['deception', 'nature']);
        }
    });
    it('does nothing without the dedication', () => {
        const c = { classId: getClassIdByName('Wizard'), level: 2, feats: [] } as unknown as Character;
        expect(getBloodlineTrainedSkills(c)).toEqual([]);
    });
    it('class Draconic bloodline adds the exemplar skill; Genie matches its JSON', () => {
        const sorc = getClassIdByName('Sorcerer');
        const mk = (spec: unknown, ex?: string) => ({ classId: sorc, level: 1, feats: [], classSpecializationId: spec, sorcererExemplar: ex }) as unknown as Character;
        expect(getBloodlineTrainedSkills(mk('bloodline_draconic', 'primal')).sort()).toEqual(['intimidation', 'nature']);
        expect(getBloodlineTrainedSkills(mk('bloodline_draconic')).sort()).toEqual(['intimidation']);
        expect(getBloodlineTrainedSkills(mk('bloodline_genie')).sort()).toEqual(['arcana', 'deception']);
    });
});
