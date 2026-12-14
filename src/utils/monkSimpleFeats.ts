/**
 * Monk Simple Feats Utility Functions
 * Helper functions for detecting Monk feats (126+ feats)
 *
 * Only feats that exist in the data (Remaster) have a detector here: the pre-Remaster / invented ones (Abundant Step, Evasion, Kata Form,
 * Mind Palace, Quaking Palm, Slow Fall...) were removed (sf2-monk-slug-remaster): no feat, class feature or spell with those names exists in
 * src/data/pf2e and nothing called them.
 */

import { Character } from '@/types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its effective feats. A saved `featId` is the slug or the Foundry `_id` (AGENTS.md "Feat / item
 * identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS (All Stances)
// ============================================

export function hasWolfStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'wolf-stance');
}

export function hasTigerStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'tiger-stance');
}

export function hasCraneStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'crane-stance');
}

export function hasDragonStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'dragon-stance');
}

export function hasGorillaStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'gorilla-stance');
}

export function hasFloodStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'flood-stance');
}

export function hasRainOfEmbersStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'rain-of-embers-stance');
}

export function hasStokedFlameStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'stoked-flame-stance');
}

export function hasMountainStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'mountain-stance');
}

export function hasMonasticArcherStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'monastic-archer-stance');
}

export function hasReflectiveRippleStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'reflective-ripple-stance');
}

export function hasRushingGoatStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'rushing-goat-stance');
}

export function hasTwistingPetalStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'twisting-petal-stance');
}

export function hasStumblingStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'stumbling-stance');
}

export function hasQiSpells(character: Character): boolean {
    return hasEffectiveFeat(character, 'qi-spells');
}

export function hasMonasticWeaponry(character: Character): boolean {
    return hasEffectiveFeat(character, 'monastic-weaponry');
}

// ============================================
// LEVEL 2 FEATS
// ============================================

export function hasBrawlingFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'brawling-focus');
}

export function hasStunningBlows(character: Character): boolean {
    return hasEffectiveFeat(character, 'stunning-blows');
}

export function hasWaterfowlStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'waterfowl-stance');
}

export function hasShootingStarsStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'shooting-stars-stance');
}

export function hasAncestralWeaponry(character: Character): boolean {
    return hasEffectiveFeat(character, 'ancestral-weaponry');
}

export function hasCrushingGrab(character: Character): boolean {
    return hasEffectiveFeat(character, 'crushing-grab');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

export function hasFlurryOfManeuvers(character: Character): boolean {
    return hasEffectiveFeat(character, 'flurry-of-maneuvers');
}

export function hasFlyingKick(character: Character): boolean {
    return hasEffectiveFeat(character, 'flying-kick');
}

export function hasDeflectProjectile(character: Character): boolean {
    return hasEffectiveFeat(character, 'deflect-projectile');
}

export function hasGuardedMovement(character: Character): boolean {
    return hasEffectiveFeat(character, 'guarded-movement');
}

export function hasHarmonizeSelf(character: Character): boolean {
    return hasEffectiveFeat(character, 'harmonize-self');
}

export function hasElementalFist(character: Character): boolean {
    return hasEffectiveFeat(character, 'elemental-fist');
}

export function hasMountainStronghold(character: Character): boolean {
    return hasEffectiveFeat(character, 'mountain-stronghold');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

export function hasAdvancedQiSpells(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-qi-spells');
}

export function hasKiCuttingSight(character: Character): boolean {
    return hasEffectiveFeat(character, 'ki-cutting-sight');
}

export function hasWhirlingThrow(character: Character): boolean {
    return hasEffectiveFeat(character, 'whirling-throw');
}

export function hasWaterStep(character: Character): boolean {
    return hasEffectiveFeat(character, 'water-step');
}

export function hasMomentousCharge(character: Character): boolean {
    return hasEffectiveFeat(character, 'momentous-charge');
}

export function hasAdvancedMonasticWeaponry(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-monastic-weaponry');
}

export function hasCraneFlutter(character: Character): boolean {
    return hasEffectiveFeat(character, 'crane-flutter');
}

// hasPathToPerfection moved below to line 818 (duplicate)

export function hasSenseTheUnseen(character: Character): boolean {
    return hasEffectiveFeat(character, 'sense-the-unseen');
}

export function hasWildWindsInitiate(character: Character): boolean {
    return hasEffectiveFeat(character, 'wild-winds-initiate');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

export function hasClingingShadowsInitiate(character: Character): boolean {
    return hasEffectiveFeat(character, 'clinging-shadows-initiate');
}

export function hasMixedManeuver(character: Character): boolean {
    return hasEffectiveFeat(character, 'mixed-maneuver');
}

export function hasProjectileSnatching(character: Character): boolean {
    return hasEffectiveFeat(character, 'projectile-snatching');
}

export function hasPinningFire(character: Character): boolean {
    return hasEffectiveFeat(character, 'pinning-fire');
}

export function hasKaijuStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'kaiju-stance');
}

export function hasWallRun(character: Character): boolean {
    return hasEffectiveFeat(character, 'wall-run');
}

export function hasWakeToStrife(character: Character): boolean {
    return hasEffectiveFeat(character, 'wake-to-strife');
}

export function hasTangledForestStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'tangled-forest-stance');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

