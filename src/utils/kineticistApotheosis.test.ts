import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';

const kineticist = classes.find(c => c.name === 'Kineticist')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const gateId = (el: string): string => getSpecializationsForClass(kineticist.id)[0].options.find(g => getKineticistElementFromGateId(g.id) === el)!.id;
const build = (el: string, feats: CharacterFeat[], level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: kineticist.id, level, feats, classSpecializationId: gateId(el), ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);

const apotheosis = (el: string) => build(el, [feat('Elemental Apotheosis', 18)], 18).speed as unknown as Record<string, number>;

describe('Elemental Apotheosis', () => {
    it.each([
        ['air', { fly: 80 }],
        ['earth', { land: 25, burrow: 20 }],
        ['fire', { land: 50 }],
        ['metal', { land: 40, fly: 20 }],
        ['water', { swim: 60 }],
        ['wood', { climb: 30 }],
    ])('%s: velocita di Elemental Form per l elemento del Gate', (el, expected) => {
        expect(apotheosis(el)).toMatchObject(expected);
    });
    it('senza il talento l aria non vola', () => {
        expect(build('air', [], 18).speed).not.toHaveProperty('fly');
    });
});
