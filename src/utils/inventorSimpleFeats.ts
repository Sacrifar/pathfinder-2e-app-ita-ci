/**
 * Inventor Simple Feats Utility Functions
 * Helper functions for detecting Inventor feats and calculating their effects
 *
 * This file contains detection functions for all 47 Inventor feats.
 * Most Inventor feats work through the existing feat processing system,
 * but some require special handling for innovation-specific abilities,
 * overdrive modifications, and construct companion mechanics.
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatIds } from './classFeatEntries';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS (7 feats)
// ============================================

/**
 * Built-In Tools (Level 1)
 * Gain additional tool proficiency and item bonuses.
 */
export function hasBuiltInTools(character: Character): boolean {
    return hasEffectiveFeat(character, 'built-in-tools');
}

/**
 * Explosive Leap (Level 1)
 * Use Overdrive to jump and deal damage in an area.
 */
export function hasExplosiveLeap(character: Character): boolean {
    return hasEffectiveFeat(character, 'explosive-leap');
}

/**
 * Haphazard Repair (Level 1)
 * Quick repair during combat.
 */
export function hasHaphazardRepair(character: Character): boolean {
    return hasEffectiveFeat(character, 'haphazard-repair');
}

/**
 * No, No, I Created You! (Level 1)
 * Redirect an attack against your construct innovation to yourself.
 */
export function hasNoNoICreatedYou(character: Character): boolean {
    return hasEffectiveFeat(character, 'no!-no!-i-created-you!');
}

/**
 * Prototype Companion (Level 1)
 * Construct innovation gains the Minion trait.
 */
export function hasPrototypeCompanion(character: Character): boolean {
    return hasEffectiveFeat(character, 'prototype-companion');
}

/**
 * Tamper (Level 1)
 * Sabotage items and disable devices.
 */
export function hasTamper(character: Character): boolean {
    return hasEffectiveFeat(character, 'tamper');
}

/**
 * Variable Core (Level 1)
 * Change your innovation's damage type.
 */
export function hasVariableCore(character: Character): boolean {
    return hasEffectiveFeat(character, 'variable-core');
}

// ============================================
// LEVEL 2 FEATS (5 feats)
// ============================================

/**
 * Collapse Armor (Level 2)
 * Compress armor innovation for concealment.
 */
export function hasCollapseArmor(character: Character): boolean {
    return hasEffectiveFeat(character, 'collapse-armor');
}

/**
 * Collapse Construct (Level 2)
 * Collapse construct innovation to carry it.
 */
export function hasCollapseConstruct(character: Character): boolean {
    return hasEffectiveFeat(character, 'collapse-construct');
}

/**
 * Oil Fire (Level 2)
 * Ignite a creature with weapon innovation.
 */
export function hasOilFire(character: Character): boolean {
    return hasEffectiveFeat(character, 'oil-fire');
}

/**
 * Searing Restoration (Level 2)
 * Heal self or construct innovation with fire.
 */
export function hasSearingRestoration(character: Character): boolean {
    return hasEffectiveFeat(character, 'searing-restoration');
}

/**
 * Wukong Extension (Level 2)
 * Weapon innovation extends reach.
 */
export function hasWukongExtension(character: Character): boolean {
    return hasEffectiveFeat(character, 'wukong-extension');
}

// ============================================
// LEVEL 4 FEATS (6 feats)
// ============================================

/**
 * Advanced Construct Companion (Level 4)
 * Construct innovation becomes an advanced companion.
 */
export function hasAdvancedConstructCompanion(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-construct-companion');
}

/**
 * Dual Form Weapon (Level 4)
 * Weapon innovation has two configurations.
 */
export function hasDualFormWeapon(character: Character): boolean {
    return hasEffectiveFeat(character, 'dual-form-weapon');
}

/**
 * Duo Dragon Kick (Level 4)
 * Flurry attack with construct innovation.
 */
export function hasDuoDragonKick(character: Character): boolean {
    return hasEffectiveFeat(character, 'duo-dragon-kick');
}

/**
 * Gadget Specialist (Level 4)
 * Create gadgets during exploration.
 */
export function hasGadgetSpecialist(character: Character): boolean {
    return hasEffectiveFeat(character, 'gadget-specialist');
}

/**
 * Megaton Strike (Level 4)
 * Powerful attack with weapon innovation.
 */
