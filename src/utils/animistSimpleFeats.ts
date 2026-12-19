/**
 * Animist Simple Feats Detection Functions
 *
 * Provides helper functions to detect which Animist feats a character has.
 * All 36 Animist class feats are supported.
 */

import type { Character } from '../types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';

// ============================================
// FEAT ID CONSTANTS
// ============================================

// Foundry `_id` of each Animist class feat (read from the data; the slug is resolved from it by `characterHasEffectiveFeatId`).
const ANIMIST_FEAT_IDS = {
    // Level 1
    APPARITION_SENSE: '0CjMvMLW6kL1TO6e', // apparition-sense
    CHANNELERS_STANCE: 'oLE64eHT9sB82lTP', // channeler's-stance
    CIRCLE_OF_SPIRITS: 'M8jbV0il124Ve5oV', // circle-of-spirits
    RELINQUISH_CONTROL: 'Gw8tjM91F6i3fOnR', // relinquish-control
    SPIRIT_FAMILIAR: '8VvRnIQI2x9bmlmQ', // spirit-familiar-animist

    // Level 2
    EMBODIMENT_OF_THE_BALANCE: '8Y9DCalsSnXHDCeV', // embodiment-of-the-balance
    GRASPING_SPIRITS_SPELL: 'qcILhNRHqIbW3xRN', // grasping-spirits-spell
    SPIRITUAL_EXPANSION_SPELL: 'ZH4gpcvVTAD157fn', // spiritual-expansion-spell

    // Level 4
    APPARITIONS_ENHANCEMENT: 'yxqNBGvFkwi3pLVD', // apparition's-enhancement
    CHANNELED_PROTECTION: 'vgR68JyGFRCcTSew', // channeled-protection
    WALK_THE_WILDS: 'zKUtZxlQw5jWnX9z', // walk-the-wilds

    // Level 6
    APPARITION_STABILIZATION: 'wEMZv0MIBktiwgxH', // apparition-stabilization
    BLAZING_SPIRIT: 'kRERboV7vHN6EiTt', // blazing-spirit
    GRUDGE_STRIKE: 'ii7aCMN4WPQo3N3l', // grudge-strike
    MEDIUMS_AWARENESS: 'laAcB3bauWQxxdAo', // medium's-awareness
    ROARING_HEART: 'F6TIEmYYJGmVhMXl', // roaring-heart

    // Level 8
    APPARITIONS_REFLECTION: 'fMnF8K1o0ow217GP', // apparition's-reflection
    INSTINCTIVE_MANEUVERS: 'wLOt3Ejz3fLLRIqH', // instinctive-maneuvers
    SPIRIT_WALK: 'CmGe2c5fecj837P9', // spirit-walk
    WIND_SEEKER: 'LoK6iI2f8ziSxFaU', // wind-seeker

    // Level 10
    APPARITIONS_QUICKENING: 'yvEzj1dnBEggKuST', // apparition's-quickening
    FLY_ON_SHADOWED_WINGS: 'ekPCBxVAOugxpvUY', // fly-on-shadowed-wings
    INCREDIBLE_FAMILIAR: 'OnlmhRfHvtwgY2Z4', // incredible-familiar-animist (NOT the shared Witch / Thaumaturge `incredible-familiar`)

    // Level 12
    APPARITION_CLOUD: 'lGB1C4r2EtqDY9oy', // apparition-cloud
    SHADOWS_WITHIN_SHADOWS: 'nBsd828H7AnVRV6r', // shadows-within-shadows
    WHISPERS_OF_WARNING: 'EWMHFtF9pAsRsJwX', // whispers-of-warning

    // Level 14
    BANISH_FALSEHOODS_OF_FLESH: 'Rp8h8cmFIsfDlw7q', // banish-falsehoods-of-flesh
    CARDINAL_GUARDIANS: 'RFW7nDSqT1iupYDo', // cardinal-guardians

    // Level 16
    FORESTS_HEART: '2LjTxYTlRL7RwhOS', // forest's-heart
    JESTERS_GAMBOL: 'dzPwwXHW5NzYGG5h', // jester's-gambol
    MONSTROUS_INCLINATIONS: 'VO2uOVrjIr7ZAjkX', // monstrous-inclinations
    SPIRITUAL_SPELLSHAPE_STANCE: 'bTfz7ZkPQcGpJ8FZ', // spiritual-spellshape-stance

    // Level 18
    CYCLE_OF_SOULS: 'rHOBdIFvsLWoZFbS', // cycle-of-souls
    SPIRITS_SACRIFICE: 'ONUvHtEccDmNEcVu', // spirit's-sacrifice

    // Level 20
    ETERNAL_GUIDE: '7VTVnJFV6btUiG3b', // eternal-guide
    TRUE_CHANNEL_SPELL: '1Yo3FD5HKJpGbQFD', // true-channel-spell
};

