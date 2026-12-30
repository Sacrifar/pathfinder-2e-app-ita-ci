/**
 * Rune Ward (Runesmith, level 1, reaction). Trigger: you are targeted by a spell. Requirements: trained in the skill of the
 * triggering spell's tradition (Arcana arcane, Nature primal, Occultism occult, Religion divine). Effect: +1 circumstance bonus to
 * your saving throw and AC against that spell.
 *
 * The bonus depends on the spell (its tradition) and lasts for that one spell, so it is never always on. It is a toggle in the situational
 * panel: the player turns it on when using the reaction against the incoming spell (the toggle is the declaration that the spell is of a
 * tradition they are trained in, which the roll cannot know), and off when the spell is resolved. The Foundry rule has the predicate
 * `item:type:spell` + the tradition trait, which no sheet roll can evaluate: the number is applied here, by the toggle.
 */
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveToggles } from './situationalToggles';
import { getEffectiveFeats } from './featSlotUsage';

export const RUNE_WARD_TOGGLE = 'rune-ward';
const RUNE_WARD_SLUG = 'rune-ward';
const RUNE_WARD_BONUS = 1;

/** The character has Rune Ward at the current level. */
export function hasRuneWard(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === RUNE_WARD_SLUG || getFeatById(f.featId)?.id === RUNE_WARD_SLUG);
}

/** The reaction is in use: Rune Ward held and its toggle on. */
export function isRuneWardActive(character: Character): boolean {
    return hasRuneWard(character) && getEffectiveToggles(character).has(RUNE_WARD_TOGGLE);
}

/** Selectors (our bonus selectors) the +1 circumstance bonus applies to: AC and every saving throw. */
export const RUNE_WARD_SELECTORS = ['ac', 'all-saves'] as const;

export const RUNE_WARD_VALUE = RUNE_WARD_BONUS;