export function hasMegatonStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'megaton-strike');
}

// ============================================
// LEVEL 6 FEATS (6 feats)
// ============================================

/**
 * Clockwork Celerity (Level 6)
 * Construct innovation gains increased Speed.
 */
export function hasClockworkCelerity(character: Character): boolean {
    return hasEffectiveFeat(character, 'clockwork-celerity');
}

/**
 * Construct Shell (Level 6)
 * Hide inside construct innovation.
 */
export function hasConstructShell(character: Character): boolean {
    return hasEffectiveFeat(character, 'construct-shell');
}

/**
 * Megavolt (Level 6)
 * Electricity damage with weapon innovation.
 */
export function hasMegavolt(character: Character): boolean {
    return hasEffectiveFeat(character, 'megavolt');
}

/**
 * Silk Bracelet (Level 6)
 * Mobility trick with armor innovation.
 */
export function hasSilkBracelet(character: Character): boolean {
    return hasEffectiveFeat(character, 'silk-bracelet');
}

/**
 * Visual Fidelity (Level 6)
 * Construct innovation can disguise itself.
 */
export function hasVisualFidelity(character: Character): boolean {
    return hasEffectiveFeat(character, 'visual-fidelity');
}

/**
 * Xidao Sea Mine Drop (Level 6)
 * Area attack with construct innovation.
 */
export function hasXidaoSeaMineDrop(character: Character): boolean {
    return hasEffectiveFeat(character, 'xidao-sea-mine-drop');
}

// ============================================
// LEVEL 8 FEATS (5 feats)
// ============================================

/**
 * Gigaton Strike (Level 8)
 * Improved Megaton Strike with extra damage.
 */
export function hasGigatonStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'gigaton-strike');
}

/**
 * Guardian Lion Roar (Level 8)
 * Fearful display with construct innovation.
 */
export function hasGuardianLionRoar(character: Character): boolean {
    return hasEffectiveFeat(character, 'guardian-lion-roar');
}

/**
 * Incredible Construct Companion (Level 8)
 * Construct innovation gains additional abilities.
 */
export function hasIncredibleConstructCompanion(character: Character): boolean {
    return hasEffectiveFeat(character, 'incredible-construct-companion');
}

/**
 * Overdrive Ally (Level 8)
 * Share Overdrive with construct innovation.
 */
export function hasOverdriveAlly(character: Character): boolean {
    return hasEffectiveFeat(character, 'overdrive-ally');
}

/**
 * Ubiquitous Gadgets (Level 8)
 * Create more gadgets with Gadget Specialist.
 */
export function hasUbiquitousGadgets(character: Character): boolean {
    return hasEffectiveFeat(character, 'ubiquitous-gadgets');
}

// ============================================
// LEVEL 10 FEATS (5 feats)
// ============================================

/**
 * Distracting Explosion (Level 10)
 * Explode creates dazzled condition.
 */
export function hasDistractingExplosion(character: Character): boolean {
    return hasEffectiveFeat(character, 'distracting-explosion');
}

/**
 * Electrify Armor (Level 10)
 * Electricity damage when hit with armor innovation.
 */
export function hasElectrifyArmor(character: Character): boolean {
    return hasEffectiveFeat(character, 'electrify-armor');
}

/**
 * Geobukseon Retaliation (Level 10)
 * Retaliatory damage with armor innovation.
 */
export function hasGeobukseonRetaliation(character: Character): boolean {
    return hasEffectiveFeat(character, 'geobukseon-retaliation');
}

/**
 * Helpful Tinkering (Level 10)
 * Assist allies with innovation.
 */
export function hasHelpfulTinkering(character: Character): boolean {
    return hasEffectiveFeat(character, 'helpful-tinkering');
}

/**
 * Lock On (Level 10)
 * Track target with weapon innovation.
 */
export function hasLockOn(character: Character): boolean {
    return hasEffectiveFeat(character, 'lock-on');
}

// ============================================
// LEVEL 12 FEATS (6 feats)
// ============================================

/**
 * Boost Modulation (Level 12)
 * Reduce Overdrive drawbacks.
 */
export function hasBoostModulation(character: Character): boolean {
    return hasEffectiveFeat(character, 'boost-modulation');
}

/**
 * Celestial Cacophony (Level 12)
 * Sonic damage with weapon innovation.
 */
