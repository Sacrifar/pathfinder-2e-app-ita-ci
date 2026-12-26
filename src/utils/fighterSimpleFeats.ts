/**
 * Fighter Simple Feats Utility Functions
 * Helper functions for detecting Fighter feats and calculating their effects
 *
 * This file contains detection functions for all 72 Fighter feats.
 * Most Fighter feats work through the existing feat processing system,
 * but some require special handling for stance effects, combat flexibility,
 * weapon specialization, and complex mechanics.
 */

import type { Character } from '../types/character';
import { getActiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here.
 */
const has = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS (5 feats)
// ============================================

/**
 * Exacting Strike (Level 1)
 * On a critical hit with a melee weapon, the target is flat-footed until the start of your next turn.
 */
export function hasExactingStrike(character: Character): boolean {
    return has(character, 'exacting-strike');
}

/**
 * Point Blank Stance (Level 1)
 * Ignore volley trait penalty, gain +2 circumstance damage in first range increment.
 */
export function hasPointBlankStance(character: Character): boolean {
    return has(character, 'point-blank-stance');
}

/**
 * Reactive Stance (Level 1)
 * NOT a feat of the data (neither in the Foundry pf2e feats nor in Player Core): the slug never resolves, so no real feat entry can match it.
 * The description it carried (an extra reaction usable only for Reactive Strike) is Tactical Reflexes (`hasTacticalReflexes`). No caller;
 * kept (and listed in `featSlugUnknown.known.ts`) until the maintainer decides whether to remove it.
 */
export function hasReactiveStance(character: Character): boolean {
    return has(character, 'reactive-stance');
}

/**
 * Snagging Strike (Level 1)
 * On a critical hit with a melee weapon, the target can't use reactions until the start of your next turn.
 */
export function hasSnaggingStrike(character: Character): boolean {
    return has(character, 'snagging-strike');
}

/**
 * Vicious Swing (Level 1)
 * When you miss with a melee weapon attack, you take half the damage roll (rounded down) as damage.
 */
export function hasViciousSwing(character: Character): boolean {
    return has(character, 'vicious-swing');
}

// ============================================
// LEVEL 2 FEATS (9 feats)
// ============================================

/**
 * Assisting Shot (Level 2)
 * When you hit a foe with a ranged weapon, an ally can Aid that foe.
 */
export function hasAssistingShot(character: Character): boolean {
    return has(character, 'assisting-shot');
}

/**
 * Blade Brake (Level 2)
 * When you hit a foe with a two-handed melee weapon, you can reduce your momentum to avoid falling.
 */
export function hasBladeBrake(character: Character): boolean {
    return has(character, 'blade-brake');
}

/**
 * Brutish Shove (Level 2)
 * When you Shove and succeed, you can push the target back 5 feet.
 */
export function hasBrutishShove(character: Character): boolean {
    return has(character, 'brutish-shove');
}

/**
 * Combat Grab (Level 2)
 * After hitting with a melee weapon, you can Grapple the target.
 */
export function hasCombatGrab(character: Character): boolean {
    return has(character, 'combat-grab');
}

/**
 * Dragging Strike (Level 2)
 * When you hit a foe with a melee weapon, you can drag them closer.
 */
export function hasDraggingStrike(character: Character): boolean {
    return has(character, 'dragging-strike');
}

/**
 * Dueling Parry (Level 2)
* When you hit with a one-handed melee weapon and have your other hand free, gain +1 circumstance bonus to AC until the start of your next turn.
 */
export function hasDuelingParry(character: Character): boolean {
    return has(character, 'dueling-parry');
}

/**
 * Lunge (Level 2)
 * Increase your reach by 5 feet until the start of your next turn.
 */
export function hasLunge(character: Character): boolean {
    return has(character, 'lunge');
}

/**
 * Rebounding Toss (Level 2)
 * When you hit with a thrown weapon, you can bounce it off the target to hit another creature.
 */
export function hasReboundingToss(character: Character): boolean {
    return has(character, 'rebounding-toss');
}

/**
 * Sleek Reposition (Level 2)
 * When you hit with a melee weapon, you can Reposition the target without triggering reactions.
 */
export function hasSleekReposition(character: Character): boolean {
    return has(character, 'sleek-reposition');
}

// ============================================
// LEVEL 4 FEATS (7 feats)
// ============================================

/**
 * Dual-Handed Assault (Level 4)
 * Flourish: Strike con arma a una mano e mano libera, impugnata a due mani per quel Colpo (die +1 passo, o +dadi con tratto two-hand). Modificatore opzionale in fighterStrikeModifiers.
 */
export function hasDualHandedAssault(character: Character): boolean {
    return has(character, 'dual-handed-assault');
}

/**
 * Parting Shot (Level 4)
 * When you use a reaction to leave a threatened square, you can make a ranged Strike.
 */
export function hasPartingShot(character: Character): boolean {
    return has(character, 'parting-shot');
}

/**
 * Powerful Shove (Level 4)
 * When you Shove and critically succeed, you can push the target back 10 feet instead of 5.
 */
export function hasPowerfulShove(character: Character): boolean {
    return has(character, 'powerful-shove');
}

/**
 * Quick Reversal (Level 4)
 * When you fail (but don't critically fail) a Strike, you can reroll the attack.
 */
export function hasQuickReversal(character: Character): boolean {
    return has(character, 'quick-reversal');
}

/**
 * Shielded Stride (Level 4)
* When you have your shield raised, you don't become flat-footed to failing Acrobatics checks to Balance.
 */
export function hasShieldedStride(character: Character): boolean {
    return has(character, 'shielded-stride');
}

/**
 * Slam Down (Level 4)
 * When you Shove and succeed, the target falls prone.
 */
export function hasSlamDown(character: Character): boolean {
    return has(character, 'slam-down');
}

// ============================================
// LEVEL 6 FEATS (9 feats)
// ============================================

/**
 * Advanced Weapon Training (Level 6)
 * Gain proficiency with advanced weapons in a chosen group.
 */
export function hasAdvancedWeaponTraining(character: Character): boolean {
    return has(character, 'advanced-weapon-training');
}

/**
 * Advantageous Assault (Level 6)
 * Press: Colpo contro bersaglio Afferrato/Prono/Trattenuto, bonus circostanziale ai danni = dadi arma (+2 a due mani). Modificatore opzionale in fighterStrikeModifiers.
 */
export function hasAdvantageousAssault(character: Character): boolean {
    return has(character, 'advantageous-assault');
}

/**
 * Dazing Blow (Level 6)
 * On a critical hit with a melee weapon, the target is dazzled for 1 round.
 */
export function hasDazingBlow(character: Character): boolean {
    return has(character, 'dazing-blow');
}

/**
 * Disarming Stance (Level 6)
 * +1 circumstance bonus to Disarm checks. Free Disarm on critical hit with melee attack.
 */
export function hasDisarmingStance(character: Character): boolean {
    return has(character, 'disarming-stance');
}

/**
 * Furious Focus (Level 6)
 * When you hit with a melee weapon on your first attack of the turn, add +1d6 damage.
 */
export function hasFuriousFocus(character: Character): boolean {
    return has(character, 'furious-focus');
}

/**
 * Guardian's Deflection (Level 6)
 * When an ally within reach is hit, you can use your reaction to grant them a bonus to AC.
 */
export function hasGuardiansDeflection(character: Character): boolean {
    return has(character, 'guardian\'s-deflection-fighter');
}

/**
 * Revealing Stab (Level 6)
 * When you hit a flat-footed creature with a melee weapon, they can't use reactions until your next turn.
 */
export function hasRevealingStab(character: Character): boolean {
    return has(character, 'revealing-stab');
}

/**
 * Ricochet Stance (Level 6)
 * Can hit additional creature with ricochet when using ranged weapons.
 */
export function hasRicochetStance(character: Character): boolean {
    return has(character, 'ricochet-stance-fighter');
}

/**
 * Shatter Defenses (Level 6)
 * When you hit a creature with a Strike, they become flat-footed until the start of your next turn.
 */
export function hasShatterDefenses(character: Character): boolean {
    return has(character, 'shatter-defenses');
}

// ============================================
// LEVEL 8 FEATS (7 feats)
// ============================================

/**
 * Disorienting Opening (Level 8)
 * When you hit a creature with a Strike, they are flat-footed until your next turn.
 */
export function hasDisorientingOpening(character: Character): boolean {
    return has(character, 'disorienting-opening');
}

/**
 * Dueling Riposte (Level 8)
 * When you have a one-handed melee weapon in one hand and nothing in the other, gain +2 circumstance bonus to AC.
 */
export function hasDuelingRiposte(character: Character): boolean {
    return has(character, 'dueling-riposte');
}

/**
 * Felling Strike (Level 8)
 * Ignore the bonus a target gains from being on higher ground.
 */
export function hasFellingStrike(character: Character): boolean {
    return has(character, 'felling-strike');
}

/**
 * Incredible Aim (Level 8)
 * Reduce the penalty for attacking targets beyond your first range increment.
 */
export function hasIncredibleAim(character: Character): boolean {
    return has(character, 'incredible-aim');
}

/**
 * Mobile Shot Stance (Level 8)
 * Can Step or Stride when making ranged Strike.
 */
export function hasMobileShotStance(character: Character): boolean {
    return has(character, 'mobile-shot-stance');
}

/**
 * Positioning Assault (Level 8)
 * When you hit with a melee weapon, you can Step 5 feet.
 */
export function hasPositioningAssault(character: Character): boolean {
    return has(character, 'positioning-assault');
}

/**
 * Resounding Bravery (Level 8)
 * When you hit a creature with a weapon, they are frightened 1.
 */
export function hasResoundingBravery(character: Character): boolean {
    return has(character, 'resounding-bravery');
}

// ============================================
// LEVEL 10 FEATS (10 feats)
// ============================================

/**
 * Agile Grace (Level 10)
 * Multiple attack penalty with agile weapons and agile unarmed attacks: -3 second attack, -6 subsequent
 * (instead of -4 / -8). Always on: computed by strikeMap.getPassiveMapStep.
 */
export { hasAgileGrace } from './strikeMap';

/**
 * Certain Strike (Level 10)
 * When you hit with a weapon on your first attack of the turn, the target is flat-footed.
 */
export function hasCertainStrike(character: Character): boolean {
    return has(character, 'certain-strike');
}

/**
 * Crashing Slam (Level 10)
 * When you Shove and critically succeed, the target falls prone in their new space.
 */
export function hasCrashingSlam(character: Character): boolean {
    return has(character, 'crashing-slam');
}

/**
 * Debilitating Shot (Level 10)
 * When you hit with a ranged weapon, the target takes a penalty to their attacks.
 */
export function hasDebilitatingShot(character: Character): boolean {
    return has(character, 'debilitating-shot');
}

/**
 * Disarming Twist (Level 10)
* When you successfully Disarm a creature, you can attack them with the weapon you disarmed.
 */
export function hasDisarmingTwist(character: Character): boolean {
    return has(character, 'disarming-twist');
}

/**
 * Disruptive Stance (Level 10)
 * When you hit a creature with a weapon, they must succeed at a flat check or lose their spell.
 */
export function hasDisruptiveStance(character: Character): boolean {
    return has(character, 'disruptive-stance');
}

/**
 * Fearsome Brute (Level 10)
 * Bonus circostanziale ai danni contro bersagli Spaventati: 2x il valore (3x se maestro in Intimidazione). Modificatore opzionale in fighterStrikeModifiers.
 */
export function hasFearsomeBrute(character: Character): boolean {
    return has(character, 'fearsome-brute');
}

/**
 * Flinging Charge (Level 10)
 * When you Charge and hit, you can Shove or Throw the target.
 */
export function hasFlingingCharge(character: Character): boolean {
    return has(character, 'flinging-charge');
}

/**
 * Mirror Shield (Level 10)
 * When you have a shield raised, you can use your reaction to reflect a spell back at the caster.
 */
export function hasMirrorShield(character: Character): boolean {
    return has(character, 'mirror-shield');
}

/**
 * Tactical Reflexes (Level 10)
 * At the start of each of your turns, you gain an additional reaction that can be used only for Reactive Strike.
 */
export function hasTacticalReflexes(character: Character): boolean {
    return has(character, 'tactical-reflexes');
}

// ============================================
// LEVEL 12 FEATS (7 feats)
// ============================================

/**
 * Brutal Finish (Level 12)
 * When you hit a flat-footed creature with a weapon, add your Strength modifier to damage.
 */
export function hasBrutalFinish(character: Character): boolean {
    return has(character, 'brutal-finish');
}

/**
 * Dashing Strike (Level 12)
 * When you hit with a weapon, you can Step 5 feet.
 */
export function hasDashingStrike(character: Character): boolean {
    return has(character, 'dashing-strike');
}

/**
 * Dueling Dance (Level 12)
 * When you wield a one-handed melee weapon, gain +1 circumstance bonus to AC.
 */
export function hasDuelingDance(character: Character): boolean {
    return has(character, 'dueling-dance-fighter');
}

/**
 * Flinging Shove (Level 12)
 * When you Shove and succeed, you can throw the target 5 feet.
 */
export function hasFlingingShove(character: Character): boolean {
    return has(character, 'flinging-shove');
}

/**
 * Improved Dueling Riposte (Level 12)
 * When you have a one-handed melee weapon in one hand and nothing in the other, gain +2 circumstance bonus to AC and Reflex.
 */
export function hasImprovedDuelingRiposte(character: Character): boolean {
    return has(character, 'improved-dueling-riposte');
}

/**
 * Incredible Ricochet (Level 12)
 * When you use a ranged weapon and hit, you can ricochet to hit another creature.
 */
export function hasIncredibleRicochet(character: Character): boolean {
    return has(character, 'incredible-ricochet');
}

/**
 * Lunging Stance (Level 12)
 * Increase your reach by 5 feet when using melee weapons.
 */
export function hasLungingStance(character: Character): boolean {
    return has(character, 'lunging-stance');
}

// ============================================
// LEVEL 14 FEATS (5 feats)
// ============================================

/**
 * Desperate Finisher (Level 14)
 * When you miss with a weapon attack, you can reroll the attack.
 */
export function hasDesperateFinisher(character: Character): boolean {
    return has(character, 'desperate-finisher');
}

/**
 * Determination (Level 14)
 * Once per day, when you would die, you can reduce the damage to 0 and stay conscious with 1 HP.
 */
export function hasDetermination(character: Character): boolean {
    return has(character, 'determination');
}

/**
 * Guiding Finish (Level 14)
 * When you hit with a weapon, an ally can make a melee Strike against the target.
 */
export function hasGuidingFinish(character: Character): boolean {
    return has(character, 'guiding-finish');
}

/**
 * Guiding Riposte (Level 14)
 * When you hit with a weapon, an ally can Step or Stride.
 */
export function hasGuidingRiposte(character: Character): boolean {
    return has(character, 'guiding-riposte');
}

/**
 * Improved Twin Riposte (Level 14)
 * When you hit with a one-handed weapon, you can make a Strike with your other hand.
 */
export function hasImprovedTwinRiposte(character: Character): boolean {
    return has(character, 'improved-twin-riposte-fighter');
}

/**
 * Two-Weapon Flurry (Level 14)
 * When you hit with a weapon, you can make a Strike with a weapon in your other hand.
 */
export function hasTwoWeaponFlurry(character: Character): boolean {
    return has(character, 'two-weapon-flurry');
}

// ============================================
// LEVEL 16 FEATS (4 feats)
// ============================================

/**
 * Graceful Poise (Level 16)
 * You are not flat-footed when using a ranged weapon in melee.
 */
export function hasGracefulPoise(character: Character): boolean {
    return has(character, 'graceful-poise');
}

/**
 * Multishot Stance (Level 16)
 * Ignore volley trait penalty, can target two creatures with non-volley ranged weapons.
 */
export function hasMultishotStance(character: Character): boolean {
    return has(character, 'multishot-stance');
}

/**
 * Overwhelming Blow (Level 16)
 * When you hit with a weapon, the target is flat-footed until the start of your next turn.
 */
export function hasOverwhelmingBlow(character: Character): boolean {
    return has(character, 'overwhelming-blow');
}

/**
 * Twinned Defense (Level 16)
 * When you wield a weapon in each hand, gain +1 circumstance bonus to AC.
 */
export function hasTwinnedDefense(character: Character): boolean {
    return has(character, 'twinned-defense-fighter');
}

// ============================================
// LEVEL 18 FEATS (2 feats)
// ============================================

/**
 * Savage Critical (Level 18)
 * When you score a critical hit with a weapon, add your weapon specialization damage dice.
 */
export function hasSavageCritical(character: Character): boolean {
    return has(character, 'savage-critical');
}

/**
 * Smash from the Air (Level 18)
 * Use your reaction to Deflect a projectile and make a ranged Strike against the attacker.
 */
export function hasSmashFromTheAir(character: Character): boolean {
    return has(character, 'smash-from-the-air');
}

// ============================================
// LEVEL 20 FEATS (4 feats)
// ============================================

/**
 * Reflecting Riposte (Level 20)
 * When you use your reaction to Deflect a projectile, you can make a ranged Strike against the attacker.
 */
export function hasReflectingRiposte(character: Character): boolean {
    return has(character, 'reflecting-riposte');
}

/**
 * Sever Space (Level 20)
 * When you hit with a weapon, the target cannot use reactions until the start of your next turn.
 */
export function hasSeverSpace(character: Character): boolean {
    return has(character, 'sever-space');
}

/**
 * Ultimate Flexibility (Level 20)
 * When you gain a fighter feat using combat flexibility, you gain three fighter feats instead of two.
 */
export function hasUltimateFlexibility(character: Character): boolean {
    return has(character, 'ultimate-flexibility');
}

/**
 * Weapon Supremacy (Level 20)
 * You are permanently Quickened. You can use your extra action only to Strike.
 */
export function hasWeaponSupremacy(character: Character): boolean {
    return has(character, 'weapon-supremacy');
}

// ============================================
// IMPROVED FLEXIBILITY (Level 15 class feature)
// ============================================

/**
 * Improved Flexibility (Level 15 class feature, NOT a feat: Player Core, Fighter table): the first temporary feat can be up to 8th level,
 * the second up to 14th. Same function as in fighterCombatFlexibility.ts (which already used it): the detector that used to live here
 * looked for a feat with the slug `improved-flexibility`, which does not exist in the data, so it was always false.
 */
export { hasImprovedFlexibility } from './fighterCombatFlexibility';

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get the number of extra reactions from Tactical Reflexes
 */
export function getTacticalReflexesExtraReactions(character: Character): number {
    return hasTacticalReflexes(character) ? 1 : 0;
}

/**
 * Check if character has Weapon Supremacy (permanent Quickened)
 */
export function hasPermanentQuickened(character: Character): boolean {
    return hasWeaponSupremacy(character);
}

/**
 * Get all Fighter feats the character has
 */
export function getAllFighterFeats(character: Character): string[] {
    // getActiveFeats (senza filtro di livello): elenco dei talenti di classe, vede anche le voci pianificate
    return getActiveFeats(character)
        .filter(feat => feat.source === 'class')
        .map(feat => feat.featId);
}

/**
 * Get Fighter feats by level
 */
export function getFighterFeatsByLevel(character: Character, level: number): string[] {
    return getActiveFeats(character) // elenco per livello: vede anche le voci pianificate
        .filter(feat => feat.source === 'class' && feat.level === level)
        .map(feat => feat.featId);
}

/**
 * Count Fighter feats by level
 */
export function countFighterFeatsByLevel(character: Character): Record<number, number> {
    const counts: Record<number, number> = {};

    getActiveFeats(character) // contatore per livello: vede anche le voci pianificate
        .filter(feat => feat.source === 'class')
        .forEach(feat => {
            counts[feat.level] = (counts[feat.level] || 0) + 1;
        });

    return counts;
}
