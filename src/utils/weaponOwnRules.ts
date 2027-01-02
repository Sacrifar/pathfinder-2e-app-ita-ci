/**
 * Extra damage written in the Foundry rules of a weapon itself (`selector: "{item|id}-damage"`): Blood Red Bludgeon (bleed on a
 * critical hit, doubled by Tear Teeth), Callooh Callay (+2d6 bleed against linnorms and the Tane), Fungicidal Hatchet (+1 poison,
 * +1d6 against fungi). The generic rule readers drop them (the selector names the weapon, not a roll), so this module offers
 * them as optional modifiers of that weapon's Strike only, never always on: every one of these depends on the target or on a critical hit.
 * The same for a number the weapon's own rules add to its attack rolls (`{item|id}-attack`): in the Strike's row, or a tick when it depends on the target.
 */

import type { Buff } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { OptionalRollModifier } from './situationalEffects';
import { camelFlag, getItemSelections } from './itemRuleChoices';
import { isPersistentWeaponRule, usesWeaponFormula } from './weaponFormula';
import { STRIKE_TRAIT_TOGGLES } from './strikeTraitToggles';
import { hpThresholdAtom, rollAtomsJoinOf } from './rollAtomTree';

type Rule = Record<string, unknown>;

const OWN_DAMAGE_SELECTOR = '{item|id}-damage';
/** Foundry writes the same selector two ways: `{item|id}-damage` and `{item|_id}-damage` (the item's `_id`; most magic weapons use this one). Ammunition: `{item|id}-ranged-damage`. */
const OWN_DAMAGE_SELECTORS: readonly string[] = [OWN_DAMAGE_SELECTOR, '{item|_id}-damage', '{item|id}-ranged-damage'];
/** The selectors of a WEAPON's own damage (not ammunition, whose rules reach the Strike it is loaded in) */
const WEAPON_OWN_SELECTORS: readonly string[] = [OWN_DAMAGE_SELECTOR, '{item|_id}-damage'];

const selectorsOf = (rule: Rule, key: 'selector' | 'selectors'): string[] => {
    const raw = rule[key];
    return (Array.isArray(raw) ? raw : [raw]).filter((s): s is string => typeof s === 'string');
};

const targetsOwnDamage = (rule: Rule): boolean => OWN_DAMAGE_SELECTORS.some(s => selectorsOf(rule, 'selector').includes(s) || selectorsOf(rule, 'selectors').includes(s));
const targetsWeaponOwnDamage = (rule: Rule): boolean => WEAPON_OWN_SELECTORS.some(s => selectorsOf(rule, 'selector').includes(s) || selectorsOf(rule, 'selectors').includes(s));

/** The die of a DamageDice rule: `dieSize`, or the `diceSize` typo of the Dwarven Thrower's data (the same die: the rule is read, the data is not edited) */
const ruleDieSize = (rule: Rule): string | undefined => {
    const d = typeof rule.dieSize === 'string' ? rule.dieSize : rule.diceSize;
    return typeof d === 'string' && /^d\d+$/.test(d) ? d : undefined;
};

/**
 * Extra dice a weapon's own rule gives to EVERY Strike with it (no predicate, not only on a critical hit, not persistent or splash, a damage type):
 * Godsbreath Bow «deals an additional 1d6 bludgeoning», Mammoth Bow 2d6 piercing, Lionfish Spear 1d6 poison, Bottled Sunlight 1d4 fire. They are part of the
 * Strike's damage (strikeData.ts adds them as extra damage of the entry), never a tick.
 */
export function weaponAlwaysOnDamage(rules: ReadonlyArray<Rule> | undefined): Array<{ amount: string; damageType: string }> {
    const out: Array<{ amount: string; damageType: string }> = [];
    for (const r of rules ?? []) {
        if (r.key !== 'DamageDice' || !targetsWeaponOwnDamage(r) || r.predicate !== undefined || typeof r.critical === 'boolean' || r.override || r.hasCritical || r.alternate) continue;
        if ((r.category !== undefined && r.category !== 'precision') || isPersistentWeaponRule(r)) continue;
        const die = ruleDieSize(r);
        const n = typeof r.diceNumber === 'number' ? r.diceNumber : 1;
        if (!die || n < 1 || typeof r.damageType !== 'string' || r.damageType.includes('{') || r.category === 'precision') continue;
        out.push({ amount: `${n}${die}`, damageType: r.damageType });
    }
    return out;
}

