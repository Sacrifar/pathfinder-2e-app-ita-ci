/**
 * Guardian: Guardian's Techniques (Ever Ready + Intercept Attack), Punishing Shove, Perfect Protection.
 * Pure functions; the UI lives in GuardianModal (aegis tab).
 */
import type { Character } from '../types/character';
import { getEquippedArmorEntry } from './equippedDefense';
import { isArmorSuppressedByForm } from './acSuppression';
const calculateModifier = (score: number): number => Math.floor((score - 10) / 2);
import { guardianArmorApplies, isGuardian } from './guardianTaunt';
import { hasPerfectProtection, hasPunishingShove } from './guardianSimpleFeats';

const RANK_BY_PROFICIENCY: Record<string, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };

/** Guardian's Techniques is granted at level 1 to every Guardian (Intercept Attack + Ever Ready). */
export function hasGuardiansTechniques(character: Character): boolean {
    return isGuardian(character);
}

/** Ever Ready: the initiative reaction is usable only for guardian reactions; tracked manually until the first turn. */
export function isEverReadyReactionAvailable(character: Character): boolean {
    return hasGuardiansTechniques(character) && !character.guardianEverReadyUsed;
}

export function setEverReadyUsed(character: Character, used: boolean): Character {
    return { ...character, guardianEverReadyUsed: used };
}

function getAthleticsRank(character: Character): number {
    const skill = (character.skills || []).find(s => s.name.toLowerCase() === 'athletics');
    return RANK_BY_PROFICIENCY[skill?.proficiency ?? 'untrained'] ?? 0;
}

/**
 * Punishing Shove: damage on a successful Shove = Str mod + rank*(rank-1)
 * (+0 trained, +2 expert, +6 master, +12 legendary); doubled on a critical success.
 * Returns null without the feat. Damage is never negative.
 */
export function getPunishingShoveDamage(character: Character): { success: number; criticalSuccess: number } | null {
    if (!hasPunishingShove(character)) return null;
    const rank = getAthleticsRank(character);
    const base = Math.max(0, calculateModifier(character.abilityScores.str) + rank * (rank - 1));
    return { success: base, criticalSuccess: base * 2 };
}

function normalizeRune(rune: string): string {
    return rune.toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * Perfect Protection: flat check DC to turn a critical hit into a normal hit, while wearing medium/heavy armor.
 * 14 by default; with a Fortification rune a single check at DC 12 (Greater Fortification: DC 10).
 * Returns null without the feat or without medium/heavy armor.
 */
export function getPerfectProtectionDC(character: Character): number | null {
    if (!hasPerfectProtection(character) || !guardianArmorApplies(character)) return null;
    const item = getEquippedArmorEntry(character);
    // Vapor Form / Body of Air: the armor's property runes (fortification) are lost with its other effects
    const runes = isArmorSuppressedByForm(character) ? [] : ((item?.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes ?? []).map(normalizeRune);
    if (runes.includes('greaterfortification')) return 10;
    if (runes.includes('fortification')) return 12;
    return 14;
}

/** Long rest: the Ever Ready tracker is cleared. */
export function resetEverReady(character: Character): Character {
    return character.guardianEverReadyUsed ? { ...character, guardianEverReadyUsed: false } : character;
}
