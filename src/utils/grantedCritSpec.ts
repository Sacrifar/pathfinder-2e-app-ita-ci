/**
 * Critical specialization granted by a `CriticalSpecialization` rule element of a feat, heritage, background, ancestry or item
 * (Weapon Familiarity of the ancestries: «at 5th level you get the critical specialization effect of these weapons»; Archer Dedication:
 * bows and crossbows you are expert with; Garuda's Squall: bows...). The Foundry rule carries a predicate on the weapon
 * (`item:base:*`, `item:trait:*`, `item:group:*`), on the level (`gte self:level`) and on the proficiency (`gte item:proficiency:rank`):
 * the sheet reads it against THE weapon of the Strike, so the effect shows (and is marked as enabled) with no manual tick.
 *
 * Also read here (lotto D3):
 *  - the weapon the player CHOSE (`item:base:{item|flags.system.rulesSelections.weapon}`: Samsaran Weapon Memory, Surki Weapon Familiarity, Student of Archery;
 *    `item:id:{...weapon}`: Signature Weapon, whose pick is the `instanceId` of an inventory object (`designatedItems.ts`); `{actor|flags.system.godlingWeapon}`: Gird Champion), resolved on the
 *    feat entry's own selections; an unmade choice stays 'unknown';
 *  - the Strike the rule's OWN source gives (`item:id:{item|id}`: Iruxi Armaments, Bestial Manifestation) or the item the rule belongs to (Sun Sling);
 *  - the tag the source gives its Strike (`item:tag:lizardfolk-claws`, `anadi-fangs`, `hungerseed-horns`);
 *  - the sheet's own facts (`feat:*`, `feature:*`, a toggled roll option) through `evaluateSheetPredicate`.
 *
 * Open world: a predicate the sheet cannot decide (an improvised weapon's tag, the Bespell Strikes tag) is NOT granted here: the manual tick of the weapon stays for
 * those cases. Since lot D8 the sword Tengu practises each day (a daily pick, an inventory object) and the weapons Aristocratic Arms makes you select (two designated
 * inventory objects, aristocraticArms.ts) are read, by instanceId (designatedItems.ts).
 */
import type { Character } from '../types/character';
import { evaluateSheetPredicate, factsForRule, getActiveRules, getReachedClassFeatures, resolveSelectionRef, buildSheetFacts, type ActiveRule, type SheetFacts } from './activeRules';
import { weaponAtomOutcome, type PredicateWeapon, type WeaponOutcome } from './weaponPredicateFilter';
import { ARISTOCRATIC_ARMS_SLUG, aristocraticArmsGrants } from './aristocraticArms';
import { getEffectiveFeats } from './featSlotUsage';
import { classViewOf } from './classFeatureOf';
import { isWeaponImplement } from './thaumaturgeImplement';
import { clericFavoredWeaponRank } from './weaponFamiliarity';

/** Level, proficiency and (for the rules the character carries) the rule and the sheet facts the conditions read. */
interface CritSpecContext {
    level: number;
    /** The active rule being evaluated: its source, its choice selections and its own feat entry's picks */
    rule?: ActiveRule;
    /** The sheet facts, built on demand (only when a condition is not about the weapon) */
    facts?: () => SheetFacts;
    /** The character: the daily pick of a feat (Tengu's sword) is read from its feat entry */
    character?: Character;
}

const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

/** Tags a source gives its Strike with an `other-tags` ItemAlteration (the audit lists the rest as manual) */
const READABLE_TAGS = new Set(['lizardfolk-claws', 'anadi-fangs', 'hungerseed-horns']);
/** A reference to a choice of the rule's source: `{item|flags.system.rulesSelections.weapon}` or the actor flag of an `actorFlag` ChoiceSet */
const CHOICE_REF = /\{(item|actor)\|flags\.(?:pf2e|system)\.(?:rulesSelections\.)?([\w.-]+)\}/;
/** The item itself: `{item|id}` / `{item|_id}` */
const OWN_ITEM_REF = /\{item\|_?id\}/;
/** Actor flags that are NOT a choice of the character: none now. The sword practised during daily preparations (Tengu Weapon Familiarity) is a daily pick of the feat
 * (featDailyPicks.ts), an inventory object designated by its instanceId */
const UNDECIDABLE_ACTOR_FLAGS = new Set<string>();
/** The actor flags that are a DAILY pick of the rule's own feat entry (`choiceMap[flag]` = instanceId of the designated object) */
const DAILY_DESIGNATED_FLAGS = new Set(['tenguFamiliarSword']);

