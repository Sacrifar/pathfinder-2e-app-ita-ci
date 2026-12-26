/**
 * Slinger's Precision (Gunslinger, level 1): extra precision damage on Strikes with non-repeating weapons.
 *   - crossbows: +2 precision damage (+3 with Gunslinging Legend)
 *   - firearms:  +1d4 precision damage (+1d6 with Gunslinging Legend)
 * Mirrors the Foundry rules of the class feature (selectors crossbow/firearm-weapon-group-damage, predicate
 * `not item:trait:repeating`, legend upgrade via `feature:gunslinging-legend`).
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';

const GUNSLINGING_LEGEND_LEVEL = 13;

export interface SlingerPrecision {
    /** Flat precision damage (crossbows) */
    flat?: number;
    /** Precision damage dice (firearms), e.g. "1d4" */
    dice?: string;
}

function isGunslingerClass(character: Pick<Character, 'classId'>): boolean {
    return hasClassFeatureOf(character as Character, 'Gunslinger');
}

/** Slinger's Precision extra damage for a weapon, or undefined when it does not apply. */
export function getSlingerPrecision(
    character: Pick<Character, 'classId' | 'level'>,
    weapon: { group?: string; traits: string[] },
): SlingerPrecision | undefined {
    if (!isGunslingerClass(character) || character.level < 1) return undefined;
    const traits = (weapon.traits || []).map(t => String(t).toLowerCase());
    if (traits.includes('repeating')) return undefined;
    const group = (weapon.group || '').toLowerCase();
    const legend = character.level >= GUNSLINGING_LEGEND_LEVEL;
    if (group === 'crossbow') return { flat: legend ? 3 : 2 };
    if (group === 'firearm') return { dice: legend ? '1d6' : '1d4' };
    return undefined;
}