// ============================================
// FEAT DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has a specific feat by featId
 */
function hasFeatById(character: Character, featId: string): boolean {
    // The saved featId is the Foundry _id or the name slug (migrateFeatIds rewrites it): both are resolved from the data. Effective feats only:
    // active (an archetype-slot entry with Free Archetype off does not count) and at or below the character's level.
    return characterHasEffectiveFeatId(character, featId);
}

// =========================================================================
// LEVEL 1 FEATS
// =========================================================================

/**
 * Apparition Sense: You can see and interact with spirits, haunts, and undead.
 * Gain imprecise sense to detect invisible/hidden spirits within 30 feet.
 */
export function hasApparitionSense(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITION_SENSE);
}

/**
 * Channeler's Stance: (need full description from JSON)
 */
export function hasChannelersStance(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.CHANNELERS_STANCE);
}

/**
 * Circle of Spirits: Switch primary apparition once per round as a 1-action activity.
 * Also increases focus pool size.
 */
export function hasCircleOfSpirits(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.CIRCLE_OF_SPIRITS);
}

/**
 * Relinquish Control: Your apparition takes over, granting +4 status bonus to saves against control effects.
 * Only Recall Knowledge, Step, Strike, Cast apparition/vessel spells, Sustain vessel, or apparition trait actions.
 * +2 circumstance bonus to Recall Knowledge using apparition Lore skills.
 * Requires choosing one specific apparition to always attune to.
 */
export function hasRelinquishControl(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.RELINQUISH_CONTROL);
}

/**
 * Spirit Familiar (Animist): Manifest one attuned apparition as a familiar with spirit trait.
 * If familiar slain, lose all benefits from that apparition until remanifested.
 */
export function hasSpiritFamiliar(character: Character): boolean {
    // Il nome Foundry e' "Spirit Familiar (Animist)": lo slug vero e' `spirit-familiar-animist` (risolto dall'_id).
    // 'spirit-familiar' (senza suffisso) NON e' uno slug dei dati: forma storica gia' accettata e coperta da animistSimpleFeats.slug.test
    // (come la Strega, witchSimpleFeats.isSpiritFamiliarFeat), tenuta com'era per le schede che l'hanno salvata senza suffisso.
    return hasFeatById(character, ANIMIST_FEAT_IDS.SPIRIT_FAMILIAR)
        || characterHasEffectiveFeatId(character, 'spirit-familiar');
}

// =========================================================================
// LEVEL 2 FEATS
// =========================================================================

/**
 * Embodiment of the Balance: Add Heal and Harm to apparition spell repertoire.
 */
export function hasEmbodimentOfTheBalance(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.EMBODIMENT_OF_THE_BALANCE);
}

/**
 * Grasping Spirits Spell: Spellshape that makes your spell grasp creatures.
 * (Need full description from JSON)
 */
export function hasGraspingSpiritsSpell(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.GRASPING_SPIRITS_SPELL);
}

/**
 * Spiritual Expansion Spell: Spellshape that increases area of burst/cone/line spells.
 * Can increase emanation duration spells by dedicating primary apparition.
 */
export function hasSpiritualExpansionSpell(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.SPIRITUAL_EXPANSION_SPELL);
}

// =========================================================================
// LEVEL 4 FEATS
// =========================================================================

/**
 * Apparitions Enhancement: Once per turn after casting non-cantrip spell,
 * weapon or unarmed attack deals +1d6 spirit damage and gains divine trait.
 */
export function hasApparitionsEnhancement(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITIONS_ENHANCEMENT);
}

/**
 * Channeled Protection: (need full description from JSON)
 */
export function hasChanneledProtection(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.CHANNELED_PROTECTION);
}

/**
 * Walk the Wilds: (need full description from JSON)
 */
export function hasWalkTheWilds(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.WALK_THE_WILDS);
}

// =========================================================================
// LEVEL 6 FEATS
// =========================================================================

