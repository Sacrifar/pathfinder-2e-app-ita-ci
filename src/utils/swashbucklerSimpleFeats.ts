/**
 * Swashbuckler Simple Feats Utility Functions
 * Helper functions for detecting Swashbuckler feats and calculating their effects
 *
 * This file contains detection functions for the Swashbuckler feats (57). The class features that were written here as level + class-name
 * checks (Confident Evasion, Keen Flair, ...) never fired (`classId` is a Foundry id, not the word "swashbuckler") and were removed.
 * Most Swashbuckler feats work through the existing feat processing system,
 * but some require special handling for panache, finishers, and style-specific abilities.
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getClassFeatIds } from './classFeatEntries';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its effective feats. A saved `featId` is the slug or the Foundry `_id` (AGENTS.md "Feat / item
 * identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

/** PC2 pp. 160, 163. A thrown Strike also needs the first range increment, checked by the roll window. */
export function finisherStrikeKind(character: Character, weapon: { traits: string[]; range: number | null }) {
    const traits = (weapon.traits ?? []).map(t => String(t).toLowerCase());
    if (!traits.includes('agile') && !traits.includes('finesse')) return null;
    if (!weapon.range) return 'melee';
    return hasEffectiveFeat(character, 'flying-blade') && traits.some(t => /^thrown(?:-\d+)?$/.test(t)) ? 'thrown' : null;
}

// ============================================
// LEVEL 1 FEATS (9 feats)
// ============================================

/**
 * Disarming Flair (Level 1)
 * +1 circumstance bonus to Disarm checks when you have panache.
 */
export function hasDisarmingFlair(character: Character): boolean {
    return hasEffectiveFeat(character, 'disarming-flair');
}

/**
 * Elegant Buckler (Level 1)
 * Buckler grants +2 AC instead of +1 when raised.
 * Gain panache when a creature critically misses you while buckler is raised.
 */
export function hasElegantBuckler(character: Character): boolean {
    return hasEffectiveFeat(character, 'elegant-buckler');
}

/**
 * Extravagant Parry (Level 1)
 * +1/+2 circumstance bonus to AC for one round when wielding one-handed weapons.
 * Gain panache if a creature misses you while you have this bonus.
 */
export function hasExtravagantParry(character: Character): boolean {
    return hasEffectiveFeat(character, 'extravagant-parry');
}

/**
 * Flashy Dodge (Level 1)
 * Reaction: +2 circumstance bonus to AC against one attack.
 * Gain panache until end of your next turn if the attack misses.
 */
export function hasFlashyDodge(character: Character): boolean {
    return hasEffectiveFeat(character, 'flashy-dodge');
}

/**
 * Focused Fascination (Level 1)
 * +1 circumstance bonus to attack rolls with melee Strikes and ranged Strikes within first range increment against your fascinated target.
 */
export function hasFocusedFascination(character: Character): boolean {
    return hasEffectiveFeat(character, 'focused-fascination');
}

/**
 * Goading Feint (Level 1)
 * When you Feint a creature, you can choose for the target to be off-guard against your attacks only.
 */
export function hasGoadingFeint(character: Character): boolean {
    return hasEffectiveFeat(character, 'goading-feint');
}

/**
 * One for All (Level 1)
 * When you use Confident Finisher or Opportune Riposte, you can affect all adjacent enemies instead of one target.
 */
export function hasOneForAll(character: Character): boolean {
    return hasEffectiveFeat(character, 'one-for-all');
}

// ============================================
// LEVEL 2 FEATS (7 feats)
// ============================================

/**
 * After You! (Level 2)
 * When a creature moves out of a threatened square using a move action, you can Step.
 */
export function hasAfterYou(character: Character): boolean {
    return hasEffectiveFeat(character, 'after-you');
}

/**
 * Antagonize (Level 2)
 * Target takes -1 status penalty to attack rolls against creatures other than you for 1 round on successful Intimidation check.
 */
export function hasAntagonize(character: Character): boolean {
    return hasEffectiveFeat(character, 'antagonize');
}

/**
 * Brandishing Draw (Level 2)
 * Gain panache on successful attack with a weapon you just drew.
 */
export function hasBrandishingDraw(character: Character): boolean {
    return hasEffectiveFeat(character, 'brandishing-draw');
}

/**
 * Charmed Life (Level 2)
 * Reaction: +2 circumstance bonus to a saving throw. Gain panache on success.
 */
