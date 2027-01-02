/**
 * `AdjustModifier` of a feat behind one of its own toggles (Twitchy: initiative +1 -> +4 against Deception / Diplomacy initiative;
 * United Assault: the Strike damage bonus becomes the number of allies picked, 1-4). The Foundry rule raises ("upgrade") or sets
 * ("override") the FlatModifier of the same feat that has the same `slug` (a FlatModifier without slug has the feat's slug).
 *
 * Shared by the recalculation (recalcModifiers.processFeatFlatModifiers applies the new number to the buff) and the situational
 * panel (situationalEffects shows what the toggle adds). Only toggles the player controls count: a predicate that needs a roll or a
 * target atom is not a feat adjustment this module reads.
 */
import type { Character, WeaponCustomization } from '../types';
import { applyWeaponCustomOptions } from './weaponCustomOptions';
import { buildSheetFacts, evaluateSheetPredicate, evaluateRuleNumber, getActiveRules, type ActiveRule, type SheetFacts } from './activeRules';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { wieldedWeapons } from './wieldedWeapons';
import { getEffectiveWieldedHands } from './weaponGrip';
import { raiseHaftBonus } from './raiseHaft';

export interface FeatAdjustment {
    featId: string;
    slug: string;
    mode: 'upgrade' | 'override';
    value: number;
    selectors: string[];
    /** The toggles (roll options) the adjustment waits for; empty when it already applies */
    needed: string[];
    /** The predicate passes now (its toggles are on) */
    applied: boolean;
}

/** `@item.flags.system.rulesSelections.<flag>`: Foundry writes the pick without the `{item|...}` braces in some rules (United Assault). */
const PLAIN_SELECTION_REF = /^@item\.flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)$/;

/** Number of an adjustment value: a number, a formula, or the feat's own pick (`rulesSelections.<flag>`, with or without braces). */
export function adjustmentNumber(value: unknown, character: Character, selections: Record<string, unknown>): number | undefined {
    if (typeof value === 'string') {
        const m = value.match(PLAIN_SELECTION_REF);
        if (m) {
            const picked = Number(selections[m[1]]);
            return Number.isFinite(picked) ? picked : undefined;
        }
    }
    return evaluateRuleNumber(value, character, selections);
}

export function ruleSelectors(rule: { [k: string]: unknown }): string[] {
    return [rule.selector, rule.selectors].flat().filter((s): s is string => typeof s === 'string' && s.length > 0);
}

/** The slug a rule has in Foundry: its own `slug`, else the slug of the feat that carries it. */
export function ruleSlug(ar: ActiveRule): string {
    return typeof ar.rule.slug === 'string' && ar.rule.slug ? ar.rule.slug : ar.source.slug ?? '';
}

/**
 * The AdjustModifier rules (upgrade / override) of the character's feats whose predicate is settled by toggles alone:
 * `applied` = the toggles are on now; otherwise the adjustment is "potential" (what the toggle adds when it is turned on).
 */
export function listFeatAdjustments(character: Character): FeatAdjustment[] {
    const out: FeatAdjustment[] = [];
    const collect = buildSheetFacts(character, { collect: true });
    const plain = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['AdjustModifier'])) {
        const { rule, source, selections } = ar;
        if (source.kind !== 'feat' || (rule.mode !== 'upgrade' && rule.mode !== 'override')) continue;
        const value = adjustmentNumber(rule.value, character, selections);
        if (value === undefined) continue;
        const slug = ruleSlug(ar);
        if (!slug) continue;
        collect.needed = new Set();
        const outcome = evaluateSheetPredicate(rule.predicate, collect);
        if (outcome === 'fail') continue;
        const needed = [...collect.needed];
        // Potential: with every needed toggle on, the predicate must pass (no roll or target atom left)
        const probe = buildSheetFacts(character);
        probe.toggles = new Set([...plain.toggles, ...needed]);
        if (evaluateSheetPredicate(rule.predicate, probe) !== 'pass') continue;
        out.push({
            featId: source.id, slug, mode: rule.mode, value, selectors: ruleSelectors(rule), needed,
            applied: evaluateSheetPredicate(rule.predicate, plain) === 'pass',
        });
    }
    return out;
}

export type EffectAdjustmentMode = 'upgrade' | 'override' | 'add' | 'multiply';

/** An `AdjustModifier` of the character (feat, ancestry, item...) that points at the modifier of an ACTIVE EFFECT by its `slug` and applies now. */
export interface EffectAdjustment {
    slug: string;
    mode: EffectAdjustmentMode;
    value: number;
    selectors: string[];
}

