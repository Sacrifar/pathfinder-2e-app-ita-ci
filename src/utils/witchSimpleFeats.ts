/**
 * Witch Simple Feats
 *
 * This file contains helper functions for detecting Witch class feats.
 * Most Witch feats use JSON-based rules (FlatModifier, etc.) and work through
 * the existing feat processing system. These functions provide feat detection
 * for UI display and conditional logic.
 */

import { Character } from '@/types/character';
import { isWitchClass } from './witchClass';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { getSpellcastingStats } from './spellStats';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

/** Slug senza apostrofi del talento (gli id Foundry hanno l'apostrofo: "witch's-armaments"; rawId risolto allo slug). */
function plainSlug(featId: string): string {
    return (getFeatById(featId)?.id ?? featId).replace(/['’]/g, '');
}
/** featId e' il talento con questo slug (senza apostrofi), anche se salvato come rawId. */
function isFeat(featId: string, slug: string): boolean {
    return plainSlug(featId) === slug;
}

// ============================================================================
// LEVEL 1 FEATS
// ============================================================================

/**
 * Cackle (Level 1)
 * Learn the Cackle hex, which extends duration of other hexes
 */
export function hasCackle(character: Character): boolean {
    return hasEffectiveFeat(character, 'cackle');
}

/**
 * Witch's Armaments (Level 1)
 * Gain unarmed attack: Eldritch Nails, Iron Teeth, or Living Hair
 * Can be taken multiple times
 */
export function hasWitchsArmaments(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-armaments'));
}

/**
 * Count Witch's Armaments choices
 */
export function getWitchsArmamentsCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => isFeat(f.featId, 'witchs-armaments')).length;
}

/**
 * Check if has specific Witch's Armament type
 */
export function hasWitchsArmamentType(character: Character, type: 'nails' | 'teeth' | 'hair'): boolean {
    return getEffectiveFeats(character).some(f =>
        isFeat(f.featId, 'witchs-armaments') && f.choices?.includes(type)
    );
}

/**
 * Wortwitch (Level 1)
 * Bonus to certain skills when holding a witch's staff
 */
export function hasWortwitch(character: Character): boolean {
    return hasEffectiveFeat(character, 'wortwitch');
}

/**
 * Cauldron (Level 1)
 * Can create oils and potions during daily preparations
 */
export function hasCauldron(character: Character): boolean {
    return hasEffectiveFeat(character, 'cauldron');
}

/**
 * Get number of temporary items from Cauldron
 * Based on spellcasting proficiency
 */
export function getCauldronTemporaryItemCount(character: Character): number {
    if (!hasCauldron(character)) return 0;
    // Foundry `CraftingAbility` maxSlots: ternary(rank == 4, 3, ternary(rank == 3, 2, 1)) on the spell DC rank ("If you have master proficiency in spell DC,
    // you can create a batch of two temporary oils or potions ..., and if you have legendary proficiency, three"). The effective rank: the one base statistic.
    const rank = character.spellcasting ? getSpellcastingStats(character).proficiency : 'untrained';
    return rank === 'legendary' ? 3 : rank === 'master' ? 2 : 1;
}

/**
 * Familiar's Language (Level 2)
 * Familiar learns a language you know
 */
export function hasFamiliarsLanguage(character: Character): boolean {
    return hasEffectiveFeat(character, 'familiar\'s-language');
}

/**
 * Scatter Swarm (Level 2)
 * Familiar can transform into a swarm
 */
export function hasScatterSwarm(character: Character): boolean {
    return hasEffectiveFeat(character, 'scatter-swarm');
}

// ============================================================================
// LEVEL 4 FEATS
// ============================================================================

/**
 * Improved Familiar (Level 4)
 * Familiar becomes more powerful
 */
export function hasImprovedFamiliar(character: Character): boolean {
    return hasEffectiveFeat(character, 'improved-familiar-witch');
}

/**
 * Rites of Convocation (Level 4)
 * Can perform ritual to gain temporary bonuses
 */
export function hasRitesOfConvocation(character: Character): boolean {
    return hasEffectiveFeat(character, 'rites-of-convocation');
}

/**
 * Sympathetic Strike (Level 4)
 * Use voodoo doll to target creatures at range
 */
export function hasSympatheticStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'sympathetic-strike');
}

/**
 * Portents of the Haruspex (Level 4)
 * Gain haruspex divination abilities
 */
export function hasPortentsOfTheHaruspex(character: Character): boolean {
    return hasEffectiveFeat(character, 'portents-of-the-haruspex');
}

/**
 * Witch's Charge (Level 6)
 * Store spells in items for allies to use
 */
export function hasWitchsCharge(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-charge'));
}

/**
 * Wild Witch's Armaments (Level 6)
 * Upgrade Witch's Armaments damage dice
 */
export function hasWildWitchsArmaments(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'wild-witchs-armaments'));
}

/**
 * Ceremonial Knife (Level 6)
 * Use athame for focus spells
 */
export function hasCeremonialKnife(character: Character): boolean {
    return hasEffectiveFeat(character, 'ceremonial-knife');
}