export function hasCharmedLife(character: Character): boolean {
    return hasEffectiveFeat(character, 'charmed-life');
}

/**
 * Enjoy the Show (Level 2)
 * When you gain panache from a performance check, allies within 30 feet gain a +1 circumstance bonus to attack rolls.
 */
export function hasEnjoyTheShow(character: Character): boolean {
    return hasEffectiveFeat(character, 'enjoy-the-show');
}

/**
 * Finishing Follow-Through (Level 2)
 * If your finisher Strike hits, you can make an additional Strike (at -2 MAP).
 */
export function hasFinishingFollowThrough(character: Character): boolean {
    return hasEffectiveFeat(character, 'finishing-follow-through');
}

/**
 * Retreating Finisher (Level 2)
 * After using a finisher, you can Step.
 */
export function hasRetreatingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'retreating-finisher');
}

/**
 * Tumble Behind (Level 2)
 * On successful Tumble Through, target is off-guard against your melee attacks until end of your next turn.
 */
export function hasTumbleBehind(character: Character): boolean {
    return hasEffectiveFeat(character, 'tumble-behind-swashbuckler');
}

/**
 * Unbalancing Finisher (Level 2)
 * On a hit with your finisher, target is flat-footed until end of your next turn.
 */
export function hasUnbalancingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'unbalancing-finisher');
}

// ============================================
// LEVEL 4 FEATS (7 feats)
// ============================================

/**
 * Dastardly Dash (Level 4)
 * When you Tumble Through, you can move through enemies' spaces without triggering reactions.
 */
export function hasDastardlyDash(character: Character): boolean {
    return hasEffectiveFeat(character, 'dastardly-dash');
}

/**
 * Even the Odds (Level 2)
 * When outnumbered, gain a +1 circumstance bonus to AC and +1d6 precision damage on Strikes.
 */
export function hasEvenTheOdds(character: Character): boolean {
    return hasEffectiveFeat(character, 'even-the-odds');
}

/**
 * Guardian's Deflection (Level 4)
 * Reaction: +2 circumstance bonus to AC against an attack targeting an adjacent ally.
 */
export function hasGuardiansDeflection(character: Character): boolean {
    return hasEffectiveFeat(character, 'guardian\'s-deflection-swashbuckler');
}

/**
 * Impaling Finisher (Level 4)
 * When you miss with a melee finisher using a piercing weapon, deal half damage.
 */
export function hasImpalingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'impaling-finisher');
}

/**
 * Leading Dance (Level 4)
 * When you successfully Tumble Through, allies can follow you.
 */
export function hasLeadingDance(character: Character): boolean {
    return hasEffectiveFeat(character, 'leading-dance');
}

/**
 * Twirling Throw (Level 4)
* When you use Confident Finisher with a thrown weapon, you can target two creatures within 15 feet.
 */
export function hasTwirlingThrow(character: Character): boolean {
    return hasEffectiveFeat(character, 'twirling-throw');
}

// ============================================
// LEVEL 6 FEATS (4 feats)
// ============================================

/**
 * Agile Maneuvers (Level 6)
 * When you succeed at an Athletics check to Grapple, Reposition, Shove, or Trip with a critical success, you don't trigger reactions.
 */
export function hasAgileManeuvers(character: Character): boolean {
    return hasEffectiveFeat(character, 'agile-maneuvers');
}

/**
 * Combination Finisher (Level 6)
 * If you hit with your finisher, you can use a 1-action feat that requires you to have panache.
 */
export function hasCombinationFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'combination-finisher');
}

/**
 * Precise Finisher (Level 6)
 * On a failure with Confident Finisher you apply your full precise strike damage instead of half.
 */
export function hasPreciseFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'precise-finisher');
}

/**
 * Vexing Tumble (Level 6)
 * When you Tumble Through, target is flat-footed against your attacks until start of your next turn.
 */
export function hasVexingTumble(character: Character): boolean {
    return hasEffectiveFeat(character, 'vexing-tumble');
}

// ============================================
// LEVEL 8 FEATS (5 feats)
// ============================================

/**
 * Bleeding Finisher (Level 8)
 * On a hit with a finisher, target takes 1d6 persistent bleed damage.
 */
export function hasBleedingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'bleeding-finisher');
}

/**
 * Distracting Toss (Level 8)
* Gain panache when you hit a foe with a thrown weapon Strike.
 */
