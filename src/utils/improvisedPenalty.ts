/**
 * The -2 item penalty to the attack roll of an improvised weapon (Player Core, «Improvised Weapons»): who does NOT take it.
 *  - Weapon Improviser Dedication (Player Core 2: «You don't take the normal -2 penalty to attack rolls with improvised weapons»): in the data an
 *    `AdjustModifier` on `strike-attack-roll` with the slug `improvised` and `suppress: true`. The RULE is read, never the name of the feat, so whatever
 *    gives the same suppression counts too.
 *  - The Magus of the Resurgent Maelstrom study («improvised weapons: no -2 item penalty», Secrets of Magic).
 */

import type { Character } from '../types/character';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules } from './activeRules';
import { hasResurgentMaelstrom } from './magusStudyStrikes';

/** Selectors of an attack roll of a Strike: the suppression must name one of them to reach the improvised weapon's attack roll */
const ATTACK_SELECTORS = new Set(['strike-attack-roll', 'attack-roll', 'attack']);

export function ignoresImprovisedPenalty(character: Character): boolean {
    if (hasResurgentMaelstrom(character)) return true;
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    return getActiveRules(character, ['AdjustModifier']).some(({ rule }) => {
        if (rule.suppress !== true || rule.slug !== 'improvised') return false;
        const selectors = (Array.isArray(rule.selector) ? rule.selector : Array.isArray(rule.selectors) ? rule.selectors : [rule.selector ?? rule.selectors])
            .filter((s): s is string => typeof s === 'string');
        if (!selectors.some(s => ATTACK_SELECTORS.has(s))) return false;
        return rule.predicate === undefined || evaluateSheetPredicate(rule.predicate, (facts ??= buildSheetFacts(character))) !== 'fail';
    });
}