const isAlwaysOnRule = (rule: Rule): boolean => weaponAlwaysOnDamage([rule]).length > 0;

/** The switch is an activation of ONE Strike (spent by it, strikeTraitToggles.ts): its dice are armed by that Strike; a switch of state (Fire Poi lit) keeps its dice in every Strike's damage */
const isSingleUseSwitch = (atom: string): boolean => STRIKE_TRAIT_TOGGLES.some(d => d.slug === atom && d.singleUse === true);

/** The switches the weapon itself declares (`RollOption` `toggleable`) */
const ownToggleOptions = (rules: ReadonlyArray<Rule> | undefined): Set<string> =>
    new Set((rules ?? []).filter(r => r.key === 'RollOption' && r.toggleable === true && typeof r.option === 'string').map(r => r.option as string));

/**
 * A flat bonus of a weapon's own rules whose only conditions are the weapon's own switches (`predicate: ['retribution-axe']`, or `not: 'grow-icicles'`): the switch IS the
 * player's confirmation, so with the switches as the rule wants them the bonus is part of the Strike's damage (Retribution Axe: +2 circumstance; Glacier Hammer: 1 cold while
 * Grow Icicles is off), never a tick of the dice window as well. Not on a critical hit only or persistent (those are buttons of their own).
 */
/**
 * The dice of a weapon's own rule whose only conditions are the weapon's own STATE switches (not an activation of one Strike): while the switches are as the rule wants them, the dice are
 * part of every Strike's damage with their type (Fire Poi lit: +1d4 fire; Glacier Hammer, Smoking Sword, Storm Hammer: 1d6 extra), multiplied on a critical hit like the weapon's other dice.
 * Not the rule with a die of the weapon (no `dieSize`), persistent, splash, precision or critical-only: those stay as they are.
 */
export function weaponToggledStateDice(rules: ReadonlyArray<Rule> | undefined, toggles: ReadonlySet<string>): Array<{ amount: string; damageType: string }> {
    const own = ownToggleOptions(rules);
    if (own.size === 0) return [];
    const out: Array<{ amount: string; damageType: string }> = [];
    for (const r of rules ?? []) {
        if (!isStateDiceRule(r, own)) continue;
        const atoms = predicateConditions(r.predicate);
        if (!atoms.every(a => (a.startsWith('not:') ? !toggles.has(a.slice(4)) : toggles.has(a)))) continue;
        out.push({ amount: `${typeof r.diceNumber === 'number' ? r.diceNumber : 1}${ruleDieSize(r)}`, damageType: r.damageType as string });
    }
    return out;
}

/** A DamageDice of the weapon's own damage with a die and a damage type, whose predicate is only the weapon's own STATE switches (see weaponToggledStateDice) */
function isStateDiceRule(r: Rule, own: ReadonlySet<string>): boolean {
    if (r.key !== 'DamageDice' || !targetsWeaponOwnDamage(r) || r.predicate === undefined || typeof r.critical === 'boolean' || r.override || r.hasCritical || r.alternate) return false;
    if (r.category !== undefined || isPersistentWeaponRule(r) || !ruleDieSize(r) || typeof r.damageType !== 'string' || r.damageType.includes('{') || (typeof r.diceNumber === 'number' ? r.diceNumber : 1) < 1) return false;
    const atoms = predicateConditions(r.predicate).map(a => (a.startsWith('not:') ? a.slice(4) : a));
    return atoms.length > 0 && atoms.every(a => own.has(a) && !isSingleUseSwitch(a));
}

