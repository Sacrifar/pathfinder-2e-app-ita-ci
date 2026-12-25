/**
 * Oracle Simple Feats
 *
 * This module contains helper functions for Oracle feats.
 * Most Oracle feats work through the existing feat processing system,
 * but some require special handling for cursebound mechanics, revelation spells,
 * and domain acumen.
 */

import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { increaseCurseboundValue, isOracle } from './oracleCurse';
import { getMysteryById, getMysteryRevelationSpells } from './oracleMystery';
import { viewForClass } from './classFeatureOf';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============ Level 1 Feats ============

/**
 * Foretell Harm (Level 1)
 * Cursebound feat: Once per round, when you cast a non-cantrip spell that dealt damage,
 * the target takes damage equal to twice the spell's rank at the start of its next turn.
 */
export function hasForetellHarm(character: Character): boolean {
    return hasEffectiveFeat(character, 'foretell-harm');
}

/**
 * Oracular Warning (Level 1, cursebound, reaction when about to roll initiative)
 * Allies within 20 feet gain a +2 status bonus to initiative (+3 at cursebound 2, +4 at cursebound 3)
 * and temporary Hit Points equal to half your level for 1 minute.
 */
export function hasOracularWarning(character: Character): boolean {
    return hasEffectiveFeat(character, 'oracular-warning');
}

/**
 * Whispers of Weakness (Level 1)
 * Cursebound feat: learn a creature's weaknesses and lowest save within 60 feet, and gain a +2 status bonus
 * to your next attack roll against it before the end of your turn (the target is then immune for 1 day).
 */
export function hasWhispersOfWeakness(character: Character): boolean {
    return hasEffectiveFeat(character, 'whispers-of-weakness');
}

/**
 * Nudge the Scales (Level 1)
 * Cursebound feat: restore 2 x (1 + level) Hit Points to a creature within 30 feet, living or undead;
 * daily preparations choose life or death (void healing).
 */
export function hasNudgeTheScales(character: Character): boolean {
    return hasEffectiveFeat(character, 'nudge-the-scales');
}

/**
 * Glean Lore (Level 1)
 * You tap into the collected lore of the divine: a Religion check set by the GM, which gives information
 * (on a success one true and one false piece).
 */
export function hasGleanLore(character: Character): boolean {
    return hasEffectiveFeat(character, 'glean-lore');
}

// ============ Level 2 Feats ============

/**
 * Divine Aegis (Level 2)
 * Reaction before a saving throw against a magical effect: until the start of your next turn, +1 circumstance
 * bonus to saves against nondivine magic and -1 circumstance penalty to saves against divine effects.
 */
export function hasDivineAegis(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-aegis');
}

/**
 * Domain Acumen (Level 2)
 * Choose a domain associated with your mystery. You gain that domain's initial spell as a revelation spell.
 * Can be taken multiple times for different domains.
 */
export function hasDomainAcumen(character: Character): boolean {
    return hasEffectiveFeat(character, 'domain-acumen');
}

/**
 * Get the number of Domain Acumen selections a character has made
 */
export function getDomainAcumenCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'domain-acumen')).length;
}

/**
 * Meddling Futures (Level 2)
 * Cursebound feat: roll 1d4 to see which spirit guides you; your next action must be the type it prefers
 * (otherwise flat check DC 6) and you gain that action's benefit.
 */
export function hasMeddlingFutures(character: Character): boolean {
    return hasEffectiveFeat(character, 'meddling-futures');
}

// ============ Level 4 Feats ============

/**
 * Knowledge of Shapes (Level 4)
 * Use Reach Spell or Widen Spell as a free action (cursebound).
 */
export function hasKnowledgeOfShapes(character: Character): boolean {
    return hasEffectiveFeat(character, 'knowledge-of-shapes');
}

/**
 * Thousand Visions (Level 4)
 * Within 30 feet you need no flat check to target a Concealed creature, you are not Off-Guard to creatures
 * Hidden from you, and a Hidden creature needs only a DC 5 flat check; beyond 30 feet, targeting is harder.
 */
export function hasThousandVisions(character: Character): boolean {
    return hasEffectiveFeat(character, 'thousand-visions');
}

// ============ Level 6 Feats ============

/**
 * Advanced Revelation (Level 6)
 * You learn the advanced revelation spell associated with your mystery.
 */
export function hasAdvancedRevelation(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-revelation');
}

/**
 * Get the advanced revelation spell ID for a character's mystery
 */
export function getAdvancedRevelationSpell(character: Character): string | null {
    if (!hasAdvancedRevelation(character)) return null;

    const mysteryId = viewForClass(character, 'Oracle').classSpecializationId as string;
    const mystery = getMysteryById(mysteryId);
    if (!mystery || !mystery.revelationSpells.advanced) return null;

    return mystery.revelationSpells.advanced;
}

/**
 * Gifted Power (Level 6)
 * You gain an additional 1st-rank spell slot.
 */
