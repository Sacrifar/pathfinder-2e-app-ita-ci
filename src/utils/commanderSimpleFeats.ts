/**
 * Commander Class Feats - Detection Functions
 *
 * This file provides helper functions for detecting Commander class feats.
 * Each function checks if a character has a specific feat by slug or ID.
 *
 * Total: 40 feats across levels 1-20
 */

import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getReachedClassFeatures } from './activeRules';
import type { Character } from '../types/character';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { grantTimedTempHp } from './tempHpFromEffect';
import { getClassFeatEntries } from './classFeatEntries';
import { getEffectiveFeats } from './featSlotUsage';
import { isCommander, hasTactics, getMaxPreparedTactics as getCommanderMaxPreparedTactics } from './commanderTactics';
import { getAbilityModifier } from './abilityModifier';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if character has a feat by slug
 */
function hasFeatBySlug(character: Character, slug: string): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === slug);
}

/**
 * Check if character has a feat by Foundry ID
 */
function hasFeatById(character: Character, id: string): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === id);
}

/**
 * Slug OR Foundry ID in a single pass over the EFFECTIVE feats (active archetype entries taken up to the current level; used by
 * the detectors read during recalculation: one getEffectiveFeats call instead of two).
 */
function hasEffectiveFeat(character: Character, slug: string, id: string): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === slug || feat.featId === id);
}

// ============================================================================
// LEVEL 1 FEATS (5 feats)
// ============================================================================

/**
 * Armored Regiment Training
 * Treat heavy armor as 1 Bulk lighter; can rest normally while wearing armor;
 * exploration mode Speed ignores armor Speed penalties for you and allies
 */
export function hasArmoredRegimentTraining(character: Character): boolean {
    return hasFeatBySlug(character, 'armored-regiment-training') ||
           hasFeatById(character, 'sebJQz7jABxL0pQS');
}

/**
 * Commander's Companion
 * Gain a young animal companion; can affix banner to companion;
 * companion always counts as squadmate
 */
export function hasCommandersCompanion(character: Character): boolean {
    return hasFeatBySlug(character, 'commander\'s-companion') ||
           hasFeatById(character, 'cxWEBBu8oyKTrqbi');
}

/**
 * Officer's Medical Training
 * Trained in Medicine; use Intelligence instead of Wisdom for Medicine;
 * gain Battle Medicine feat
 */
export function hasOfficersMedicalTraining(character: Character): boolean {
    return hasEffectiveFeat(character, 'officer\'s-medical-training', 'YgVl3kHqhavaqcEw');
}

/**
 * Military Expertise raises unarmed proficiency too, but grants critical specialization only with weapons.
 */
export function hasMilitaryExpertiseCritSpec(character: Character, weapon: Parameters<typeof getWeaponProficiencyRankForWeapon>[1]): boolean {
    return weapon.category !== 'unarmed' && isCommander(character)
        && getReachedClassFeatures(character).some(f => f.slug === 'military-expertise')
        && getWeaponProficiencyRankForWeapon(character, weapon) >= 4;
}

export const COMMANDER_SHIELD_BLOCK_GRANT = 'class:commander:shield-block';

/** Feats the Commander gets for free (class feature or feat GrantItem); granted entries disappear when the source does. */
// `parents`: the feat that grants it (undefined = class feature, level 1). The granted entry takes the level of that feat's entry (B599).
// `ids`: slug + Foundry _id of the granted feat (a sheet saved by _id and recalculated before migrateFeatIds must not get a second entry).
const COMMANDER_GRANTS: Array<{ grant: string; featId: string; ids: string[]; slotType: 'general' | 'skill'; parents?: string[]; active: (c: Character) => boolean }> = [
    { grant: COMMANDER_SHIELD_BLOCK_GRANT, featId: 'shield-block', ids: ['shield-block', 'jM72TjJ965jocBV8'], slotType: 'general', active: c => isCommander(c) },
    { grant: 'feat:deceptive-tactics:lengthy-diversion', featId: 'lengthy-diversion', ids: ['lengthy-diversion', 'HEBXaS656MZTiWFu'], slotType: 'skill', parents: ['deceptive-tactics', 'MuhskZsUcN6g8QK6'], active: c => hasTactics(c) && hasDeceptiveTactics(c) },
    { grant: 'feat:officers-medical-training:battle-medicine', featId: 'battle-medicine', ids: ['battle-medicine', 'wYerMk6F1RZb0Fwt'], slotType: 'skill', parents: ['officer\'s-medical-training', 'YgVl3kHqhavaqcEw'], active: c => hasTactics(c) && hasOfficersMedicalTraining(c) },
];

