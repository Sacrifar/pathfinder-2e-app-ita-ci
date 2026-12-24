/**
 * Psychic Feat Detection Functions
 * Helper functions to detect Psychic class feats
 *
 * One detector per Psychic class feat of the data (Remaster), all through `hasEffectiveFeat`: the saved feat is recognised by slug AND by
 * Foundry `_id` (AGENTS.md "Feat / item identifiers"). The slugs are the loader's (apostrophes and `!` included: `dark-persona's-presence`,
 * `no!!!`).
 */

import { Character } from '@/types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS
// ============================================

export function hasAncestralMind(character: Character): boolean {
    return hasEffectiveFeat(character, 'ancestral-mind');
}

export function hasCounterThought(character: Character): boolean {
    return hasEffectiveFeat(character, 'counter-thought');
}

export function hasMentalBuffer(character: Character): boolean {
    return hasEffectiveFeat(character, 'mental-buffer');
}

export function hasPsychicRapport(character: Character): boolean {
    return hasEffectiveFeat(character, 'psychic-rapport');
}

// ============================================
// LEVEL 2 FEATS
// ============================================

export function hasMentalBalm(character: Character): boolean {
    return hasEffectiveFeat(character, 'mental-balm');
}

export function hasPsiBurst(character: Character): boolean {
    return hasEffectiveFeat(character, 'psi-burst');
}

