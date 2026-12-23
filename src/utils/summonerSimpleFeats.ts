/**
 * Summoner Simple Feats Utility Functions
 * Helper functions for detecting Summoner feats and calculating their effects
 *
 * Feat detectors for the Summoner class feats of the data (Remaster). Each one recognises the saved feat by slug AND by Foundry `_id`
 * (AGENTS.md "Feat / item identifiers"). The pre-Remaster names «Eidolon's Opportunity» and «Trample (Summoner)» were dropped: the feats
 * are «Eidolon's Retort» and «Eidolon's Trample» in the data (same Foundry `_id`), and the aliases nobody called were removed.
 * Summoner class feats with no detector here (Ranged Combatant, Surprising Leap, Magical Onslaught, Guiding Retort, Piercing Jab,
 * Spell-Repelling Form, Hobbling Criticals) are read where they matter through hasEvolutionFeat (eidolonFeats.ts).
 */

import type { Character } from '../types/character';
import { isSummoner } from './summonerEidolon';
import { getClassFeatIds } from './classFeatEntries';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS (8 feats)
// ============================================

export function hasAdvancedWeaponry(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-weaponry');
}

export function hasDualStudies(character: Character): boolean {
    return hasEffectiveFeat(character, 'dual-studies');
}

export function hasEnergyHeart(character: Character): boolean {
    return hasEffectiveFeat(character, 'energy-heart');
}

export function hasExpandedSenses(character: Character): boolean {
    return hasEffectiveFeat(character, 'expanded-senses');
}

export function hasExtendBoost(character: Character): boolean {
    return hasEffectiveFeat(character, 'extend-boost');
}

export function hasGliderForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'glider-form');
}

export function hasMeldIntoEidolon(character: Character): boolean {
    return hasEffectiveFeat(character, 'meld-into-eidolon');
}

export function hasUnfetterEidolon(character: Character): boolean {
    return hasEffectiveFeat(character, 'unfetter-eidolon');
}

// ============================================
// LEVEL 2 FEATS (5 feats)
// ============================================

export function hasAlacritousAction(character: Character): boolean {
    return hasEffectiveFeat(character, 'alacritous-action');
}

export function hasAmphibiousForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'amphibious-form');
}

export function hasMagicalUnderstudy(character: Character): boolean {
    return hasEffectiveFeat(character, 'magical-understudy');
}

export function hasReinforceEidolon(character: Character): boolean {
    return hasEffectiveFeat(character, 'reinforce-eidolon');
}

export function hasSteedForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'steed-form');
}

// ============================================
// LEVEL 4 FEATS (9 feats)
// ============================================

export function hasBloodlettingClaws(character: Character): boolean {
    return hasEffectiveFeat(character, 'bloodletting-claws');
}

export function hasDefendSummoner(character: Character): boolean {
    return hasEffectiveFeat(character, 'defend-summoner');
}

export function hasDualEnergyHeart(character: Character): boolean {
    return hasEffectiveFeat(character, 'dual-energy-heart');
}

export function hasLifelinkSurge(character: Character): boolean {
    return hasEffectiveFeat(character, 'lifelink-surge');
}

export function hasReactiveDismissal(character: Character): boolean {
    return hasEffectiveFeat(character, 'reactive-dismissal');
}

export function hasShrinkDown(character: Character): boolean {
    return hasEffectiveFeat(character, 'shrink-down');
}

export function hasSkilledPartner(character: Character): boolean {
    return hasEffectiveFeat(character, 'skilled-partner');
}

export function hasTandemMovement(character: Character): boolean {
    return hasEffectiveFeat(character, 'tandem-movement');
}

export function hasVibrationSense(character: Character): boolean {
    return hasEffectiveFeat(character, 'vibration-sense');
}

// ============================================
// LEVEL 6 FEATS (7 feats)
// ============================================

export function hasBloodFrenzy(character: Character): boolean {
    return hasEffectiveFeat(character, 'blood-frenzy');
}