export function hasCelestialCacophony(character: Character): boolean {
    return hasEffectiveFeat(character, 'celestial-cacophony');
}

/**
 * Contingency Gadgets (Level 12)
 * Prepare gadgets for emergency use.
 */
export function hasContingencyGadgets(character: Character): boolean {
    return hasEffectiveFeat(character, 'contingency-gadgets');
}

/**
 * Deep Freeze (Level 12)
 * Cold damage with weapon innovation.
 */
export function hasDeepFreeze(character: Character): boolean {
    return hasEffectiveFeat(character, 'deep-freeze');
}

/**
 * Gigavolt (Level 12)
 * Improved electricity damage.
 */
export function hasGigavolt(character: Character): boolean {
    return hasEffectiveFeat(character, 'gigavolt');
}

/**
 * Shared Overdrive (Level 12)
 * Extend Overdrive duration or share effects.
 */
export function hasSharedOverdrive(character: Character): boolean {
    return hasEffectiveFeat(character, 'shared-overdrive');
}

// ============================================
// LEVEL 14 FEATS (4 feats)
// ============================================

/**
 * Explosive Maneuver (Level 14)
 * Use Explode as part of a maneuver.
 */
export function hasExplosiveManeuver(character: Character): boolean {
    return hasEffectiveFeat(character, 'explosive-maneuver');
}

/**
 * Paragon Companion (Level 14)
 * Construct innovation becomes a paragon companion.
 */
export function hasParagonCompanion(character: Character): boolean {
    return hasEffectiveFeat(character, 'paragon-companion');
}

/**
 * Unstable Redundancies (Level 14)
 * Reroll failed Overdrive check.
 */
export function hasUnstableRedundancies(character: Character): boolean {
    return hasEffectiveFeat(character, 'unstable-redundancies');
}

// ============================================
// LEVEL 16 FEATS (3 feats)
// ============================================

/**
 * Just the Thing! (Level 16)
 * Pull out perfect gadget for situation.
 */
export function hasJustTheThing(character: Character): boolean {
    return hasEffectiveFeat(character, 'just-the-thing!');
}

/**
 * Persistent Boost (Level 16)
 * Extended Overdrive duration.
 */
export function hasPersistentBoost(character: Character): boolean {
    return hasEffectiveFeat(character, 'persistent-boost');
}

/**
 * You Failed to Account for This! (Level 16)
 * React to being hit with Overdrive.
 */
export function hasYouFailedToAccountForThis(character: Character): boolean {
    return hasEffectiveFeat(character, 'you-failed-to-account-for...-this!');
}

// ============================================
// LEVEL 18 FEATS (3 feats)
// ============================================

/**
 * Devastating Weaponry (Level 18)
 * Increased critical damage with weapon innovation.
 */
export function hasDevastatingWeaponry(character: Character): boolean {
    return hasEffectiveFeat(character, 'devastating-weaponry');
}

/**
 * Engine of Destruction (Level 18)
 * Construct innovation gains destructive abilities.
 */
export function hasEngineOfDestruction(character: Character): boolean {
    return hasEffectiveFeat(character, 'engine-of-destruction');
}

/**
 * Negate Damage (Level 18)
 * Reduce damage taken with Overdrive.
 */
export function hasNegateDamage(character: Character): boolean {
    return hasEffectiveFeat(character, 'negate-damage');
}

// ============================================
// LEVEL 20 FEATS (2 feats)
// ============================================

/**
 * Full Automation (Level 20)
 * Innovation functions independently.
 */
export function hasFullAutomation(character: Character): boolean {
    return hasEffectiveFeat(character, 'full-automation');
}

/**
 * Ubiquitous Overdrive (Level 20)
 * Constant Overdrive effect.
 */
export function hasUbiquitousOverdrive(character: Character): boolean {
    return hasEffectiveFeat(character, 'ubiquitous-overdrive');
}

// ============================================
// CLASS FEATURES (passive features that work like feats)
// ============================================

/**
 * Peerless Inventor (Level 1)
 * Intelligence modifier to class DC.
 */
export function hasPeerlessInventor(character: Character): boolean {
    return character.level >= 1 && isInventor(character);
}

/**
 * Inventor Weapon Expertise (Level 5)
 * Weapon proficiency increases to expert.
 */
