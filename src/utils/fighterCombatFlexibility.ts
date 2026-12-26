/**
 * Fighter Combat Flexibility System
 *
 * Combat Flexibility allows Fighters to temporarily gain additional fighter feats
 * each day, which can be changed during daily preparations.
 *
 * Key Features:
 * - Level 9: Combat Flexibility - gain 1 temporary fighter feat (8th level or lower)
 * - Level 15: Improved Flexibility (class feature) - 2 feats: the first up to 8th level, the second up to 14th
 * - Level 20: Ultimate Flexibility (feat) - 3 feats: up to 8th, 14th and 18th level
 * - Can use lower-level feats to meet prerequisites of higher-level temporary feats
 */

import type { Character, CharacterFeat } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getFeatById, getFeats } from '../data';
import type { LoadedFeat } from '../data/pf2e-loader';
import { checkPrerequisites } from './prereqValidator';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { withValidFeats } from './ignoredFeats';
import { recalculateProficiencies } from './recalcProficiencies';

/** Marker (grantedBy) of the feat entries mirrored into character.feats by Combat Flexibility. */
export const COMBAT_FLEXIBILITY_SOURCE = 'combat-flexibility';


// ============================================
// COMBAT FLEXIBILITY DATA TYPES
// ============================================

export interface TemporaryFeat {
    featId: string;
    level: number;
    sourceDate: string; // ISO date string of when this feat was selected
}

export interface FighterFlexibilityState {
    temporaryFeats: TemporaryFeat[];
    lastUpdateDate: string; // ISO date string of last daily preparation
}

// ============================================
// COMBAT FLEXIBILITY DETECTION
// ============================================

/**
 * Check if character has Combat Flexibility (Level 9 class feature)
 */
export function hasCombatFlexibility(character: Character): boolean {
    // Dual Class: the Fighter may be the second class
    return (character.level || 1) >= 9 && hasClassFeatureOf(character, 'Fighter');
}

/**
 * Check if character has Improved Flexibility (Level 15 class feature, not a feat)
 */
export function hasImprovedFlexibility(character: Character): boolean {
    return (character.level || 1) >= 15 && hasClassFeatureOf(character, 'Fighter');
}

/**
 * Check if character has Ultimate Flexibility (Level 20 feat)
 */
export function hasUltimateFlexibility(character: Character): boolean {
    return !!findUltimateFlexibilityEntry(character);
}

/** The Ultimate Flexibility feat entry, if taken at or below the current level (builder invariant: higher-level feats stay stored but inactive). */
function findUltimateFlexibilityEntry(character: Character): CharacterFeat | undefined {
    const level = character.level || 1;
    // Il controllo di livello e' qui sotto (la voce del livello 20 resta nel piano): solo gli inattivi si escludono
    return getEffectiveFeats(character).find(feat =>
        (feat.featId === 'ultimate-flexibility' || feat.featId === 'ultimateFlexibility' || feat.featId === 'sayRIHE2V6vuxr4r')
        && (feat.level ?? 20) <= level
    );
}

/**
 * Level at which the slot of the given position appears in the plan: Combat Flexibility (9), Improved Flexibility (15),
 * and the level of the Ultimate Flexibility feat for the third slot.
 */
export function getCombatFlexibilitySlotLevel(character: Character, position: number): number {
    if (position <= 0) return 9;
    if (position === 1) return 15;
    return findUltimateFlexibilityEntry(character)?.level ?? 20;
}

// ============================================
// COMBAT FLEXIBILITY LIMITS
// ============================================

/**
 * Get the number of temporary feats allowed by Combat Flexibility
 */
export function getCombatFlexibilityFeatCount(character: Character): number {
    if (!hasCombatFlexibility(character)) return 0;
    if (hasUltimateFlexibility(character)) return 3;
    if (hasImprovedFlexibility(character)) return 2;
    return 1; // Combat Flexibility (level 9)
}

/**
 * Get the maximum level for temporary feats based on their position
 * @param position - 0 = first feat, 1 = second feat, 2 = third feat (Ultimate Flexibility only)
 */
