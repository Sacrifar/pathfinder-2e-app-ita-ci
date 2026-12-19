/**
 * Ranger Hunt Prey: which creatures are designated as prey.
 *
 * The effects of Hunt Prey and of the hunter's edge (multiple attack penalty, skill/AC bonuses, precision damage)
 * are not computed here: they come from the Foundry class-feature rules, gated by the `self:effect:hunt-prey`
 * sheet toggle (situationalToggles.ts). The sheet has no target model, so the prey list is bookkeeping: the
 * rules apply to "your hunted prey" whichever creature it is.
 *
 * Number of prey (Hunt Prey: one; Double Prey: two; Triple Threat: three, or two/one plus allies it shares with,
 * which the sheet does not track).
 */

import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';

export interface HuntedPrey {
    targetId: string;
    targetName: string;
    startedAt: string; // ISO timestamp
    isHunted: boolean;
}

export interface HuntPreyState {
    prey: HuntedPrey[];
    maxPrey: number;
    activeAbilities: string[];
}

// Feat detection: stored as Foundry `_id` or as slug (see AGENTS.md, feat identifiers)
const DOUBLE_PREY = ['pbD4lfAPkK1NNag0', 'double-prey'];
const TRIPLE_THREAT = ['EHorYedQ8r05qAtk', 'triple-threat'];

const hasAnyFeat = (character: Character, ids: string[]): boolean =>
    getEffectiveFeats(character).some(f => ids.includes(f.featId));

export function getHuntPreyState(character: Character): HuntPreyState | undefined {
    return character.rangerHuntPrey;
}

export function getHuntedPrey(character: Character): HuntedPrey[] {
    return getHuntPreyState(character)?.prey || [];
}

export function getActivePreyCount(character: Character): number {
    return getHuntedPrey(character).filter(p => p.isHunted).length;
}

/** Creatures you can designate with one Hunt Prey: 1, 2 with Double Prey, 3 with Triple Threat. */
export function getMaxPrey(character: Character): number {
    if (hasAnyFeat(character, TRIPLE_THREAT)) return 3;
    if (hasAnyFeat(character, DOUBLE_PREY)) return 2;
    return 1;
}

/**
 * Designates a new prey. At the limit the oldest designation is dropped (Hunt Prey: "the prior creature loses the
 * designation"). Returns the character with the updated state (immutable).
 */
export function addPrey(character: Character, targetName: string, now: string = new Date().toISOString()): Character {
    const state = getHuntPreyState(character) || { prey: [], maxPrey: 1, activeAbilities: [] };
    const max = getMaxPrey(character);
    let active = state.prey.filter(p => p.isHunted);
    while (active.length >= max) active = active.slice(1);
    const name = targetName.trim() || `Prey ${active.length + 1}`;
    const entry: HuntedPrey = { targetId: `prey-${now}-${active.length}`, targetName: name, startedAt: now, isHunted: true };
    return { ...character, rangerHuntPrey: { ...state, maxPrey: max, prey: [...active, entry] } };
}

/** Removes the designation of one prey. */
export function removePrey(character: Character, targetId: string): Character {
    const state = getHuntPreyState(character);
    if (!state) return character;
    return { ...character, rangerHuntPrey: { ...state, prey: state.prey.filter(p => p.targetId !== targetId) } };
}