/** Eidolon's Retort (Impossible Magic; was "Eidolon's Opportunity"). Same Foundry _id. */
export function hasEidolonsRetort(character: Character): boolean {
    return hasEffectiveFeat(character, 'eidolon\'s-retort');
}

export function hasEidolonsWrath(character: Character): boolean {
    return hasEffectiveFeat(character, 'eidolon\'s-wrath');
}

export function hasMasterSummoner(character: Character): boolean {
    return hasEffectiveFeat(character, 'master-summoner');
}

export function hasOstentatiousArrival(character: Character): boolean {
    return hasEffectiveFeat(character, 'ostentatious-arrival');
}

export function hasPhaseOut(character: Character): boolean {
    return hasEffectiveFeat(character, 'phase-out');
}

export function hasTandemStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'tandem-strike');
}

// ============================================
// LEVEL 8 FEATS (7 feats)
// ============================================

export function hasBoostSummons(character: Character): boolean {
    return hasEffectiveFeat(character, 'boost-summons');
}

export function hasConstrictingHold(character: Character): boolean {
    return hasEffectiveFeat(character, 'constricting-hold');
}

export function hasEnergyResistance(character: Character): boolean {
    return hasEffectiveFeat(character, 'energy-resistance');
}

export function hasHulkingSize(character: Character): boolean {
    return hasEffectiveFeat(character, 'hulking-size');
}

export function hasMagicalAdept(character: Character): boolean {
    return hasEffectiveFeat(character, 'magical-adept');
}

export function hasMiniaturize(character: Character): boolean {
    return hasEffectiveFeat(character, 'miniaturize');
}

export function hasProtectivePose(character: Character): boolean {
    return hasEffectiveFeat(character, 'protective-pose');
}

// ============================================
// LEVEL 10 FEATS (6 feats)
// ============================================

export function hasBurrowingForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'burrowing-form');
}

export function hasMercilessRend(character: Character): boolean {
    return hasEffectiveFeat(character, 'merciless-rend');
}

export function hasProtectiveBond(character: Character): boolean {
    return hasEffectiveFeat(character, 'protective-bond');
}

export function hasPushingAttack(character: Character): boolean {
    return hasEffectiveFeat(character, 'pushing-attack');
}

export function hasTranspose(character: Character): boolean {
    return hasEffectiveFeat(character, 'transpose');
}

export function hasWeightyImpact(character: Character): boolean {
    return hasEffectiveFeat(character, 'weighty-impact');
}

// ============================================
// LEVEL 12 FEATS (5 feats)
// ============================================

export function hasFlexibleTransmogrification(character: Character): boolean {
    return hasEffectiveFeat(character, 'flexible-transmogrification');
}

export function hasGraspingLimbs(character: Character): boolean {
    return hasEffectiveFeat(character, 'grasping-limbs');
}

export function hasLinkFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'link-focus');
}

export function hasSummonersCall(character: Character): boolean {
    return hasEffectiveFeat(character, 'summoner\'s-call');
}

export function hasToweringSize(character: Character): boolean {
    return hasEffectiveFeat(character, 'towering-size');
}

// ============================================
// LEVEL 14 FEATS (3 feats)
// ============================================

export function hasAirborneForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'airborne-form');
}

export function hasResilientShell(character: Character): boolean {
    return hasEffectiveFeat(character, 'resilient-shell');
}

export function hasShareEidolonMagic(character: Character): boolean {
    return hasEffectiveFeat(character, 'share-eidolon-magic');
}

// ============================================
// LEVEL 16 FEATS (2 feats)
// ============================================

export function hasEverVigilantSenses(character: Character): boolean {
    return hasEffectiveFeat(character, 'ever-vigilant-senses');
}

/** Eidolon's Trample (Impossible Magic; was "Trample (Summoner)"). Same Foundry _id. */
export function hasEidolonsTrample(character: Character): boolean {
    return hasEffectiveFeat(character, 'eidolon\'s-trample');
}

