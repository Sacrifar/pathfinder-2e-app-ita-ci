/**
 * Gunslinger initial deeds that change a roll (situational: the player ticks them when they apply).
 * - Ten Paces (Pistolero): trigger "you roll initiative", +2 circumstance bonus to the initiative roll.
 * - One Shot, One Kill (Sniper): trigger "you roll Stealth for initiative"; the first successful Strike with the drawn
 *   firearm or crossbow deals extra precision damage: 1d6, 2d6 at level 9, 3d6 at level 15 (Foundry
 *   clamp(floor((level + 3) / 6), 1, 3) d6).
 * The other deeds are played at the table.
 */

import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getGunslingerWay, isGunslinger } from './gunslingerWay';

/** One Shot, One Kill precision dice, e.g. "2d6". */
export function getOneShotOneKillDice(level: number): string {
    return `${Math.min(3, Math.max(1, Math.floor((level + 3) / 6)))}d6`;
}

/** Ten Paces: optional initiative modifier (Pistolero). */
export function getGunslingerRollModifiers(character: Character): OptionalRollModifier[] {
    if (!isGunslinger(character) || getGunslingerWay(character)?.id !== 'pistolero') return [];
    return [{
        id: 'gunslinger:ten-paces', name: 'Ten Paces', bonus: 2, bonusType: 'circumstance', selectors: ['initiative'],
        conditions: [], source: 'Ten Paces', sourceIt: 'Dieci Passi',
    }];
}
