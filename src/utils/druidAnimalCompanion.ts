/**
 * Druid animal companion: thin wrapper over the shared rule-based module (utils/animalCompanion.ts), which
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

/** Whether the character has the Druid Animal Companion feat */
export function hasDruidAnimalCompanionFeat(character: Character): boolean {
    return hasCompanionFeat(character, 'druid');
}

/** The companion with all its statistics, or undefined until a type is chosen */
export function getDruidCompanion(character: Character): ResolvedCompanion | undefined {
    return resolveCompanion(character, 'druid');
}

export function hasDruidCompanion(character: Character): boolean {
    return getDruidCompanion(character) !== undefined;
}

/** Choose (or change) the companion type */
export function initializeDruidCompanion(character: Character, companionTypeId: string): Partial<Character> {
    return chooseCompanionType(character, 'druid', companionTypeId);
}

/** Choose nimble or savage with Incredible Companion */
export function chooseDruidIncredibleCompanion(character: Character, choice: 'nimble' | 'savage'): Partial<Character> {
    return chooseIncredibleAdvancement(character, 'druid', choice);
}

export function healDruidCompanion(character: Character, amount: number): Partial<Character> {
    return heal(character, 'druid', amount);
}

export function fullRestoreDruidCompanion(character: Character): Partial<Character> {
    return fullRestore(character, 'druid');
}
