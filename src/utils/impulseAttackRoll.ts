/**
 * Attack roll of an impulse (Elemental Blast and the attack impulses) in the dice window: the multiple attack penalty and the
 * outcome against the AC the player types (same field the weapon Strikes have: SF-L8, QA K16 «Esplosione Elementale non mostra il campo CA»).
 */

import type { OptionalRollModifier } from './situationalEffects';
import { buildCheckRollDegree } from './checkRollDegree';
import type { DegreeAdjustmentRule } from './degreeOfSuccess';

/** MAP of the 2nd and 3rd attack of the turn: agile -4/-8, otherwise -5/-10 */
export function impulseAttackMapPenalty(isAgile: boolean, attackNumber: 1 | 2 | 3): number {
    if (attackNumber === 1) return 0;
    return isAgile ? (attackNumber === 2 ? 4 : 8) : (attackNumber - 1) * 5;
}

/**
 * The roll's degree data: outcome against the AC typed in the dice window, with the degree rules of the ticks armed for this attack
 * (the total already carries the MAP). An impulse has no always-on degree rules of its own; `statics` are the effects that are on and give it fortune /
 * misfortune by themselves (Ill Omen «Critical Failure»: `ImpulseRollData.degreeStatics`).
 */
export function buildImpulseAttackDegree(used: OptionalRollModifier[], statics: DegreeAdjustmentRule[] = []) {
    return buildCheckRollDegree(used, 'ac', statics);
}
