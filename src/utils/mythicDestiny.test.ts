import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import {
    canSelectFeatWithDedicationConstraint,
    findExtraMythicDestinies,
    findIrregularDedications,
    getMythicDestinies,
    getOpenDedicationConstraints,
    isMythicDestinyDedication,
    isSecondMythicDestiny,
    recalculateDedicationTracking,
} from './archetypeDedication';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return f;
};
const withFeats = (feats: Array<[string, number]>, extra: Partial<Character> = {}) =>
    ({
        ...createEmptyCharacter(), level: 20,
        feats: feats.map(([name, level]) => ({ featId: feat(name).id, level, source: 'class' as const })),
        ...extra,
    }) as Character;

describe('mythic destiny Dedications are outside the rule of two feats', () => {
    it('are recognised: 13 Dedications with traits destiny + mythic, at level 12', () => {
        const destinies = getFeats().filter(isMythicDestinyDedication);
        expect(destinies).toHaveLength(13);
        for (const f of destinies) expect(f.level, f.name).toBe(12);
        expect(isMythicDestinyDedication(feat('Archfiend Dedication'))).toBe(true);
        expect(isMythicDestinyDedication(feat('Rogue Dedication'))).toBe(false);
    });

    it('a destiny does not open a requirement', () => {
        const ch = recalculateDedicationTracking(withFeats([['Archfiend Dedication', 12]]));
        expect(ch.archetypeDedications?.archfiend?.featsCount).toBe(1); // still tracked (removal, feat availability)
        expect(getOpenDedicationConstraints(ch)).toEqual([]);
        expect(canSelectFeatWithDedicationConstraint(ch, feat('Rogue Dedication'), 14)).toEqual({ allowed: true, irregular: false });
    });

    it('a destiny is not blocked by an open requirement', () => {
        const ch = recalculateDedicationTracking(withFeats([['Wizard Dedication', 2]]));
        expect(getOpenDedicationConstraints(ch).map(c => c.archetypeName)).toEqual(['wizard']);
        expect(canSelectFeatWithDedicationConstraint(ch, feat('Archfiend Dedication'), 12)).toEqual({ allowed: true, irregular: false });
        expect(canSelectFeatWithDedicationConstraint(ch, feat('Rogue Dedication'), 12).irregular).toBe(true);
    });

    it('findIrregularDedications: a destiny taken with a requirement open is regular, and a later Dedication is judged without it', () => {
        const ch = withFeats([['Wizard Dedication', 2], ['Archfiend Dedication', 12], ['Rogue Dedication', 14]]);
        expect(findIrregularDedications(ch).map(d => d.featName)).toEqual(['Rogue Dedication']); // Wizard still open, destiny ignored
        expect(findIrregularDedications(ch)[0].constraints.map(c => c.archetypeName)).toEqual(['wizard']);
        const only = withFeats([['Wizard Dedication', 2], ['Archfiend Dedication', 12]]);
        expect(findIrregularDedications(only)).toEqual([]);
        const afterDestiny = withFeats([['Archfiend Dedication', 12], ['Rogue Dedication', 14]]);
        expect(findIrregularDedications(afterDestiny)).toEqual([]);
    });
});

describe('only one mythic destiny: non-blocking notice', () => {
    it('lists the distinct destinies taken; more than one is a notice', () => {
        const one = withFeats([['Archfiend Dedication', 12]]);
        expect(getMythicDestinies(one)).toEqual(['archfiend']);
        expect(findExtraMythicDestinies(one)).toEqual([]);
        const two = withFeats([['Archfiend Dedication', 12], ['Godling Dedication', 14]]);
        expect(findExtraMythicDestinies(two)).toEqual(['archfiend', 'godling']);
        expect(findExtraMythicDestinies(withFeats([['Wizard Dedication', 2]]))).toEqual([]);
    });

    it('flags a second, different destiny before it is taken (never the same one)', () => {
        const ch = withFeats([['Archfiend Dedication', 12]]);
        expect(isSecondMythicDestiny(ch, feat('Godling Dedication'))).toBe(true);
        expect(isSecondMythicDestiny(ch, feat('Archfiend Dedication'))).toBe(false);
        expect(isSecondMythicDestiny(ch, feat('Rogue Dedication'))).toBe(false);
        expect(isSecondMythicDestiny(withFeats([['Wizard Dedication', 2]]), feat('Godling Dedication'))).toBe(false);
    });

});