export function hasEntwinedEnergyKi(character: Character): boolean {
    return hasEffectiveFeat(character, 'entwined-energy-ki');
}

export function hasCobraEnvenom(character: Character): boolean {
    return hasEffectiveFeat(character, 'cobra-envenom');
}

export function hasFocusedShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'focused-shot');
}

export function hasWindJump(character: Character): boolean {
    return hasEffectiveFeat(character, 'wind-jump');
}

export function hasPrevailingPosition(character: Character): boolean {
    return hasEffectiveFeat(character, 'prevailing-position');
}

export function hasWindingFlow(character: Character): boolean {
    return hasEffectiveFeat(character, 'winding-flow');
}

export function hasPeafowlStrut(character: Character): boolean {
    return hasEffectiveFeat(character, 'peafowl-strut');
}

export function hasTongueOfSunAndMoon(character: Character): boolean {
    return hasEffectiveFeat(character, 'tongue-of-sun-and-moon');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/** Meditative Focus: Refocus regains all the Focus Points */
export function hasMeditativeFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'meditative-focus');
}

export function hasDisruptQi(character: Character): boolean {
    return hasEffectiveFeat(character, 'disrupt-qi');
}

export function hasSenseKi(character: Character): boolean {
    return hasEffectiveFeat(character, 'sense-ki');
}

export function hasDodgingRoll(character: Character): boolean {
    return hasEffectiveFeat(character, 'dodging-roll');
}

export function hasWaveSpiral(character: Character): boolean {
    return hasEffectiveFeat(character, 'wave-spiral');
}

export function hasImprovedKnockback(character: Character): boolean {
    return hasEffectiveFeat(character, 'improved-knockback');
}

export function hasWhirlingInTheSummerStorm(character: Character): boolean {
    return hasEffectiveFeat(character, 'whirling-in-the-summer-storm');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

export function hasWorldBreakingFootfall(character: Character): boolean {
    return hasEffectiveFeat(character, 'world-breaking-footfall');
}

export function hasWildWindsGust(character: Character): boolean {
    return hasEffectiveFeat(character, 'wild-winds-gust');
}

export function hasTangledForestRake(character: Character): boolean {
    return hasEffectiveFeat(character, 'tangled-forest-rake');
}

export function hasShatteringStrikeMonk(character: Character): boolean {
    return hasEffectiveFeat(character, 'shattering-strike-monk');
}

export function hasFlingingBlow(character: Character): boolean {
    return hasEffectiveFeat(character, 'flinging-blow');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

export function hasMasterQiSpells(character: Character): boolean {
    return hasEffectiveFeat(character, 'master-qi-spells');
}

export function hasFuseStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'fuse-stance');
}

export function hasWhirlingBladeStance(character: Character): boolean {
    return hasEffectiveFeat(character, 'whirling-blade-stance');
}

export function hasEnlightenedPresence(character: Character): boolean {
    return hasEffectiveFeat(character, 'enlightened-presence');
}

export function hasKiCenter(character: Character): boolean {
    return hasEffectiveFeat(character, 'qi-center');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

export function hasGrandmasterQiSpells(character: Character): boolean {
    return hasEffectiveFeat(character, 'grandmaster-qi-spells');
}

export function hasTriangleShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'triangle-shot');
}

export function hasSwiftRiver(character: Character): boolean {
    return hasEffectiveFeat(character, 'swift-river');
}

export function hasEffortlessReach(character: Character): boolean {
    return hasEffectiveFeat(character, 'effortless-reach');
}

