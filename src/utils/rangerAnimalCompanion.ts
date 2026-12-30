/**
 * Ranger animal companion: thin wrapper over the shared rule-based module (utils/animalCompanion.ts), which
 * computes every statistic through data/pets.ts. The stage derives from the companion feats at the current level.
 */

import type { Character } from '../types/character';
import {
    chooseCompanionType,
    chooseIncredibleAdvancement,
    fullRestoreCompanion as fullRestore,
    hasCompanionFeat,
    healCompanion as heal,
    resolveCompanion,
    type ResolvedCompanion,
} from './animalCompanion';

/** Whether the character has the Ranger Animal Companion feat */
export function hasRangerAnimalCompanionFeat(character: Character): boolean {
    return hasCompanionFeat(character, 'ranger');
}

/** The companion with all its statistics, or undefined until a type is chosen */
export function getRangerCompanion(character: Character): ResolvedCompanion | undefined {
    return resolveCompanion(character, 'ranger');
}

export function hasRangerCompanion(character: Character): boolean {
    return getRangerCompanion(character) !== undefined;
}

/** Choose (or change) the companion type */
export function initializeRangerCompanion(character: Character, companionTypeId: string): Partial<Character> {
    return chooseCompanionType(character, 'ranger', companionTypeId);
}

/** Choose nimble or savage with Incredible Companion */
export function chooseRangerIncredibleCompanion(character: Character, choice: 'nimble' | 'savage'): Partial<Character> {
    return chooseIncredibleAdvancement(character, 'ranger', choice);
}

export function healRangerCompanion(character: Character, amount: number): Partial<Character> {
    return heal(character, 'ranger', amount);
}

export function fullRestoreRangerCompanion(character: Character): Partial<Character> {
    return fullRestore(character, 'ranger');
}