export function hasWarpSpace(character: Character): boolean {
    return hasEffectiveFeat(character, 'warp-space');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

export function hasAstralTether(character: Character): boolean {
    return hasEffectiveFeat(character, 'astral-tether');
}

export function hasHomingBeacon(character: Character): boolean {
    return hasEffectiveFeat(character, 'homing-beacon');
}

export function hasPsiStrikes(character: Character): boolean {
    return hasEffectiveFeat(character, 'psi-strikes');
}

export function hasThoughtformSummoning(character: Character): boolean {
    return hasEffectiveFeat(character, 'thoughtform-summoning');
}

export function hasViolentUnleash(character: Character): boolean {
    return hasEffectiveFeat(character, 'violent-unleash');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

export function hasInertialBarrier(character: Character): boolean {
    return hasEffectiveFeat(character, 'inertial-barrier');
}

export function hasParallelBreakthrough(character: Character): boolean {
    return hasEffectiveFeat(character, 'parallel-breakthrough');
}

export function hasSixthSense(character: Character): boolean {
    return hasEffectiveFeat(character, 'sixth-sense');
}

export function hasStrainMind(character: Character): boolean {
    return hasEffectiveFeat(character, 'strain-mind');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

export function hasBrainDrain(character: Character): boolean {
    return hasEffectiveFeat(character, 'brain-drain');
}

export function hasDarkPersonasPresence(character: Character): boolean {
    return hasEffectiveFeat(character, 'dark-persona\'s-presence');
}

export function hasMentalStatic(character: Character): boolean {
    return hasEffectiveFeat(character, 'mental-static');
}

export function hasRemovePresence(character: Character): boolean {
    return hasEffectiveFeat(character, 'remove-presence');
}

export function hasThoughtsense(character: Character): boolean {
    return hasEffectiveFeat(character, 'thoughtsense');
}

export function hasWhisperingSteps(character: Character): boolean {
    return hasEffectiveFeat(character, 'whispering-steps');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

export function hasDreamGuise(character: Character): boolean {
    return hasEffectiveFeat(character, 'dream-guise');
}

export function hasEmotionalSurge(character: Character): boolean {
    return hasEffectiveFeat(character, 'emotional-surge');
}

export function hasImposeOrderPsychic(character: Character): boolean {
    return hasEffectiveFeat(character, 'impose-order-psychic');
}

export function hasScourTheLibrary(character: Character): boolean {
    return hasEffectiveFeat(character, 'scour-the-library');
}

export function hasSignatureSpellExpansionPsychic(character: Character): boolean {
    return hasEffectiveFeat(character, 'signature-spell-expansion-psychic');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

export function hasAmpFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'amp-focus');
}

export function hasForeseenFailure(character: Character): boolean {
    return hasEffectiveFeat(character, 'foreseen-failure');
}

export function hasNo(character: Character): boolean {
    return hasEffectiveFeat(character, 'no!!!');
}

export function hasPsiCatastrophe(character: Character): boolean {
    return hasEffectiveFeat(character, 'psi-catastrophe');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

export function hasConsciousSpellSpecialization(character: Character): boolean {
    return hasEffectiveFeat(character, 'conscious-spell-specialization');
}

export function hasDeepRoots(character: Character): boolean {
    return hasEffectiveFeat(character, 'deep-roots');
}

export function hasShatterSpace(character: Character): boolean {
    return hasEffectiveFeat(character, 'shatter-space');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

export function hasConstantLevitation(character: Character): boolean {
    return hasEffectiveFeat(character, 'constant-levitation');
}

export function hasTargetOfPsychicIre(character: Character): boolean {
    return hasEffectiveFeat(character, 'target-of-psychic-ire');
}

export function hasWanderingThoughts(character: Character): boolean {
    return hasEffectiveFeat(character, 'wandering-thoughts');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

export function hasAllInYourHead(character: Character): boolean {
    return hasEffectiveFeat(character, 'all-in-your-head');
}

export function hasCranialDetonation(character: Character): boolean {
    return hasEffectiveFeat(character, 'cranial-detonation');
}

export function hasTwinPsyche(character: Character): boolean {
    return hasEffectiveFeat(character, 'twin-psyche');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

export function hasAutonomicPsychicAction(character: Character): boolean {
    return hasEffectiveFeat(character, 'autonomic-psychic-action');
}

export function hasBecomeThought(character: Character): boolean {
    return hasEffectiveFeat(character, 'become-thought');
}

export function hasMindOverMatter(character: Character): boolean {
    return hasEffectiveFeat(character, 'mind-over-matter');
}

export function hasUnlimitedPotential(character: Character): boolean {
    return hasEffectiveFeat(character, 'unlimited-potential');
}

// ============================================
// UTILITY FUNCTIONS FOR FEAT EFFECTS
// ============================================

/**
 * Get Mental Buffer resistance
 */
export function getMentalBufferResistance(character: Character): number {
    if (!hasMentalBuffer(character)) {
        return 0;
    }

    const level = character.level || 0;
    const isPsycheUnleashed = character.psychicUnleashPsyche?.isActive || false;

    // Resistance is half level (min 1), or full level while Psyche is Unleashed
    if (isPsycheUnleashed) {
        return level;
    }

    return Math.max(1, Math.floor(level / 2));
}

/**
 * Get Psychic Rapport circumstance bonus
 */
export function hasPsychicRapportActive(character: Character): boolean {
    // This would need to track if a mental spell was cast last turn
    // For now, return true if the feat is known
    return hasPsychicRapport(character);
}

/**
 * Get Psi Burst damage
 */
export function getPsiBurstDamage(character: Character): string {
    const level = character.level || 1;
    const diceCount = Math.ceil(level / 2);
    return `${diceCount}d4`;
}

/**
 * Get Conscious Spell Specialist spell DC bonus
 */
export function getConsciousSpellSpecializationBonus(character: Character): number {
    if (!hasConsciousSpellSpecialization(character)) {
        return 0;
    }

    // +1 circumstance bonus to spell DC for amped unique psi cantrips
    return 1;
}

/**
 * Check if Psychic can use psyche actions
 */
export function canUsePsychicActions(character: Character): boolean {
    return character.psychicUnleashPsyche?.isActive || false;
}

/**
 * Check if Wandering Thoughts is active
 */
export function hasWanderingThoughtsActive(character: Character): boolean {
    // This would need to track if amped cantrip was cast
    return hasWanderingThoughts(character);
}

/**
 * Get the number of extra signature spells from Signature Spell Expansion: «You gain two additional signature spells, each of which must
 * have a minimum rank of 3rd or lower» (the feat is level 10; it grants two at once, not a number that grows with the level).
 */
export function getPsychicSignatureSpellExpansion(character: Character): number {
    return hasSignatureSpellExpansionPsychic(character) ? 2 : 0;
}