function grantLevel(character: Character, parents?: string[]): number {
    if (!parents) return 1;
    // The grant only exists while its parent is EFFECTIVE (`active` below: hasDeceptiveTactics & co read getEffectiveFeats, like
    // Rogue's Predictive Purchase): an inactive archetype-slot copy or a copy taken above the current level starts nothing.
    // The level is the lowest level among the effective copies, so a copy taken later (or inactive) never pulls the grant to a
    // lower level than the parent that really grants it. No effective copy = no grant wanted, the fallback 1 is never used.
    const levels = getEffectiveFeats(character).filter(f => parents.includes(f.featId)).map(f => f.level ?? 1);
    return Math.max(1, levels.length ? Math.min(...levels) : 1);
}

/** Shield Block (class feature), Lengthy Diversion (Deceptive Tactics) and Battle Medicine (Officer's Medical Training): idempotent, same object when unchanged. */
export function ensureCommanderShieldBlock(character: Character): Character {
    let feats = character.feats || [];
    for (const g of COMMANDER_GRANTS) {
        // slug/_id, redundant own copy (level <= grant level) and rebuild/realign (saves before B599 sit at level 1): ensureGrantedFeats
        const wanted = g.active(character) ? [{ slug: g.featId, rawIds: g.ids.filter(id => id !== g.featId), level: grantLevel(character, g.parents), slotType: g.slotType }] : [];
        feats = ensureGrantedFeats(feats, g.grant, wanted, { variantRules: character.variantRules, feats });
    }
    return feats === (character.feats || []) ? character : { ...character, feats };
}

/**
 * Deceptive Tactics
 * Warfare Lore modifier/rank instead of Deception for Create a Diversion and Feint
 */
export function hasDeceptiveTactics(character: Character): boolean {
    return hasEffectiveFeat(character, 'deceptive-tactics', 'MuhskZsUcN6g8QK6');
}

export function canUseDeceptiveTactics(character: Character, action: string): boolean {
    return (action === 'Feint' || action === 'Create a Diversion') && hasDeceptiveTactics(character);
}

/**
 * Plant Banner
 * Plant banner to grant temporary HP to allies in burst;
 * banner effects become 10 feet larger
 */
export function hasPlantBanner(character: Character): boolean {
    return hasFeatBySlug(character, 'plant-banner') ||
           hasFeatById(character, 'xEeCaJsQeDtRAVk1');
}

// ============================================================================
// LEVEL 2 FEATS (6 feats)
// ============================================================================

/**
 * Adaptive Stratagem
 * [Trigger: Roll initiative] Replace one prepared tactic with another
 */
export function hasAdaptiveStratagem(character: Character): boolean {
    return hasFeatBySlug(character, 'adaptive-stratagem') ||
           hasFeatById(character, '44pzixSVmRQiUoba');
}

/**
 * Defensive Swap
 * [Reaction] Swap positions with adjacent ally who is targeted by attack
 */
export function hasDefensiveSwap(character: Character): boolean {
    return hasFeatBySlug(character, 'defensive-swap') ||
           hasFeatById(character, 'l3YdGb3S9f4dVdUz');
}

/**
 * Guiding Shot
 * Strike with ranged weapon; next ally attacking same target gains +1 circumstance bonus
 */