export function weaponToggledFlatDamage(rules: ReadonlyArray<Rule> | undefined, toggles: ReadonlySet<string>, weaponDamageType: string): Array<{ amount: string; damageType: string; bonusType: string }> {
    const own = ownToggleOptions(rules);
    if (own.size === 0) return [];
    const out: Array<{ amount: string; damageType: string; bonusType: string }> = [];
    for (const r of rules ?? []) {
        if (r.key !== 'FlatModifier' || !targetsWeaponOwnDamage(r) || r.predicate === undefined || typeof r.critical === 'boolean' || r.override || r.hasCritical) continue;
        if (typeof r.value !== 'number' || r.value <= 0 || isPersistentWeaponRule(r) || r.category === 'splash' || r.damageCategory === 'splash') continue;
        const atoms = predicateConditions(r.predicate);
        if (atoms.length === 0 || !atoms.every(a => own.has(a.startsWith('not:') ? a.slice(4) : a))) continue;
        if (!atoms.every(a => (a.startsWith('not:') ? !toggles.has(a.slice(4)) : toggles.has(a)))) continue;
        const type = typeof r.damageType === 'string' && !r.damageType.includes('{') ? r.damageType : weaponDamageType;
        // The bonus type the rule names (Retribution Axe: +2 circumstance): it keeps its type (the highest of a type counts), never an extra damage of the weapon's type
        const bonusType = typeof r.type === 'string' && /^(circumstance|status|item)$/.test(r.type) ? r.type : 'untyped';
        out.push({ amount: String(r.value), damageType: type, bonusType });
    }
    return out;
}

/** The plain atoms of a predicate that is exactly one `or` (`[{ or: [...] }]` or `{ or: [...] }`), else undefined */
function orAtomsOf(predicate: unknown): string[] | undefined {
    const only = Array.isArray(predicate) && predicate.length === 1 ? predicate[0] : predicate;
    const list = only && typeof only === 'object' && !Array.isArray(only) ? (only as { or?: unknown }).or : undefined;
    return Array.isArray(list) && list.every(a => typeof a === 'string') ? list as string[] : undefined;
}

/** The atoms the player confirms: plain atoms, `not:` for a negated one, every branch of an `or` (listed together). */
export function predicateConditions(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => predicateConditions(p, out));
    else if (predicate && typeof predicate === 'object') {
        for (const [k, v] of Object.entries(predicate)) {
            const hp = hpThresholdAtom(k, v);
            if (hp) out.push(hp);
            else if (k === 'not' && typeof v === 'string') out.push(`not:${v}`);
            // "nor": none of the atoms may hold, so each is a negated confirmation (never a positive one)
            else if (k === 'nor' && Array.isArray(v)) v.forEach(a => { if (typeof a === 'string') out.push(`not:${a}`); });
            else predicateConditions(v, out);
        }
    }
    return out;
}

/**
 * A rule of the weapon's own damage that `getWeaponOwnRuleModifiers` offers as a tick on that weapon's Strike (so the situational
 * panel does not list it a second time, with a confirmation that could change nothing).
 */
export function isWeaponOwnDamageRule(rule: Rule): boolean {
    // Splash damage (lotto H7) is read too: a roll of its own on the Strike («Splash damage» button, weaponOptionalModifiers.ts `mergeSplashRolls`), never a tick of the damage roll's total.
    // Only the splash the reader can turn into a button: dice with a die of their own, or a plain number (a splash with no die or with a `@weapon` formula stays unread: it is not covered)
    if (!targetsOwnDamage(rule) || rule.override || rule.hasCritical) return false;
    if (rule.category === 'splash' || rule.damageCategory === 'splash') {
        if (rule.key === 'DamageDice') return ruleDieSize(rule) !== undefined && (typeof rule.diceNumber === 'number' ? rule.diceNumber : 1) >= 1;
        return rule.key === 'FlatModifier' && typeof rule.value === 'number' && rule.value !== 0;
    }
    // A rule with no die (Piston Gauntlets: `diceNumber: 2`) adds dice of the weapon's own die: `getWeaponOwnRuleModifiers` gets the die of the Strike
    if (rule.key === 'DamageDice') return (ruleDieSize(rule) !== undefined || (rule.dieSize === undefined && rule.diceSize === undefined)) && (typeof rule.diceNumber === 'number' ? rule.diceNumber : 1) >= 1;
    // A `@weapon.*` formula (1 bleed per weapon die) is read per weapon too: the number is worked out by weaponOptionalModifiers.ts
    return rule.key === 'FlatModifier' && ((typeof rule.value === 'number' && rule.value !== 0) || usesWeaponFormula(rule.value));
}

