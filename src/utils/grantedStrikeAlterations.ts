/**
 * Alterations of the Strikes that rules give (ancestry features, heritages, feats: Minotaur Horns, Tengu Sharp Beak, Lizardfolk Claws...),
 * written in Foundry as OTHER rules that name the Strike:
 *  - `DamageDice` with `override: { dieSize }` (or `upgrade: true`) on the selector `<strike>-damage`: Littlehorn Minotaur (horns 1d6), Vicious Incisors
 *    (jaws 1d6), Steelhoof;
 *  - `ItemAlteration` on a weapon: `traits` add (agile on the horns, backstabber on the jaws, deadly d8 on the beak), `damage-dice-faces`
 *    upgrade / downgrade (Iruxi Armaments: the claw one step up).
 *
 * `override.damageType` (Feverish Enzymes: void on the claw and jaws while its toggle is on) changes the Strike's damage type, apart from the die.
 *
 * Deliberately narrow: only rules whose predicate names THIS Strike (`item:slug:<strike>` or `item:tag:<tag of the Strike's source>`) are read, never
 * generic ones (`item:melee`, `item:category:unarmed`: Follow-Up Assault, Toppling Dance are toggles of their own, strikeTraitToggles.ts). A rule applies
 * only when the whole predicate holds (the weapon atoms against the Strike, the others against the sheet: a rule that waits for a toggle or a choice
 * not made is not applied, as getRuleGrantedStrikes does for the Strike rules). Choice atoms (`iruxi-armaments:claw`) are read on the picks of the
 * rule's OWN feat entry (`factsForRule`): a feat taken several times keeps each pick apart. Values naming a choice (`{item|flags…rulesSelections…}`) are
 * resolved with the rule's selections; unresolved ones are skipped, never written raw.
 *
 * Order as Foundry (damage/helpers.ts `applyDamageDiceOverrides` and the item preparation): the `ItemAlteration` `damage-dice-faces` changes the die when
 * the item is prepared, FIRST, and an increase applies ONCE (`damageFacesUpgraded`); then at the roll the `DamageDice` die steps (`override.upgrade` /
 * `downgrade`: Steelhoof), at most ONE increase and one decrease for a weapon ("die size increases are once-only for weapons") and NONE at all after the
 * item's own increase (damage/weapon.ts: `maxIncreases` 0); LAST the `dieSize` overrides, which set the die outright (Fearsome Fangs d8 over an Iruxi
 * claw that was already stepped to d6 gives d8, not a step above). Then the traits (`add` and `remove`).
 * The Strike's slug is the rule's own `slug` when it has one (Razortooth Goblin: `razortooth-jaws` over the base type `jaws`), as in Foundry.
 */
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { Character } from '../types';
import { evaluateSheetPredicate, factsForRule, foundrySlug, getActiveRules, resolveSelectionRef, type ActiveRule, type SheetFacts } from './activeRules';
import { weaponAtomOutcome, type PredicateWeapon, type WeaponOutcome } from './weaponPredicateFilter';
import { fixedReachFt } from './weaponIsRanged';
import { getDeityById } from '../data/deities';
import { FIST_ITEM_ID, ITEM_ALTERATION_DEDICATED_SLUGS, fireworkTypeIsChosen, itemAlterationDamageType, itemAlterationFacesOverride, itemAlterationFacesRead, itemAlterationIsOwn, itemAlterationPredicate, itemAlterationTraitMode, itemAlterationTraitNotRead, itemAlterationRuneNotRead } from './strikePropertyRules';
import { DESIGNATED_SHIELD_KEY, DESIGNATING_SOURCE_SLUGS, SHIELD_AUGMENTATION_SLUG, resolveAugmentationAtoms, definitionAtoms, designatedAtomFlag, isOwnItemAtom, strikePropertyKind, strikePropertyNotRead, strikeRuneId } from './strikePropertyRules';

const DIE_STEPS = ['d4', 'd6', 'd8', 'd10', 'd12'];

const negate = (r: WeaponOutcome): WeaponOutcome => (r === 'pass' ? 'fail' : r === 'fail' ? 'pass' : 'unknown');

/** The positive atoms of a predicate (strings in a list or `and`): what a rule REQUIRES. */
function requiredAtoms(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => requiredAtoms(p, out));
    else if (predicate && typeof predicate === 'object' && Array.isArray((predicate as { and?: unknown }).and)) requiredAtoms((predicate as { and: unknown[] }).and, out);
    return out;
}

/** Does the predicate name this Strike (its slug, or a tag of its source)? */
function namesStrike(predicate: unknown, slug: string, tags: ReadonlySet<string>): boolean {
    return requiredAtoms(predicate).some(a => a === `item:slug:${slug}` || (a.startsWith('item:tag:') && tags.has(a.slice('item:tag:'.length))));
}