/**
 * Apparition Stabilization: (need full description from JSON)
 */
export function hasApparitionStabilization(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITION_STABILIZATION);
}

/**
 * Blazing Spirit: (need full description from JSON)
 */
export function hasBlazingSpirit(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.BLAZING_SPIRIT);
}

/**
 * Grudge Strike: Melee Strike with +2 circumstance bonus and +2d6 void damage.
 * If target is undead/void healing, deals +2d6 vitality damage instead.
 * Requires attuned apparition with Heraldry Lore or Underworld Lore.
 */
export function hasGrudgeStrike(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.GRUDGE_STRIKE);
}

/**
 * Medium's Awareness: (need full description from JSON)
 */
export function hasMediumsAwareness(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.MEDIUMS_AWARENESS);
}

/**
 * Roaring Heart: Stride twice, can Shove up to 2 creatures passed.
 * You and allies in 30ft emanation gain temp HP (half level if shoved 1, or level if shoved 2).
 * Requires attuned apparition with Mountain Lore.
 */
export function hasRoaringHeart(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.ROARING_HEART);
}

// =========================================================================
// LEVEL 8 FEATS
// =========================================================================

/**
 * Apparitions Reflection: (need full description from JSON)
 */
export function hasApparitionsReflection(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITIONS_REFLECTION);
}

/**
 * Instinctive Maneuvers: (need full description from JSON)
 */
export function hasInstinctiveManeuvers(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.INSTINCTIVE_MANEUVERS);
}

/**
 * Spirit Walk: You and allies in 30ft emanation gain +2 status bonus to Recall Knowledge
 * about spirits, haunts, and undead. Also +2 to AC and saves against reactions from haunts/spirits
 * while Searching or Detecting Magic. Resistance to haunt/spirit damage on first turn of encounter.
 */
export function hasSpiritWalk(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.SPIRIT_WALK);
}

/**
 * Wind Seeker: (need full description from JSON)
 */
export function hasWindSeeker(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.WIND_SEEKER);
}

// =========================================================================
// LEVEL 10 FEATS
// =========================================================================

/**
 * Apparitions Quickening: (need full description from JSON)
 */
export function hasApparitionsQuickening(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITIONS_QUICKENING);
}

/**
 * Fly on Shadowed Wings: (need full description from JSON)
 */
export function hasFlyOnShadowedWings(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.FLY_ON_SHADOWED_WINGS);
}

/**
 * Incredible Familiar (Animist): Can select 6 familiar/master abilities each day instead of 4.
 */
export function hasIncredibleFamiliar(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.INCREDIBLE_FAMILIAR);
}

// =========================================================================
// LEVEL 12 FEATS
// =========================================================================

/**
 * Apparition Cloud: Trigger when targeted by attack, requires familiar adjacent.
 * Become concealed from triggering attack. Familiar can't be targeted, spaces adjacent are difficult terrain.
 * Requires Spirit Familiar.
 */
export function hasApparitionCloud(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.APPARITION_CLOUD);
}

/**
 * Shadows Within Shadows: Trigger when detected or counteract check against hidden/concealed/undetected spell.
 * Requires attuned apparition with Hunting Lore or Underworld Lore.
 * Enemy must reroll check and take lower result.
 */
export function hasShadowsWithinShadows(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.SHADOWS_WITHIN_SHADOWS);
}

/**
 * Whispers of Warning: (need full description from JSON)
 */
export function hasWhispersOfWarning(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.WHISPERS_OF_WARNING);
}

// =========================================================================
// LEVEL 14 FEATS
// =========================================================================

/**
 * Banish Falsehoods of Flesh: (need full description from JSON)
 */
export function hasBanishFalsehoodsOfFlesh(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.BANISH_FALSEHOODS_OF_FLESH);
}

/**
 * Cardinal Guardians: (need full description from JSON)
 */
export function hasCardinalGuardians(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.CARDINAL_GUARDIANS);
}

// =========================================================================
// LEVEL 16 FEATS
// =========================================================================

/**
 * Forest's Heart: Stance that calls forth roots/vines to make unarmed attacks.
 * 4d8 bludgeoning, brawling group, finesse, grapple, reach 30ft.
 * Requires attuned apparition with Forest Lore or Herbalism Lore.
 */
export function hasForestsHeart(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.FORESTS_HEART);
}

/**
 * Jester's Gambol: (need full description from JSON)
 */
