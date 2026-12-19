import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { checkPrerequisites } from './prereqValidator';

// The per-character caches in prereqValidator (slug feat ids, class grants, sheet facts, ...) must never change the verdicts.
describe('checkPrerequisites per-character caches', () => {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 8 } as Character);
    const feats = getFeats().filter(f => f.level <= 8).slice(0, 400);
    const verdicts = (c: Character) => feats.map(f => {
        const r = checkPrerequisites(f, c);
        return [f.id, r.met, (r.unmet ?? []).join('|'), (r.warnings ?? []).join('|')];
    });

    it('same character object: a second pass (warm caches) gives the same results as the first (cold)', () => {
        const fresh = { ...base };
        expect(verdicts(fresh)).toEqual(verdicts(fresh));
    });
    it('an equal copy of the character (fresh caches) gives the same results as the cached original', () => {
        const original = { ...base };
        const cached = verdicts(original);
        expect(verdicts(structuredClone(base))).toEqual(cached);
    });
    it('a changed character does not reuse the stale cache of the previous one', () => {
        const low = { ...base, level: 2 } as Character;
        const high = { ...base, level: 8 } as Character;
        const lowRun = verdicts(low);
        const highRun = verdicts(high);
        const levelFeat = feats.findIndex(f => f.level >= 3 && !checkPrerequisites(f, low).met && checkPrerequisites(f, high).met);
        if (levelFeat >= 0) expect(lowRun[levelFeat][1]).toBe(false);
        expect(verdicts({ ...low })).toEqual(lowRun);
        expect(verdicts({ ...high })).toEqual(highRun);
    });
});