/**
 * The `AdjustModifier` rules of the character's own sources (effective feats, ancestry, items: never another effect) that hold on the sheet now
 * (predicate `pass`: a toggle that is on, a class feature the character has; a roll or target atom never passes), in rule order. They act on the
 * FlatModifier of an active effect with the same explicit `slug` and a shared selector (Scout Dedication and Unwavering Guide raise the +1 of
 * Effect: Scout to +2, `scouting-bonus`): processEffectBonuses applies them with `adjustEffectValue`.
 */
export function listEffectAdjustments(character: Character): EffectAdjustment[] {
    const out: EffectAdjustment[] = [];
    const facts = buildSheetFacts(character);
    const rules = getActiveRules(character, ['AdjustModifier']);
    const parrySources = new Set(rules.filter(r => r.source.kind === 'feat').map(r => r.source.slug));
    for (const ar of rules) {
        const { rule, source, selections } = ar;
        if (source.kind === 'effect') continue;
        const mode = rule.mode;
        if (mode !== 'upgrade' && mode !== 'override' && mode !== 'add' && mode !== 'multiply') continue;
        if (typeof rule.slug !== 'string' || !rule.slug) continue;
        const value = adjustmentNumber(rule.value, character, selections);
        if (value === undefined) continue;
        // `hands-free` (Dueling Parry, Twin Parry, Flowing Palm Deflection): the sheet knows the free hands (handsFree.ts: weapons wielded and shield
        // equipped, minus one with the "object in hand" toggle), so the predicate is decided like any other
        if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        if (source.slug === 'raise-haft' && raiseHaftBonus(character) !== 2) continue;
        // Dueling Parry's «no hand free: 0» takes away ITS Parry only (see hasOtherParrySource)
        if (isDuelingParryOverride(ar, mode, value) && hasOtherParrySource(character, facts, parrySources)) continue;
        out.push({ slug: rule.slug, mode, value, selectors: ruleSelectors(rule) });
    }
    return out;
}

/** Dueling Parry's rule that sets the Parry bonus to 0 when no hand is free (`override`, value 0, source feat `dueling-parry`) */
function isDuelingParryOverride(ar: ActiveRule, mode: string, value: number): boolean {
    return ar.source.kind === 'feat' && ar.source.slug === 'dueling-parry' && mode === 'override' && value === 0;
}

/**
 * Is there a Parry on the sheet that does NOT come from Dueling Parry? The Parry effect is ONE modifier (`parry-bonus`) for every source, and
 * Dueling Parry's «no hand free» override would zero it all: Foundry applies it to the single modifier whatever its source, but the Dueling Parry
 * only takes away ITS Parry ("hold nothing else in your hands"), so a Parry from another source stays +1:
 *   - a wielded weapon with the parry trait (Main-Gauche: the +1 of the trait needs no free hand), the trait it has by itself OR the one an
 *     `ItemAlteration` of the character gives it (Raise Haft on a weapon held in two hands, Defensive Armaments on a two-handed crossbow or
 *     firearm, Aldori Parry on the Aldori dueling sword...): the rule's predicate is decided on the weapon's `item:*` atoms;
 *   - Twin Parry with two weapons in hand, one in each.
 */
export function hasOtherParrySource(character: Character, facts: SheetFacts, featSlugs: ReadonlySet<string>): boolean {
    const held = wieldedWeapons(character, getWeapons())
        .filter((w): w is { item: typeof w.item; def: NonNullable<typeof w.def> } => !!w.def && !w.def.traits.some(t => t.toLowerCase() === 'attached-to-shield'));
    if (held.some(w => weaponHasParry(character, facts, w.item, w.def))) return true;
    return featSlugs.has('twin-parry') && held.filter(w => getEffectiveWieldedHands(character, w.item, w.def) === 1 && !w.def.traits.some(t => t.toLowerCase() === 'free-hand')).length >= 2;
}

export function weaponHasParry(character: Character, facts: SheetFacts, item: Character['equipment'][number], def: LoadedWeapon): boolean {
    if (applyWeaponCustomOptions(def, item.customization as WeaponCustomization).traits.some(t => t.toLowerCase() === 'parry')) return true;
    const givesParry = getActiveRules(character, ['ItemAlteration']).filter(({ rule }) => rule.property === 'traits' && rule.mode === 'add'
        && (Array.isArray(rule.value) ? rule.value : [rule.value]).includes('parry') && (rule.itemType === undefined || rule.itemType === 'weapon'));
    if (!givesParry.length) return false;
    const atoms = weaponItemAtoms(getEffectiveWieldedHands(character, item, def) ?? 1, def);
    return givesParry.some(({ rule }) => rule.predicate === undefined || evaluateSheetPredicate(rule.predicate, { ...facts, strike: atoms }) === 'pass');
}