export function hasGuidingShot(character: Character): boolean {
    return hasFeatBySlug(character, 'guiding-shot') ||
           hasFeatById(character, '3OHdjgDGn4yzMD9b');
}

/**
 * Rapid Assessment
 * [Trigger: Roll initiative] Recall Knowledge check against one observed creature
 */
export function hasRapidAssessment(character: Character): boolean {
    return hasFeatBySlug(character, 'rapid-assessment') ||
           hasFeatById(character, '4BbywSvO2ByHxdbZ');
}

/**
 * Set-Up Strike
 * Strike; if successful, target is Off-Guard against next ally attack
 */
export function hasSetUpStrike(character: Character): boolean {
    return hasFeatBySlug(character, 'set-up-strike') ||
           hasFeatById(character, 'f0fpsr8ZSNrWlfAt');
}

// ============================================================================
// LEVEL 4 FEATS (5 feats)
// ============================================================================

/**
 * Banner Twirl
 * You and adjacent allies have Concealment from ranged attacks
 */
export function hasBannerTwirl(character: Character): boolean {
    return hasFeatBySlug(character, 'banner-twirl') ||
           hasFeatById(character, '9L0iFYeSCMvrzme4');
}

/**
 * Banner's Inspiration
 * Allies reduce Frightened by 1 and can retry save against mental effect
 */
export function hasBannersInspiration(character: Character): boolean {
    return hasFeatBySlug(character, 'banner\'s-inspiration') ||
           hasFeatById(character, 'L2mQO4q8nPdUDVjO');
}

/**
 * Observational Analysis
 * +2 circumstance bonus to Recall Knowledge after Combat Assessment
 */
export function hasObservationalAnalysis(character: Character): boolean {
    return hasFeatBySlug(character, 'observational-analysis') ||
           hasFeatById(character, 'bYyou5TjkCmzoizu');
}

/**
 * Shielded Recovery
 * Battle Medicine while wielding shield grants +1 circumstance bonus to AC and Reflex
 */
export function hasShieldedRecovery(character: Character): boolean {
    return hasFeatBySlug(character, 'shielded-recovery') ||
           hasFeatById(character, 'xhqteilfGucKMGkU');
}

/**
 * Unsteadying Strike
 * Melee Strike; enemy takes -2 penalty to combat maneuver DCs
 */
export function hasUnsteadyingStrike(character: Character): boolean {
    return hasFeatBySlug(character, 'unsteadying-strike') ||
           hasFeatById(character, '1rbB6bYDqjR4gVTH');
}

// ============================================================================
// LEVEL 6 FEATS (3 feats)
// ============================================================================

/**
 * Battle-Tested Companion
 * Companion becomes mature; banner affixed to companion has +10 feet aura
 */
export function hasBattleTestedCompanion(character: Character): boolean {
    return hasFeatBySlug(character, 'battle-tested-companion') ||
           hasFeatById(character, 'x2a3Qb5pWj6Bgu6a');
}

/**
 * Claim the Field
 * Plant Banner at range within weapon's first range increment;
 * enemies removing banner must Will save
 */
export function hasClaimTheField(character: Character): boolean {
    return hasFeatBySlug(character, 'claim-the-field') ||
           hasFeatById(character, '4uZMy9yI60vU6Gyk');
}

/**
 * Efficient Preparation
 * +1 to number of tactics you can have prepared
 */
export function hasEfficientPreparation(character: Character): boolean {
    return hasFeatBySlug(character, 'efficient-preparation') ||
           hasFeatById(character, 'UvQjCHNAQVhKvTWb');
}

// ============================================================================
// LEVEL 8 FEATS (4 feats)
// ============================================================================

/**
 * Defiant Banner
 * Allies in banner aura gain resistance to physical damage equal to Int modifier
 */
export function hasDefiantBanner(character: Character): boolean {
    return hasFeatBySlug(character, 'defiant-banner') ||
           hasFeatById(character, 'eAEq2FVnneuvOYUD');
}

/**
 * Officer's Education
 * Trained in 2 new skills, expert in 1 existing skill, learn 1 language, gain 1 general feat
 */
