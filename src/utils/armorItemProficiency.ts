/**
 * Proficiency with ONE armor: the `MartialProficiency` rules with `kind: "defense"` (Armiger's Protection: the Hellknight breastplate, half plate
 * and plate). The rank belongs to the armors the rule's `definition` names, never to their category: `armorProficiencies` (by category) does not
 * change, so every other armor of the category, the category prerequisites and the feat's own choice predicates (`defense:medium:rank:0`) stay as
 * they were. Derived and never saved: the only stored result is `armorClass.proficiency` (syncArmorClassProficiency).
 * The rules of class features are not read here: Heavy Construction (Inventor) is applied by inventorArmor.ts.
 */
import type { Character, Proficiency } from '../types';
import { getArmor, type LoadedArmor } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules } from './activeRules';
import { evaluateEffectValue } from './featPredicates';
import { matchesWeaponPredicate } from './weaponFamiliarity';

const ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const indexOfRank = (rank: string | undefined): number => Math.max(0, ORDER.indexOf((rank ?? 'untrained') as Proficiency));

type ArmorLike = Pick<LoadedArmor, 'name' | 'category' | 'traits'>;

export const highestProficiency = (a: Proficiency, b: Proficiency): Proficiency => (indexOfRank(b) > indexOfRank(a) ? b : a);

/** The rank of an armor category on the sheet (`all`: custom effects on every armor) */
function categoryIndex(character: Character, category: string): number {
    return (character.armorProficiencies ?? [])
        .filter(p => p.category === category || (p.category as string) === 'all')
        .reduce((best, p) => Math.max(best, indexOfRank(p.proficiency)), 0);
}

/** Returns a function that gives the rank the armor rules grant for one armor; undefined when the character has no such rule */
function armorRuleRanker(character: Character): ((armor: ArmorLike) => number) | undefined {
    const rules = getActiveRules(character, ['MartialProficiency']).filter(({ rule }) => rule.kind === 'defense' && Array.isArray(rule.definition) && rule.definition.length > 0);
    if (rules.length === 0) return undefined;
    const facts = buildSheetFacts(character);
    // The predicates are the feat's own choice (`armigers-protection:hellknight-plates`): an unmade one grants nothing
    const granted = rules.filter(({ rule }) => rule.predicate === undefined || evaluateSheetPredicate(rule.predicate, facts) === 'pass');
    return armor => granted.reduce((best, { rule }) => {
        if (!matchesWeaponPredicate(rule.definition, armor)) return best;
        // `value` is the formula of the text (the class rank of the armor categories, expert from level 13 with expert unarmored defense)
        let rank = typeof rule.sameAs === 'string' ? categoryIndex(character, rule.sameAs)
            : rule.value === undefined ? 1 : evaluateEffectValue(rule.value as number | string, character, {});
        if (typeof rule.maxRank === 'string') rank = Math.min(rank, indexOfRank(rule.maxRank));
        return Math.max(best, Math.min(4, Math.max(0, Math.floor(rank))));
    }, 0);
}

/** The rank the armor rules alone give with this armor ('untrained' when none names it) */
export function getArmorRuleProficiency(character: Character, armor: ArmorLike): Proficiency {
    return ORDER[armorRuleRanker(character)?.(armor) ?? 0];
}

/** The rank the character has with this armor: the better of its category and the rules that name the armor */
export function getArmorProficiencyRank(character: Character, armor: ArmorLike): Proficiency {
    return highestProficiency(ORDER[categoryIndex(character, armor.category)], getArmorRuleProficiency(character, armor));
}

/** The armors with a rank of their own, above the one of their category: the extra rows of the proficiency table (Defense tab, print) */
export function listArmorItemProficiencies(character: Character): Array<{ armor: LoadedArmor; proficiency: Proficiency }> {
    const rankOf = armorRuleRanker(character);
    if (!rankOf) return [];
    return getArmor().flatMap(armor => {
        const rank = rankOf(armor);
        return rank > categoryIndex(character, armor.category) ? [{ armor, proficiency: ORDER[rank] }] : [];
    });
}
