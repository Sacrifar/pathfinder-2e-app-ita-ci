/**
 * Barbarian class feature / feat effects that need their own small calculators (Foundry rules do not cover them):
 * Brutality (critical specialization while raging), Animal Skin (AC while raging unarmored), Renewed Vigor and
 * Furious Finish (rage actions), Bloodrager's persistent bleed, Ligneous wooden rage Speed penalty.
 * Rage-state toggles that are plain bonuses live in featSupplementRules.ts (Desperate Wrath, Come and Get Me...).
 */
import type { Character } from '../types/character';
import { addBuffToCharacter } from './customBuff';
import { getArmor, getFeatById, getConditions } from '../data/pf2e-loader';
import { hasClassFeatureOf } from './classFeatureOf';
import { getRageInstinct, isRaging, stopRaging } from './barbarianRage';
import { formTempHpReplaced } from './rageTempHp';
import { getAbilityModifier } from './pf2e-math';
import { getEffectiveFeats } from './featSlotUsage';

/** The Barbarian class, first or (Dual Class) second */
export function isBarbarian(character: Character): boolean {
    return hasClassFeatureOf(character, 'Barbarian');
}

/** The character has the feat (slug or Foundry id) at its level. */
export function hasBarbarianFeat(character: Pick<Character, 'feats' | 'level' | 'variantRules'>, slug: string): boolean {
    return getEffectiveFeats(character).some(f => f.level <= character.level && (f.featId === slug || getFeatById(f.featId)?.id === slug));
}

/** Brutality (Barbarian 5): while raging, critical specialization for melee weapons and unarmed attacks. */
export function hasBrutalityCritSpec(character: Character, weapon: { range?: number | null }): boolean {
    return isBarbarian(character) && character.level >= 5 && isRaging(character) && !(weapon.range && weapon.range > 0);
}

/**
 * Animal Skin: raging and unarmored, +2 item bonus to AC (+3 with Greater Juggernaut, level 13) cumulative with
 * the other item bonuses, and a Dexterity cap of +3. Null when it does not apply.
 */
export function getAnimalSkinAc(character: Character): { bonus: number; dexCap: number } | null {
    if (!isRaging(character) || !hasBarbarianFeat(character, 'animal-skin')) return null;
    if (character.equippedArmor && getArmor().find(a => a.id === character.equippedArmor)?.category !== 'unarmored') return null;
    return { bonus: isBarbarian(character) && character.level >= 13 ? 3 : 2, dexCap: 3 };
}

/** Temporary HP of Renewed Vigor: half level + Con, or level + Con if you attacked this turn. */
export function getRenewedVigorTempHp(character: Character, attacked: boolean): number {
    const con = getAbilityModifier(character.abilityScores.con);
    return Math.max(0, (attacked ? character.level : Math.floor(character.level / 2)) + con);
}

/** Renewed Vigor (action): temporary HP that last until the end of the rage; they do not stack, the higher value stays. */
export function applyRenewedVigor(character: Character, attacked: boolean): Character {
    if (!isRaging(character)) return character;
    const value = getRenewedVigorTempHp(character, attacked);
    const current = character.hitPoints?.temporary || 0;
    if (value <= current) return character;
    return {
        ...character,
        ...formTempHpReplaced(character),
        activeRage: character.activeRage ? { ...character.activeRage, tempHP: value, tempHpLeft: value } : character.activeRage,
        hitPoints: { ...character.hitPoints, temporary: value },
        updatedAt: new Date().toISOString(),
    };
}

/** Furious Finish: circumstance bonus to damage equal to the rounds remaining in the rage (max 10). */
export function getFuriousFinishBonus(character: Character): number {
    return Math.max(0, Math.min(10, character.activeRage?.roundsRemaining ?? 10));
}

export const FURIOUS_FINISH_BUFF_ID = 'furious-finish';

/**
 * Furious Finish (action): adds the damage bonus for the Strike (a one-round buff), ends the rage and makes you
 * Fatigued until you rest 10 minutes (the condition is added to the conditions bar; remove it after resting).
 */
export function applyFuriousFinish(character: Character): Character {
    if (!isRaging(character)) return character;
    const bonus = getFuriousFinishBonus(character);
    const ended = stopRaging(character);
    const fatigued = getConditions().find(c => c.name.toLowerCase() === 'fatigued');
    const conditions = ended.conditions || [];
    return addBuffToCharacter({
        ...ended,
        conditions: fatigued && !conditions.some(c => c.id === fatigued.id) ? [...conditions, { id: fatigued.id }] : conditions,
    }, { id: FURIOUS_FINISH_BUFF_ID, name: 'Furious Finish', bonus, type: 'circumstance', selector: 'damage', duration: 1, expiry: 'turn-end', source: 'Furious Finish' });
}

/** Bloodrager (Blood Rage): physical attacks while raging deal persistent bleed equal to half the Rage damage (1/2/4). */
export function getBloodragerBleed(character: Character): number {
    if (!isRaging(character) || getRageInstinct(character) !== 'bloodrager') return 0;
    return character.level >= 15 ? 4 : character.level >= 7 ? 2 : 1;
}

/** Wooden rage (Ligneous Instinct): -10 feet to the land Speed for the Rage. */
export function getLigneousSpeedPenalty(character: Character): number {
    return isRaging(character) && getRageInstinct(character) === 'ligneous' && !!character.activeRage?.instinctEmpowered ? 10 : 0;
}

/** Rotting rage (Decay Instinct): damage taken at the end of each of your turns, 1 / 5 (7th) / 10 (15th). */
export function getRottingRageDamage(character: Character): number {
    if (!isRaging(character) || getRageInstinct(character) !== 'decay' || !character.activeRage?.instinctEmpowered) return 0;
    return character.level >= 15 ? 10 : character.level >= 7 ? 5 : 1;
}
