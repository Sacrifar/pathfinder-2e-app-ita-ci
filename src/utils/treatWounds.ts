import type { Character, Proficiency } from '../types/character';
import { getConditionSlug, getDyingMax, restoreHitPoints } from './conditionModifiers';
import { getEffectiveFeats } from './featSlotUsage';
import { applyHPDelta } from './hpAdjust';

export type TreatWoundsDC = 15 | 20 | 30 | 40;
export type TreatWoundsDegree = 'criticalFailure' | 'failure' | 'success' | 'criticalSuccess';

const BONUSES: Record<TreatWoundsDC, number> = { 15: 0, 20: 10, 30: 30, 40: 50 };

export function getTreatWoundsDCs(proficiency: Proficiency): TreatWoundsDC[] {
    const count = ['untrained', 'trained', 'expert', 'master', 'legendary'].indexOf(proficiency);
    return ([15, 20, 30, 40] as TreatWoundsDC[]).slice(0, Math.max(0, count));
}

const MAGIC_HANDS_IDS = ['magic-hands', 'Su4nbNnR0mjgusTT'];

/** Cleric Magic Hands (6): Treat Wounds heals with d10s and adds a status bonus equal to the level. */
export function hasMagicHands(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): boolean {
    return getEffectiveFeats(character).some(f => MAGIC_HANDS_IDS.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
}

const CONTINUAL_RECOVERY_IDS = ['continual-recovery', 'c85a69mB1urW2Se2'];

/**
 * Wait before Treat Wounds can heal this character again, in ms. The patient is immune for 1 hour, which overlaps the 10 minutes of the
 * treatment: 50 are left. Continual Recovery cuts the immunity to 10 minutes, over when the treatment ends.
 */
export function getTreatWoundsCooldown(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): number {
    const continual = getEffectiveFeats(character).some(f => CONTINUAL_RECOVERY_IDS.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
    return continual ? 0 : 50 * 60 * 1000;
}

export function getTreatWoundsDieFaces(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): 8 | 10 {
    return hasMagicHands(character) ? 10 : 8;
}

export function getTreatWoundsRoll(dc: TreatWoundsDC, degree: TreatWoundsDegree, character?: Pick<Character, 'feats' | 'level'>) {
    const dice = degree === 'criticalSuccess' ? 4 : degree === 'success' ? 2 : degree === 'criticalFailure' ? 1 : 0;
    const succeeded = degree === 'success' || degree === 'criticalSuccess';
    const magic = !!character && hasMagicHands(character);
    const faces = magic ? 10 : 8;
    const bonus = succeeded ? BONUSES[dc] + (magic ? character!.level || 1 : 0) : 0;
    return { dice, bonus, faces, formula: dice ? `${dice}d${faces}${bonus ? ` + ${bonus}` : ''}` : '0' };
}

/** rolledTotal is the sum of the d8s only; the DC bonus is applied here. */
export function applyTreatWounds(character: Character, dc: TreatWoundsDC, degree: TreatWoundsDegree, rolledTotal: number): Character {
    const proficiency = character.skills.find(s => s.name.toLowerCase() === 'medicine')?.proficiency ?? 'untrained';
    const { dice, bonus, faces } = getTreatWoundsRoll(dc, degree, character);
    if (!getTreatWoundsDCs(proficiency).includes(dc)
        || (dice > 0 && (!Number.isInteger(rolledTotal) || rolledTotal < dice || rolledTotal > dice * faces))) return character;

    const succeeded = degree === 'success' || degree === 'criticalSuccess';
    const change = succeeded ? rolledTotal + bonus : degree === 'criticalFailure' ? -rolledTotal : 0;
    const { current, temporary } = applyHPDelta(character.hitPoints, change);
    // Healed from 0 HP to 1 or more: Dying and Unconscious are lost (Wounded +1), then Treat Wounds ends Wounded
    // A success restores HP (also wakes an unconscious character already above 0 HP, p. 412); a critical failure deals damage
    const event = succeeded ? 'healing' : change < 0 ? 'damage' : undefined;
    const restored = character.hitPoints.current <= 0 ? character.conditions : restoreHitPoints(character.conditions, character.hitPoints.current, current, getDyingMax(character), event ? { event } : {});
    return {
        ...character,
        hitPoints: { ...character.hitPoints, current, temporary },
        conditions: succeeded ? restored.filter(c => getConditionSlug(c.id) !== 'wounded') : restored,
        restCooldowns: { ...character.restCooldowns, lastTreatWoundsTime: Date.now() },
    };
}