export function hasOfficersEducation(character: Character): boolean {
    return hasFeatBySlug(character, 'officer\'s-education') ||
           hasFeatById(character, 'ciI4pld6HFRUjFB6');
}

/**
 * Rallying Banner
 * Restore 4d6 HP to each ally in banner aura; +1d6 per 2 levels above 8th
 */
export function hasRallyingBanner(character: Character): boolean {
    return hasFeatBySlug(character, 'rallying-banner') ||
           hasFeatById(character, 'AQfNFH7jnjdwi4FQ');
}

/**
 * Unrivaled Analysis
 * Rapid Assessment can attempt up to 4 Recall Knowledge checks
 */
export function hasUnrivaledAnalysis(character: Character): boolean {
    return hasFeatBySlug(character, 'unrivaled-analysis') ||
           hasFeatById(character, 'qwp56E1xrgoi9Q2Z');
}

// ============================================================================
// LEVEL 10 FEATS (4 feats)
// ============================================================================

/**
 * Battle-Hardened Companion
 * Companion becomes nimble or savage; can use 1 action without Command an Animal
 */
export function hasBattleHardenedCompanion(character: Character): boolean {
    return hasFeatBySlug(character, 'battle-hardened-companion') ||
           hasFeatById(character, 'ollJpDIYG2z8oSm1');
}

/**
 * Drilled Reflexes
 * Drilled Reactions can give extra reaction to up to 2 allies
 */
export function hasDrilledReflexes(character: Character): boolean {
    return hasFeatBySlug(character, 'drilled-reflexes') ||
           hasFeatById(character, 'Fen0uXQLiKRDP4ui');
}

/**
 * Standard-Bearer's Sacrifice
 * [Reaction] Redirect ranged attack to yourself with Will save
 */
export function hasStandardBearersSacrifice(character: Character): boolean {
    return hasFeatBySlug(character, 'standard-bearer\'s-sacrifice') ||
           hasFeatById(character, 'esBKFd3Opiw8H9I9');
}

/**
 * Targeting Strike
 * After Guiding Shot/Set-Up Strike, ally deals additional precision damage equal to Int mod
 */
export function hasTargetingStrike(character: Character): boolean {
    return hasFeatBySlug(character, 'targeting-strike') ||
           hasFeatById(character, 'drAXPlcNyrIdPm1L');
}

// ============================================================================
// LEVEL 12 FEATS (2 feats)
// ============================================================================

/**
 * Fortunate Blow
 * After Guiding Shot/Set-Up Strike, ally attacking same target rolls twice and takes higher
 */
export function hasFortunateBlow(character: Character): boolean {
    return hasFeatBySlug(character, 'fortunate-blow') ||
           hasFeatById(character, 'xdqSgSfybmBOCw5q');
}

/**
 * Perfected Evaluations
 * Rapid Assessment can attempt up to 6 Recall Knowledge checks
 */
export function hasPerfectedEvaluations(character: Character): boolean {
    return hasFeatBySlug(character, 'perfected-evaluations') ||
           hasFeatById(character, 'gOWf0HzvCz43veDb');
}

// ============================================================================
// LEVEL 14 FEATS (3 feats)
// ============================================================================

/**
 * Contact With the Enemy
 * Adaptive Stratagem can also replace master or legendary tactics
 */
export function hasContactWithTheEnemy(character: Character): boolean {
    return hasFeatBySlug(character, 'contact-with-the-enemy') ||
           hasFeatById(character, 'FaNRkgN6q2QTXCmk');
}

/**
 * Desperate Resuscitation
 * DC 40 Medicine check to revive dead creature (3 rounds or less)
 */
export function hasDesperateResuscitation(character: Character): boolean {
    return hasFeatBySlug(character, 'desperate-resuscitation') ||
           hasFeatById(character, 'ZO37MZEQVNNtg46b');
}

/**
 * Quickening Banner
 * Allies in banner aura gain Quickened for Strike or Stride
 */