export function hasGiftedPower(character: Character): boolean {
    return hasEffectiveFeat(character, 'gifted-power');
}

/**
 * Spiritual Sense (Level 6)
* You can sense the presence of spiritual beings (undead, spirits, etc.) within 60 feet.
 */
export function hasSpiritualSense(character: Character): boolean {
    return hasEffectiveFeat(character, 'spiritual-sense');
}

// ============ Level 8 Feats ============

/**
 * Debilitating Dichotomy (Level 8)
 * Cursebound feat: You impose a penalty to both Fortitude and Reflex saves on a target.
 */
export function hasDebilitatingDichotomy(character: Character): boolean {
    return hasEffectiveFeat(character, 'debilitating-dichotomy');
}

/**
 * Read Disaster (Level 8)
 * You can cast augury once per day without spending spell slots.
 */
export function hasReadDisaster(character: Character): boolean {
    return hasEffectiveFeat(character, 'read-disaster');
}

/**
 * Surging Might (Level 8)
 * You gain a +2 status bonus to melee damage rolls for 1 round when you use a cursebound ability.
 */
export function hasSurgingMight(character: Character): boolean {
    return hasEffectiveFeat(character, 'surging-might');
}

/**
 * Water Walker (Level 8)
 * You can walk on water as if it were solid ground.
 */
export function hasWaterWalker(character: Character): boolean {
    return hasEffectiveFeat(character, 'water-walker');
}

// ============ Level 10 Feats ============

/**
 * Roll the Bones of Fate (Level 10)
 * Cursebound feat: You can roll twice on an attack roll or skill check and take the better result.
 */
export function hasRollTheBonesOfFate(character: Character): boolean {
    return hasEffectiveFeat(character, 'roll-the-bones-of-fate');
}

/**
 * The Dead Walk (Level 10)
 * You can raise undead as a temporary ally.
 */
export function hasTheDeadWalk(character: Character): boolean {
    return hasEffectiveFeat(character, 'the-dead-walk');
}

/**
 * Trial by Skyfire (Level 10)
 * Cursebound feat: You call down fire from the sky, dealing fire damage in an area.
 */
export function hasTrialBySkyfire(character: Character): boolean {
    return hasEffectiveFeat(character, 'trial-by-skyfire');
}

/**
 * Waters of Creation (Level 10)
 * You can create water and manipulate it for various purposes.
 */
export function hasWatersOfCreation(character: Character): boolean {
    return hasEffectiveFeat(character, 'waters-of-creation');
}

// ============ Level 12 Feats ============

/**
 * Domain Fluency (Level 12)
 * You gain a greater domain spell from a domain associated with your mystery.
 */
export function hasDomainFluency(character: Character): boolean {
    return hasEffectiveFeat(character, 'domain-fluency');
}

/**
 * Epiphany at the Crossroads (Level 12)
 * Once per day, you can reduce the time required to Cast a Spell from 2 actions to 1.
 */
export function hasEpiphanyAtTheCrossroads(character: Character): boolean {
    return hasEffectiveFeat(character, 'epiphany-at-the-crossroads');
}

/**
 * Greater Revelation (Level 12)
 * You learn the greater revelation spell associated with your mystery.
 */
export function hasGreaterRevelation(character: Character): boolean {
    return hasEffectiveFeat(character, 'greater-revelation');
}

/**
 * Get the greater revelation spell ID for a character's mystery
 */
export function getGreaterRevelationSpell(character: Character): string | null {
    if (!hasGreaterRevelation(character)) return null;

    const mysteryId = viewForClass(character, 'Oracle').classSpecializationId as string;
    const mystery = getMysteryById(mysteryId);
    if (!mystery || !mystery.revelationSpells.greater) return null;

    return mystery.revelationSpells.greater;
}

// ============ Level 14 Feats ============

/**
 * Forestall Curse (Level 14)
 * Once per day, your next cursebound ability doesn't increase your cursebound value.
 */
export function hasForestallCurse(character: Character): boolean {
    return hasEffectiveFeat(character, 'forestall-curse');
}

/**
 * Mysterious Repertoire (Level 14)
* You gain additional spells known based on your mystery.
 */
export function hasMysteriousRepertoire(character: Character): boolean {
    return hasEffectiveFeat(character, 'mysterious-repertoire');
}

/**
 * Revelations Focus (Level 14)
* Your revelation spells cost 1 action instead of 2.
 */
export function hasRevelationsFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'revelation\'s-focus');
}

// ============ Level 16 Feats ============

/**
 * Conduit of Void and Vitality (Level 16)
* You can cast heal and harm spells with increased effectiveness.
 */
export function hasConduitOfVoidAndVitality(character: Character): boolean {
    return hasEffectiveFeat(character, 'conduit-of-void-and-vitality');
}

/**
 * Diverse Mystery (Level 16)
 * You gain the initial revelation spell from another mystery.
 */