/**
 * A number a weapon's own rule adds to the attack rolls with THAT weapon (`{item|id}-attack`): Caress of the Great Serpent -2, Dragon's Crest -1, Boastful
 * Hunter -1. A formula is not one: the Versatile Vial's is its item bonus by level (`LoadedWeapon.attackBonus`).
 */
export function isWeaponOwnAttackRule(rule: Rule): boolean {
    return rule.key === 'FlatModifier' && typeof rule.value === 'number' && rule.value !== 0
        && selectorsOf(rule, 'selector').some(s => s === '{item|id}-attack' || s === '{item|_id}-attack');
}

/**
 * The weapon's own attack rules with the conditions its own switches leave open: none = in the Strike's row (`weaponOwnAttackBuffs`), some = a tick of the
 * attack roll (`getWeaponOwnAttackModifiers`: Boastful Hunter, bored, only against a target that is no animal). A switch that says no drops the rule.
 */
function ownAttackRules(weapon: Pick<LoadedWeapon, 'rules'>, toggles: ReadonlySet<string>): Array<{ rule: Rule; index: number; bonusType?: 'circumstance' | 'status' | 'item'; conditions: string[] }> {
    const rules = (weapon.rules ?? []) as Rule[];
    const own = ownToggleOptions(rules);
    return rules.flatMap((rule, index) => {
        if (!isWeaponOwnAttackRule(rule)) return [];
        const atoms = predicateConditions(rule.predicate);
        const settled = (atom: string) => own.has(atom.replace(/^not:/, ''));
        if (atoms.some(a => settled(a) && toggles.has(a.replace(/^not:/, '')) === a.startsWith('not:'))) return [];
        const bonusType = rule.type === 'circumstance' || rule.type === 'status' || rule.type === 'item' ? rule.type : undefined;
        return [{ rule, index, bonusType, conditions: atoms.filter(a => !settled(a)) }];
    });
}

/** The weapon's own bonuses and penalties to its attack rolls that hold now, as buffs of this Strike only (`LoadedWeapon.effectBuffs`) */
export function weaponOwnAttackBuffs(weapon: Pick<LoadedWeapon, 'id' | 'name' | 'rules'>, toggles: ReadonlySet<string>): Buff[] {
    return ownAttackRules(weapon, toggles).filter(r => r.conditions.length === 0).map(({ rule, index, bonusType }) => ({
        // no type = untyped, the stacking kind (`penalty`), as for the other gear
        id: `weapon-rule:${weapon.id}:${index}`, name: weapon.name, source: weapon.name, bonus: rule.value as number, type: bonusType ?? 'penalty', selector: 'strike-attack',
    }));
}

/** The weapon's own bonuses and penalties to its attack rolls that depend on something the player confirms on the roll */
export function getWeaponOwnAttackModifiers(weapon: Pick<LoadedWeapon, 'id' | 'name' | 'rules'>, toggles: ReadonlySet<string>): OptionalRollModifier[] {
    return ownAttackRules(weapon, toggles).filter(r => r.conditions.length > 0).map(({ rule, index, bonusType, conditions }) => {
        const join = conditions.length > 1 ? rollAtomsJoinOf(rule.predicate, a => conditions.includes(a)) : undefined;
        return {
            id: `weapon-rule:${weapon.id}:${index}`, name: weapon.name, source: weapon.name, bonus: rule.value as number, bonusType: bonusType ?? 'untyped',
            selectors: ['attack', 'ranged-attack'], conditions, ...(join ? { conditionsJoin: join } : {}),
        };
    });
}

/** A predicate over the weapon's picked modes only (`chimera-flail:head:dragon` with `chimera-flail:head` = dragon); any other atom does not hold. */
function modePredicateHolds(predicate: unknown, modes: Readonly<Record<string, string>>): boolean {
    if (typeof predicate === 'string') {
        const sep = predicate.lastIndexOf(':');
        return sep > 0 && modes[predicate.slice(0, sep)] === predicate.slice(sep + 1);
    }
    if (Array.isArray(predicate)) return predicate.every(p => modePredicateHolds(p, modes));
    if (predicate && typeof predicate === 'object') {
        return Object.entries(predicate).every(([k, v]) => {
            if (k === 'or') return Array.isArray(v) && v.some(p => modePredicateHolds(p, modes));
            if (k === 'and') return Array.isArray(v) && v.every(p => modePredicateHolds(p, modes));
            if (k === 'not') return !modePredicateHolds(v, modes);
            if (k === 'nor') return Array.isArray(v) && !v.some(p => modePredicateHolds(p, modes));
            return false;
        });
    }
    return false;
}

