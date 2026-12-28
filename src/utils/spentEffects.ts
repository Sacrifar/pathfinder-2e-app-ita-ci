/**
 * Effects of a single roll (Sure Strike: «the next attack roll», Bless Ally: «the next Will save»...): the roll that consumes the tick of the effect
 * (`OptionalRollModifier.endsEffect` = the effect instance) switches the effect off. Pure helpers; the hook that listens to the consumed ticks is
 * hooks/useSpentEffects.ts.
 */

import type { Character } from '../types';
import { deactivateEffect } from './effectActivation';
import { recalculateCharacter } from './characterRecalculator';
import type { OptionalRollModifier } from './situationalEffects';

/** Instances of the effects that the ticks a roll used switch off (each one once) */
export function effectsSpentBy(used: ReadonlyArray<Pick<OptionalRollModifier, 'endsEffect'>>): string[] {
    return [...new Set(used.flatMap(m => (m.endsEffect ? [m.endsEffect] : [])))];
}

/** Armed ticks whose effect is no longer on the sheet (switched off by hand, or spent by another roll): they must not double a roll any more */
export function armedTicksOfGoneEffects<T extends Pick<OptionalRollModifier, 'fromEffect'>>(armed: readonly T[], character: Character): T[] {
    return armed.filter(m => !!m.fromEffect && !(character.activeEffects ?? []).some(e => e.id === m.fromEffect));
}

/** The character without those effect instances (recalculated); the same object when there is nothing to switch off */
export function spendEffects(character: Character, instanceIds: readonly string[]): Character {
    const present = instanceIds.filter(id => (character.activeEffects ?? []).some(e => e.id === id));
    if (present.length === 0) return character;
    return recalculateCharacter(present.reduce((c, id) => deactivateEffect(c, id), character));
}
