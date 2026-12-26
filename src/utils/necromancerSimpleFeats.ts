/**
 * Necromancer simple feat detectors and small effect calculators.
 * Feats are detected by Foundry _id (rawId) or slug, and ignored above the character's level.
 */

import type { Character } from '../types/character';
import { NECROMANCER_FEAT_IDS as IDS } from '../data/necromancerData';
import { getEffectiveFeats } from './featSlotUsage';

const has = (c: Pick<Character, 'feats' | 'level' | 'variantRules'>, rawId: string, slug: string): boolean => {
    const level = c.level || 1;
    return getEffectiveFeats(c).some(f => (f.featId === rawId || f.featId === slug) && (f.level ?? 1) <= level);
};
export const hasReachOfTheDead = (c: Character) => has(c, IDS.REACH_OF_THE_DEAD, 'reach-of-the-dead');
export const hasTheHallowedDead = (c: Character) => has(c, IDS.HALLOWED_DEAD, 'the-hallowed-dead');
export const hasTheUnholyDead = (c: Character) => has(c, IDS.UNHOLY_DEAD, 'the-unholy-dead');
export const hasUndeadFamiliar = (c: Character) => has(c, IDS.UNDEAD_FAMILIAR, 'undead-familiar');
export const hasWidespreadFascination = (c: Character) => has(c, IDS.WIDESPREAD_FASCINATION, 'widespread-fascination');
export const hasInvertHarm = (c: Character) => has(c, IDS.INVERT_HARM, 'invert-harm');
export const hasMobileThralls = (c: Character) => has(c, IDS.MOBILE_THRALLS, 'mobile-thralls');
export const hasGraveFocus = (c: Character) => has(c, IDS.GRAVE_FOCUS, 'grave-focus');
export const hasEndlessReturn = (c: Character) => has(c, IDS.ENDLESS_RETURN, 'endless-return');
export const hasPowerHungry = (c: Character) => has(c, IDS.POWER_HUNGRY, 'power-hungry');
export const hasMortemUltimatum = (c: Character) => has(c, IDS.MORTEM_ULTIMATUM, 'mortem-ultimatum');
export const hasDrainingStrike = (c: Character) => has(c, IDS.DRAINING_STRIKE, 'draining-strike');
export const hasBodyShield = (c: Character) => has(c, IDS.BODY_SHIELD, 'body-shield');
export const hasReclaimPower = (c: Character) => has(c, IDS.RECLAIM_POWER, 'reclaim-power');

/** Thick Skin: +level maximum Hit Points. */
export function getThickSkinHP(c: Character): number {
    return hasThickSkin(c) ? c.level || 1 : 0;
}

/** Inevitable Return reactions per turn: 1, or 2 with Endless Return. */
export function getInevitableReturnReactions(c: Character): number {
    return hasEndlessReturn(c) ? 2 : 1;
}

/** Reclaim Power: HP regained = level per thrall destroyed (up to three). */
export function getReclaimPowerHealing(c: Character, thrallsDestroyed: number): number {
    return (c.level || 1) * Math.max(0, Math.min(3, thrallsDestroyed));
}

/** Names of the level-1 necromancer feats the character has (for the modal summary). */
export function getNecromancerFeatSummary(c: Character): string[] {
    const out: string[] = [];
    if (hasDeathSpeaker(c)) out.push('Death Speaker');
    if (hasReachOfTheDead(c)) out.push('Reach of the Dead');
    if (hasTheHallowedDead(c)) out.push('The Hallowed Dead');
    if (hasTheUnholyDead(c)) out.push('The Unholy Dead');
    if (hasUndeadFamiliar(c)) out.push('Undead Familiar');
    return out;
}

/**
 * Draining Strike (1 action, once per turn): destroy a thrall within 10 ft of you or the target on a hit
 * for +1d6 spirit damage and regain that many HP. At 10th and 18th level you can destroy one more thrall
 * each (up to 3 total), +1d6 per extra thrall.
 */
export function getDrainingStrikeMaxThralls(level: number): number {
    return 1 + (level >= 10 ? 1 : 0) + (level >= 18 ? 1 : 0);
}

/** Spirit dice (d6) of Draining Strike when `thrallsDestroyed` thralls are destroyed (capped by level). */
export function getDrainingStrikeDice(level: number, thrallsDestroyed: number): number {
    return Math.max(0, Math.min(getDrainingStrikeMaxThralls(level), thrallsDestroyed));
}

/** Body Shield (reaction): +2 circumstance bonus to AC vs the triggering attack; resistance equal to level if it still hits. */
export function getBodyShieldInfo(level: number): { acBonus: number; resistance: number } {
    return { acBonus: 2, resistance: Math.max(1, level) };
}

/** Reclaim Power (1 action, once per 10 min): up to 3 thralls within 60 ft; condition reduction only with 3. */
export function canReclaimPowerReduceCondition(thrallsDestroyed: number): boolean {
    return thrallsDestroyed >= 3;
}

export const hasDeathSpeaker = (c: Character) => has(c, IDS.DEATH_SPEAKER, 'death-speaker');

export const hasThickSkin = (c: Character) => has(c, IDS.THICK_SKIN, 'thick-skin');

/**
 * Mastery of Life and Death (class feature, level 1): void or vitality damage can become the other type,
 * chosen separately for each target. Returns the alternative type to offer, or undefined for other types.
 */
export function getMasteryAlternativeDamageType(type: string): 'void' | 'vitality' | undefined {
    const t = type.toLowerCase();
    return t === 'void' ? 'vitality' : t === 'vitality' ? 'void' : undefined;
}
