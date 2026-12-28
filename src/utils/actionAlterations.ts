/**
 * Traits an `ItemAlteration` gives to an ACTION (lotto H4, L16): Disarming Flair «When you Disarm, the action gains the bravado trait» (`itemType: action`,
 * `item:slug:disarm`, `traits` add). Read by the Actions panel for the detail of the action. Only the traits (`add` / `remove`) of rules that name the action by slug
 * and whose remaining predicate the sheet decides.
 */
import type { Character } from '../types/character';
import { getActions } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate, factsForRule, foundrySlug, getActiveRules } from './activeRules';

const SLUG_ATOM = 'item:slug:';
const atomsOf = (p: unknown, out: string[] = []): string[] => {
    if (typeof p === 'string') out.push(p);
    else if (Array.isArray(p)) p.forEach(x => atomsOf(x, out));
    else if (p && typeof p === 'object') Object.values(p as Record<string, unknown>).forEach(x => atomsOf(x, out));
    return out;
};

/** The rule is one this module reads (the K16 detector asks the same): `traits` add / remove on an action named by slug (`item:slug:`) */
export function actionTraitAlterationRead(rule: Record<string, unknown>): boolean {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'traits' || rule.itemType !== 'action' || (rule.mode !== 'add' && rule.mode !== 'remove') || typeof rule.value !== 'string') return false;
    // the action must be one of the catalog the Actions panel lists (Disarm, Change Shape): the activity of a feat is shown by the feat, not here
    const named = atomsOf(rule.predicate).filter(a => a.startsWith(SLUG_ATOM)).map(a => a.slice(SLUG_ATOM.length));
    const basic = new Set(getActions().filter(a => /\/actions\/(?:skill|basic|ancestry)\//.test(a.filePath)).map(a => foundrySlug(a.name)));
    return named.some(s => basic.has(s));
}

/** The traits of the action on this sheet: its own plus the ones a rule gives, minus the ones a rule takes away */
export function getActionTraits(character: Character, action: { name: string; traits: readonly string[] }): string[] {
    const base = [...action.traits];
    const rules = getActiveRules(character, ['ItemAlteration']).filter(ar => ar.rule.property === 'traits' && ar.rule.itemType === 'action' && (ar.rule.mode === 'add' || ar.rule.mode === 'remove'));
    if (rules.length === 0) return base;
    const slug = foundrySlug(action.name);
    const facts = buildSheetFacts(character);
    let traits = base;
    for (const ar of rules) {
        const atoms = atomsOf(ar.rule.predicate);
        if (!atoms.includes(`${SLUG_ATOM}${slug}`)) continue;
        const rest = Array.isArray(ar.rule.predicate) ? ar.rule.predicate.filter(a => !(typeof a === 'string' && a.startsWith(SLUG_ATOM))) : [];
        if (rest.length > 0 && evaluateSheetPredicate(rest, factsForRule(facts, ar)) !== 'pass') continue;
        const value = typeof ar.rule.value === 'string' ? ar.rule.value : undefined;
        if (!value) continue;
        if (ar.rule.mode === 'add' && !traits.includes(value)) traits = [...traits, value];
        else if (ar.rule.mode === 'remove') traits = traits.filter(t => t !== value);
    }
    return traits;
}
