/**
 * Weapon-side evaluation of the `item:*` conditions of a Foundry predicate.
 *
 * Optional roll modifiers whose rule is bound to a kind of weapon (Smithing Weapons: hammer/knife/pick, Hunter's Aim on bows,
 * a feat for agile weapons...) used to be offered on EVERY weapon card with an "only if: Weapon group ..." note. Here the
 * conditions the app can read from the weapon (group, traits, category, melee/ranged, name/base, damage type, hands) are
 * evaluated against THE weapon of the card: the modifier is dropped only when the predicate is definitely false for it.
 * Open world: anything the app cannot decide from the weapon (toggles, target, runes, how it is held, unresolved choices)
 * is 'unknown' and the tick stays (never hide a modifier on doubt).
 */

import { foundrySlug } from './foundrySlug';
import { isRangedWeapon } from './weaponIsRanged';
import { getWeapons } from '../data/pf2e-loader';

export type WeaponOutcome = 'pass' | 'fail' | 'unknown';

/** What the app knows of the weapon of a Strike (strike traits already applied). */
export interface PredicateWeapon {
    name: string;
    /** The weapon's own slug when it is not the slug of its name (a Strike a rule gives with a `slug`: Razortooth Goblin `razortooth-jaws` for «Jaws»): what `item:slug:` reads */
    slug?: string;
    group?: string;
    category?: string;
    baseItem?: string;
    /** The inventory entry the Strike is made with (`EquippedItem.instanceId`): what a DESIGNATED weapon (designatedItems.ts) is compared with */
    instanceId?: string;
    traits: string[];
    range: number | null;
    damageType?: string;
    hands?: number;
    /** Hands the weapon is really held with now (`item:hands-held:N`); set only by a reader that knows the grip (the Strikes of the sheet), otherwise the atom stays undecided */
    handsHeld?: number;
    /** The weapon is held / worn now (`item:equipped`); set only by a reader that knows it (a Strike of the sheet is always in use) */
    equipped?: boolean;
    /**
     * A weapon of the game data with a range of its own AND the thrown trait (dart, javelin): a ranged thrown weapon, never a melee weapon thrown. Foundry's
     * `item:melee` and `item:thrown-melee` do not hold for it, `item:ranged` and `item:thrown` do. Without this the ambiguous case below stays `unknown`
     * (a Strike that may be a melee weapon thrown: the traits alone do not say). Set by `buildPredicateWeapon`; never set for `thrownUse`.
     */
    rangedThrownOnly?: boolean;
    /** The Strike is a melee weapon thrown (weaponRange.ts `asThrownWeapon`): Foundry's `item:ranged`, `item:thrown` and `item:thrown-melee` hold, `item:melee` does not */
    thrownUse?: boolean;
    /** The character's proficiency rank with this weapon, 0 untrained .. 4 legendary (`item:proficiency:rank:N`: Savage Critical 4, Keen Flair 3) */
    proficiencyRank?: number;
    /** The Strike is magical (the magical trait, or a potency / striking / property rune on it): `item:magical` (Ghost Hunter, Spirit Coffin). Unset = only the trait can tell */
    magical?: boolean;
    /** The Strike is the favored weapon of the character's deity (`item:deity-favored`: Shadow of Death, Divine Rebuttal). Unset = not known here */
    deityFavored?: boolean;
    /** The id of the weapon of the Strike (a granted Strike: `granted-<source slug>-<key>`; gear: the item's id): what `item:id:{item|id}` of a rule's own item names */
    id?: string;
    /** The tags the Strike's source gives it (`item:tag:`); undefined for a weapon that is not a granted Strike (its tags are not known: `item:tag:` stays undecided) */
    tags?: string[];
}

