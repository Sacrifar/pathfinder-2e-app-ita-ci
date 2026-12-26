import { getFeatById } from '../data/pf2e-loader';
/**
 * Ghost Archetype Utilities
 *
 * This module handles the mechanics for the Ghost archetype,
 * which is for characters who have died and returned as ghosts.
 *
 * Note: This is a rare archetype from Pathfinder Book of the Dead
 * that represents a character who has died and become a ghost.
 *
 * Key Features:
 * - Ghost, spirit, undead, and incorporeal traits
 * - Floating (fly speed instead of land speed)
 * - Item transmutation (incorporating items into ghost form)
 * - Unarmed attacks deal void damage
 * - Ties that Bind (bound site and unfinished business)
 */

import type { Character, CharacterFeat } from '../types';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Ghost archetype data
 * Note: This is stored per-character for ghost characters
 */
export interface GhostData {
    boundSite?: string;         // Location that tethers the ghost to the physical world
    unfinishedBusiness?: string; // Business keeping the ghost from passing on
    incorporatedItems?: string[]; // Items transmuted into ghost form
}

/**
 * Check if character has Ghost Dedication feat
 */
export function hasGhostDedication(character: Character): boolean {
    // getEffectiveFeats (non inattivi); il controllo di livello e' quello proprio del file
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'ghost-dedication' || getFeatById(feat.featId)?.id === 'ghost-dedication') &&
        feat.level <= character.level
    );
}

/**
 * Get the Ghost Dedication feat
 */
export function getGhostDedication(character: Character): CharacterFeat | undefined {
    return getEffectiveFeats(character).find(feat =>
        (feat.featId === 'ghost-dedication' || getFeatById(feat.featId)?.id === 'ghost-dedication') &&
        feat.level <= character.level
    );
}

/**
 * Check if character has Pass Through feat
 * Allows passing through solid objects
 */
export function hasPassThrough(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'pass-through' || getFeatById(feat.featId)?.id === 'pass-through') &&
        feat.level <= character.level
    );
}

/**
 * Get Ghost archetype summary for display
 */
export function getGhostSummary(character: Character): {
    hasDedication: boolean;
    hasPassThrough: boolean;
    boundSite?: string;
    unfinishedBusiness?: string;
} {
    const dedication = getGhostDedication(character);

    // Parse choices from string format "key:value"
    const boundSiteChoice = dedication?.choices?.find(c => c.startsWith('boundSite:'));
    const unfinishedBusinessChoice = dedication?.choices?.find(c => c.startsWith('unfinishedBusiness:'));

    return {
        hasDedication: hasGhostDedication(character),
        hasPassThrough: hasPassThrough(character),
        boundSite: dedication?.choiceMap?.boundSite || boundSiteChoice?.slice('boundSite:'.length),
        unfinishedBusiness: dedication?.choiceMap?.unfinishedBusiness || unfinishedBusinessChoice?.slice('unfinishedBusiness:'.length),
    };
}

/**
 * Ghost archetype feat IDs for reference (only slugs that exist in the data: the other ghost feats are Ghost Flight, Ghostly Condemnation,
 * Ghostly Grasp, Ghostly Resistance, Haunting Memories, Headless Haunt, Klingegeist, Rejuvenation, Frightful Moan, Fling Head, Unlimited Ghost Flight)
 */
export const GHOST_FEAT_IDS = {
    DEDICATION: 'ghost-dedication',
    PASS_THROUGH: 'pass-through',
} as const;

/**
 * Ghost traits
 * These are automatically applied when a character becomes a ghost
 */
export const GHOST_TRAITS = ['ghost', 'incorporeal', 'spirit', 'undead'] as const;

/**
 * Ghost unarmed attack changes:
 * - Unarmed attacks become magical
 * - Deal void damage instead of normal type
 * - Gain ghost touch property rune
 */
export interface GhostUnarmedChanges {
    magical: boolean;
    damageType: 'void';
    propertyRunes: string[];
}

/**
 * Get ghost unarmed attack changes
 */
export function getGhostUnarmedChanges(character: Character): GhostUnarmedChanges | null {
    if (!hasGhostDedication(character)) return null;

    return {
        magical: true,
        damageType: 'void',
        propertyRunes: ['ghost-touch'],
    };
}