function evaluate(predicate: unknown, weapon: PredicateWeapon, tags: ReadonlySet<string>, facts: SheetFacts): WeaponOutcome {
    const all = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'pass';
        for (const p of list) {
            const r = evaluate(p, weapon, tags, facts);
            if (r === 'fail') return 'fail';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    const any = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'fail';
        for (const p of list) {
            const r = evaluate(p, weapon, tags, facts);
            if (r === 'pass') return 'pass';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    if (predicate === undefined || predicate === null) return 'pass';
    if (Array.isArray(predicate)) return all(predicate);
    if (typeof predicate === 'string') {
        if (predicate.startsWith('item:tag:')) return tags.has(predicate.slice('item:tag:'.length)) ? 'pass' : 'fail';
        if (predicate.startsWith('item:')) return weaponAtomOutcome(predicate, weapon);
        const sheet = evaluateSheetPredicate(predicate, facts);
        return sheet === 'pass' ? 'pass' : sheet === 'fail' ? 'fail' : 'unknown';
    }
    if (typeof predicate !== 'object') return 'unknown';
    const p = predicate as Record<string, unknown>;
    if ('or' in p) return any(list(p.or));
    if ('and' in p) return all(list(p.and));
    if ('not' in p) return negate(Array.isArray(p.not) ? any(p.not) : evaluate(p.not, weapon, tags, facts));
    if ('nor' in p) return negate(any(list(p.nor)));
    // A comparison on the character's level (`gte self:level 5`: the striking runes of Invoke Offense) is the sheet's to decide
    if (Object.values(p).some(v => Array.isArray(v) && v[0] === 'self:level')) {
        const sheet = evaluateSheetPredicate(p, facts);
        return sheet === 'pass' || sheet === 'fail' ? sheet : 'unknown';
    }
    return 'unknown';
}

/** One die step up or down in the dice of `damage` ("1d4" -> "1d6"); unchanged at the end of the scale. */
function stepDie(damage: string, direction: 1 | -1): string {
    const m = /^(\d+)(d\d+)(.*)$/.exec(damage);
    if (!m) return damage;
    const i = DIE_STEPS.indexOf(m[2]);
    if (i < 0) return damage;
    return `${m[1]}${DIE_STEPS[Math.max(0, Math.min(DIE_STEPS.length - 1, i + direction))]}${m[3]}`;
}

const withDie = (damage: string, die: string): string => damage.replace(/^(\d+)d\d+/, `$1${die}`);

/** Selectors that name no particular Strike: a DamageDice override on them is not a Strike's own alteration (Dual-Handed Assault, Ghost Dedication, Harming Hands: dedicated code) */
const GENERIC_DAMAGE_SELECTORS = new Set([
    'strike-damage', 'melee-strike-damage', 'ranged-strike-damage', 'weapon-damage', 'unarmed-damage', 'fist-damage', 'fist-base-damage', 'melee-damage', 'ranged-damage',
    'spell-damage', 'attack-damage', 'thrown-damage', 'damage', 'inline-damage',
]);

/**
 * A DamageDice rule with an `override` of the die (`dieSize`, `upgrade`, `downgrade`) or of the damage type on the selector of ONE Strike (`<strike>-damage`: Vicious
 * Incisors' jaws, Littlehorn Minotaur's horns, Steelhoof, Claws of the Dragon...): what `alterStrike` reads on the Strikes the rules give (K16, lotto F1). A die the
 * rule overrides replaces the Strike's die (Foundry sets it outright, last); steps (`upgrade`) apply at most once for a weapon and not at all after the item's own increase.
 */
export function isStrikeOwnDamageOverride(rule: Record<string, unknown>): boolean {
    if (rule.key !== 'DamageDice' || !rule.override || typeof rule.override !== 'object') return false;
    const o = rule.override as Record<string, unknown>;
    if (!('dieSize' in o || 'upgrade' in o || 'downgrade' in o || 'damageType' in o) || 'diceNumber' in o) return false;
    const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
    return selectors.length > 0 && selectors.every(s => /^[a-z][a-z0-9-]*-damage$/.test(s) && !GENERIC_DAMAGE_SELECTORS.has(s));
}

/** The selector of the damage of the Strike the rule's own source gives (Foundry resolves `{item|id}` to the item that carries the rule) */
const OWN_STRIKE_SELECTOR = '{item|id}-damage';

/**
 * A DamageDice step or die override on `{item|id}-damage`: the die of the Strike the feat's own `Strike` rule gives (Energy Beam: the Enhancement steps its die up), read by `alterStrike`
 * on the Strikes whose id says they come from that source. NOT `isStrikeOwnDamageOverride`: a damage TYPE override on `{item|id}-damage` is the weapon's own rule of an inventory item
 * (Chimera Flail: `applyWeaponOwnDamageType`), which is not a granted Strike.
 */
export function isOwnStrikeDieOverride(rule: Record<string, unknown>): boolean {
    const o = rule.override as { upgrade?: unknown; dieSize?: unknown } | undefined;
    return rule.key === 'DamageDice' && !!o && typeof o === 'object' && (o.upgrade === true || typeof o.dieSize === 'string') && [rule.selector].flat().includes(OWN_STRIKE_SELECTOR);
}

/** A predicate atom/comparison on the die of the Strike («the die has at most 6 faces»: Powerful Lash); the sheet part of a predicate is evaluated apart */
const DIE_FACES_ATOM = 'item:damage:die:faces';
function isDieFacesComparison(p: unknown): p is Record<string, [string, number]> {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
    const entries = Object.entries(p as Record<string, unknown>);
    if (entries.length !== 1) return false;
    const [op, args] = entries[0];
    return ['lt', 'lte', 'gt', 'gte', 'eq'].includes(op) && Array.isArray(args) && args[0] === DIE_FACES_ATOM && typeof args[1] === 'number';
}
function dieFacesHold(p: Record<string, [string, number]>, faces: number): boolean {
    const [op, [, n]] = Object.entries(p)[0];
    return op === 'lt' ? faces < n : op === 'lte' ? faces <= n : op === 'gt' ? faces > n : op === 'gte' ? faces >= n : faces === n;
}

/**
 * One Strike with the alterations of `rules` that name it (`slug`: the Foundry slug of the Strike, the rule's own `slug` when it has one; `tags`: the tags
 * its source gives it). Pure: `applyGrantedStrikeAlterations` feeds it the character's rules.
 */
export function alterStrike(strike: LoadedWeapon, slug: string, tags: ReadonlySet<string>, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {}): LoadedWeapon {
    // `item:slug:` atoms read the weapon's name: the slug stands in for it (a slug is its own slug)
    const weapon: PredicateWeapon = { name: slug, group: strike.group, category: strike.category, traits: strike.traits, range: strike.range ?? null, damageType: strike.damageType };
    // A rule that names its OWN item (`itemId` `{item|id}`: Bestial Manifestation's deadly d6 on the Strike the feat gives) is for the Strike that source gives, even with no `item:` atom
    // (only for `traits`: the die steps are not idempotent and must stay with the rules that name the Strike)
    const applies = (ar: ActiveRule): boolean => (namesStrike(ar.rule.predicate, slug, tags) || (ar.rule.property === 'traits' && ar.rule.itemId !== undefined && itemAlterationIsOwn(ar.rule) && isOwnStrike(strike, ar)))
        && evaluate(ar.rule.predicate, weapon, tags, factsForRule(facts, ar)) === 'pass';
    const isWeaponAlteration = (ar: ActiveRule, property: string): boolean =>
        ar.rule.key === 'ItemAlteration' && (ar.rule.itemType === undefined || ar.rule.itemType === 'weapon') && ar.rule.property === property && applies(ar);
    /** A DamageDice override on `<strike>-damage` that holds: it has no `item:` predicate to name the Strike, its selector does; only the sheet part of the predicate is checked */
    const overrideOf = (ar: ActiveRule): { dieSize?: unknown; upgrade?: unknown; downgrade?: unknown; damageType?: unknown } | undefined => {
        const { rule } = ar;
        if (rule.key !== 'DamageDice' || !rule.override || typeof rule.override !== 'object') return undefined;
        const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
        // `{item|id}-damage` names the Strike its own source gives (the id of a Strike a feat grants starts with the feat's slug: `granted-<feat>-<strike>`)
        const ownStrike = selectors.includes(OWN_STRIKE_SELECTOR) && !!ar.source.slug && strike.id.startsWith(`granted-${ar.source.slug}-`);
        if (!selectors.includes(`${slug}-damage`) && !ownStrike) return undefined;
        if (rule.predicate !== undefined) {
            // The die of the Strike as the rule sees it (the catalogue's die, before any step): a «die with at most N faces» condition is decided here, the rest by the sheet
            const preds = Array.isArray(rule.predicate) ? rule.predicate : [rule.predicate];
            const faces = parseInt(/^\d+d(\d+)/.exec(strike.damage)?.[1] ?? '', 10);
            const comparisons = preds.filter(isDieFacesComparison);
            if (comparisons.length > 0 && (!Number.isFinite(faces) || !comparisons.every(c => dieFacesHold(c, faces)))) return undefined;
            const rest = preds.filter(p => !isDieFacesComparison(p));
            if (rest.length > 0 && evaluateSheetPredicate(rest, factsForRule(facts, ar)) !== 'pass') return undefined;
        }
        return rule.override as { dieSize?: unknown; upgrade?: unknown; downgrade?: unknown; damageType?: unknown };
    };

    let damage = strike.damage;
    // 1. the ItemAlteration `damage-dice-faces` (item preparation: first). An increase applies ONCE (Foundry `damageFacesUpgraded`)
    // (the Strike may come with its increase already: Animal Instinct from 7th level). The result carries the mark for the later steps (weaponDie.ts)
    let facesUpgraded = strike.dieIncreased === true;
    for (const ar of rules) {
        if (!isWeaponAlteration(ar, 'damage-dice-faces')) continue;
        if (ar.rule.mode === 'upgrade' && !facesUpgraded) { damage = stepDie(damage, 1); facesUpgraded = true; }
        else if (ar.rule.mode === 'downgrade') damage = stepDie(damage, -1);
    }
    // 2. the DamageDice die steps: one increase and one decrease at most for a weapon, and none after the item's own increase (Foundry: maxIncreases 0)
    const overrides = rules.map(overrideOf).filter((o): o is NonNullable<ReturnType<typeof overrideOf>> => !!o);
    if (!facesUpgraded) {
        facesUpgraded = overrides.some(o => o.upgrade === true);
        const delta = (facesUpgraded ? 1 : 0) - Math.min(1, overrides.filter(o => o.downgrade === true).length);
        if (delta !== 0) damage = stepDie(damage, delta > 0 ? 1 : -1);
    }
    // 3. the die size overrides (they set the die outright: the last one wins, and no increase is in it)
    for (const o of overrides) if (typeof o.dieSize === 'string' && /^d\d+$/.test(o.dieSize)) { damage = withDie(damage, o.dieSize); facesUpgraded = false; }
    // 4. traits: `add` and `remove` (Fang Sharpener takes finesse off the razortooth jaws)
    let traits = [...strike.traits];
    for (const ar of rules) {
        if (!isWeaponAlteration(ar, 'traits') || (ar.rule.mode !== 'add' && ar.rule.mode !== 'remove')) continue;
        const value = resolveSelectionRef(ar.rule.value, ar.selections);
        const named = (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === 'string' && v !== '' && !v.includes('{'));
        if (ar.rule.mode === 'add') { for (const t of named) if (!traits.includes(t)) traits.push(t); }
        else traits = traits.filter(t => !named.includes(t));
    }
    // 5. `AdjustStrike` add of a trait, a material or a property rune (strikeRuleProperties): the rule's own Strike (Sterling Dynamo: silver), the Strikes its
    // `definition` names (Slag May: claw, Ore Fists: stonestrike, House Drake: jaws, Iruxi Spirit Strike: lizardfolk-claws, fangs, tail) or every Strike that meets it
    const added = strikeRuleProperties(strike, slug, tags, rules, facts, ctx);
    for (const t of added.traits) if (!traits.includes(t)) traits.push(t);
    const materials = [...(strike.materials ?? [])];
    for (const m of added.materials) if (!materials.includes(m)) materials.push(m);
    const ruleRunes = [...(strike.ruleRunes ?? [])];
    for (const r of added.runes) if (!ruleRunes.includes(r)) ruleRunes.push(r);
    const sameTraits = traits.length === strike.traits.length && traits.every((t, i) => t === strike.traits[i]);
    // 6. the damage type override (Feverish Enzymes: void instead of the normal type): independent of the die; the last one that holds wins
    let damageType = strike.damageType;
    for (const o of overrides) if (typeof o.damageType === 'string' && o.damageType !== '' && !o.damageType.includes('{')) damageType = o.damageType;
    // + the ItemAlteration `damage-type` override of a weapon the rule names (Firework Technician: the versatile vial deals fire instead of acid)
    for (const ar of rules) {
        if (isWeaponAlteration(ar, 'damage-type') && !fireworkTypeIsChosen(ar.source, facts) && ar.rule.mode === 'override' && typeof ar.rule.value === 'string' && ar.rule.value !== '' && !ar.rule.value.includes('{')) damageType = ar.rule.value;
    }
    const sameMaterials = materials.length === (strike.materials ?? []).length;
    const sameRunes = ruleRunes.length === (strike.ruleRunes ?? []).length;
    const sameMark = facesUpgraded === (strike.dieIncreased === true);
    return damage === strike.damage && sameMark && sameTraits && sameMaterials && sameRunes && damageType === strike.damageType
        ? strike
        : { ...strike, damage, traits, damageType, ...(sameMark ? {} : { dieIncreased: facesUpgraded }), ...(materials.length > 0 ? { materials } : {}), ...(ruleRunes.length > 0 ? { ruleRunes } : {}) };
}

/** A DamageDice override of the die (`upgrade`, `dieSize`) on the generic `strike-damage` selector: what the Strike's own tick reads (Dual-Handed Assault: `getFighterStrikeModifiers`, a `dieChange` of the damage roll) */
export function isGenericStrikeDieOverride(rule: Record<string, unknown>): boolean {
    const o = rule.override as { upgrade?: unknown; dieSize?: unknown } | undefined;
    return rule.key === 'DamageDice' && !!o && typeof o === 'object' && (o.upgrade === true || typeof o.dieSize === 'string') && [rule.selector].flat().includes('strike-damage');
}

/** What the sheet knows about a Strike beyond the weapon: a rune is etched on it (magical), the favored weapons of the character's deity (ids; none = unknown) */
export interface StrikeRuleContext {
    magical?: boolean;
    deityFavoredIds?: readonly string[];
    /** The inventory entry the Strike is made with: the weapon a feat DESIGNATED is matched by it (designatedItems.ts) */
    instanceId?: string;
    /** The Strike is the Shield Bash of this shield (the inventory entry of the carried shield): what Shield Augmentation's designated shield is matched by */
    shieldInstanceId?: string;
    /** Tags the sheet knows the Strike has (the verdant weapon: `verdant-weapon`, read by `item:tag:` atoms) */
    tags?: ReadonlySet<string>;
    /** The Strike is the basic Fist (`itemId` `xxxxxxFISTxxxxxx` of an ItemAlteration): not a granted Strike, not stored in the inventory */
    isFist?: boolean;
    /** Hands the weapon is held with now (1 or 2): what `item:hands-held:N` reads */
    handsHeld?: number;
}

/**
 * What the `ItemAlteration` rules that ADD or REMOVE a trait (`itemAlterationTraitMode`) give to this Strike, when the sheet itself decides them: the weapon
 * atoms of the predicate hold for the Strike (`item:category:unarmed`, `item:slug:jaws`, `item:base:blowgun`, `item:usage:hands:2`, `item:hands-held:2`), the
 * other atoms hold on the sheet (a toggle that is on, a feat, a choice made), and the rule is the Strike's own when it says so (`itemId` `{item|id}`, the
 * `item:id:{item|id}` atom) or names the Fist. Anything the sheet cannot decide is NOT applied. A trait named by a choice is read from the rule's selections;
 * an unresolved one is skipped. The sources whose toggle another module applies (ITEM_ALTERATION_DEDICATED_SLUGS) are left alone.
 */
export function strikeAlterationTraits(
    strike: LoadedWeapon, slug: string, tags: ReadonlySet<string>, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {},
): { add: string[]; remove: string[]; faces: number; upgraded?: boolean; setFaces?: number; damageType?: string; damageTypeFromEffect?: boolean } {
    const out: { add: string[]; remove: string[]; faces: number; upgraded?: boolean; setFaces?: number; damageType?: string; damageTypeFromEffect?: boolean } = { add: [], remove: [], faces: 0 };
    // `baseItem`: a magic staff (Wanderer's Staff) is still a `staff`, an Aldori sword with a name of its own still an `aldori-dueling-sword`
    const weapon: PredicateWeapon = {
        name: slug, group: strike.group, category: strike.category, traits: strike.traits, range: strike.range ?? null, damageType: strike.damageType,
        hands: strike.hands, equipped: true, ...(strike.baseItem ? { baseItem: strike.baseItem } : {}),
        ...(ctx.handsHeld !== undefined ? { handsHeld: ctx.handsHeld } : {}), ...(ctx.magical !== undefined ? { magical: ctx.magical } : {}),
    };
    for (const ar of rules) {
        const { rule } = ar;
        // The die of a held weapon, one step (Grasping Reach: one step down; Shield Warfare: one step up, once only like Foundry's `damageFacesUpgraded`)
        if (itemAlterationFacesRead(rule, ar.source.slug ?? '')) {
            const predicate = itemAlterationPredicate(rule);
            if (predicate !== undefined && evaluate(predicate, weapon, tags, factsForRule(facts, ar)) !== 'pass') continue;
            if (rule.mode === 'downgrade') out.faces -= 1;
            else if (!out.upgraded && !strike.dieIncreased) { out.faces += 1; out.upgraded = true; }
            continue;
        }
        // The die a weapon takes outright (Guerrilla Weaponry: the blowgun's 1 becomes 1d4): set last, over the steps (Foundry runs the override of the faces first)
        const setFaces = itemAlterationFacesOverride(rule);
        if (setFaces !== undefined) {
            const predicate = itemAlterationPredicate(rule);
            if (predicate !== undefined && evaluate(predicate, weapon, tags, factsForRule(facts, ar)) !== 'pass') continue;
            out.setFaces = setFaces;
            continue;
        }
        // The damage type a weapon takes (the versatile vial of the Firework Technician: fire): the last rule that holds wins
        const newType = itemAlterationDamageType(rule);
        // The vial's type (and its fire / acid trait) is chosen when it is created if the character has Quick Alchemy from another source: the dedication does not force it
        if (fireworkTypeIsChosen(ar.source, facts)) continue;
        if (newType) {
            if (itemAlterationIsOwn(rule) && !isOwnStrike(strike, ar)) continue;
            const typePredicate = itemAlterationPredicate(rule);
            if (typePredicate !== undefined && evaluate(typePredicate, weapon, tags, factsForRule(facts, ar)) !== 'pass') continue;
            out.damageType = newType;
            out.damageTypeFromEffect = ar.source.kind === 'effect';
            continue;
        }
        const mode = itemAlterationTraitMode(rule);
        if (!mode || ITEM_ALTERATION_DEDICATED_SLUGS.has(ar.source.slug ?? '') || itemAlterationTraitNotRead(rule, ar.source.slug ?? '') !== null) continue;
        if (rule.itemId === FIST_ITEM_ID && !ctx.isFist) continue;
        if (itemAlterationIsOwn(rule) && !isOwnStrike(strike, ar)) continue;
        const value = resolveSelectionRef(rule.value, ar.selections);
        const named = (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === 'string' && v !== '' && !v.includes('{'));
        if (named.length === 0) continue;
        const predicate = itemAlterationPredicate(rule);
        if (predicate !== undefined && evaluate(predicate, weapon, tags, factsForRule(facts, ar)) !== 'pass') continue;
        (mode === 'add' ? out.add : out.remove).push(...named);
    }
    return out;
}

/**
 * The runes the `ItemAlteration` `runes-potency` / `runes-striking` rules (`itemAlterationRuneNotRead`) give this Strike, when the sheet decides them: the Strike is the
 * rule's own (the weapon of the item, the Strike the item gives) or the predicate names it. `potency` is 0-3, `striking` 0-3 (1 striking, 2 greater, 3 major): the
 * highest of the rules, to be merged with the real runes by `max` (`withVirtualRunes`), never added.
 */
export function strikeAlterationRunes(
    strike: LoadedWeapon, slug: string, tags: ReadonlySet<string>, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {},
): { potency: number; striking: number } {
    const out = { potency: 0, striking: 0 };
    let weapon: PredicateWeapon | undefined;
    for (const ar of rules) {
        const { rule } = ar;
        if (itemAlterationRuneNotRead(rule, ar.source.slug ?? '') !== null) continue;
        const own = rule.itemId !== undefined || itemAlterationIsOwn(rule);
        if (own && !isOwnStrike(strike, ar)) continue;
        // A rule with no `itemId` of its own and no predicate would land on every Strike: none exists in the data, never guess
        if (!own && rule.predicate === undefined) continue;
        weapon ??= {
            name: slug, group: strike.group, category: strike.category, traits: strike.traits, range: strike.range ?? null, damageType: strike.damageType,
            hands: strike.hands, equipped: true, ...(strike.baseItem ? { baseItem: strike.baseItem } : {}),
            ...(ctx.handsHeld !== undefined ? { handsHeld: ctx.handsHeld } : {}), ...(ctx.magical !== undefined ? { magical: ctx.magical } : {}),
        };
        const predicate = itemAlterationPredicate(rule);
        if (predicate !== undefined && evaluate(predicate, weapon, tags, factsForRule(facts, ar)) !== 'pass') continue;
        const key = rule.property === 'runes-potency' ? 'potency' : 'striking';
        out[key] = Math.max(out[key], Math.min(3, rule.value as number));
    }
    return out;
}

/** `etched` runes of a Strike raised to the virtual ones by `max` (the same rune is never counted twice); the object as it was when nothing is raised */
export function withVirtualRunes<T extends { potencyRune?: number; strikingRune?: string } | undefined>(etched: T, virtual: { potency: number; striking: number }): T | { potencyRune?: number; strikingRune?: string } {
    const STRIKING = ['striking', 'greaterStriking', 'majorStriking'];
    const currentStriking = etched?.strikingRune ? STRIKING.indexOf(etched.strikingRune) + 1 : 0;
    const raisePotency = virtual.potency > (etched?.potencyRune ?? 0);
    const raiseStriking = virtual.striking > Math.max(currentStriking, etched?.strikingRune ? 1 : 0);
    if (!raisePotency && !raiseStriking) return etched;
    return {
        ...(etched ?? {}),
        ...(raisePotency ? { potencyRune: virtual.potency } : {}),
        ...(raiseStriking ? { strikingRune: STRIKING[virtual.striking - 1] } : {}),
    };
}

/**
 * A Strike with the traits the `ItemAlteration` rules give it or take from it (`strikeAlterationTraits`). `rules` are the character's `ItemAlteration` rules
 * (`getActiveRules(character, ['ItemAlteration'])`); none that applies = the Strike as it was. An `add` and a `remove` of the same trait cancel in the order
 * Foundry runs them: the adds first, then the removes.
 */
export function applyStrikeAlterationTraits(strike: LoadedWeapon, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {}): LoadedWeapon {
    if (rules.length === 0) return strike;
    const { add, remove, faces, upgraded, setFaces, damageType, damageTypeFromEffect } = strikeAlterationTraits(strike, strike.ruleSlug ?? foundrySlug(strike.name), ctx.tags ?? new Set<string>(), rules, facts, ctx);
    let traits = [...strike.traits];
    // Foundry `addOrUpgradeTrait`: a trait with a die (deadly-d10, fatal-d12...) the Strike already has in another size keeps the LARGER die, never both
    for (const t of add) {
        const m = /^(.+)-d(\d+)$/.exec(t);
        if (!m) { if (!traits.includes(t)) traits.push(t); continue; }
        const same = traits.filter(x => new RegExp(`^${m[1]}-d\\d+$`).test(x));
        if (same.some(x => Number(x.split('-d')[1]) >= Number(m[2]))) continue;
        traits = traits.filter(x => !same.includes(x));
        traits.push(t);
    }
    traits = traits.filter(t => !remove.includes(t));
    // Effortless Reach also arrives here as an ItemAlteration. A numbered reach already covers it.
    if (traits.includes('reach') && fixedReachFt(traits) !== undefined) traits = traits.filter(t => t !== 'reach');
    const stepped = faces === 0 ? strike.damage : stepDie(strike.damage, faces > 0 ? 1 : -1);
    const damage = setFaces === undefined ? stepped : stepped.replace(/^(\d+)(?:d\d+)?/, `$1d${setFaces}`);
    const typeChanged = damageType !== undefined && damageType !== strike.damageType;
    // An effect's type is marked even when the weapon already deals it: the player's custom type must not hide it
    const marked = upgraded && setFaces === undefined; // the one increase of the die is in it (weaponDie.ts)
    if (damage === strike.damage && !marked && !typeChanged && !damageTypeFromEffect && traits.length === strike.traits.length && traits.every((t, i) => t === strike.traits[i])) return strike;
    return { ...strike, traits, damage, ...(marked ? { dieIncreased: true } : {}), ...(typeChanged ? { damageType } : {}), ...(damageTypeFromEffect ? { damageTypeFromEffect } : {}) };
}

/** The ids of the favored weapons of the character's deity (`fist` = unarmed); empty without a deity */
export function deityFavoredIdsOf(character: Character): string[] {
    return (character.deityId ? getDeityById(character.deityId)?.favoredWeapons ?? [] : []).map(r => r.id);
}

/** The Strike belongs to the source of the rule: the weapon of the item, the Strike an item gives, or the Strike its own feat / ancestry gives */
function isOwnStrike(strike: LoadedWeapon, ar: ActiveRule): boolean {
    if (ar.source.kind === 'item' && (strike.id === ar.source.id || strike.grantedByItem === ar.source.id)) return true;
    return strike.id.startsWith(`granted-${ar.source.slug}-`);
}

/**
 * What the `AdjustStrike` rules that ADD a trait, a material or a property rune (strikePropertyRules.ts) give to this Strike, when the sheet itself decides them:
 * the rule is the Strike's own (`definition` `item:id:{item|id}`) or its other `definition` atoms hold for the Strike, and its predicate holds. A rule that waits
 * for the target or the roll (`target:trait:incorporeal`, a feat's action) holds only once the player confirmed it in the situational panel (the confirmation
 * removes the predicate: getActiveRules); one whose value or weapon is a choice not made yet is left alone.
 */
export function strikeRuleProperties(
    strike: LoadedWeapon, slug: string, tags: ReadonlySet<string>, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {},
): { traits: string[]; materials: string[]; runes: string[] } {
    const out = { traits: [] as string[], materials: [] as string[], runes: [] as string[] };
    // `magical`: a rune is etched on the weapon (the magical TRAIT is read from the traits: `item:magical`); `deityFavored`: `item:deity-favored`
    const deityFavored = ctx.deityFavoredIds ? ctx.deityFavoredIds.some(id => id === foundrySlug(slug) || (id === 'fist' && strike.category === 'unarmed')) : undefined;
    const weapon: PredicateWeapon = { name: slug, group: strike.group, category: strike.category, traits: strike.traits, range: strike.range ?? null, damageType: strike.damageType, magical: ctx.magical ?? false, ...(deityFavored !== undefined ? { deityFavored } : {}) };
    for (const ar of rules) {
        const { rule } = ar;
        const kind = strikePropertyKind(rule);
        if (!kind || strikePropertyNotRead(rule, ar.source.slug ?? '') !== null) continue;
        const raw = resolveSelectionRef(rule.value, ar.selections);
        if (typeof raw !== 'string' || raw === '' || raw.includes('{')) continue;
        const f = factsForRule(facts, ar);
        const definition = definitionAtoms(rule);
        if (definition.some(isOwnItemAtom) && !isOwnStrike(strike, ar)) continue;
        // The weapon the source DESIGNATED: only the Strike made with that inventory object (a pick whose object is gone matches nothing)
        const designatedFlags = definition.map(designatedAtomFlag).filter((f): f is string => f !== undefined);
        if (designatedFlags.length > 0 && DESIGNATING_SOURCE_SLUGS.has(ar.source.slug ?? '')) {
            const picks = designatedFlags.map(flag => resolveSelectionRef(`{item|flags.system.rulesSelections.${flag}}`, ar.selections));
            if (!ctx.instanceId || picks.some(p => typeof p !== 'string' || p !== ctx.instanceId)) continue;
        }
        // Shield Augmentation: only the Shield Bash of the shield the item is DESIGNATED for (no designated shield, or the shield not carried: nothing)
        if (ar.source.slug === SHIELD_AUGMENTATION_SLUG) {
            const designated = ar.selections[DESIGNATED_SHIELD_KEY];
            if (!ctx.shieldInstanceId || typeof designated !== 'string' || designated !== ctx.shieldInstanceId) continue;
        }
        const rest = definition.filter(a => !isOwnItemAtom(a) && designatedAtomFlag(a) === undefined);
        if (rest.length > 0 && evaluate(rest, weapon, tags, f) !== 'pass') continue;
        const predicate = ar.source.slug === SHIELD_AUGMENTATION_SLUG ? resolveAugmentationAtoms(rule.predicate, ar.selections) : rule.predicate;
        if (predicate !== undefined && evaluate(predicate, weapon, tags, f) !== 'pass') continue;
        if (kind === 'trait') out.traits.push(raw);
        else if (kind === 'material') out.materials.push(raw);
        else { const id = strikeRuneId(raw); if (id) out.runes.push(id); }
    }
    return out;
}

/**
 * A Strike that is not one a rule gives (the Fist, a wielded weapon, the Shield Bash...) with the traits, materials and runes of the `AdjustStrike` rules
 * (`strikeRuleProperties`). `rules` are the character's `AdjustStrike` rules (`getActiveRules(character, ['AdjustStrike'])`), none = the Strike as it was.
 */
export function applyStrikeRuleProperties(strike: LoadedWeapon, rules: ActiveRule[], facts: SheetFacts, ctx: StrikeRuleContext = {}): LoadedWeapon {
    if (rules.length === 0) return strike;
    const added = strikeRuleProperties(strike, strike.ruleSlug ?? foundrySlug(strike.name), ctx.tags ?? new Set<string>(), rules, facts, ctx);
    const traits = added.traits.filter(t => !strike.traits.includes(t));
    const materials = added.materials.filter(m => !(strike.materials ?? []).includes(m));
    const runes = added.runes.filter(r => !(strike.ruleRunes ?? []).includes(r));
    if (traits.length === 0 && materials.length === 0 && runes.length === 0) return strike;
    return {
        ...strike,
        ...(traits.length > 0 ? { traits: [...strike.traits, ...traits] } : {}),
        ...(materials.length > 0 ? { materials: [...(strike.materials ?? []), ...materials] } : {}),
        ...(runes.length > 0 ? { ruleRunes: [...(strike.ruleRunes ?? []), ...runes] } : {}),
    };
}

/**
 * The Strikes with the alterations of the rules that name them. `tagsByStrike`: the tags each Strike carries (from the `other-tags` ItemAlteration
 * of the rule's own source), keyed by the Strike's id; the Strike's slug is its `ruleSlug` (the rule's own `slug`) or else the slug of its name.
 */
export function applyGrantedStrikeAlterations(
    character: Character, strikes: LoadedWeapon[], tagsByStrike: ReadonlyMap<string, ReadonlySet<string>>, facts: SheetFacts,
): LoadedWeapon[] {
    if (strikes.length === 0) return strikes;
    const rules = getActiveRules(character, ['ItemAlteration', 'DamageDice', 'AdjustStrike']);
    if (rules.length === 0) return strikes;
    const ctx: StrikeRuleContext = { deityFavoredIds: deityFavoredIdsOf(character) };
    return strikes.map(strike => alterStrike(strike, strike.ruleSlug ?? foundrySlug(strike.name), tagsByStrike.get(strike.id) ?? new Set<string>(), rules, facts, ctx));
}