function compare(pair: unknown, weapon: PredicateWeapon, ctx: CritSpecContext): WeaponOutcome {
    if (!Array.isArray(pair) || pair.length !== 2) return 'unknown';
    const [left, right] = pair as [unknown, unknown];
    if (typeof right !== 'number') return 'unknown';
    if (left === 'self:level') return ctx.level >= right ? 'pass' : 'fail';
    if (left === 'item:proficiency:rank') {
        if (weapon.proficiencyRank === undefined) return 'unknown';
        return weapon.proficiencyRank >= right ? 'pass' : 'fail';
    }
    return 'unknown';
}

const negate = (r: WeaponOutcome): WeaponOutcome => (r === 'pass' ? 'fail' : r === 'fail' ? 'pass' : 'unknown');

/** The weapon is the Strike of the rule's own source (a granted Strike: `granted-<source slug>-<key>`) or the item the rule belongs to */
function isOwnItem(weapon: PredicateWeapon, rule: ActiveRule): WeaponOutcome {
    if (!weapon.id) return 'unknown';
    if (rule.source.kind === 'item') return weapon.id === rule.source.id ? 'pass' : 'fail';
    return weapon.id.startsWith(`granted-${rule.source.slug}-`) ? 'pass' : 'fail';
}

/** One atom of the predicate against the weapon, the rule's choices and the sheet. */
function atomOutcome(atom: string, weapon: PredicateWeapon, ctx: CritSpecContext): WeaponOutcome {
    if (atom.startsWith('item:')) {
        if (OWN_ITEM_REF.test(atom)) return ctx.rule && /^item:id:/.test(atom) ? isOwnItem(weapon, ctx.rule) : 'unknown';
        const ref = CHOICE_REF.exec(atom);
        if (ref) {
            if (!ctx.rule || UNDECIDABLE_ACTOR_FLAGS.has(ref[2])) return 'unknown';
            // The sword of the day (Tengu): the daily pick of the feat entry; no pick, or an object that is gone, matches no weapon
            if (DAILY_DESIGNATED_FLAGS.has(ref[2])) {
                const pick = ctx.character ? getEffectiveFeats(ctx.character).find(f => f.featId === ctx.rule!.source.id)?.choiceMap?.[ref[2]] : undefined;
                if (!pick || !weapon.instanceId) return 'fail';
                return weapon.instanceId === pick ? 'pass' : 'fail';
            }
            // The pick of the choice (an object pick or an unmade choice is not a weapon)
            const picked = resolveSelectionRef(`{item|flags.system.rulesSelections.${ref[2]}}`, ctx.rule.selections);
            if (typeof picked !== 'string' || picked === '') return 'unknown';
            const resolved = atom.replace(CHOICE_REF, picked);
            // Designated weapon (Signature Weapon): the pick is the instanceId of ONE inventory object (designatedItems.ts); a pick whose object is gone
            // (or a legacy slug not yet migrated) matches no Strike
            if (resolved.startsWith('item:id:')) return weapon.instanceId ? (weapon.instanceId === picked ? 'pass' : 'fail') : 'unknown';
            return weaponAtomOutcome(resolved, weapon);
        }
        const tag = /^item:tag:([a-z0-9-]+)$/.exec(atom);
        if (tag) {
            if (weapon.tags?.includes(tag[1])) return 'pass';
            // A Strike a rule gives knows all its tags; any other weapon's tags are not known here
            return weapon.id?.startsWith('granted-') ? 'fail' : 'unknown';
        }
        return weaponAtomOutcome(atom, weapon);
    }
    // Aristocratic Arms: Foundry's predicate covers the whole list of the house, but the feat only gives the effect to the weapons the player SELECTED: those are two
    // designated inventory objects (aristocraticArms.ts, checked before this predicate is read), so a house atom decides nothing by itself
    if (atom.startsWith('chelaxian-noble-house:')) return 'unknown';
    // Not about the weapon: the sheet's facts (feat:, feature:, a toggled roll option)
    if (!ctx.facts) return 'unknown';
    const facts = ctx.rule ? factsForRule(ctx.facts(), ctx.rule) : ctx.facts();
    const r = evaluateSheetPredicate(atom, facts);
    return r === 'pass' ? 'pass' : r === 'fail' ? 'fail' : 'unknown';
}

