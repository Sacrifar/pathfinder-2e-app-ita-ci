/**
 * Champion Simple Feats
 *
 * Helper functions for all Champion class feats (74+ feats).
 * These functions detect if a character has a specific feat and provide
 * information about its effects and benefits.
 *
 * Most Champion feats use FlatModifier rules from JSON data, but some
 * require special handling for unique mechanics.
 *
 * Feat Categories:
 * - Level 1: General feats (10 feats)
 * - Level 2: Oaths and reactions (6 feats)
 * - Level 4: Auras and utilities (10 feats)
 * - Level 6: Combat enhancements (4 feats)
 * - Level 8: Advanced features (9 feats)
 * - Level 10: Mid-level powers (7 feats)
 * - Level 12: Advanced auras and abilities (10 feats)
 * - Level 14: High-level powers (8 feats)
 * - Level 16: Mastery feats (4 feats)
 * - Level 18: Supreme powers (6 feats)
 * - Level 20: Paragon feats (6 feats)
 */

import type { Character } from '../types/character';
import { classFeatSlotOf } from './classFeatureOf';
import { getActiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId } from './featIdMatch';
import {
    hasExpandAura,
    hasAuraOfCourage,
    hasAuraOfDespair,
    hasAuraOfFaith,
    hasAuraOfLife,
    hasAuraOfRighteousness,
    hasAuraOfVengeance,
    hasAuraOfDetermination,
    hasAnchoringAura,
    hasExaltedReaction,
    hasRelentlessReaction,
} from './championReactionSystem';
import {
    hasBlessedArmament,
    hasBlessedShield,
    hasBlessedSwiftness,
    hasRadiantArmament,
    hasDivineArmament,
    hasShieldOfReckoning,
    hasShieldOfGrace,
    hasDivineReflexes,
    hasSwiftParagon,
} from './championBlessingSystem';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `featIdMatches` accepts both, so the detectors below do not depend on it.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS
// ============================================

export function hasBrilliantFlash(character: Character): boolean {
    return hasEffectiveFeat(character, 'brilliant-flash');
}

export function hasDesperatePrayer(character: Character): boolean {
    return hasEffectiveFeat(character, 'desperate-prayer');
}

export function hasFaithfulSteed(character: Character): boolean {
    return hasEffectiveFeat(character, 'faithful-steed');
}

export function hasIronRepercussions(character: Character): boolean {
    return hasEffectiveFeat(character, 'iron-repercussions');
}

export function hasNimbleReprisal(character: Character): boolean {
    return hasEffectiveFeat(character, 'nimble-reprisal');
}

export function hasOngoingSelfishness(character: Character): boolean {
    return hasEffectiveFeat(character, 'ongoing-selfishness');
}

export function hasUnimpededStep(character: Character): boolean {
    return hasEffectiveFeat(character, 'unimpeded-step');
}

export function hasWeightOfGuilt(character: Character): boolean {
    return hasEffectiveFeat(character, 'weight-of-guilt');
}

export function hasDeitysDomain(character: Character): boolean {
    return hasEffectiveFeat(character, 'deity\'s-domain');
}

export function hasDivineHealth(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-health');
}

export function hasOathOfTheAvenger(character: Character): boolean {
    return hasEffectiveFeat(character, 'oath-of-the-avenger');
}

export function hasOathOfTheDefender(character: Character): boolean {
    return hasEffectiveFeat(character, 'oath-of-the-defender');
}

export function hasOathOfTheSlayer(character: Character): boolean {
    return hasEffectiveFeat(character, 'oath-of-the-slayer');
}