export function hasDistractingToss(character: Character): boolean {
    return hasEffectiveFeat(character, 'distracting-toss');
}

/**
 * Dual Finisher (Level 8)
 * When you Confident Finisher, you can make two Strikes instead of one (both at -1 MAP).
 */
export function hasDualFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'dual-finisher');
}

/**
 * Flamboyant Cruelty (Level 8)
 * On a critical hit with a finisher, target is flat-footed for 1 round.
 */
export function hasFlamboyantCruelty(character: Character): boolean {
    return hasEffectiveFeat(character, 'flamboyant-cruelty');
}

/**
 * Stunning Finisher (Level 8)
 * On a critical hit with a finisher, target is stunned 1.
 */
export function hasStunningFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'stunning-finisher');
}

/**
 * Vivacious Bravado (Level 8)
 * Gain temporary HP equal to your level + Cha modifier when you gain panache this turn.
 */
export function hasVivaciousBravado(character: Character): boolean {
    return hasEffectiveFeat(character, 'vivacious-bravado');
}

// ============================================
// LEVEL 10 FEATS (6 feats)
// ============================================

/**
 * Buckler Dance (Level 10)
 * After you Confident Finisher, you can Raise a Shield as a free action.
 */
export function hasBucklerDance(character: Character): boolean {
    return hasEffectiveFeat(character, 'buckler-dance');
}

/**
 * Derring-Do (Level 10)
 * Gain panache when you critically succeed at a check.
 */
export function hasDerringDo(character: Character): boolean {
    return hasEffectiveFeat(character, 'derring-do');
}

/**
 * Dueling Dance (Level 10)
 * The benefits of Extravagant Parry while in the stance.
 */
export function hasDuelingDance(character: Character): boolean {
    return hasEffectiveFeat(character, 'dueling-dance-swashbuckler');
}

/**
 * Reflexive Riposte (Level 10)
* Gain a Reaction you can use when a creature misses you with a melee attack.
 */
export function hasReflexiveRiposte(character: Character): boolean {
    return hasEffectiveFeat(character, 'reflexive-riposte');
}

/**
 * Stumbling Finisher (Level 10)
* On a hit with a finisher, target is flat-footed and takes a -10-foot status penalty to Speeds.
 */
export function hasStumblingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'stumbling-finisher');
}

/**
 * Switcheroo (Level 10)
 * When you Confident Finisher and miss, you can swap positions with the target.
 */
export function hasSwitcheroo(character: Character): boolean {
    return hasEffectiveFeat(character, 'switcheroo');
}

/**
 * Targeting Finisher (Level 10)
* Apply certain effects based on the number of weapon damage dice.
 */
export function hasTargetingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'targeting-finisher');
}

// ============================================
// LEVEL 12 FEATS (4 feats)
// ============================================

/**
 * Cheat Death (Level 12)
* Reaction: when damage would reduce you to 0 HP you stay at 1 HP and gain panache, but become Doomed 1.
 */
export function hasCheatDeath(character: Character): boolean {
    return hasEffectiveFeat(character, 'cheat-death');
}

/**
 * Get Used to Disappointment (Level 12)
* When you fail a Performance check, you gain a +1 circumstance bonus to your next Performance check.
 */
export function hasGetUsedToDisappointment(character: Character): boolean {
    return hasEffectiveFeat(character, 'get-used-to-disappointment');
}

/**
 * Mobile Finisher (Level 12)
 * After using a finisher, you can move up to half your Speed.
 */
export function hasMobileFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'mobile-finisher');
}

/**
 * The Bigger They Are (Level 12)
 * Gain panache when you successfully Demoralize a larger creature.
 */
export function hasTheBiggerTheyAre(character: Character): boolean {
    return hasEffectiveFeat(character, 'the-bigger-they-are');
}

// ============================================
// LEVEL 14 FEATS (4 feats)
// ============================================

/**
 * Flamboyant Leap (Level 14)
 * When you Leap, you can move through enemies' spaces without triggering reactions.
 */
export function hasFlamboyantLeap(character: Character): boolean {
    return hasEffectiveFeat(character, 'flamboyant-leap');
}

/**
 * Impossible Riposte (Level 14)
* Use Opportune Riposte even without panache (requires finishing move later).
 */
export function hasImpossibleRiposte(character: Character): boolean {
    return hasEffectiveFeat(character, 'impossible-riposte');
}

