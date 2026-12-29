/**
 * Unstable trait of the Inventor (Guns & Gears): after an unstable action the inventor attempts a flat check;
 * on a failure the innovation malfunctions and cannot be used for unstable actions until retuned (10 minutes);
 * on a critical failure the inventor also takes fire damage equal to half their level.
 * The app tracks no targets: the flat check is rolled at the table, the app gives the DC and the damage and keeps
 * a manual "malfunctioning" toggle (Foundry effect "unstable-check-failure").
 */
import type { Character } from '../types/character';

export const UNSTABLE_MALFUNCTION_TOGGLE = 'unstable-malfunction';

/** DC 15 flat check, 13 when legendary in Crafting. */
export function getUnstableFlatDC(character: Character): number {
    const crafting = (character.skills || []).find(s => s.name.toLowerCase() === 'crafting');
    return crafting?.proficiency === 'legendary' ? 13 : 15;
}

/** Fire damage taken on a critical failure of the flat check: half the level (min 1 at level 1-3 rounds down to 0 → 1). */
export function getUnstableFailureDamage(character: Character): number {
    return Math.max(1, Math.floor(Math.max(1, character.level || 1) / 2));
}

export function isInnovationMalfunctioning(character: Character): boolean {
    return !!character.activeToggles?.includes(UNSTABLE_MALFUNCTION_TOGGLE);
}

/** True when unstable actions / unstable functions can still be used (innovation not malfunctioning). */
export function canUseUnstable(character: Character): boolean {
    return !isInnovationMalfunctioning(character);
}

export function setInnovationMalfunctioning(character: Character, on: boolean): Character {
    const rest = (character.activeToggles || []).filter(x => x !== UNSTABLE_MALFUNCTION_TOGGLE);
    return { ...character, activeToggles: on ? [...rest, UNSTABLE_MALFUNCTION_TOGGLE] : rest };
}