export function getCombatFlexibilityMaxLevel(character: Character, position: number): number {
    const hasUltimate = hasUltimateFlexibility(character);
    const hasImproved = hasImprovedFlexibility(character);

    if (hasUltimate) {
        // Level 20: 8th, 14th, 18th
        switch (position) {
            case 0: return 8;
            case 1: return 14;
            case 2: return 18;
            default: return 8;
        }
    } else if (hasImproved) {
        // Improved Flexibility (level 15): 8th, 14th
        return position === 1 ? 14 : 8;
    } else {
        // Combat Flexibility (level 9): 8th
        return 8;
    }
}

/**
 * Get all valid maximum levels for temporary feats
 */
export function getCombatFlexibilityMaxLevels(character: Character): number[] {
    const count = getCombatFlexibilityFeatCount(character);
    const levels: number[] = [];
    for (let i = 0; i < count; i++) {
        levels.push(getCombatFlexibilityMaxLevel(character, i));
    }
    return levels;
}

// ============================================
// COMBAT FLEXIBILITY STATE MANAGEMENT
// ============================================

/**
 * Get the Fighter flexibility state from character data
 */
export function getFighterFlexibilityState(character: Character): FighterFlexibilityState {
    return character.fighterFlexibility || {
        temporaryFeats: [],
        lastUpdateDate: new Date().toISOString(),
    };
}

/**
 * Check if temporary feats need to be refreshed (new day)
 */
export function needsCombatFlexibilityRefresh(character: Character): boolean {
    const state = getFighterFlexibilityState(character);
    const today = new Date().toISOString().split('T')[0];
    const lastUpdate = new Date(state.lastUpdateDate).toISOString().split('T')[0];
    return today !== lastUpdate;
}

/**
 * Check if a specific feat can be added as a temporary feat
 * @param character - The character to check
 * @param featId - The feat ID to check
 * @param position - The position (0, 1, or 2) for the temporary feat
 */
export function canAddTemporaryFeat(
    character: Character,
    featId: string,
    _position: number
): boolean {
    // Check if feat is already a permanent feat (effective: a permanent copy above the character's level has no effect yet)
    // (slug e _id Foundry sono la stessa voce: featIdMatches)
    const isPermanentFeat = getEffectiveFeats(character).some(f => featIdMatches(f.featId, featId));
    if (isPermanentFeat) return false;

    // Check if feat is already a temporary feat
    const state = getFighterFlexibilityState(character);
    const isTemporaryFeat = state.temporaryFeats.some(f => featIdMatches(f.featId, featId));
    if (isTemporaryFeat) return false;

    // Check level requirement
    // Note: We'd need to look up the feat's level from data
    // For now, we assume the caller has validated this

    return true;
}

/**
 * Add a temporary feat to the Fighter's flexibility state
 */
export function addTemporaryFeat(
    character: Character,
    featId: string,
    featLevel: number
): Character {
    const state = getFighterFlexibilityState(character);
    const maxCount = getCombatFlexibilityFeatCount(character);

    if (state.temporaryFeats.length >= maxCount) {
        throw new Error(`Cannot add more than ${maxCount} temporary feats`);
    }

    const position = state.temporaryFeats.length;
    const maxLevel = getCombatFlexibilityMaxLevel(character, position);

    if (featLevel > maxLevel) {
        throw new Error(`Feat level ${featLevel} exceeds maximum level ${maxLevel} for position ${position}`);
    }

    const newTemporaryFeat: TemporaryFeat = {
        featId,
        level: featLevel,
        sourceDate: new Date().toISOString(),
    };

    return {
        ...character,
        fighterFlexibility: {
            ...state,
            temporaryFeats: [...state.temporaryFeats, newTemporaryFeat],
            lastUpdateDate: new Date().toISOString(),
        },
    };
}

/**
 * Remove a temporary feat from the Fighter's flexibility state
 */
export function removeTemporaryFeat(character: Character, featId: string): Character {
    const state = getFighterFlexibilityState(character);
    return {
        ...character,
        fighterFlexibility: {
            ...state,
            // slug e _id Foundry sono lo stesso talento: si toglie anche con l'altra forma dell'id
            temporaryFeats: state.temporaryFeats.filter(f => !featIdMatches(f.featId, featId)),
            lastUpdateDate: new Date().toISOString(),
        },
    };
}