/**
 * Perfect Finisher (Level 14)
 * When you Confident Finisher, you can choose to maximize the weapon damage dice.
 */
export function hasPerfectFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'perfect-finisher');
}

/**
 * Twinned Defense (Level 14)
 * While you have panache and are dual-wielding, gain a +1 circumstance bonus to AC.
 */
export function hasTwinnedDefense(character: Character): boolean {
    return hasEffectiveFeat(character, 'twinned-defense-swashbuckler');
}

// ============================================
// LEVEL 16 FEATS (3 feats)
// ============================================

/**
 * Deadly Grace (Level 16)
 * Add your Dexterity modifier to damage rolls with agile or finesse weapons instead of Strength.
 */
export function hasDeadlyGrace(character: Character): boolean {
    return hasEffectiveFeat(character, 'deadly-grace');
}

/** PC2 p. 169: a weapon without deadly gains the trait. Only native deadly gets a second set of dice. */
export function deadlyGraceMode(character: Character, traits: string[], weapon: { category: string; range?: number | null }) {
    if (weapon.category === 'unarmed' || (weapon.range ?? 0) > 0 || !traits.some(t => t === 'agile' || t === 'finesse')
        || !hasDeadlyGrace(character)) return;
    return traits.some(t => /^deadly-d\d+$/.test(t)) ? 'double' : 'grant';
}

/**
 * Felicitous Riposte (Level 16)
 * When you hit with Opportune Riposte, you can use a finisher as a free action.
 */
export function hasFelicitousRiposte(character: Character): boolean {
    return hasEffectiveFeat(character, 'felicitous-riposte');
}

/**
 * Revitalizing Finisher (Level 16)
 * When you hit with a finisher, regain 1d8+Cha mod HP.
 */
export function hasRevitalizingFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'revitalizing-finisher');
}

// ============================================
// LEVEL 18 FEATS (3 feats)
// ============================================

/**
 * Incredible Luck (Level 18)
 * Once per day, reroll a failed attack roll, skill check, or saving throw.
 */
export function hasIncredibleLuck(character: Character): boolean {
    return hasEffectiveFeat(character, 'incredible-luck-swashbuckler');
}

/**
 * Lethal Finisher (Level 18)
 * On a critical hit with a finisher, target must succeed at a Fortitude save or die.
 */
export function hasLethalFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'lethal-finisher');
}

/**
 * Parry and Riposte (Level 18)
 * When you have panache and a creature critically misses you with a melee attack, you can Strike them.
 */
export function hasParryAndRiposte(character: Character): boolean {
    return hasEffectiveFeat(character, 'parry-and-riposte');
}

// ============================================
// LEVEL 20 FEATS (4 feats)
// ============================================

/**
 * Illimitable Finisher (Level 20)
 * You don't lose panache when you use a finisher.
 */
export function hasIllimitableFinisher(character: Character): boolean {
    return hasEffectiveFeat(character, 'illimitable-finisher');
}

/**
 * Inexhaustible Countermoves (Level 20)
 * Reduce the number of actions for certain reactions by 1 (minimum 1 action).
 */
export function hasInexhaustibleCountermoves(character: Character): boolean {
    return hasEffectiveFeat(character, 'inexhaustible-countermoves');
}

/**
 * Panache Paragon (Level 20)
 * You are permanently Quickened, but can use the extra action only for bravado actions.
 */
export function hasPanacheParagon(character: Character): boolean {
    return hasEffectiveFeat(character, 'panache-paragon');
}

/**
 * Vivacious Afterimage (Level 20)
 * When you use Confident Finisher, you can Step as a free action before and after the Strike.
 */
export function hasVivaciousAfterimage(character: Character): boolean {
    return hasEffectiveFeat(character, 'vivacious-afterimage');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get the number of Swashbuckler feats the character has
 */
export function getSwashbucklerFeatCount(character: Character): number {
    return getSwashbucklerFeats(character).length;
}

/**
 * Get all Swashbuckler feats for display (talenti di classe presi al livello attuale o prima: vedi getClassFeatEntries)
 */
export function getSwashbucklerFeats(character: Character): string[] {
    return getClassFeatIds(character, { trait: 'swashbuckler' });
}

/**
 * Check if character is a Swashbuckler
 */
export function isSwashbuckler(character: Character): boolean {
    return hasClassFeatureOf(character, 'Swashbuckler');
}