export function hasInventorWeaponExpertise(character: Character): boolean {
    return character.level >= 5 && isInventor(character);
}

/**
 * Reflex Expertise (Level 7)
 * Reflex proficiency increases to expert.
 */
export function hasReflexExpertise(character: Character): boolean {
    return character.level >= 7 && isInventor(character);
}

/**
 * Weapon Specialization (Level 7)
 * Extra damage with weapon innovation.
 */
export function hasInventorWeaponSpecialization(character: Character): boolean {
    return character.level >= 7 && isInventor(character);
}

/**
 * Master Overdrive (Level 7)
 * Overdrive damage increases to 3d6.
 */
export function hasMasterOverdrive(character: Character): boolean {
    return character.level >= 7 && isInventor(character);
}

/**
 * Inventive Expertise (Level 9)
 * Class DC proficiency increases to expert.
 */
export function hasInventiveExpertise(character: Character): boolean {
    return character.level >= 9 && isInventor(character);
}

/**
 * Offensive Boost (Level 9)
 * Extra damage with Overdrive attacks.
 */
export function hasOffensiveBoost(character: Character): boolean {
    return character.level >= 9 && isInventor(character);
}

/**
 * Medium Armor Expertise (Level 11)
 * Medium armor proficiency increases to expert.
 */
export function hasMediumArmorExpertise(character: Character): boolean {
    return character.level >= 11 && isInventor(character);
}

/**
 * Churning Mind (Level 11)
 * Reduce Overdrive fatigue.
 */
export function hasChurningMind(character: Character): boolean {
    return character.level >= 11 && isInventor(character);
}

/**
 * Perception Expertise (Level 13)
 * Perception proficiency increases to expert.
 */
export function hasPerceptionExpertise(character: Character): boolean {
    return character.level >= 13 && isInventor(character);
}

/**
 * Complete Reconfiguration (Level 13)
 * Faster reconfigure time (3 days).
 */
export function hasCompleteReconfiguration(character: Character): boolean {
    return character.level >= 13 && isInventor(character);
}

/**
 * Inventor Weapon Mastery (Level 13)
 * Weapon proficiency increases to master.
 */
export function hasInventorWeaponMastery(character: Character): boolean {
    return character.level >= 13 && isInventor(character);
}

/**
 * Revolutionary Innovation (Level 15)
 * Innovation gains powerful new abilities.
 */
export function hasRevolutionaryInnovation(character: Character): boolean {
    return character.level >= 15 && isInventor(character);
}

/**
 * Greater Weapon Specialization (Level 15)
 * Extra weapon damage increases.
 */
export function hasGreaterWeaponSpecialization(character: Character): boolean {
    return character.level >= 15 && isInventor(character);
}

/**
 * Legendary Overdrive (Level 15)
 * Overdrive damage increases to 4d6.
 */
export function hasLegendaryOverdrive(character: Character): boolean {
    return character.level >= 15 && isInventor(character);
}

/**
 * Anvil's Hardness (Level 17)
 * Damage reduction with Overdrive.
 */
export function hasAnvilsHardness(character: Character): boolean {
    return character.level >= 17 && isInventor(character);
}

/**
 * Inventive Mastery (Level 17)
 * Class DC proficiency increases to master.
 */
export function hasInventiveMastery(character: Character): boolean {
    return character.level >= 17 && isInventor(character);
}

/**
 * Medium Armor Mastery (Level 19)
 * Medium armor proficiency increases to master.
 */
export function hasMediumArmorMastery(character: Character): boolean {
    return character.level >= 19 && isInventor(character);
}

/**
 * Infinite Invention (Level 20)
 * Unlimited Overdrive uses.
 */
export function hasInfiniteInvention(character: Character): boolean {
    return character.level >= 20 && isInventor(character);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if character is an Inventor
 */
export function isInventor(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Inventor');
}

/**
 * Get the number of Inventor feats the character has
 */
export function getInventorFeatCount(character: Character): number {
    return getInventorFeats(character).length;
}

/**
 * Get all Inventor feats for display. Feats the class grants in a general or skill slot (Shield Block, the Inventor skill
 * feat) are not Inventor class feats and are left out.
 */
export function getInventorFeats(character: Character): string[] {
    return getClassFeatIds(character, { trait: 'inventor', excludeSlotTypes: ['general', 'skill'] });
}