/** The `item:*` roll options of a wielded weapon that the ItemAlterations of the parry trait read (equipped, hands held, usage, group, category, base, traits) */
function weaponItemAtoms(handsHeld: number, def: LoadedWeapon): Set<string> {
    const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const atoms = new Set<string>(['item:equipped', `item:hands-held:${handsHeld}`, `item:usage:hands:${def.hands >= 2 ? 2 : 1}`, `item:category:${def.category}`, `item:base:${def.baseItem ?? slug(def.name)}`, `item:slug:${slug(def.name)}`]);
    if (def.group) atoms.add(`item:group:${slug(def.group)}`);
    for (const t of def.traits) atoms.add(`item:trait:${t.toLowerCase()}`);
    return atoms;
}

/** A feat's AdjustModifier that points at an effect's modifier and waits for the feat's own toggle (Protective Sheath: `protective-sheath`). */
export interface EffectAdjustmentToggle extends EffectAdjustment {
    featId: string;
    featName: string;
    featSlug?: string;
    /** The toggles (roll options) the adjustment waits for */
    needed: string[];
    /** Those toggles are on now: processEffectBonuses applies it */
    applied: boolean;
}

/**
 * The AdjustModifier rules of the character's feats with an explicit `slug` (a modifier of ANOTHER item, an effect) whose predicate is settled by the
 * feat's own toggles alone: what the situational panel offers as a toggle, and what the toggle adds to the effect when it is on.
 */
export function listEffectAdjustmentToggles(character: Character): EffectAdjustmentToggle[] {
    const out: EffectAdjustmentToggle[] = [];
    const collect = buildSheetFacts(character, { collect: true });
    const plain = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['AdjustModifier'])) {
        const { rule, source, selections } = ar;
        if (source.kind !== 'feat') continue;
        const mode = rule.mode;
        if (mode !== 'upgrade' && mode !== 'override' && mode !== 'add' && mode !== 'multiply') continue;
        if (typeof rule.slug !== 'string' || !rule.slug) continue;
        const value = adjustmentNumber(rule.value, character, selections);
        if (value === undefined) continue;
        collect.needed = new Set();
        if (evaluateSheetPredicate(rule.predicate, collect) === 'fail') continue;
        const needed = [...collect.needed];
        if (needed.length === 0) continue;
        const probe = buildSheetFacts(character);
        probe.toggles = new Set([...plain.toggles, ...needed]);
        if (evaluateSheetPredicate(rule.predicate, probe) !== 'pass') continue;
        out.push({
            slug: rule.slug, mode, value, selectors: ruleSelectors(rule), featId: source.id, featName: source.name, featSlug: source.slug,
            needed, applied: evaluateSheetPredicate(rule.predicate, plain) === 'pass',
        });
    }
    return out;
}

/**
 * Order of the modes, as in Foundry: AdjustModifier takes its default priority from its change mode (`adjust-modifier.ts` uses
 * `AELikeRuleElement.CHANGE_MODE_DEFAULT_PRIORITIES`: multiply 10, add 20, upgrade 40, override 50) and the actor sorts its rule elements by priority
 * (`actor/base.ts`). So the result does not depend on the order of the feats (Raise Haft upgrade 2 and Protective Sheath add 1 on a +1 give +2).
 */
const ADJUST_MODE_PRIORITY: Record<EffectAdjustmentMode, number> = { multiply: 10, add: 20, upgrade: 40, override: 50 };

/** The value of an effect's modifier (explicit `slug`, `selectors`) after the adjustments that point at it, applied by mode priority (stable inside a mode). */
export function adjustEffectValue(base: number, rule: { [k: string]: unknown }, adjustments: readonly EffectAdjustment[]): number {
    const slug = typeof rule.slug === 'string' ? rule.slug : '';
    if (!slug) return base;
    const selectors = ruleSelectors(rule);
    let value = base;
    const ordered = [...adjustments].sort((a, b) => ADJUST_MODE_PRIORITY[a.mode] - ADJUST_MODE_PRIORITY[b.mode]);
    for (const adj of ordered) {
        if (adj.slug !== slug || !adj.selectors.some(s => selectors.includes(s))) continue;
        value = adj.mode === 'override' ? adj.value : adj.mode === 'add' ? value + adj.value : adj.mode === 'multiply' ? value * adj.value : Math.max(value, adj.value);
    }
    return value;
}

/** The number a modifier has after one adjustment. */
export function adjustedBonus(base: number, adjustment: Pick<FeatAdjustment, 'mode' | 'value'>): number {
    return adjustment.mode === 'override' ? adjustment.value : Math.max(base, adjustment.value);
}
