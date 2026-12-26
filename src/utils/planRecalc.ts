import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import type { SkillBaselines } from './recalcAbilitiesSkills';
import { getCustomGearRevision } from './customGear';
import { getCustomPackRevision } from './customPack';

/** Structural equality of plain data (JSON-like); anything else (Set, Map, class instances) is never equal unless identical. */
export function sameData(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return a !== a && b !== b; // NaN
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
        const other = b as unknown[];
        return a.length === other.length && a.every((value, i) => sameData(value, other[i]));
    }
    const proto = Object.getPrototypeOf(a);
    if ((proto !== Object.prototype && proto !== null) || Object.getPrototypeOf(b) !== proto) return false;
    const x = a as Record<string, unknown>;
    const y = b as Record<string, unknown>;
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every(key => key in y && sameData(x[key], y[key]));
}

/**
 * Fields `recalculateCharacter` rebuilds from scratch (from the feats, the level and the other source fields) and never reads
 * as input: the same build calculated at two character levels differs in them, yet the recalculation of a given (level, feats)
 * is identical whichever of them the input carries (`planRecalc.test` checks it on every QA fixture). They are left out
 * of the comparison. Everything else (equipment, choices, spellcasting, toggles...) must match, so any real edit misses.
 * `hitPoints` is NOT wholly derived: it also carries user input that `recalculateHP` keeps in the result, so the level-independent
 * input fields are compared separately (`HP_INPUT_KEYS`). `max`, `current` and `dormantCurrent` stay out: `current` is clamped to
 * the level's `max`, so the same build derived at two levels differs in them (comparing them would defeat the memo).
 */
const DERIVED_KEYS: ReadonlySet<string> = new Set([
    'hitPoints', 'skills', 'saves', 'abilityScores', 'speed', 'perception', 'weaponProficiencies',
]);
const HP_INPUT_KEYS = ['maxOverride', 'temporary', 'customTempHpGrant', 'customTempHp'] as const;

function sameHitPoints(a: Character, b: Character): boolean {
    const x = (a.hitPoints ?? {}) as unknown as Record<string, unknown>;
    const y = (b.hitPoints ?? {}) as unknown as Record<string, unknown>;
    return HP_INPUT_KEYS.every(key => sameData(x[key], y[key]));
}

const MEMO_LIMIT = 24;
const memo: Array<{ input: Character; output: Character; revision: string }> = [];
// A branch has already resolved its grants. Replaying a source here would
// bring the excluded copy back. Keep these builds out of the ordinary memo.
const branchMemo: typeof memo = [];
// A read asks for about two builds per entry with a branch of its own: with room for fewer, each one is dropped
// before it is asked again. The ceiling bounds what a sheet full of copies keeps.
const BRANCH_CEILING = 96;
let branchLimit = MEMO_LIMIT;

/** `branched`: the entries of the sheet being read which get a branch. A lighter sheet shrinks the memo at once. */
export function sizeBranchMemo(branched: number): void {
    branchLimit = Math.min(BRANCH_CEILING, Math.max(MEMO_LIMIT, 2 * branched));
    branchMemo.length = Math.min(branchMemo.length, branchLimit);
}

/** Homebrew libraries the recalculation reads outside the character: an edit of any of them invalidates every entry. */
const libraryRevision = () => `${getCustomPackRevision()}:${getCustomGearRevision()}`;

function sameSource(a: Character, b: Character): boolean {
    if (a === b) return true;
    const x = a as unknown as Record<string, unknown>;
    const y = b as unknown as Record<string, unknown>;
    // Cheap fields first: a different level or feat count rules most entries out without walking the big arrays
    if (x.level !== y.level || a.feats?.length !== b.feats?.length || !sameHitPoints(a, b)) return false;
    const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(key => !DERIVED_KEYS.has(key));
    return keys.every(key => sameData(x[key], y[key]));
}

/**
 * `recalculateCharacter` for the hypothetical builds the feat plan asks about ("the character at level N", "without this feat"):
 * the same input source (apart from the derived fields) recalculated again, e.g. after a level change that touches none of
 * the levels asked about, returns the previous result instead of rebuilding the character. Results are shared: do not mutate them.
 * `skillBaselines`: shared by the builds taken from ONE character (see recalcAbilitiesSkills); it saves work, not results.
 */
export function recalculateForPlan(input: Character, skillBaselines?: SkillBaselines, grantsResolved = false): Character {
    const builds = grantsResolved ? branchMemo : memo;
    const revision = libraryRevision();
    const index = builds.findIndex(entry => entry.revision === revision && sameSource(entry.input, input));
    if (index >= 0) {
        const [hit] = builds.splice(index, 1);
        builds.unshift(hit);
        // characterWithoutEntry and the plan address the current row by identity,
        // even after a JSON round trip returned equal but distinct entries.
        if (grantsResolved && hit.input.feats !== input.feats) return { ...hit.output, feats: input.feats };
        return hit.output;
    }
    const output = recalculateCharacter(input, { skillBaselines, grantsResolved });
    builds.unshift({ input, output, revision });
    builds.length = Math.min(builds.length, grantsResolved ? branchLimit : MEMO_LIMIT);
    return output;
}

/** The character as it was at `level` (feats of later levels left out), through the plan memo. Same rule as `characterAtLevel`. */
export function planCharacterAtLevel(character: Character, level: number, recalculate: (input: Character) => Character = recalculateForPlan): Character {
    const isLater = (feat: { level?: number }) => typeof feat.level === 'number' && Number.isFinite(feat.level) && feat.level > level;
    const hasLaterFeats = character.feats?.some(isLater) ?? false;
    if (level === character.level && !hasLaterFeats) return character;
    return recalculate({ ...character, level, feats: hasLaterFeats ? character.feats.filter(f => !isLater(f)) : character.feats });
}

/** Forgets every memoized result (tests: `isolate: false` shares module state between files). */
export function resetPlanRecalcMemo(): void {
    memo.length = 0;
    branchMemo.length = 0;
    branchLimit = MEMO_LIMIT;
}
