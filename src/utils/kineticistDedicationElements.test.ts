import { describe, it, expect } from 'vitest';
import { classes, getFeats } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { createEmptyCharacter, type Character } from '../types/character';
import { getImpulseElements, getKineticistDedicationElements } from './kineticistDedicationElements';

const dedication = () => getFeats().find(f => f.id === 'kineticist-dedication')!;
const bardId = classes.find(c => c.name === 'Bard')!.id;
const kineticistId = classes.find(c => c.name === 'Kineticist')!.id;
const gate = (name: string) => getClassFeatureByName(name)!.id;

const bardWithDedication = (gateName: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: bardId, level: 5,
    feats: [{ featId: dedication().rawId || dedication().id, level: 2, source: 'class', slotType: 'class', choices: [gate(gateName)] }],
    ...extra,
} as Character);

describe('Kineticist Dedication impulse elements', () => {
    it('Bard L5 with Kineticist Dedication (fire): elements = [fire]', () => {
        expect(getImpulseElements(bardWithDedication('Fire Gate'))).toEqual(['fire']);
    });
    it('works with the slug featId too', () => {
        const c = bardWithDedication('Water Gate');
        c.feats = [{ ...c.feats[0], featId: 'kineticist-dedication' }];
        expect(getKineticistDedicationElements(c)).toEqual(['water']);
    });
    it('a Dedication taken above the build level is ignored', () => {
        expect(getImpulseElements(bardWithDedication('Fire Gate', { level: 1 }))).toEqual([]);
    });
    it('no Dedication, no element', () => {
        expect(getImpulseElements({ ...createEmptyCharacter(), classId: bardId, level: 5 } as Character)).toEqual([]);
    });
    it('Kineticist class keeps reading its gate from classSpecializationId', () => {
        const c = { ...createEmptyCharacter(), classId: kineticistId, level: 5, classSpecializationId: gate('Earth Gate') } as Character;
        expect(getImpulseElements(c)).toEqual(['earth']);
        const two = { ...c, classSpecializationId: [gate('Earth Gate'), gate('Air Gate')] } as unknown as Character;
        expect(getImpulseElements(two)).toEqual(['earth', 'air']);
    });
});