/** Three-valued evaluation of the predicate of a crit-spec rule for a weapon (array = and; or / and / not / nor / gte). */
export function evaluateCritSpecPredicate(predicate: unknown, weapon: PredicateWeapon, ctx: CritSpecContext): WeaponOutcome {
    const all = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'pass';
        for (const p of list) {
            const r = evaluateCritSpecPredicate(p, weapon, ctx);
            if (r === 'fail') return 'fail';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    const any = (list: unknown[]): WeaponOutcome => {
        let out: WeaponOutcome = 'fail';
        for (const p of list) {
            const r = evaluateCritSpecPredicate(p, weapon, ctx);
            if (r === 'pass') return 'pass';
            if (r === 'unknown') out = 'unknown';
        }
        return out;
    };
    if (predicate === undefined || predicate === null) return 'pass';
    if (Array.isArray(predicate)) return all(predicate);
    if (typeof predicate === 'string') return atomOutcome(predicate, weapon, ctx);
    if (typeof predicate !== 'object') return 'unknown';
    const p = predicate as Record<string, unknown>;
    if ('gte' in p) return compare(p.gte, weapon, ctx);
    if ('or' in p) return any(asList(p.or));
    if ('and' in p) return all(asList(p.and));
    if ('not' in p) return negate(Array.isArray(p.not) ? any(p.not) : evaluateCritSpecPredicate(p.not, weapon, ctx));
    if ('nor' in p) return negate(any(asList(p.nor)));
    return 'unknown';
}

/** The plain effect of the weapon's group (the `alternate` variants and the ones with extra dice, Lavasoul, are other rules). */
function isPlainCritSpecRule(rule: { alternate?: unknown; damageDice?: unknown }): boolean {
    return !rule.alternate && !rule.damageDice;
}

/** An atom about the sheet that `evaluateSheetPredicate` reads from facts the sheet has (a feat, a class feature, a roll option of an item or of the feat's own pick) */
const SHEET_ATOM = /^(?:feat|feature|iruxi-armaments):[a-z0-9-]+$|^screaming-pinion-transcendent-shot$/;

/**
 * Atoms of a crit-spec predicate the sheet can decide: from the weapon and the level alone (`item:*` without a choice, `gte` on level or rank), from the
 * choice the rule's source stores (a weapon the player picked), from the Strike its source gives (`item:id:{item|id}`, a known tag) and from the sheet's
 * facts. Used by the rule-coverage audit: a rule with another atom (an improvised weapon, the Bespell Strikes tag)
 * keeps the manual tick.
 */
export function isCritSpecPredicateDecidable(predicate: unknown): boolean {
    if (predicate === undefined || predicate === null) return true;
    if (typeof predicate === 'string') {
        if (OWN_ITEM_REF.test(predicate)) return /^item:id:/.test(predicate);
        const ref = CHOICE_REF.exec(predicate);
        if (ref) return !UNDECIDABLE_ACTOR_FLAGS.has(ref[2]) && /^item:(?:base|id):/.test(predicate);
        const tag = /^item:tag:([a-z0-9-]+)$/.exec(predicate);
        if (tag) return READABLE_TAGS.has(tag[1]);
        if (predicate.startsWith('item:')) return /^item:(?:group|trait|base|category|melee|ranged|slug|usage:hands|type):?[a-z0-9-]*$/.test(predicate);
        return SHEET_ATOM.test(predicate);
    }
    if (Array.isArray(predicate)) return predicate.every(isCritSpecPredicateDecidable);
    if (typeof predicate !== 'object') return false;
    const p = predicate as Record<string, unknown>;
    if ('gte' in p) return Array.isArray(p.gte) && (p.gte[0] === 'self:level' || p.gte[0] === 'item:proficiency:rank') && typeof p.gte[1] === 'number';
    for (const k of ['or', 'and', 'not', 'nor']) if (k in p) return asList(p[k]).every(isCritSpecPredicateDecidable);
    return false;
}

/**
 * The weapon group whose critical specialization effect an `alternate` rule puts in place of the weapon's own (Spike Launcher: «uses the critical
 * specialization of the bow weapon group, rather than the firearm one», text `PF2E.Item.Weapon.CriticalSpecialization.bow`). Other alternates (Drake Rifle,
 * Lavasoul: persistent damage on a critical hit) are not a group effect: the extra damage is the weapon's own critical rule (weaponOwnRules.ts).
 */
function alternateGroupOf(rule: { alternate?: unknown; text?: unknown }): string | undefined {
    if (!rule.alternate || typeof rule.text !== 'string') return undefined;
    return /^PF2E\.Item\.Weapon\.CriticalSpecialization\.([a-z]+)$/.exec(rule.text)?.[1];
}

/** The rule is applied by the sheet by itself (no manual tick needed): a plain crit-spec rule whose predicate the sheet decides, or an alternate group of the same kind. */
export function isReadableCritSpecRule(rule: { alternate?: unknown; damageDice?: unknown; predicate?: unknown; text?: unknown }): boolean {
    return (isPlainCritSpecRule(rule) || !!alternateGroupOf(rule)) && isCritSpecPredicateDecidable(rule.predicate);
}

/**
 * The rule's own damage is its critical specialization (Drake Rifle: persistent damage of its type on a critical hit; Lavasoul: 1d6 persistent fire):
 * the `alternate` rule only says the weapon does NOT take its group's effect, and the persistent damage is the weapon's critical rule
 * (weaponOwnRules.ts, offered on the Strike's damage roll): there is no group effect to grant or to tick.
 */
export function isOwnDamageCritSpecRule(rule: { alternate?: unknown; damageDice?: unknown; text?: unknown; predicate?: unknown }): boolean {
    if (!rule.alternate || alternateGroupOf(rule)) return false;
    const own = (p: unknown): boolean => typeof p === 'string' ? /^item:id:\{item\|_?id\}$/.test(p) : Array.isArray(p) && p.length === 1 && own(p[0]);
    return own(rule.predicate) && (!!rule.damageDice || typeof rule.text === 'string');
}

/** The group whose effect the weapon takes in place of its own (Spike Launcher: bow), when a rule of the character says so for this weapon */
export function getAlternateCritSpecGroup(character: Character, weapon: PredicateWeapon): string | undefined {
    let facts: SheetFacts | undefined;
    for (const ar of getActiveRules(character, ['CriticalSpecialization'])) {
        const group = alternateGroupOf(ar.rule as { alternate?: unknown; text?: unknown });
        if (!group) continue;
        const ctx: CritSpecContext = { level: character.level, rule: ar, facts: () => (facts ??= buildSheetFacts(character)) };
        if (evaluateCritSpecPredicate((ar.rule as { predicate?: unknown }).predicate, weapon, ctx) === 'pass') return group;
    }
    return undefined;
}

/**
 * True when a rule of the character grants the critical specialization effect for this weapon. A rule of an item belongs to that item (Sun Sling: its own
 * `item:id`): it grants only to that weapon. `weapon.proficiencyRank` comes from `buildPredicateWeapon`.
 */
export function hasGrantedCriticalSpecialization(character: Character, weapon: PredicateWeapon): boolean {
    if ((weapon.group === 'firearm' || weapon.group === 'crossbow')
        && getReachedClassFeatures(character).some(f => f.slug === 'gunslinger-weapon-mastery')) return true;
    const thaumaturge = classViewOf(character, 'Thaumaturge');
    if (thaumaturge && isWeaponImplement(thaumaturge, weapon.instanceId)
        && getReachedClassFeatures(thaumaturge).some(f => f.slug === 'weapon-expertise')) return true;
    // Lesser Creed, Third Doctrine (Warpriest), Fourth Doctrine (Cloistered Cleric):
    // the same step that raises the favored weapon to expert grants its critical effect.
    const cleric = classViewOf(character, 'Cleric');
    if (cleric && clericFavoredWeaponRank(cleric, { ...weapon, category: weapon.category ?? '' }) >= 2) return true;
    let facts: SheetFacts | undefined;
    return getActiveRules(character, ['CriticalSpecialization']).some(ar => {
        const { rule } = ar;
        // Aristocratic Arms: the effect holds for the weapons the player SELECTED (two designated inventory objects) when at least expert in them; the Foundry
        // predicates (one rule per house) cover the whole list of the house and are not used (aristocraticArms.ts)
        if (ar.source.slug === ARISTOCRATIC_ARMS_SLUG) return aristocraticArmsGrants(character, weapon);
        // Only the plain effect of the group; a predicate with an undecidable alternative (an improvised weapon, the Bespell Strikes tag) still grants through the
        // alternatives that DO pass: the three-valued evaluation grants on `pass` alone, so an undecided atom never grants (the manual tick stays for it)
        if (!isPlainCritSpecRule(rule as { alternate?: unknown; damageDice?: unknown })) return false;
        const ctx: CritSpecContext = { level: character.level, rule: ar, character, facts: () => (facts ??= buildSheetFacts(character)) };
        return evaluateCritSpecPredicate((rule as { predicate?: unknown }).predicate, weapon, ctx) === 'pass';
    });
}