export function hasDiverseMystery(character: Character): boolean {
    return hasEffectiveFeat(character, 'diverse-mystery');
}

/**
 * Portentous Spell (Level 16)
 * Cursebound feat: Your next spell deals extra damage based on your cursebound value.
 */
export function hasPortentousSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'portentous-spell');
}

// ============ Level 18 Feats ============

/**
 * Blaze of Revelation (Level 18)
 * Cursebound feat: You unleash your divine power in a devastating area attack.
 */
export function hasBlazeOfRevelation(character: Character): boolean {
    return hasEffectiveFeat(character, 'blaze-of-revelation');
}

/**
 * Divine Effusion (Level 18)
 * You gain additional spell slots of your highest ranks.
 */
export function hasDivineEffusion(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-effusion');
}

// ============ Level 20 Feats ============

/**
 * Mystery Conduit (Level 20)
 * Cursebound feat: If your next action is to Cast a Spell of 5th rank or lower with no duration,
 * you don't expend a spell slot.
 */
export function hasMysteryConduit(character: Character): boolean {
    return hasEffectiveFeat(character, 'mystery-conduit');
}

/**
 * Oracular Providence (Level 20)
* You can roll a saving throw twice and use the better result once per day.
 */
export function hasOracularProvidence(character: Character): boolean {
    return hasEffectiveFeat(character, 'oracular-providence');
}

/**
 * Paradoxical Mystery (Level 20)
 * You gain the abilities of a second mystery.
 */
export function hasParadoxicalMystery(character: Character): boolean {
    return hasEffectiveFeat(character, 'paradoxical-mystery');
}

/**
 * Scapegoat Parallel Self (Level 20)
 * You can redirect harmful effects to a parallel version of yourself.
 */
export function hasScapegoatParallelSelf(character: Character): boolean {
    return hasEffectiveFeat(character, 'scapegoat-parallel-self');
}

// ============ Utility Functions ============

/**
 * Check if a feat is a cursebound feat (increases cursebound value when used)
 */
export function isCurseboundFeat(featId: string): boolean {
    // Feats carrying the cursebound trait (Foundry data), found by slug or _id
    const feat = getFeatById(featId);
    if (feat) return feat.traits.includes('cursebound');
    return ['foretell-harm', 'oracular-warning', 'whispers-of-weakness', 'nudge-the-scales', 'trance-of-celerity', 'meddling-futures',
        'debilitating-dichotomy', 'roll-the-bones-of-fate', 'trial-by-skyfire', 'the-dead-walk', 'waters-of-creation', 'on-borrowed-time',
        'conduit-of-void-and-vitality', 'knowledge-of-shapes', 'thousand-visions', 'mystery-conduit'].includes(featId);
}

/**
 * Get all cursebound feats a character has
 */
export function getCurseboundFeats(character: Character): string[] {
    // getActiveFeats (senza filtro di livello): elenco dei talenti, vede anche le voci pianificate
    return getActiveFeats(character)
        .filter(f => isCurseboundFeat(f.featId))
        .map(f => f.featId);
}

/**
 * Get all revelation spells a character has access to
 */
export function getAllRevelationSpells(character: Character): string[] {
    if (!isOracle(character)) return [];

    const mysteryId = viewForClass(character, 'Oracle').classSpecializationId as string;
    const spells = getMysteryRevelationSpells(mysteryId);
    const result: string[] = [];

    // Initial revelation spell (always available at level 1)
    if (spells[0]) result.push(spells[0]);

    // Advanced revelation spell (level 6 feat)
    if (hasAdvancedRevelation(character) && spells[1]) {
        result.push(spells[1]);
    }

    // Greater revelation spell (level 12 feat)
    if (hasGreaterRevelation(character) && spells[2]) {
        result.push(spells[2]);
    }

    return result;
}

/**
 * Apply cursebound feat effects (increase cursebound value)
 * Call this when a character uses a cursebound feat
 */
export function useCurseboundFeat(character: Character, featId: string): Character {
    if (!isOracle(character)) return character;
    if (!isCurseboundFeat(featId)) return character;

    return increaseCurseboundValue(character, 1);
}

/**
 * Get oracle feat count by level
 */
export function getOracleFeatCountAtLevel(character: Character, level: number): number {
    return getActiveFeats(character).filter( // contatore per livello: vede anche le voci pianificate
        f => f.level === level && f.source === 'class'
    ).length;
}

/**
 * Get all Oracle feats a character has
 */
export function getAllOracleFeats(character: Character): string[] {
    // getActiveFeats (senza filtro di livello): elenco dei talenti di classe, vede anche le voci pianificate
    return getActiveFeats(character)
        .filter(f => f.source === 'class')
        .map(f => f.featId);
}

/**
 * Check if character has a specific Oracle feat
 */
export function hasOracleFeat(character: Character, featId: string): boolean {
    return getEffectiveFeats(character).some(f => featIdMatches(f.featId, featId) && f.source === 'class');
}
