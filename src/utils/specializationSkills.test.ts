import { describe, expect, it } from 'vitest';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getSwashbucklerStyle } from './swashbucklerPanache';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

const swash = (spec: string) => ({ classId: getClassIdByName('Swashbuckler'), classSpecializationId: spec, feats: [] } as unknown as Character);

describe('Swashbuckler style skills', () => {
    const styles = getSpecializationsForClass(getClassIdByName('Swashbuckler')!)[0].options;
    const expected: Record<string, string> = { Battledancer: 'performance', Braggart: 'intimidation', Fencer: 'deception', Gymnast: 'athletics', Rascal: 'thievery', Wit: 'diplomacy' };

    it('offers every Player Core 2 style', () => {
        expect(styles.map(s => s.name).sort()).toEqual(Object.keys(expected).sort());
    });
    it.each(Object.entries(expected))('%s trains %s', (name, skill) => {
        const id = styles.find(s => s.name === name)!.id;
        expect(getSwashbucklerStyle(swash(id))?.skill).toBe(skill);
        expect(getSpecializationTrainedSkills(swash(id))).toEqual([skill]);
    });
    it('still reads older saves that stored style_braggart', () => {
        expect(getSpecializationTrainedSkills(swash('style_braggart'))).toEqual(['intimidation']);
    });
});

describe('Rogue racket skills', () => {
    it('resolves the builder racket id', () => {
        const c = { classId: getClassIdByName('Rogue'), classSpecializationId: 'racket_ruffian', feats: [] } as unknown as Character;
        expect(getSpecializationTrainedSkills(c)).toEqual(['intimidation']);
    });
});
