/**
 * Mythic characters (War of Immortals). The sheet has no Calling picker, so a character counts as mythic when, at or below its level,
 * it has a feat with the `mythic` trait (the mythic feats and the mythic destinies).
 */
import { getFeatById } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { proficiencyLevel } from './proficiencyBonus';

export function isMythicCharacter(character: Character): boolean {
    return getEffectiveFeats(character).some(feat => !!getFeatById(feat.featId)?.traits.some(trait => trait.toLowerCase() === 'mythic'));
}

/** Mythic proficiency (War of Immortals, «Mythic Proficiency»): the bonus is 10 plus the level, a step above legendary */
export const mythicProficiencyBonus = (level: number, withoutLevel: boolean | undefined): number => 10 + proficiencyLevel(level, withoutLevel);