/** Nimble Form (Impossible Magic, level 10). */
export function hasNimbleForm(character: Character): boolean {
    return hasEffectiveFeat(character, 'nimble-form');
}

// ============================================
// LEVEL 18 FEATS (2 feats)
// ============================================

export function hasMagicalMaster(character: Character): boolean {
    return hasEffectiveFeat(character, 'magical-master');
}

export function hasTrueTransmogrification(character: Character): boolean {
    return hasEffectiveFeat(character, 'true-transmogrification');
}

// ============================================
// LEVEL 20 FEATS (3 feats)
// ============================================

export function hasEternalBoost(character: Character): boolean {
    return hasEffectiveFeat(character, 'eternal-boost');
}

export function hasLegendarySummoner(character: Character): boolean {
    return hasEffectiveFeat(character, 'legendary-summoner');
}

export function hasTwinEidolon(character: Character): boolean {
    return hasEffectiveFeat(character, 'twin-eidolon');
}

// ============================================
// CLASS FEATURES (passive features)
// ============================================

export function hasEidolon(character: Character): boolean {
    return character.level >= 1 && isSummoner(character);
}

export function hasSummonerSpellcasting(character: Character): boolean {
    return character.level >= 1 && isSummoner(character);
}

export function hasSpellRepertoire(character: Character): boolean {
    return character.level >= 1 && isSummoner(character);
}

export function hasLinkSpells(character: Character): boolean {
    return character.level >= 1 && isSummoner(character);
}

export function hasEvolutionFeat(character: Character): boolean {
    return character.level >= 1 && isSummoner(character);
}

export function hasUnlimitedSignatureSpells(character: Character): boolean {
    return character.level >= 3 && isSummoner(character);
}

export function hasSharedVigilance(character: Character): boolean {
    return character.level >= 3 && isSummoner(character);
}

export function hasEidolonUnarmedExpertise(character: Character): boolean {
    return character.level >= 5 && isSummoner(character);
}

export function hasEidolonSymbiosis(character: Character): boolean {
    return character.level >= 7 && isSummoner(character);
}

export function hasEidolonWeaponSpecialization(character: Character): boolean {
    return character.level >= 7 && isSummoner(character);
}

export function hasExpertSpellcaster(character: Character): boolean {
    return character.level >= 9 && isSummoner(character);
}

export function hasSharedReflexes(character: Character): boolean {
    return character.level >= 9 && isSummoner(character);
}

export function hasEidolonDefensiveExpertise(character: Character): boolean {
    return character.level >= 11 && isSummoner(character);
}

export function hasTwinJuggernauts(character: Character): boolean {
    return character.level >= 11 && isSummoner(character);
}

export function hasSimpleWeaponExpertise(character: Character): boolean {
    return character.level >= 11 && isSummoner(character);
}

export function hasEidolonUnarmedMastery(character: Character): boolean {
    return character.level >= 13 && isSummoner(character);
}

export function hasWeaponSpecialization(character: Character): boolean {
    return character.level >= 13 && isSummoner(character);
}

export function hasDefensiveRobes(character: Character): boolean {
    return character.level >= 13 && isSummoner(character);
}

export function hasGreaterEidolonSpecialization(character: Character): boolean {
    return character.level >= 15 && isSummoner(character);
}

export function hasSharedResolve(character: Character): boolean {
    return character.level >= 15 && isSummoner(character);
}

export function hasMasterSpellcaster(character: Character): boolean {
    return character.level >= 17 && isSummoner(character);
}

export function hasEidolonTranscendence(character: Character): boolean {
    return character.level >= 17 && isSummoner(character);
}

export function hasInstantManifestation(character: Character): boolean {
    return character.level >= 19 && isSummoner(character);
}

export function hasEidolonDefensiveMastery(character: Character): boolean {
    return character.level >= 19 && isSummoner(character);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

export function getSummonerFeatCount(character: Character): number {
    return getSummonerFeats(character).length;
}

export function getSummonerFeats(character: Character): string[] {
    return getClassFeatIds(character, { trait: 'summoner' });
}