/**
 * Clear all temporary feats (for daily preparation reset)
 */
export function clearTemporaryFeats(character: Character): Character {
    return syncTemporaryFeats({
        ...character,
        fighterFlexibility: {
            temporaryFeats: [],
            lastUpdateDate: new Date().toISOString(),
        },
    });
}

/**
 * Mirror the chosen temporary feats into character.feats (grantedBy = combat-flexibility),
 * so every feat detector and the recalculation see them like normal feats.
 * Only the first N slots allowed by the current level/feats are mirrored; the stored choices
 * are never deleted (builder-mode invariant).
 */
export function syncTemporaryFeats(character: Character, mode: 'active' | 'plan' = 'active'): Character {
    // feats-grezzo: rigenerazione delle voci concesse (specchio dei talenti temporanei): deve vedere tutte le voci, anche inattive
    const hadMirrored = (character.feats || []).some(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
    // Nothing chosen and nothing mirrored: leave the character untouched (cheap path for every non-fighter recalculation)
    if (!hadMirrored && !character.fighterFlexibility?.temporaryFeats?.length) return character;
    const count = getCombatFlexibilityFeatCount(character);
    const slots = getFighterFlexibilityState(character).temporaryFeats.slice(0, count);
    // feats-grezzo: rigenerazione delle voci concesse: le voci non specchio (anche inattive) si conservano intatte
    const kept = (character.feats || []).filter(f => f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE);
    // Rebuild in slot order: a stale mirror from the previous preparation must never satisfy a prerequisite.
    // The resource plan still needs the saved choices, including the currently unavailable ones.
    const mirrored: CharacterFeat[] = [];
    for (const [position, tf] of slots.entries()) {
        if (!tf.featId) continue;
        if (mode === 'active') {
            const feat = getFeatById(tf.featId);
            const base = prerequisiteView({ ...character, feats: [...kept, ...mirrored] });
            if (!feat || characterHasEffectiveFeatId(base, tf.featId)
                || !eligibleForSlot(feat, getCombatFlexibilityMaxLevel(character, position), base)) continue;
        }
        mirrored.push({
            featId: tf.featId,
            level: getCombatFlexibilitySlotLevel(character, position), // level of the feature that grants the slot
            source: 'bonus' as const,
            // Come migrateCharacter (slotType = source): migrazione e ricalcolo danno la stessa voce (B723)
            slotType: 'bonus' as unknown as CharacterFeat['slotType'],
            choices: [],
            grantedBy: COMBAT_FLEXIBILITY_SOURCE,
        });
    }
    return { ...character, feats: [...kept, ...mirrored] };
}

// Saved ranks may be reset on load or belong to another level. Derive them from the
// permanent plan and accepted prefix only: a later slot cannot qualify an earlier one.
function prerequisiteView(plan: Character): Character {
    const view = recalculateProficiencies(withValidFeats(plan));
    return { ...view, feats: getEffectiveFeats(view) };
}

function eligibleForSlot(feat: LoadedFeat, maxLevel: number, base: Character): boolean {
    return feat.category === 'class' && feat.traits.includes('fighter') && feat.level <= maxLevel
        && checkPrerequisites(feat, base).met;
}

function featKey(f: LoadedFeat): string {
    return f.rawId || f.id;
}

function ownedFeatKeys(character: Character): Set<string> {
    // Stessa deduplica di syncTemporaryFeats e di canAddTemporaryFeat: voci effettive, senza lo specchio dei talenti temporanei
    return new Set(getEffectiveFeats(character)
        .filter(f => f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE)
        .map(f => f.featId));
}

/**
 * Fighter feats choosable for a Combat Flexibility slot: class feats with the fighter trait,
 * level up to the slot's maximum, not already owned, prerequisites met (earlier slots count).
 */
export function getEligibleFlexibilityFeats(character: Character, position: number): LoadedFeat[] {
    const maxLevel = getCombatFlexibilityMaxLevel(character, position);
    const owned = ownedFeatKeys(character);
    const state = getFighterFlexibilityState(character);
    // Only earlier slots can satisfy prerequisites of this one
    const earlier = state.temporaryFeats.slice(0, position);
    const prepared = syncTemporaryFeats({
        ...character,
        fighterFlexibility: { ...state, temporaryFeats: earlier },
    });
    // Daily preparations use today's level. The slot level only locates the choice in the plan.
    const base = prerequisiteView(prepared);
    const ownedSlugs = new Set([...owned]);
    return getFeats()
        .filter(f => !ownedSlugs.has(f.id) && !(f.rawId && ownedSlugs.has(f.rawId))
            && !state.temporaryFeats.some((tf, i) => i !== position && (tf.featId === f.id || tf.featId === f.rawId))
            && eligibleForSlot(f, maxLevel, base))
        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/**
 * Choose (or clear, with null) the temporary feat of a slot. Validates level and eligibility;
 * returns the character unchanged when the choice is not allowed.
 */
export function setTemporaryFeat(character: Character, position: number, featId: string | null): Character {
    if (position < 0 || position >= getCombatFlexibilityFeatCount(character)) return character;
    const state = getFighterFlexibilityState(character);
    const slots = state.temporaryFeats.slice();
    while (slots.length <= position) slots.push({ featId: '', level: 0, sourceDate: new Date().toISOString() });
    if (featId === null) {
        slots[position] = { featId: '', level: 0, sourceDate: new Date().toISOString() };
    } else {
        const feat = getEligibleFlexibilityFeats(character, position).find(f => f.id === featId || f.rawId === featId);
        if (!feat) return character;
        slots[position] = { featId: featKey(feat), level: feat.level, sourceDate: new Date().toISOString() };
    }
    while (slots.length && !slots[slots.length - 1].featId) slots.pop();
    return syncTemporaryFeats({
        ...character,
        fighterFlexibility: { temporaryFeats: slots, lastUpdateDate: new Date().toISOString() },
    });
}

/**
 * Check if a specific feat is a temporary feat granted by Combat Flexibility
 */
export function isTemporaryFeat(character: Character, featId: string): boolean {
    const state = getFighterFlexibilityState(character);
    return state.temporaryFeats.some(tf => featIdMatches(tf.featId, featId));
}

/**
 * Get temporary feat info for UI display
 */
export interface TemporaryFeatInfo {
    featId: string;
    level: number;
    maxAllowedLevel: number;
    canBeUsedForPrerequisites: boolean;
}

/**
 * Get all temporary feats with their info for UI display
 */
export function getTemporaryFeatInfo(character: Character): TemporaryFeatInfo[] {
    const state = getFighterFlexibilityState(character);
    return state.temporaryFeats.map((tf, index) => ({ tf, index })).filter(({ tf }) => !!tf.featId).map(({ tf, index }) => ({
        featId: tf.featId,
        level: tf.level,
        maxAllowedLevel: getCombatFlexibilityMaxLevel(character, index),
        canBeUsedForPrerequisites: index === 0 ||
            (index === 1 && hasImprovedFlexibility(character)) ||
            (index === 2 && hasUltimateFlexibility(character)),
    }));
}

/**
 * Get Combat Flexibility summary for UI display
 */
export interface CombatFlexibilitySummary {
    hasFlexibility: boolean;
    hasImproved: boolean;
    hasUltimate: boolean;
    featCount: number;
    currentCount: number;
    maxLevels: number[];
    needsRefresh: boolean;
}

/**
 * Get a summary of Combat Flexibility state for UI display
 */
export function getCombatFlexibilitySummary(character: Character): CombatFlexibilitySummary {
    const state = getFighterFlexibilityState(character);
    return {
        hasFlexibility: hasCombatFlexibility(character),
        hasImproved: hasImprovedFlexibility(character),
        hasUltimate: hasUltimateFlexibility(character),
        featCount: getCombatFlexibilityFeatCount(character),
        currentCount: state.temporaryFeats.filter(tf => !!tf.featId).length,
        maxLevels: getCombatFlexibilityMaxLevels(character),
        needsRefresh: needsCombatFlexibilityRefresh(character),
    };
}
