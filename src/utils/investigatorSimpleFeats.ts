/**
 * Investigator Simple Feat Helper Functions
 * Detection and value calculation functions for all Investigator class feats
 */

import { Character } from '@/types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { classFeatSlotOf } from './classFeatureOf';
import { getActiveFeats } from './featSlotUsage';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS
// ============================================

/**
 * Known Weaknesses - Recall Knowledge as part of Devise a Stratagem
 */
export function hasKnownWeaknesses(character: Character): boolean {
    return hasEffectiveFeat(character, 'known-weaknesses');
}

/**
 * That's Odd - Free action Perception check when something is amiss
 */
export function hasThatsOdd(character: Character): boolean {
    return hasEffectiveFeat(character, 'that\'s-odd');
}

/**
 * Underworld Investigator - Thievery for Lore checks on criminal organizations
 */
export function hasUnderworldInvestigator(character: Character): boolean {
    return hasEffectiveFeat(character, 'underworld-investigator');
}

/**
 * Flexible Studies - Swap prepared skills daily
 */
export function hasFlexibleStudies(character: Character): boolean {
    return hasEffectiveFeat(character, 'flexible-studies');
}

/**
 * Eliminate Red Herrings - Ignore circumstance penalties and status bonuses from illusion effects
 */
export function hasEliminateRedHerrings(character: Character): boolean {
    return hasEffectiveFeat(character, 'eliminate-red-herrings');
}

// ============================================
// LEVEL 2 FEATS
// ============================================

/**
 * Certain Stratagem - Deal half Strategic Strike damage on miss
 */
export function hasCertainStratagem(character: Character): boolean {
    return hasEffectiveFeat(character, 'certain-stratagem');
}

/**
 * Shared Stratagem - Make target Off-Guard to an ally on hit with Devise a Stratagem
 */
export function hasSharedStratagem(character: Character): boolean {
    return hasEffectiveFeat(character, 'shared-stratagem');
}

/**
 * Exploit Blunder - Reroll attack if ally damaged target this round
 */
export function hasExploitBlunder(character: Character): boolean {
    return hasEffectiveFeat(character, 'exploit-blunder');
}

/**
 * Person of Interest - Designate a person, gain +1 to Perception and Deception against them
 */
export function hasPersonOfInterest(character: Character): boolean {
    return hasEffectiveFeat(character, 'person-of-interest');
}

/**
 * Solid Lead - Target can't become undetected to you while you're investigating
 */