/** `item:type` values that are never a weapon Strike (the item of a spell, feat or action rule). */
const NON_WEAPON_TYPES = new Set(['spell', 'feat', 'feature', 'action', 'shield', 'ammo', 'armor', 'equipment', 'consumable', 'effect', 'condition', 'lore']);
const WEAPON_CATEGORIES = new Set(['simple', 'martial', 'advanced', 'unarmed']);
/** Traits a rune or a class feature can add to a weapon: absent from the data does not mean the weapon lacks them. */
const GRANTED_TRAITS = new Set([
    'magical', 'fire', 'cold', 'electricity', 'acid', 'sonic', 'force', 'vitality', 'void', 'spirit', 'holy', 'unholy',
    'good', 'evil', 'lawful', 'chaotic', 'positive', 'negative', 'poison', 'mental', 'bleed', 'precision', 'evocation',
    'necromancy', 'abjuration', 'conjuration', 'divination', 'enchantment', 'illusion', 'transmutation', 'arcane', 'divine',
    'occult', 'primal', 'rare', 'unique', 'uncommon', 'cantrip', 'spell', 'incapacitation', 'incarnate', 'light', 'darkness',
]);

const stripParam = (trait: string): string => trait.replace(/-(?:d\d+|\d+)$/, '');

let traitVocabulary: Set<string> | undefined;
/** Base names of every trait that appears on a weapon of the game data (deadly, fatal, agile, thrown...). */
function weaponTraitVocabulary(): Set<string> {
    if (!traitVocabulary) {
        traitVocabulary = new Set<string>();
        for (const w of getWeapons()) for (const t of w.traits ?? []) traitVocabulary.add(stripParam(String(t).toLowerCase()));
    }
    return traitVocabulary;
}

const hasThrown = (weapon: PredicateWeapon): boolean => weapon.traits.some(t => /^thrown(?:-\d+)?$/.test(t.toLowerCase()));