export function hasQuickeningBanner(character: Character): boolean {
    return hasFeatBySlug(character, 'quickening-banner') ||
           hasFeatById(character, 'l0pcURfMUGwnJgeU');
}

// ============================================================================
// LEVEL 16 FEATS (2 feats)
// ============================================================================

/**
 * Confusing Commands
 * Enemies in banner aura must Will save or become Confused
 */
export function hasConfusingCommands(character: Character): boolean {
    return hasFeatBySlug(character, 'confusing-commands') ||
           hasFeatById(character, 'ABPDBNWvhJRWB86m');
}

/**
 * Peerless Mascot Companion
 * Companion becomes specialized with peerless mascot specialization
 */
export function hasPeerlessMascotCompanion(character: Character): boolean {
    return hasFeatBySlug(character, 'peerless-mascot-companion') ||
           hasFeatById(character, 'hH2utNrlunNjpkKF');
}

// ============================================================================
// LEVEL 18 FEATS (3 feats)
// ============================================================================

/**
 * Demand Surrender
 * Target must Will save or cannot target you with hostile actions / becomes Fleeing
 */
export function hasDemandSurrender(character: Character): boolean {
    return hasFeatBySlug(character, 'demand-surrender') ||
           hasFeatById(character, 'XmjvHxW5f7vKFIv7');
}

/**
 * Mercenary Reversal
 * Target must Will save or becomes Controlled and swaps sides
 */
export function hasMercenaryReversal(character: Character): boolean {
    return hasFeatBySlug(character, 'mercenary-reversal') ||
           hasFeatById(character, 'dCGg0nRvk8jUQxz8');
}

/**
 * Practiced Reflexes
 * Drilled Reactions can give extra reaction to up to 4 allies
 */
export function hasPracticedReflexes(character: Character): boolean {
    return hasFeatBySlug(character, 'practiced-reflexes') ||
           hasFeatById(character, '63jLdP6v8FbohoXb');
}

// ============================================================================
// LEVEL 20 FEATS (2 feats)
// ============================================================================

/**
 * Glorious Banner
 * Banner aura 60-foot emanation; +2 status bonus to Will vs fear;
 * +1 status bonus to AC, Fortitude, Reflex; enemies take -2 penalty to Will
 */
export function hasGloriousBanner(character: Character): boolean {
    return hasFeatBySlug(character, 'glorious-banner') ||
           hasFeatById(character, 'TrE7lZdKLrWzbyoZ');
}

/**
 * Pennant of Victory
 * Allies gain +4 status bonus to attack/damage, +10-foot Speed, 40 temporary HP
 */
export function hasPennantOfVictory(character: Character): boolean {
    return hasFeatBySlug(character, 'pennant-of-victory') ||
           hasFeatById(character, 'J2KKsWrNR2tMqLFB');
}

// ============================================================================
// COMBINATION DETECTION FUNCTIONS
// ============================================================================

/**
 * Check if character has any attack setup feat (Guiding Shot or Set-Up Strike)
 */
export function hasAttackSetupFeat(character: Character): boolean {
    return hasGuidingShot(character) || hasSetUpStrike(character);
}

/**
 * Check if character has Commander's Companion feat chain
 */
export function hasCommanderCompanion(character: Character): boolean {
    return hasCommandersCompanion(character);
}

/**
 * Get companion maturity level
 */
export function getCompanionMaturity(character: Character): 'young' | 'mature' | 'nimble' | 'savage' | 'specialized' | null {
    if (!hasCommandersCompanion(character)) return null;
    if (hasPeerlessMascotCompanion(character)) return 'specialized';
    if (hasBattleHardenedCompanion(character)) {
        // Would need additional state to determine nimble vs savage
        return 'nimble';
    }
    if (hasBattleTestedCompanion(character)) return 'mature';
    return 'young';
}

/**
 * Get Rapid Assessment max Recall Knowledge checks
 */
export function getRapidAssessmentMaxChecks(character: Character): number {
    if (hasPerfectedEvaluations(character)) return 6;
    if (hasUnrivaledAnalysis(character)) return 4;
    return 1; // Default with Rapid Assessment alone
}

