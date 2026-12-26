import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getFeats } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { evaluatePredicate, processRollOptions } from './featPredicates';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (feats: CharacterFeat[] = []): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 20, feats } as Character);
const asFeat = (featId: string): CharacterFeat => ({ featId, level: 1, source: 'class' });

describe('featPredicates', () => {
    it('roll-context atoms (action:, target:, item:) are false on the sheet', () => {
        const ch = base();
        expect(evaluatePredicate(ch, 'action:disarm')).toBe(false);
        expect(evaluatePredicate(ch, ['target:enemy'])).toBe(false);
        expect(evaluatePredicate(ch, { or: ['item:melee', 'action:trip'] })).toBe(false);
    });

    it('plain atoms are checked against the given roll options', () => {
        const ch = base();
        expect(evaluatePredicate(ch, 'feat:scuttle-up', { 'feat:scuttle-up': true })).toBe(true);
        expect(evaluatePredicate(ch, 'feat:scuttle-up', {})).toBe(false);
        expect(evaluatePredicate(ch, { not: ['raging'] }, {})).toBe(true);
    });

    it('a RollOption with a string predicate does not recurse (Disarming Flair, Skilled Climber, Jotun\'s Heart)', () => {
        const ch = base(['1MWL2uEmyiOfYtJn', 'exJmNR2XH1i6PGw3', 'dnqTx5rziTrcgS3B'].map(asFeat));
        expect(() => processRollOptions(ch)).not.toThrow();
        expect(() => recalculateCharacter(ch)).not.toThrow();
    });

    it('recalculation does not throw for any feat with a predicated RollOption', () => {
        const feats = getFeats().filter(f =>
            (f.rules || []).some((r: { key?: string; predicate?: unknown }) => r.key === 'RollOption' && r.predicate));
        expect(feats.length).toBeGreaterThan(20);
        const failures: string[] = [];
        for (const f of feats) {
            try {
                recalculateCharacter(base([asFeat(f.rawId || f.id)]));
            } catch (e) {
                failures.push(`${f.name}: ${(e as Error).message}`);
            }
        }
        expect(failures).toEqual([]);
    });
});