export function hasLightningKi(character: Character): boolean {
    return hasEffectiveFeat(character, 'lightning-qi');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

export function hasEnduringQuickness(character: Character): boolean {
    return hasEffectiveFeat(character, 'enduring-quickness');
}

export function hasWakeOfDevastation(character: Character): boolean {
    return hasEffectiveFeat(character, 'wake-of-devastation');
}

export function hasImmortalTechniques(character: Character): boolean {
    return hasEffectiveFeat(character, 'immortal-techniques');
}

export function hasImpossibleTechnique(character: Character): boolean {
    return hasEffectiveFeat(character, 'impossible-technique');
}

// ============================================
// PATH TO PERFECTION FEATS
// ============================================

/**
 * Check if character has Path to Perfection feat
 */
export function hasPathToPerfection(character: Character): boolean {
    return hasEffectiveFeat(character, 'path-to-perfection');
}

// ============================================
// MOVEMENT FEATS
// ============================================

/**
 * Check if character can walk on liquids
 */
export function canWalkOnLiquids(character: Character): boolean {
    return hasWaterfowlStance(character);
}

/**
 * Check if character can wall run
 */
export function canWallRun(character: Character): boolean {
    return hasWallRun(character);
}

/**
 * Check if character can wind jump
 */
export function canWindJump(character: Character): boolean {
    return hasWindJump(character);
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get all Monk feat IDs organized by level
 */
export function getMonkFeatsByLevel(): Record<number, string[]> {
    return {
        1: [
            'wolf-stance', 'tiger-stance', 'crane-stance', 'dragon-stance',
            'gorilla-stance', 'flood-stance', 'rain-of-embers-stance', 'stoked-flame-stance',
            'mountain-stance', 'monastic-archer-stance', 'reflective-ripple-stance',
            'rushing-goat-stance', 'twisting-petal-stance', 'stumbling-stance',
            'qi-spells', 'monastic-weaponry',
        ],
        2: [
            'brawling-focus', 'stunning-blows', 'waterfowl-stance', 'shooting-stars-stance',
            'ancestral-weaponry', 'crushing-grab', 'stillness-of-the-forest',
            'calm-of-the-forest', 'slow-fall',
        ],
        4: [
            'flurry-of-maneuvers', 'flying-kick', 'deflect-projectile', 'guarded-movement',
            'harmonize-self', 'abundant-step', 'elemental-fist', 'kata-form',
            'evasion', 'mountain-stronghold',
        ],
        6: [
            'advanced-qi-spells', 'ki-cutting-sight', 'inner-fire-monk', 'whirling-throw',
            'water-step', 'momentous-charge', 'advanced-monastic-weaponry', 'crane-flutter',
            'path-to-perfection', 'ki-stand', 'ki-strike-burst', 'ki-strike-push',
            'unbalancing-wind', 'sense-the-unseen', 'wild-winds-initiate', 'mirrored-pose',
            'expansive-windmill', 'rebounding-form', 'iron-blood',
        ],
        8: [
            'clinging-shadows-initiate', 'mixed-maneuver', 'projectile-snatching', 'pinning-fire',
            'kaiju-stance', 'wall-run', 'wake-to-strife', 'tangled-forest-stance',
            'imitation-devilry', 'empty-body', 'mystic-resistance', 'resonant-reflections',
            'adamantine-mountain-soul', 'flowing-motion', 'disorienting-foil',
        ],
        10: [
            'entwined-energy-ki', 'cobra-envenom', 'focused-shot', 'wind-jump',
            'prevailing-position', 'winding-flow', 'peafowl-strut', 'tongue-of-sun-and-moon',
            'zen-transcendence', 'mind-palace', 'deflecting-burst', 'returning-obi',
        ],
        12: [
            'disrupt-qi', 'sense-ki', 'diamond-soul', 'dodging-roll',
            'wave-spiral', 'improved-knockback', 'focused-shot-12', 'whirling-in-the-summer-storm',
            'focused-deflection', 'elemental-resists', 'steady-from-the-storm', 'mystic-acuity',
            'fist-of-the-unbound-air',
        ],
        14: [
            'tongue-of-sun-and-moon-14', 'timeless-body', 'world-breaking-footfall', 'wild-winds-gust',
            'tangled-forest-rake', 'gentle-breeze', 'mystic-shadows', 'evasion-14',
            'ki-rush', 'form-of-the-flying-star', 'shattering-strike-monk', 'flinging-blow',
        ],
        16: [
            'master-qi-spells', 'fuse-stance', 'whirling-blade-stance', 'enlightened-presence',
            'qi-center', 'quaking-palm', 'fast-movement',
        ],
        18: [
            'grandmaster-qi-spells', 'triangle-shot', 'swift-river', 'effortless-reach',
            'ki-vibration', 'lightning-qi',
        ],
        20: [
            'enduring-quickness', 'wake-of-devastation', 'immortal-techniques',
            'impossible-technique', 'mastery-of-the-stars',
        ],
    };
}