/**
 * Base damage type of a weapon whose own rules override it (`DamageDice` with `override: { damageType }`, selector `{item|id}-damage`):
 * the Chimera Flail dragon and lion heads deal piercing instead of bludgeoning. `ruleChoices` are the picks stored on the inventory
 * entry (`EquippedItem.ruleChoices`); only rules whose predicate is settled by the picked modes apply. The weapon itself when nothing changes.
 */
export function applyWeaponOwnDamageType<W extends Pick<LoadedWeapon, 'rules' | 'damageType'>>(weapon: W, ruleChoices: Record<string, string> | undefined, toggles?: ReadonlySet<string>): W {
    const rules = (weapon.rules ?? []) as Rule[];
    // `toggles`: the roll options that are on (Iris of the Sky's `solar-flame`: «All damage from this Strike is fire damage»); a rule whose predicate is settled by them applies
    if (!rules.some(r => targetsOwnDamage(r) && r.override) || ((!ruleChoices || Object.keys(ruleChoices).length === 0) && !(toggles && toggles.size > 0))) return weapon;
    const picked = ruleChoices ? getItemSelections(rules, ruleChoices) : {};
    const modes: Record<string, string> = {};
    for (const r of rules) {
        if (r.key !== 'RollOption' || typeof r.option !== 'string' || !Array.isArray(r.suboptions)) continue;
        const v = picked[camelFlag(r.option)];
        if (typeof v === 'string') modes[r.option] = v;
    }
    for (const r of rules) {
        const override = r.override as { damageType?: unknown } | undefined;
        if (r.key !== 'DamageDice' || !targetsOwnDamage(r) || typeof override?.damageType !== 'string') continue;
        if (r.predicate !== undefined && !modePredicateHolds(r.predicate, modes) && !(toggles && predicateHolds(r.predicate, toggles))) continue;
        return override.damageType === weapon.damageType ? weapon : { ...weapon, damageType: override.damageType };
    }
    return weapon;
}

/** Every atom of a predicate is a roll option that is on (a toggle the player switched on in the situational panel). */
const predicateHolds = (predicate: unknown, on: ReadonlySet<string>): boolean => {
    const atoms = predicateConditions(predicate);
    return atoms.length > 0 && atoms.every(a => on.has(a));
};

/**
 * `toggles`: the roll options that are on (Tear Teeth). With it on, the bleed die of the Blood Red Bludgeon is one tick with the two dice;
 * with it off the tick is the single die: never two ticks of the same bleed.
 */
