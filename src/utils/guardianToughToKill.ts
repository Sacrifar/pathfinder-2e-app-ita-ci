/**
 * Tough to Kill (Guardian): "the first time each day you'd be reduced to dying 3 or higher, you stay at dying 2 instead".
 * The sheet only keeps a manual once-per-day flag (reset by a long rest); the player decides when it applies.
 */
import type { Character } from '../types/character';
import { getReachedClassFeatures } from './activeRules';

export function hasToughToKill(character: Character): boolean {
    return getReachedClassFeatures(character).some(f => f.slug === 'tough-to-kill');
}

export function setToughToKillUsed(character: Character, used: boolean): Character {
    return { ...character, toughToKillUsed: used };
}

/** Long rest: the daily use comes back. */
export function resetToughToKill(character: Character): Character {
    return character.toughToKillUsed ? { ...character, toughToKillUsed: false } : character;
}