// ============================================================================
// LEVEL 8 FEATS
// ============================================================================

/**
 * Stitched Familiar (Level 8)
 * Familiar gains additional ability
 */
export function hasStitchedFamiliar(character: Character): boolean {
    return hasEffectiveFeat(character, 'stitched-familiar');
}

/**
 * Witch's Bottle (Level 8)
 * Store hex in bottle for later use
 */
export function hasWitchsBottle(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-bottle'));
}

/**
 * Murksight (Level 8)
 * See through magical darkness
 */
export function hasMurksight(character: Character): boolean {
    return hasEffectiveFeat(character, 'murksight');
}

/**
 * Spirit Familiar (Level 8)
 * Familiar can become incorporeal
 */
function isSpiritFamiliarFeat(featId: string): boolean {
    // migrateFeatIds() uses the name slug for "Spirit Familiar (Witch)": slug and _id both resolve through featIdMatches.
    // 'spirit-familiar' is NOT a slug of the data (getFeatById returns undefined); it was already accepted here (and is covered by
    // witchSimpleFeats.slug.test) for sheets that stored the unsuffixed name, so it is kept as it was.
    return featIdMatches(featId, 'spirit-familiar-witch') ||
           featId === 'spirit-familiar';
}

export function hasSpiritFamiliar(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isSpiritFamiliarFeat(f.featId));
}

/**
 * Syu-Tak-Nwas: Hexed Locks (Level 8)
 * Hair-based abilities enhancement
 */
export function hasSyuTakNwasHexedLocks(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'syu-tak-nwas-hexed-locks'));
}

/**
 * Double-Double (Level 10)
 * Can brew two potions during daily preparations
 */
export function hasDoubleDouble(character: Character): boolean {
    return hasEffectiveFeat(character, 'double,-double');
}

/**
 * Witch's Communion (Level 10)
 * Commune with patron for information
 */
export function hasWitchsCommunion(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-communion'));
}

// ============================================================================
// LEVEL 12 FEATS
// ============================================================================

/**
 * Hex Focus (Level 12)
 * Refocus completely refills focus pool
 */
export function hasHexFocus(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'hex-focus') && (f.level ?? 1) <= (character.level || 1));
}

/** Punti Focus dopo un Refocus: Hex Focus riempie tutta la riserva, altrimenti +1. */
export function getFocusAfterRefocus(character: Character, current: number, max: number): number {
    return isWitchClass(character) && hasHexFocus(character) ? max : Math.min(current + 1, max);
}

/**
 * Witch's Broom (Level 12)
 * Gain flying broom
 */
export function hasWitchsBroom(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-broom'));
}

/**
 * Coven Spell (Level 12)
 * Can cast coven rituals with other witches
 */
export function hasCovenSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'coven-spell');
}

/**
 * Familiar's Eyes (Level 12)
 * See through familiar's senses
 */
export function hasFamiliarsEyes(character: Character): boolean {
    return hasEffectiveFeat(character, 'familiar\'s-eyes');
}

// ============================================================================
// LEVEL 14 FEATS
// ============================================================================

/**
 * Rites of Transfiguration (Level 14)
 * Familiar can change form
 */
export function hasRitesOfTransfiguration(character: Character): boolean {
    return hasEffectiveFeat(character, 'rites-of-transfiguration');
}

/**
 * Patron's Presence (Level 14)
 * Patron manifests to aid you
 */
export function hasPatronsPresence(character: Character): boolean {
    return hasEffectiveFeat(character, 'patron\'s-presence');
}

// ============================================================================
// LEVEL 16 FEATS
// ============================================================================

/**
 * Siphon Power (Level 16)
 * Drain power from foes to empower hexes
 */
export function hasSiphonPower(character: Character): boolean {
    return hasEffectiveFeat(character, 'siphon-power');
}

// ============================================================================
// LEVEL 18 FEATS
// ============================================================================

/**
 * Split Hex (Level 18)
 * Apply hex to two targets
 */
export function hasSplitHex(character: Character): boolean {
    return hasEffectiveFeat(character, 'split-hex');
}

/**
 * Patron's Claim (Level 18)
 * Patron's power protects you from death
 */
export function hasPatronsClaim(character: Character): boolean {
    return hasEffectiveFeat(character, 'patron\'s-claim');
}

// ============================================================================
// LEVEL 20 FEATS
// ============================================================================

/**
 * Witch's Hut (Level 20)
 * Create extradimensional dwelling
 */
export function hasWitchsHut(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'witchs-hut'));
}

/**
 * Patron's Truth (Level 20)
 * Learn true nature of patron
 */
export function hasPatronsTruth(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'patrons-truth') && (f.level ?? 1) <= (character.level || 1));
}

/**
 * Hex Master (Level 20)
 * Can cast two hexes per round
 */
export function hasHexMaster(character: Character): boolean {
    return hasEffectiveFeat(character, 'hex-master');
}

/**
 * Demon's Hair (Level 20)
 * Advanced hair-based abilities
 */
export function hasDemonsHair(character: Character): boolean {
    return hasEffectiveFeat(character, 'demon\'s-hair');
}

