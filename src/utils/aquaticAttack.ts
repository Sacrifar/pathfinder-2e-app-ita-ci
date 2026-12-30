import type { Character, WeaponRunes } from '../types';
import { buildSheetFacts, evaluateSheetPredicate, factsForRule, getActiveRules } from './activeRules';
import { isAquaticCombatOn } from './rangeToggles';
import { getAquaticCombatTicks } from './weaponRange';

/**
 * Swimming Animal, aquatic (Howl of the Wild): «your bludgeoning and slashing unarmed Strikes don't take the usual –2 penalty for being underwater». The
 * heritage's rule (`AdjustModifier` `suppress` on `aquatic-combat`) names no weapon: the book limits it to the unarmed Strikes.
 * Underwater Marauder suppresses the same penalty on melee attacks, independently of the heritage.
 */
function ignoresAquaticPenalty(character: Character, category: string | undefined, ranged: boolean): boolean {
    const rules = getActiveRules(character, ['AdjustModifier'])
        .filter(({ rule, source }) => rule.slug === 'aquatic-combat' && rule.suppress === true && (
            (!ranged && category !== 'unarmed' && rule.selector === 'melee-attack-roll')
            || (category === 'unarmed' && source.kind === 'heritage' && rule.selector === 'strike-attack-roll')));
    if (rules.length === 0) return false;
    const facts = buildSheetFacts(character);
    return rules.some(r => evaluateSheetPredicate(r.rule.predicate, factsForRule(facts, r)) === 'pass');
}

export function aquaticAttackTicks(character: Character, type: string | undefined, runes: WeaponRunes | undefined,
    category: string | undefined, ranged: boolean) {
    const ticks = getAquaticCombatTicks(character, type, runes);
    return ticks.length && ignoresAquaticPenalty(character, category, ranged) ? [] : ticks;
}

/** One tick for the whole attack. Two cantrips leave the type to the player
 * (the variants of Gouging Claw and Telekinetic Projectile in the spell JSON). */
export function aquaticSpellAttackTicks(character: Character, name: string, damage: string | undefined, ranged: boolean) {
    if (!damage || !isAquaticCombatOn(character)) return [];
    const direct = damage.split(/\s+\+\s+/).filter(p => !/\b(?:persistent|splash|healing)\b/i.test(p)).join(' ');
    const type = direct.match(/\b(?:bludgeoning|slashing)\b/i)?.[0];
    const choice = !type && /^\d+d\d+(?:[+-]\d+)?(?: untyped)?$/i.test(direct.trim())
        ? name === 'Gouging Claw' ? 'item:damage:type:slashing'
            : name === 'Telekinetic Projectile' ? 'bludgeoning or slashing damage' : undefined
        : undefined;
    if (!type && !choice) return [];
    return aquaticAttackTicks(character, type ?? 'slashing', undefined, 'spell', ranged).map(m => ({
        ...m, selectors: ['spell-attack'], conditions: choice ? [...m.conditions, choice] : m.conditions,
    }));
}