function itemAtomOutcome(atom: string, weapon: PredicateWeapon): WeaponOutcome {
    // Unresolved `{item|flags...}` choices: nothing to compare with
    if (atom.includes('{')) return 'unknown';
    const yes = (b: boolean): WeaponOutcome => (b ? 'pass' : 'fail');
    let m: RegExpMatchArray | null;

    if ((m = atom.match(/^item:group:([a-z-]+)$/))) {
        if (!weapon.group) return 'unknown';
        return yes(foundrySlug(weapon.group) === m[1]);
    }
    if ((m = atom.match(/^item:category:([a-z-]+)$/))) {
        if (!weapon.category || !WEAPON_CATEGORIES.has(m[1])) return 'unknown';
        return yes(weapon.category.toLowerCase() === m[1]);
    }
    if ((m = atom.match(/^item:trait:([a-z0-9-]+)$/))) {
        const wanted = m[1];
        const traits = weapon.traits.map(t => t.toLowerCase());
        // `deadly-d8` also answers to `deadly`, `thrown-20` to `thrown`
        if (traits.includes(wanted) || traits.some(t => stripParam(t) === wanted)) return 'pass';
        const base = stripParam(wanted);
        // Only a trait the weapon data uses can be ruled out: runes and features may add the others
        if (GRANTED_TRAITS.has(base) || !weaponTraitVocabulary().has(base)) return 'unknown';
        return 'fail';
    }
    if (atom === 'item:melee') {
        if (weapon.thrownUse || weapon.rangedThrownOnly) return 'fail';
        if (!isRangedWeapon(weapon)) return 'pass';
        return hasThrown(weapon) ? 'unknown' : 'fail';
    }
    if (atom === 'item:ranged') {
        if (weapon.thrownUse || weapon.rangedThrownOnly) return 'pass';
        if (!isRangedWeapon(weapon)) return 'fail';
        return hasThrown(weapon) ? 'unknown' : 'pass';
    }
    if (atom === 'item:thrown' || atom === 'item:thrown-melee') {
        if (weapon.thrownUse) return 'pass';
        // a ranged thrown weapon is thrown, but not a melee weapon thrown
        if (weapon.rangedThrownOnly) return atom === 'item:thrown' ? 'pass' : 'fail';
        // The melee Strike of a melee weapon that can be thrown (dagger, Light Hammer): not thrown, so a rule that needs `item:thrown` / `item:thrown-melee`
        // (Strong Arm, the Duelist finishers) does not reach it; the thrown Strike of the same weapon passes through `thrownUse`
        if (!isRangedWeapon(weapon) && hasThrown(weapon)) return 'fail';
        return hasThrown(weapon) ? 'unknown' : 'fail';
    }
    if ((m = atom.match(/^item:slug:([a-z0-9-]+)$/))) return yes(foundrySlug(weapon.slug ?? weapon.name) === m[1]);
    // The Foundry base item when the weapon comes from the data; otherwise (custom weapon) only an exact name proves it
    if ((m = atom.match(/^item:base:([a-z0-9-]+)$/))) {
        if (weapon.baseItem) return yes(weapon.baseItem === m[1]);
        if (foundrySlug(weapon.name) === m[1]) return 'pass';
        // An unarmed Strike (the Fist, a granted claw or jaws) has no base item: it is not a staff, a longsword... (Pivot Strike's `item:base:staff` on the Fist)
        return weapon.category?.toLowerCase() === 'unarmed' ? 'fail' : 'unknown';
    }
    if ((m = atom.match(/^item:damage:type:([a-z]+)$/))) {
        if (!weapon.damageType) return 'unknown';
        if (weapon.damageType.toLowerCase() === m[1]) return 'pass';
        // Only a versatile trait of that type lets the Strike deal it (QA giro F, row 8: Envenomed Edge on a mace); a damage type of another kind than the
        // weapon's own (Monk's stances, a rune) is added by the rules that give it, not guessed here
        const letter = { bludgeoning: 'b', piercing: 'p', slashing: 's' }[m[1]];
        // (versatile: one more damage type; modular: B, P or S chosen at will)
        if (letter && weapon.traits.some(t => t.toLowerCase() === `versatile-${letter}` || stripParam(t.toLowerCase()) === 'modular')) return 'unknown';
        return letter && ['bludgeoning', 'piercing', 'slashing'].includes(weapon.damageType.toLowerCase()) ? 'fail' : 'unknown';
    }
    if ((m = atom.match(/^item:usage:hands:(\d)$/))) {
        if (weapon.hands !== 1 && weapon.hands !== 2) return 'unknown';
        return yes(weapon.hands === Number(m[1]));
    }
    if ((m = atom.match(/^item:hands-held:(\d)$/))) {
        if (weapon.handsHeld === undefined) return 'unknown';
        return yes(weapon.handsHeld === Number(m[1]));
    }
    if (atom === 'item:equipped') return weapon.equipped === undefined ? 'unknown' : yes(weapon.equipped);
    if ((m = atom.match(/^item:proficiency:rank:(\d)$/))) {
        if (weapon.proficiencyRank === undefined) return 'unknown';
        return yes(weapon.proficiencyRank === Number(m[1]));
    }
    if (atom === 'item:deity-favored') return weapon.deityFavored === undefined ? 'unknown' : yes(weapon.deityFavored);
    if (atom === 'item:magical') {
        if (weapon.traits.some(t => t.toLowerCase() === 'magical')) return 'pass';
        return weapon.magical === undefined ? 'unknown' : yes(weapon.magical);
    }
    if ((m = atom.match(/^item:type:([a-z-]+)$/))) {
        if (m[1] === 'weapon') return 'pass';
        return NON_WEAPON_TYPES.has(m[1]) ? 'fail' : 'unknown';
    }
    // A bare `item:<slug>` (Mischievous Tail's `item:tail`, Fighting Horn's `item:horn`): the Strike with that slug. Only a match is decided; another Strike stays undecided
    if ((m = atom.match(/^item:([a-z0-9-]+)$/)) && foundrySlug(weapon.slug ?? weapon.name) === m[1]) return 'pass';
    return 'unknown';
}

/** Outcome of a single predicate atom for the weapon: only `item:*` atoms are decided here. */
export function weaponAtomOutcome(atom: string, weapon: PredicateWeapon): WeaponOutcome {
    // The bare `unarmed` option of a Strike (Coating of Slime: «Your unarmed attacks…»): the Strike's category
    if (atom === 'unarmed') return weapon.category ? (weapon.category.toLowerCase() === 'unarmed' ? 'pass' : 'fail') : 'unknown';
    // A negated item atom of the roll conditions («not:item:trait:volley-20»: the label of `{ not: ... }`, lotto R6 also for `nor` / `nand`): the opposite of the weapon's own answer,
    // so a condition the weapon already decided is dropped from the «only if» label like its positive form
    if (atom.startsWith('not:item:')) return negate(itemAtomOutcome(atom.slice(4), weapon));
    return atom.startsWith('item:') ? itemAtomOutcome(atom, weapon) : 'unknown';
}