export function hasVengefulOath(character: Character): boolean {
    return hasEffectiveFeat(character, 'vengeful-oath');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

export function hasAcceleratingTouch(character: Character): boolean {
    return hasEffectiveFeat(character, 'accelerating-touch');
}

export function hasAcclimatedMount(character: Character): boolean {
    return hasEffectiveFeat(character, 'acclimated-mount');
}

export function hasCruelty(character: Character): boolean {
    return hasEffectiveFeat(character, 'cruelty');
}

export function hasLightOfRevelation(character: Character): boolean {
    return hasEffectiveFeat(character, 'light-of-revelation');
}

export function hasSecurity(character: Character): boolean {
    return hasEffectiveFeat(character, 'security');
}

export function hasSunBlade(character: Character): boolean {
    return hasEffectiveFeat(character, 'sun-blade');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

export function hasLoyalWarhorse(character: Character): boolean {
    return hasEffectiveFeat(character, 'loyal-warhorse');
}

export function hasSmite(character: Character): boolean {
    return hasEffectiveFeat(character, 'smite');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

export function hasFaithfulStride(character: Character): boolean {
    return hasEffectiveFeat(character, 'faithful-stride');
}

export function hasGreaterCruelty(character: Character): boolean {
    return hasEffectiveFeat(character, 'greater-cruelty');
}

export function hasGreaterMercy(character: Character): boolean {
    return hasEffectiveFeat(character, 'greater-mercy');
}

export function hasGreaterSecurity(character: Character): boolean {
    return hasEffectiveFeat(character, 'greater-security');
}

export function hasHealMount(character: Character): boolean {
    return hasEffectiveFeat(character, 'heal-mount');
}

export function hasSacrificeArmor(character: Character): boolean {
    return hasEffectiveFeat(character, 'sacrifice-armor');
}

export function hasSenseHoliness(character: Character): boolean {
    return hasEffectiveFeat(character, 'sense-holiness');
}

export function hasSenseUnholiness(character: Character): boolean {
    return hasEffectiveFeat(character, 'sense-unholiness');
}

export function hasAdvancedDeitysDomain(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-deity\'s-domain');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

export function hasDevotedFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'devoted-focus');
}

export function hasImposingDestrier(character: Character): boolean {
    return hasEffectiveFeat(character, 'imposing-destrier');
}

export function hasResilientTouch(character: Character): boolean {
    return hasEffectiveFeat(character, 'resilient-touch');
}

export function hasSpectralAdvance(character: Character): boolean {
    return hasEffectiveFeat(character, 'spectral-advance');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

export function hasAfflictionMercy(character: Character): boolean {
    return hasEffectiveFeat(character, 'affliction-mercy');
}

export function hasAmplifyingTouch(character: Character): boolean {
    return hasEffectiveFeat(character, 'amplifying-touch');
}

export function hasBlessedCounterstrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'blessed-counterstrike');
}

export function hasChampionsSacrifice(character: Character): boolean {
    return hasEffectiveFeat(character, 'champion\'s-sacrifice');
}

export function hasDivineWall(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-wall');
}

export function hasEnforceOath(character: Character): boolean {
    return hasEffectiveFeat(character, 'enforce-oath');
}

export function hasGruesomeStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'gruesome-strike');
}

export function hasLastingDoubt(character: Character): boolean {
    return hasEffectiveFeat(character, 'lasting-doubt');
}

export function hasLiberatingStride(character: Character): boolean {
    return hasEffectiveFeat(character, 'liberating-stride');
}

export function hasPaleHorse(character: Character): boolean {
    return hasEffectiveFeat(character, 'pale-horse');
}

export function hasSteedsTopplingStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'steed\'s-toppling-strike');
}

export function hasGreaterInterpose(character: Character): boolean {
    return hasEffectiveFeat(character, 'greater-interpose');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

export function hasAuspiciousMount(character: Character): boolean {
    return hasEffectiveFeat(character, 'auspicious-mount');
}

export function hasInstrumentOfSlaughter(character: Character): boolean {
    return hasEffectiveFeat(character, 'instrument-of-slaughter');
}

export function hasInstrumentOfZeal(character: Character): boolean {
    return hasEffectiveFeat(character, 'instrument-of-zeal');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

export function hasCelestialForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'celestial-form');
}

export function hasFiendishForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'fiendish-form');
}