/**
 * Get Drilled Reactions max targets
 */
export function getDrilledReactionsMaxTargets(character: Character): number {
    if (hasPracticedReflexes(character)) return 4;
    if (hasDrilledReflexes(character)) return 2;
    return 1; // Default with Drilled Reactions class feature
}

/** Squadmates a Commander can have: 2 + Intelligence modifier (Commander's Companion does not count). */
export function getMaxSquadmates(character: Character): number {
    return Math.max(1, 2 + getAbilityModifier(character.abilityScores?.int ?? 10));
}

/** Squadmate names (free text), kept within the maximum. */
export function setSquadmates(character: Character, names: string[]): Character {
    const clean = names.map(n => n.trim()).filter(Boolean).slice(0, getMaxSquadmates(character));
    return { ...character, commanderTactics: { preparedTactics: [], ...character.commanderTactics, squadmates: clean } };
}

/** Pennant of Victory: 40 temporary HP until the start of your next turn (they do not stack: the higher value stays). */
export const PENNANT_OF_VICTORY_TEMP_HP = 40;
export function applyPennantOfVictory(character: Character): Character {
    return grantTimedTempHp(character, PENNANT_OF_VICTORY_TEMP_HP, 'pennant-of-victory', 'turn-start');
}

/** Plant Banner: temporary HP given to allies in the burst (4, +4 at 4th level and every 4 levels). */
export function getPlantBannerTempHp(level: number): number {
    return 4 * (1 + Math.floor(Math.max(1, level) / 4));
}

/** Plant Banner: extra Hardness of the pole/weapon the banner is attached to (level + Intelligence modifier). */
export function getPlantBannerHardness(character: Character): number {
    return Math.max(0, character.level + getAbilityModifier(character.abilityScores?.int ?? 10));
}

/** Drilled Reactions: sets how many allies were given an extra reaction this round (clamped to the maximum). */
export function setDrilledReactionsGiven(character: Character, given: number): Character {
    const value = Math.max(0, Math.min(getDrilledReactionsMaxTargets(character), Math.floor(given)));
    return { ...character, commanderTactics: { preparedTactics: [], ...character.commanderTactics, drilledReactionsGiven: value } };
}

/**
 * Get maximum number of prepared tactics (3/4/5/6 per livello, +1 con Efficient Preparation)
 */
export function getMaxPreparedTactics(character: Character): number {
    return getCommanderMaxPreparedTactics(character);
}

/**
 * Talenti del Comandante posseduti e attivi al livello corrente, con il nome nella lingua richiesta.
 * - Solo talenti col tratto `commander` (esclude generali, di abilita', talenti concessi di altre classi e Dedizioni);
 * - il livello conta sulla VOCE in character.feats[] (quando il talento e' stato preso), non su quello del dato: un
 *   talento preso sopra il livello attuale resta nel personaggio (invariante builder) ma non compare finche' non e' attivo;
 * - `featId` puo' essere slug o `_id` Foundry (getFeatById li risolve entrambi); niente doppioni della stessa voce
 *   (stesso livello e slot), ma le prese ripetute di un talento ripetibile (Tactical Expansion) restano una per voce.
 * Con la sola Dedizione Comandante l'elenco sono i talenti presi con l'Addestramento sul Campo; senza tattiche non c'e' elenco.
 */
export function getCommanderFeats(character: Character, language: string = 'en'): string[] {
    if (!hasTactics(character)) return [];

    // Regola comune (livello della voce, tratto, doppioni): vedi getClassFeatEntries. Il Comandante raccoglie da ogni source.
    return getClassFeatEntries(character, { trait: 'commander', onlyClassSource: false })
        .map(({ feat }) => (language === 'it' && feat.nameIt ? feat.nameIt : feat.name));
}

/**
 * Get Commander feat count
 */
export function getCommanderFeatCount(character: Character): number {
    return getCommanderFeats(character).length;
}