export function hasSolidLead(character: Character): boolean {
    return hasEffectiveFeat(character, 'solid-lead');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

/**
 * Ongoing Investigation - Move at full Speed while Investigating
 */
export function hasOngoingInvestigation(character: Character): boolean {
    return hasEffectiveFeat(character, 'ongoing-investigation');
}

/**
 * Strategic Assessment - Learn enemy's highest weakness, resistance, lowest save, or immunity on hit
 */
export function hasStrategicAssessment(character: Character): boolean {
    return hasEffectiveFeat(character, 'strategic-assessment');
}

/**
 * Detective's Readiness - Pursue a Lead bonus applies to saves
 */
export function hasDetectivesReadiness(character: Character): boolean {
    return hasEffectiveFeat(character, 'detective\'s-readiness');
}

/**
 * Scalpel's Point - On crit with weapon that has Int to damage, apply persistent bleed
 */
export function hasScalpelsPoint(character: Character): boolean {
    return hasEffectiveFeat(character, 'scalpel\'s-point');
}

/**
 * Strategic Repose - Rest for 10 minutes without ending Pursue a Lead
 */
export function hasStrategicRepose(character: Character): boolean {
    return hasEffectiveFeat(character, 'strategic-repose');
}

/**
 * Alchemical Discoveries - Quick Alchemy for elixirs and tools
 */
export function hasAlchemicalDiscoveries(character: Character): boolean {
    return hasEffectiveFeat(character, 'alchemical-discoveries');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

/**
 * Connect the Dots - Grant Pursue a Lead bonus to ally against a creature
 */
export function hasConnectTheDots(character: Character): boolean {
    return hasEffectiveFeat(character, 'connect-the-dots');
}

/**
 * Read the Dust - Forensic check on area to learn about past events
 */
export function hasReadTheDust(character: Character): boolean {
    return hasEffectiveFeat(character, 'read-the-dust');
}

/**
 * Thorough Research - Once per hour, +2 circumstance bonus to checks against investigated target
 */
export function hasThoroughResearch(character: Character): boolean {
    return hasEffectiveFeat(character, 'thorough-research');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

/**
 * Clue Them All In - Use Clue In on all allies with one reaction
 */
export function hasClueThemAllIn(character: Character): boolean {
    return hasEffectiveFeat(character, 'clue-them-all-in');
}

/**
 * Defensive Stratagem - AC bonus against attacks from investigated creature
 */
export function hasDefensiveStratagem(character: Character): boolean {
    return hasEffectiveFeat(character, 'defensive-stratagem');
}

/**
 * Whodunnit? - Once per day, automatically determine culprit.
 * The slug of the data is «whodunnit?»; the form without the question mark is kept for older saved entries (featSlugUnknown.known.ts, case VOLUTO).
 */
export function hasWhodunnit(character: Character): boolean {
    return hasEffectiveFeat(character, 'whodunnit?', 'whodunnit');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

/**
 * Just One More Thing - Use Clue In one additional time per round
 */
export function hasJustOneMoreThing(character: Character): boolean {
    return hasEffectiveFeat(character, 'just-one-more-thing');
}

/**
 * Suspect of Opportunity - Pursue a Lead as free action when a creature acts
 */
export function hasSuspectOfOpportunity(character: Character): boolean {
    return hasEffectiveFeat(character, 'suspect-of-opportunity');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/**
 * Empiricist's Eye - Once per hour, automatic result 20 on Perception check
 */
export function hasEmpiricistsEye(character: Character): boolean {
    return hasEffectiveFeat(character, 'empiricist\'s-eye');
}

/**
 * Foresee Danger - Once per day, avoid being surprised
 */
export function hasForeseeDanger(character: Character): boolean {
    return hasEffectiveFeat(character, 'foresee-danger');
}

/**
 * Just as Planned - Treat a natural 1 as a natural 20 on Devise a Stratagem once per day
 */
export function hasJustAsPlanned(character: Character): boolean {
    return hasEffectiveFeat(character, 'just-as-planned');
}

/**
 * Make 'Em Sweat - Fails and crit fails don't end Devise a Stratagem for 1 round
 */
export function hasMakeEmSweat(character: Character): boolean {
    return hasEffectiveFeat(character, 'make-\'em-sweat');
}

/**
 * Reason Rapidly - Devise a Stratagem takes 1 action instead of 3
 */
export function hasReasonRapidly(character: Character): boolean {
    return hasEffectiveFeat(character, 'reason-rapidly');
}

/**
 * Share Tincture - Can use Quick Tincture to benefit ally
 */
export function hasShareTincture(character: Character): boolean {
    return hasEffectiveFeat(character, 'share-tincture');
}

/**
 * Surgical Shock - On crit with Strike that has Int to damage, apply stunned 1
 */
export function hasSurgicalShock(character: Character): boolean {
    return hasEffectiveFeat(character, 'surgical-shock');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

/**
 * Plot the Future - Once per day, predict enemy's action, get +2 to defense
 */
export function hasPlotTheFuture(character: Character): boolean {
    return hasEffectiveFeat(character, 'plot-the-future');
}

/**
 * Strategic Bypass - Ignore an enemy's immunity to Precision damage
 */
export function hasStrategicBypass(character: Character): boolean {
    return hasEffectiveFeat(character, 'strategic-bypass');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

/**
 * Didactic Strike - First ally to attack target gains Int bonus as circumstance bonus
 */
export function hasDidacticStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'didactic-strike');
}

/**
 * Implausible Purchase (Investigator) - Items cost 10% less even when not in settlement
 */
export function hasImplausiblePurchase(character: Character): boolean {
    return hasEffectiveFeat(character, 'implausible-purchase-investigator');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

/**
 * Lead Investigator - Designate an ally, they gain Pursue a Lead bonus against all your targets
 */
export function hasLeadInvestigator(character: Character): boolean {
    return hasEffectiveFeat(character, 'lead-investigator');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

/**
 * All the Time in the World - Spend unlimited RP on Devise a Stratagem
 */
export function hasAllTheTimeInTheWorld(character: Character): boolean {
    return hasEffectiveFeat(character, 'all-the-time-in-the-world');
}

/**
 * Everyone's a Suspect - Gain Devise a Stratagem against all enemies in 60 feet
 */
export function hasEveryonesASuspect(character: Character): boolean {
    return hasEffectiveFeat(character, 'everyone\'s-a-suspect');
}

/**
 * Just the Facts - Once per day, force true answer from creature
 */
export function hasJustTheFacts(character: Character): boolean {
    return hasEffectiveFeat(character, 'just-the-facts');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get all Investigator class feats for display
 */
export function getInvestigatorFeats(character: Character): string[] {
    // Dual Class: the Investigator may be the second class (its feats in the 'secondClass' slot)
    const slot = classFeatSlotOf(character, 'Investigator') ?? 'class';
    return getActiveFeats(character)
        .filter(f => f.slotType === slot)
        .map(f => f.featId);
}

/**
 * Get the Intelligence modifier for damage calculations
 */
export function getInvestigatorIntMod(character: Character): number {
    const int = character.abilityScores?.int || 10;
    return Math.max(0, Math.floor((int - 10) / 2));
}

/**
 * Check if character has the That's Odd reaction available
 */
export function canUseThatsOdd(character: Character): boolean {
    return hasThatsOdd(character);
}

/**
 * Get investigation tracking info
 */
export function getInvestigationInfo(character: Character): {
    activeTargets: number;
    pursueALeadBonus: number;
    hasOngoingInvestigation: boolean;
    hasDetectivesReadiness: boolean;
} {
    const state = character.investigatorPursueALead || {
        investigationTargets: [],
        cluesFound: 0,
    };

    return {
        activeTargets: state.investigationTargets.length,
        pursueALeadBonus: character.level >= 9 ? 2 : 1,
        hasOngoingInvestigation: hasOngoingInvestigation(character),
        hasDetectivesReadiness: hasDetectivesReadiness(character),
    };
}

/**
 * Takedown Expert - +1 circumstance bonus to attack rolls when outnumbering enemy
 */
export function hasTakedownExpert(character: Character): boolean {
    return hasEffectiveFeat(character, 'takedown-expert');
}

/**
 * Undead Spotter - Recall Knowledge against undead even without training
 */
export function hasUndeadSpotter(character: Character): boolean {
    return hasEffectiveFeat(character, 'undead-spotter');
}

/**
 * Athletic Strategist - Devise a Stratagem with Athletics checks
 */
export function hasAthleticStrategist(character: Character): boolean {
    return hasEffectiveFeat(character, 'athletic-strategist');
}

/**
 * Lie Detector - Sense Motive can detect lies
 */
export function hasLieDetector(character: Character): boolean {
    return hasEffectiveFeat(character, 'lie-detector');
}

/**
 * Predictive Purchase (Investigator) - Buy items at 10% discount in settlements
 */
export function hasPredictivePurchase(character: Character): boolean {
    return hasEffectiveFeat(character, 'predictive-purchase-investigator');
}

/**
 * Ongoing Strategy - Pursue a Lead lasts until end of your next turn
 */
export function hasOngoingStrategy(character: Character): boolean {
    return hasEffectiveFeat(character, 'ongoing-strategy');
}