export function hasJestersGambol(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.JESTERS_GAMBOL);
}

/**
 * Monstrous Inclinations: Add Monstrosity Form to apparition spell repertoire.
 * Requires attuned apparition with Forest Lore or Ocean Lore.
 * Special: If attuned to stalker in darkened boughs, add phoenix form to Darkened Forest Form (8th rank).
 * If attuned to lurker in devouring dark, add cave worm and sea serpent to Devouring Dark Form (8th rank).
 */
export function hasMonstrousInclinations(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.MONSTROUS_INCLINATIONS);
}

/**
 * Spiritual Spellshape Stance: Once per turn, use a 1-action spellshape for free
 * (only for spells dealing spirit, vitality, or void damage).
 */
export function hasSpiritualSpellshapeStance(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.SPIRITUAL_SPELLSHAPE_STANCE);
}

// =========================================================================
// LEVEL 18 FEATS
// =========================================================================

/**
 * Cycle of Souls: Trigger when your turn starts. Step, then enter an animist stance you know.
 */
export function hasCycleOfSouls(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.CYCLE_OF_SOULS);
}

/**
 * Spirit's Sacrifice: Trigger when you would die. Don't die, Wounded reduced to 1, regain HP = 2 × level.
 * Choose one attuned apparition; it's dispersed until next daily preparations.
 * Can use while Unconscious.
 */
export function hasSpiritsSacrifice(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.SPIRITS_SACRIFICE);
}

// =========================================================================
// LEVEL 20 FEATS
// =========================================================================

/**
 * Eternal Guide: Once per week, when you die and not returned to life within 24 hours,
 * your apparitions transport your soul, remains, and equipment to a chosen settlement (population 100+).
 * You're reborn in physical prime, restored to youthful health.
 * Can be reborn multiple times, but not if you die within a week of last rebirth.
 * Effectively immune to dying of old age (unless killed <1 week before).
 */
export function hasEternalGuide(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.ETERNAL_GUIDE);
}

/**
 * True Channel Spell: Gain a single 10th-rank spell slot for animist spellcasting.
 * Can't use with abilities that give more spell slots or cast without expending slots.
 */
export function hasTrueChannelSpell(character: Character): boolean {
    return hasFeatById(character, ANIMIST_FEAT_IDS.TRUE_CHANNEL_SPELL);
}

// =========================================================================
// PRACTICE-RELATED DETECTION
// ==========================================================================

/**
 * Check if character has Circle of Spirits (from Liturgist practice or feat)
 */
export function canUseCircleOfSpirits(character: Character): boolean {
    return hasCircleOfSpirits(character);
}

/**
 * Check if character has Relinquish Control (from Medium practice or feat)
 */
export function canUseRelinquishControl(character: Character): boolean {
    return hasRelinquishControl(character);
}

/**
 * Check if character has Apparition Sense (from Seer practice or feat)
 */
export function hasApparitionSenseAbility(character: Character): boolean {
    return hasApparitionSense(character);
}

/**
 * Check if character has Spirit Familiar (from Shaman practice or feat)
 */
export function hasSpiritFamiliarAbility(character: Character): boolean {
    return hasSpiritFamiliar(character);
}

// =========================================================================
// UTILITY FUNCTIONS
// =========================================================================

/**
 * Get all Animist feats a character has, grouped by level
 */
export function getAnimistFeatsByLevel(_character: Character): Record<number, Array<{
    id: string;
    name: string;
    nameIt: string;
    level: number;
}>> {
    const featsByLevel: Record<number, Array<{
        id: string;
        name: string;
        nameIt: string;
        level: number;
    }>> = {
        1: [], 2: [], 4: [], 6: [], 8: [], 10: [], 12: [], 14: [], 16: [], 18: [], 20: []
    };

    // This would need access to the feat data to get names
    // For now, return empty structure
    return featsByLevel;
}

/**
 * Get count of Animist feats character has
 */
export function getAnimistFeatCount(character: Character): number {
    // Spirit Familiar goes through its own detector (it also accepts the historical unsuffixed form), so the badge matches the row the modal shows
    return Object.entries(ANIMIST_FEAT_IDS).filter(([key, id]) => (key === 'SPIRIT_FAMILIAR' ? hasSpiritFamiliar(character) : hasFeatById(character, id))).length;
}

// Export all feat IDs for reference
export { ANIMIST_FEAT_IDS };