function negate(r: WeaponOutcome): WeaponOutcome { return r === 'pass' ? 'fail' : r === 'fail' ? 'pass' : 'unknown'; }

/** Three-valued evaluation of a Foundry predicate (array = and; or/and/not/nor) with the weapon's `item:*` facts. */
export function evaluateWeaponPredicate(predicate: unknown, weapon: PredicateWeapon): WeaponOutcome {
    const all = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'pass';
        for (const p of list) {
            const r = evaluateWeaponPredicate(p, weapon);
            if (r === 'fail') return 'fail';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    const any = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'fail';
        for (const p of list) {
            const r = evaluateWeaponPredicate(p, weapon);
            if (r === 'pass') return 'pass';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

    if (predicate === undefined || predicate === null) return 'pass';
    if (Array.isArray(predicate)) return all(predicate);
    if (typeof predicate === 'string') return weaponAtomOutcome(predicate, weapon);
    if (typeof predicate !== 'object') return 'unknown';
    const p = predicate as Record<string, unknown>;
    if ('or' in p) return any(asList(p.or));
    if ('and' in p) return all(asList(p.and));
    if ('not' in p) return negate(Array.isArray(p.not) ? any(p.not) : evaluateWeaponPredicate(p.not, weapon));
    if ('nor' in p) return negate(any(asList(p.nor)));
    return 'unknown';
}

/** Every literal atom of a predicate (strings anywhere inside lists, or / and / not / nor) */
function predicateAtoms(predicate: unknown, out: Set<string> = new Set()): Set<string> {
    if (typeof predicate === 'string') out.add(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => predicateAtoms(p, out));
    else if (predicate && typeof predicate === 'object') Object.values(predicate).forEach(v => predicateAtoms(v, out));
    return out;
}

/**
 * The atoms a predicate still waits for with this weapon: of an `or`, none when an alternative the weapon settles holds by itself (`item:melee` for a melee
 * weapon: the thrown alternative, with its first-range-increment atom, is not the Strike it makes), else those of the alternatives the weapon does not rule out.
 * Everything else (lists, `and`, `not`, `nor`) needs all its atoms.
 */
function neededAtoms(predicate: unknown, weapon: PredicateWeapon, out: Set<string> = new Set()): Set<string> {
    const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    if (typeof predicate === 'string') out.add(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => neededAtoms(p, weapon, out));
    else if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if ('or' in p) {
            const options = asList(p.or);
            if (!options.some(o => evaluateWeaponPredicate(o, weapon) === 'pass')) options.filter(o => evaluateWeaponPredicate(o, weapon) !== 'fail').forEach(o => neededAtoms(o, weapon, out));
        } else Object.values(p).forEach(v => neededAtoms(v, weapon, out));
    }
    return out;
}

/**
 * Applies the weapon to an optional modifier carrying its rule predicate: null when the rule cannot apply to this weapon
 * (the modifier is not offered); otherwise the "only if" atoms the weapon already satisfies (or rules out inside an
 * `or`) are dropped from `conditions`: what is left is what the player still has to confirm.
 */
export function filterConditionsForWeapon<T extends { conditions: string[]; weaponPredicate?: unknown }>(mod: T, weapon: PredicateWeapon): T | null {
    const { weaponPredicate, ...rest } = mod;
    if (weaponPredicate === undefined) return rest as unknown as T;
    if (evaluateWeaponPredicate(weaponPredicate, weapon) === 'fail') return null;
    // A condition that is an atom of the predicate but of an alternative the weapon does not take is no condition of this Strike (the flattened `or` of the
    // finishers: melee OR Flying Blade + thrown + first increment); one that is not in the predicate (a prefixed `not:` atom, a choice) is never dropped
    const all = predicateAtoms(weaponPredicate);
    const needed = neededAtoms(weaponPredicate, weapon);
    const conditions = mod.conditions.filter(c => weaponAtomOutcome(c, weapon) === 'unknown' && (!all.has(c) || needed.has(c)));
    return { ...rest, conditions } as unknown as T;
}