export function hasRejuvenatingTouch(character: Character): boolean {
    return hasEffectiveFeat(character, 'rejuvenating-touch');
}

export function hasRetributiveFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'retributive-focus');
}

export function hasSwiftRetribution(character: Character): boolean {
    return hasEffectiveFeat(character, 'swift-retribution');
}

export function hasUltimateMercy(character: Character): boolean {
    return hasEffectiveFeat(character, 'ultimate-mercy');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

export function hasArmamentParagon(character: Character): boolean {
    return hasEffectiveFeat(character, 'armament-paragon');
}

export function hasBanishingBlow(character: Character): boolean {
    return hasEffectiveFeat(character, 'banishing-blow');
}

export function hasEverdistantDefense(character: Character): boolean {
    return hasEffectiveFeat(character, 'everdistant-defense');
}

export function hasShieldParagon(character: Character): boolean {
    return hasEffectiveFeat(character, 'shield-paragon');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get all Champion feats for a character
 */
export function getChampionFeats(character: Character): string[] {
    // Dual Class: the Champion may be the second class (its feats in the 'secondClass' slot, also seen from its modal's view)
    const slot = classFeatSlotOf(character, 'Champion');
    if (!slot) return [];

    // getActiveFeats (senza filtro di livello): elenco dei talenti di classe, vede anche le voci pianificate
    return getActiveFeats(character)
        .filter(f => slot === 'secondClass' ? f.slotType === 'secondClass' : (f.slotType === 'class' || (f.source === 'class' && f.slotType !== 'secondClass')))
        .map(f => f.featId);
}

/**
 * Get the count of Champion feats
 */
export function getChampionFeatCount(character: Character): number {
    return getChampionFeats(character).length;
}

/**
 * Get Champion feats by level
 */
export function getChampionFeatsByLevel(character: Character, level: number): string[] {
    const active = getActiveFeats(character); // elenco per livello: vede anche le voci pianificate
    return getChampionFeats(character).filter(featId => {
        const feat = active.find(f => f.featId === featId);
        return feat && feat.level === level;
    });
}

/**
 * Check if character has any Champion mount-related feats
 */
export function hasMountFeats(character: Character): boolean {
    return (
        hasFaithfulSteed(character) ||
        hasAcclimatedMount(character) ||
        hasLoyalWarhorse(character) ||
        hasHealMount(character) ||
        hasImposingDestrier(character) ||
        hasSteedsTopplingStrike(character) ||
        hasPaleHorse(character) ||
        hasAuspiciousMount(character)
    );
}

/**
 * Check if character has any Champion mercy-related feats
 */
export function hasMercyFeats(character: Character): boolean {
    return (
        hasMercy(character) ||
        hasGreaterMercy(character) ||
        hasAfflictionMercy(character) ||
        hasUltimateMercy(character)
    );
}

/**
 * Check if character has any Champion cruelty-related feats (Tyrant)
 */
export function hasCrueltyFeats(character: Character): boolean {
    return (
        hasCruelty(character) ||
        hasGreaterCruelty(character)
    );
}

/**
 * Get all reaction-related feats
 */
export function getReactionFeats(character: Character): string[] {
    const reactionFeats: string[] = [];

    if (hasExaltedReaction(character)) reactionFeats.push('exalted-reaction');
    if (hasRelentlessReaction(character)) reactionFeats.push('relentless-reaction');
    if (hasDivineGrace(character)) reactionFeats.push('divine-grace');
    if (hasRetributiveFocus(character)) reactionFeats.push('retributive-focus');
    if (hasSwiftRetribution(character)) reactionFeats.push('swift-retribution');

    return reactionFeats;
}

/**
 * Get all aura-related feats
 */
export function getAuraFeats(character: Character): string[] {
    const auraFeats: string[] = [];

    if (hasExpandAura(character)) auraFeats.push('expand-aura');
    if (hasAuraOfCourage(character)) auraFeats.push('aura-of-courage');
    if (hasAuraOfDespair(character)) auraFeats.push('aura-of-despair');
    if (hasAuraOfFaith(character)) auraFeats.push('aura-of-faith');
    if (hasAuraOfLife(character)) auraFeats.push('aura-of-life');
    if (hasAuraOfRighteousness(character)) auraFeats.push('aura-of-righteousness');
    if (hasAuraOfVengeance(character)) auraFeats.push('aura-of-vengeance');
    if (hasAuraOfDetermination(character)) auraFeats.push('aura-of-determination');
    if (hasAnchoringAura(character)) auraFeats.push('anchoring-aura');

    return auraFeats;
}

/**
 * Get all blessing-related feats
 */
export function getBlessingFeats(character: Character): string[] {
    const blessingFeats: string[] = [];

    if (hasBlessedArmament(character)) blessingFeats.push('blessed-armament');
    if (hasBlessedShield(character)) blessingFeats.push('blessed-shield');
    if (hasBlessedSwiftness(character)) blessingFeats.push('blessed-swiftness');
    if (hasRadiantArmament(character)) blessingFeats.push('radiant-armament');
    if (hasDivineArmament(character)) blessingFeats.push('divine-armament');
    if (hasShieldOfReckoning(character)) blessingFeats.push('shield-of-reckoning');
    if (hasShieldOfGrace(character)) blessingFeats.push('shield-of-grace');
    if (hasDivineReflexes(character)) blessingFeats.push('divine-reflexes');
    if (hasSwiftParagon(character)) blessingFeats.push('swift-paragon');

    return blessingFeats;
}

/**
 * Get all oath-related feats
 */
export function getOathFeats(character: Character): string[] {
    const oathFeats: string[] = [];

    if (hasOathOfTheAvenger(character)) oathFeats.push('oath-of-the-avenger');
    if (hasOathOfTheDefender(character)) oathFeats.push('oath-of-the-defender');
    if (hasOathOfTheSlayer(character)) oathFeats.push('oath-of-the-slayer');
    if (hasVengefulOath(character)) oathFeats.push('vengeful-oath');
    if (hasEnforceOath(character)) oathFeats.push('enforce-oath');

    return oathFeats;
}

/**
 * Check if the character has the Deity's Domain feat
 */
export function hasDeityDomain(character: Character): boolean {
    return hasEffectiveFeat(character, 'deity\'s-domain');
}

/**
 * Check if the character has the Advanced Deity's Domain feat
 */
export function hasAdvancedDeityDomain(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-deity\'s-domain');
}

/**
 * Get total Champion feat count by level
 */
export function getChampionFeatCountByLevel(character: Character): Record<number, number> {
    const counts: Record<number, number> = {};
    const feats = getChampionFeats(character);
    const active = getActiveFeats(character); // contatore per livello: vede anche le voci pianificate

    for (const featId of feats) {
        const feat = active.find(f => f.featId === featId);
        if (feat) {
            counts[feat.level] = (counts[feat.level] || 0) + 1;
        }
    }

    return counts;
}

/**
 * Get a summary of all Champion systems
 */
export function getChampionSummary(character: Character): {
    totalFeats: number;
    reactionFeats: string[];
    auraFeats: string[];
    blessingFeats: string[];
    oathFeats: string[];
    mountFeats: boolean;
    mercyFeats: boolean;
    crueltyFeats: boolean;
    hasDomains: boolean;
} {
    return {
        totalFeats: getChampionFeatCount(character),
        reactionFeats: getReactionFeats(character),
        auraFeats: getAuraFeats(character),
        blessingFeats: getBlessingFeats(character),
        oathFeats: getOathFeats(character),
        mountFeats: hasMountFeats(character),
        mercyFeats: hasMercyFeats(character),
        crueltyFeats: hasCrueltyFeats(character),
        hasDomains: hasDeityDomain(character) || hasAdvancedDeityDomain(character),
    };
}

// ============================================
// LEVEL 2 FEATS
// ============================================

export function hasDivineGrace(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-grace');
}

export function hasMercy(character: Character): boolean {
    return hasEffectiveFeat(character, 'mercy');
}