// ============================================================================
// ADDITIONAL FEAT DETECTION (Archetypes, etc.)
// ============================================================================

/**
 * Syu-Tak-Nwas: Deadly Hair (Level 6)
 * Hair attacks deal more damage
 */
export function hasSyuTakNwasDeadlyHair(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'syu-tak-nwas-deadly-hair'));
}

/**
 * Syu-Tak-Nwas: Skillful Tresses (Level 4)
 * Hair can perform skill tasks
 */
export function hasSyuTakNwasSkillfulTresses(character: Character): boolean {
    return getEffectiveFeats(character).some(f => isFeat(f.featId, 'syu-tak-nwas-skillful-tresses'));
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get total number of lessons learned
 */
export function getTotalLessonsLearned(character: Character): number {
    return getBasicLessonCount(character) +
           getGreaterLessonCount(character) +
           getMajorLessonCount(character);
}

/**
 * Check if character has any lesson feats
 */
export function hasAnyLessons(character: Character): boolean {
    return getTotalLessonsLearned(character) > 0;
}

/**
 * Check if character has focus pool from hexes
 */
export function hasHexFocusPool(character: Character): boolean {
    // All witches get 1 focus point from Hex Spells feature
    return isWitchClass(character);
}

/**
 * Get maximum focus pool size
 * Based on Hex Focus feat and other modifiers
 */
export function getHexFocusPoolSize(character: Character): number {
    if (!isWitchClass(character)) return 0;

    // Base: 1 focus point from Hex Spells
    const poolSize = 1;

    // Additional focus points from other sources would be calculated here
    // Maximum focus pool is typically 3

    return Math.min(poolSize, 3);
}

/**
 * Check if character can cast two hexes per round (Hex Master feat)
 */
export function canCastTwoHexesPerRound(character: Character): boolean {
    return hasHexMaster(character);
}

/**
 * Check if character has any Witch's Armament
 */
export function hasAnyWitchsArmament(character: Character): boolean {
    return getWitchsArmamentsCount(character) > 0;
}

/**
 * Check if character has any familiar-related feats
 */
export function hasAnyFamiliarFeats(character: Character): boolean {
    return hasImprovedFamiliar(character) ||
           hasStitchedFamiliar(character) ||
           hasSpiritFamiliar(character) ||
           hasFamiliarsEyes(character) ||
           hasRitesOfTransfiguration(character);
}

/**
 * Get all Witch feats for display
 */
export function getAllWitchFeats(character: Character): Array<{ featId: string; name: string; level: number }> {
    if (!isWitchClass(character)) return [];

    const witchFeats = character.feats
        .filter(feat => feat.featId && feat.featId.startsWith('witch'))
        .map(feat => {
            // Format featId as readable name
            const formattedName = feat.featId
                .split('-')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
            return {
                featId: feat.featId,
                name: formattedName,
                level: feat.level,
            };
        })
        .sort((a, b) => a.level - b.level);

    return witchFeats;
}

// isLessonFeat: unica implementazione in witchSpells.ts (quella usata dall'app); qui c'era un doppione senza chiamanti.

/**
 * Check if feat is a Witch hex feat
 */
export function isHexFeat(featId: string): boolean {
    return featIdMatches(featId, 'cackle') ||
           featIdMatches(featId, 'split-hex') ||
           featId.startsWith('lesson-');
}

/**
 * Check if feat is a Witch familiar feat
 */
export function isFamiliarFeat(featId: string): boolean {
    return ['familiar\'s-language', 'improved-familiar-witch', 'scatter-swarm', 'stitched-familiar', 'familiar\'s-eyes', 'rites-of-transfiguration']
        .some(slug => featIdMatches(featId, slug)) ||
           isSpiritFamiliarFeat(featId);
}

/**
 * Check if feat is a Witch crafting feat
 */
export function isCraftingFeat(featId: string): boolean {
    return featIdMatches(featId, 'cauldron') ||
           isFeat(featId, 'witchs-bottle') ||
           featIdMatches(featId, 'double,-double');
}

/**
 * Get Witch feat description
 */
export function getWitchFeatDescription(featId: string): string {
    // This would need to integrate with feat data
    // For now, return placeholder
    return `Description for ${featId}`;
}

/**
 * Count Basic Lessons taken
 */
export function getBasicLessonCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'basic-lesson')).length;
}

/**
 * Count Greater Lessons taken
 */
export function getGreaterLessonCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'greater-lesson')).length;
}

/**
 * Count Major Lessons taken
 */
export function getMajorLessonCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'major-lesson')).length;
}

/** Wild Witch's Armaments (unghie): danni extra = meta' livello al secondo colpo consecutivo; 0 se non applicabile. Modificatore opzionale confermato dal giocatore. */
export function getWildNailsDamage(character: Character): number {
    if (!isWitchClass(character)) return 0;
    const lvl = character.level || 1;
    const wild = getEffectiveFeats(character).some(f => isFeat(f.featId, 'wild-witchs-armaments') && (f.level ?? 1) <= lvl);
    return wild && hasWitchsArmamentType(character, 'nails') ? Math.floor(lvl / 2) : 0;
}