export function getWeaponOwnRuleModifiers(
    weapon: Pick<LoadedWeapon, 'id' | 'name' | 'rules'>,
    toggles: ReadonlySet<string> = new Set(),
    /** Mode picked on the weapon (`<RollOption option>` -> value: Chimera's Claw head): its atoms are settled, other modes drop the rule */
    modes: Readonly<Record<string, string>> = {},
    /** Picks of the weapon's ChoiceSets (flag -> value: Chimera Flail dragon head damage type), read by `{item|flags.system.rulesSelections.<flag>}` */
    selections: Readonly<Record<string, unknown>> = {},
    /** The die of the Strike in this grip («d4»): the die of a rule that names none (Piston Gauntlets: «an extra two dice of weapon damage») */
    weaponDie?: string,
): OptionalRollModifier[] {
    const rules = (weapon.rules ?? []) as Rule[];
    // Mystic Strike: the pick's attack bonus has a rule, the separate on-hit roll only appears in the description.
    if (weapon.id === 'fOPWvucD6pY0dTbQ') return [{
        id: `weapon-rule:${weapon.id}:mystic-strike`, name: weapon.name, source: weapon.name,
        bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: ['mystic-strike'],
        persistent: true, persistentDice: '1d4', damageType: 'force',
    }];
    if (!rules.some(targetsOwnDamage)) return [];
    const out: OptionalRollModifier[] = [];
    const base = (i: number, suffix = '') => ({ id: `weapon-rule:${weapon.id}:${i}${suffix}`, name: weapon.name, bonusType: 'untyped', selectors: ['damage'], source: weapon.name });

    rules.forEach((rule, i) => {
        if (!targetsOwnDamage(rule) || rule.override || rule.hasCritical) return;
        const isSplash = rule.category === 'splash' || rule.damageCategory === 'splash';
        // The toggles the weapon itself defines (Bolt of War, Iris of the Sky's Sear the Sky: `RollOption` `toggleable`) are settled by the toggle, which has its row in the
        // situational panel: off, the rule is not offered (no splash, no +1d6, no persistent); on, nothing left to confirm (lotto «fix QA giro I», row 4)
        const ownToggles = new Set(rules.filter(r => r.key === 'RollOption' && r.toggleable === true && typeof r.option === 'string').map(r => r.option as string));
        let otherMode = false;
        // A piece whose predicate the weapon's own switch settled: the switch is the player's confirmation, so the Strike arms the tick by itself (the player can still switch it off in the window)
        let bySwitch = false;
        // ... and that switch says «damages», not «hits»: its dice also go with the damage of a missed Strike (StrikeTraitToggle.onAnyDamage)
        let onAnyDamage = false;
        // `or` that names the weapon's own switch (Hunter's Bow: the switch OR hidden / undetected / unnoticed / a blinded target): the switch on settles it; off, the real conditions are
        // what is left to confirm, never the switch itself
        const orAtoms = orAtomsOf(rule.predicate);
        const orOwn = orAtoms?.some(a => ownToggles.has(a)) === true;
        const conditions = (orOwn ? (orAtoms!.some(a => toggles.has(a) && ownToggles.has(a)) ? [] : orAtoms!.filter(a => !ownToggles.has(a))) : predicateConditions(rule.predicate)).filter(atom => {
            if (orOwn) return true;
            if (ownToggles.has(atom)) { if (!toggles.has(atom)) otherMode = true; else if (isSingleUseSwitch(atom)) { bySwitch = true; onAnyDamage ||= STRIKE_TRAIT_TOGGLES.some(d => d.slug === atom && d.onAnyDamage === true); } return false; }
            // «not X» (or a `nor` atom) with X a switch of the weapon itself (Glacier Hammer: 1 cold damage instead of 1d6 once Grow Icicles is on): settled by the switch too, never a «only if not X» to confirm
            if (atom.startsWith('not:') && ownToggles.has(atom.slice(4))) { if (toggles.has(atom.slice(4))) otherMode = true; return false; }
            const sep = atom.lastIndexOf(':');
            const picked = sep > 0 ? modes[atom.slice(0, sep)] : undefined;
            if (picked === undefined) return true;
            if (picked !== atom.slice(sep + 1)) otherMode = true;
            return false;
        });
        if (otherMode) return;
        let damageType = typeof rule.damageType === 'string' ? rule.damageType : undefined;
        const ref = damageType?.match(/^\{item\|flags\.system\.rulesSelections\.([\w:-]+)\}$/);
        if (ref) { const v = selections[ref[1]]; damageType = typeof v === 'string' ? v : undefined; }
        // `critical` is spread into every piece below: it also carries how the conditions combine («A o B» / «A e B», lotto R6), so the tick does not read as «all of them»
        const join = conditions.length > 1 ? (orOwn ? 'or' : rollAtomsJoinOf(rule.predicate, a => conditions.includes(a))) : undefined;
        const critical = { ...(typeof rule.critical === 'boolean' ? { critical: rule.critical } : {}), ...(join ? { conditionsJoin: join } : {}) };
        if (isSplash) {
            // Splash damage: the dice or the number of the rule, of the type it names; the amount is rolled apart (mergeSplashRolls)
            if (rule.key === 'DamageDice') {
                const n = typeof rule.diceNumber === 'number' ? rule.diceNumber : 1;
                const die = ruleDieSize(rule);
                if (die && n >= 1) out.push({ ...base(i), bonus: 0, splash: true, splashDice: `${n}${die}`, ...(damageType ? { damageType } : {}), ...critical, conditions });
            } else if (rule.key === 'FlatModifier' && typeof rule.value === 'number' && rule.value !== 0) {
                out.push({ ...base(i), bonus: rule.value, splash: true, ...(damageType ? { damageType } : {}), ...critical, conditions });
            }
            return;
        }
        if (rule.key === 'DamageDice') {
            const n = typeof rule.diceNumber === 'number' ? rule.diceNumber : 1;
            const dieSize = ruleDieSize(rule) ?? (rule.dieSize === undefined && rule.diceSize === undefined ? weaponDie : undefined);
            if (!dieSize || n < 1) return;
            // Dice every Strike with the weapon gets (no predicate, no critical): added to the Strike itself (weaponAlwaysOnDamage), not offered as a tick
            if (targetsWeaponOwnDamage(rule) && isAlwaysOnRule(rule)) return;
            // A toggleable option that raises the number of dice of this rule (Tear Teeth: two dice instead of one)
            // Dice behind the weapon's own STATE switches are in every Strike's damage (weaponToggledStateDice), not a tick
            if (isStateDiceRule(rule, ownToggles)) return;
            const slug = rule.slug;
            const upgrade = typeof slug === 'string' ? rules.find(r => r.key === 'DamageAlteration' && r.property === 'dice-number' && r.mode === 'upgrade'
                && r.slug === slug && typeof r.value === 'number' && r.value > n && selectorsOf(r, 'selectors').includes(OWN_DAMAGE_SELECTOR)) : undefined;
            const dice = upgrade && predicateHolds(upgrade.predicate, toggles) ? upgrade.value as number : n;
            // Persistent dice (Drake Rifle: 1d4 + one per weapon die, persistent, of the weapon's type): taken at the end of the target's turns, a reminder, never in the total
            if (isPersistentWeaponRule(rule)) {
                out.push({ ...base(i), bonus: 0, persistent: true, persistentDice: `${dice}${dieSize}`, ...(damageType ? { damageType } : {}), ...critical, conditions });
                return;
            }
            out.push({ ...base(i), bonus: 0, dice: `${dice}${dieSize}`, ...(!ruleDieSize(rule) ? { weaponDie: true } : {}), ...(damageType ? { diceType: damageType } : {}), ...critical, conditions, ...(bySwitch && conditions.length === 0 ? { armOnAttack: true, ...(onAnyDamage ? { onAnyDamage } : {}) } : {}) });
        } else if (rule.key === 'FlatModifier' && typeof rule.value === 'number' && rule.value !== 0) {
            // A flat bonus whose only conditions are the weapon's own switches is in the Strike's damage (weaponToggledFlatDamage), not a tick as well
            if (rule.value > 0 && !isPersistentWeaponRule(rule) && typeof rule.critical !== 'boolean' && rule.predicate !== undefined) {
                const atoms = predicateConditions(rule.predicate);
                if (atoms.length > 0 && atoms.every(a => ownToggles.has(a.startsWith('not:') ? a.slice(4) : a))) return;
            }
            // A persistent flat (Chimera's Claw dragon head: 2 persistent poison) is taken at the end of the target's turns: a persistent piece, merged into the reminder
            // The bonus type the rule names (Retribution Axe: +2 circumstance), not always untyped
            const bonusType = typeof rule.type === 'string' && /^(circumstance|status|item|untyped)$/.test(rule.type) ? rule.type : undefined;
            out.push({ ...base(i), ...(bonusType ? { bonusType } : {}), bonus: rule.value, ...(isPersistentWeaponRule(rule) ? { persistent: true } : {}), ...(damageType ? { damageType } : {}), ...critical, conditions });
        } else if (rule.key === 'FlatModifier' && usesWeaponFormula(rule.value)) {
            out.push({ ...base(i), bonus: 0, weaponFormula: rule.value, ...(isPersistentWeaponRule(rule) ? { persistent: true } : {}), ...(damageType ? { damageType } : {}), ...critical, conditions });
        }
    });
    return out;
}
