/**
 * Range increment of a weapon on the sheet. The app has no map: it only reports the increment, the maximum range
 * (6 increments) and which range penalties the character may ignore, as reminders for the player.
 * Order of the base value: loaded `range`, fallback table, `thrown-N` trait.
 */

import type { Character } from '../types/character';
import type { WeaponRunes } from '../types';
import { hasAvengerRacket } from './rogueAvenger';
import { hasClassFeatureOf } from './classFeatureOf';
import { WEAPON_RANGE_FALLBACK } from '../data/weaponRangeFallback';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getBombRangeIncrement } from './alchemistBombs';
import {
    aquaticPosition, isAquaticCombatOn, BOMB_LAUNCHER_ID, BOMB_LAUNCHER_TOGGLE, CROSSBOW_CRACK_SHOT_TOGGLE, FAVORABLE_WINDS_ID, FAVORABLE_WINDS_SLUG, FAVORABLE_WINDS_TOGGLE,
    FEATHERLIGHT_FLETCHING_ID, FEATHERLIGHT_FLETCHING_PREFIX,
} from './rangeToggles';
import { getEffectiveToggles } from './situationalToggles';
import { getWeaponProficiencyRankForWeapon, matchesWeaponPredicate, type WeaponLike } from './weaponFamiliarity';
import { getBackgroundWeaponPick } from './backgroundPickedSkills';
import type { OptionalRollModifier } from './situationalEffects';
import { hasSharedHuntersEdge } from './sharedHuntersEdge';
import { twirlingThrowNotes } from './strikeOutcomeNotes';

import { crackShotApplies } from './crossbowCrackShot';

export interface RangeWeapon {
    instanceId?: string;
    id?: string;
    name: string;
    range?: number | null;
    /** `range` is a maximum range with no increments (a granted Strike with `range: { max }`): LoadedWeapon.rangeIsMax */
    rangeIsMax?: boolean;
    traits?: string[];
    /** Weapon group: `bomb` for the alchemical bombs (they are thrown weapons without the thrown trait) */
    group?: string;
    /** Weapon category (`unarmed` ...): Favorable Winds does not apply to an unarmed attack */
    category?: string;
}

export interface WeaponRangeInfo {
    /** Base range increment in feet, null when unknown (or a melee weapon without thrown) */
    base: number | null;
    /** Increment after Far Shot / Impossible rune */
    increment: number | null;
    /** Maximum range: 6 increments */
    max: number | null;
    source: 'data' | 'fallback' | 'thrown' | 'none';
    farShot: boolean;
    impossible: boolean;
}

export const MAX_RANGE_INCREMENTS = 6;

const slugOf = (name: string): string =>
    name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Effective feats: active (Free Archetype) and taken at a level <= the character's (builder invariant: a future-level entry stays but gives nothing)
const has = characterHasEffectiveFeatId;

// Foundry `_id` and slug: feats can be stored either way
export const hasFarShotFeat = (c: Character): boolean => has(c, 'far-shot', 'r6dvGxru3FWNLVE2');
export const hasStrongArmFeat = (c: Character): boolean => has(c, 'strong-arm', 'OiY0L3WvjwlQQ4iG');
export const hasFarThrowFeat = (c: Character): boolean => has(c, 'far-throw', 'VYilg64xX9XpHeJr');
export const hasLegendaryShotFeat = (c: Character): boolean => has(c, 'legendary-shot', 'B3Fz46wzUIzrxWsA');
export const hasLegionsAimFeat = (c: Character): boolean => has(c, 'legion\'s-aim', '2FqgPiW7B0w9jzXd'); // the loader's slug keeps the apostrophe
export const hasFavorableWindsFeat = (c: Character): boolean => has(c, FAVORABLE_WINDS_SLUG, FAVORABLE_WINDS_ID);
/** The Featherlight Fletching is in the inventory (the toggle `featherlight-fletching:<weapon>` says which weapon it is on) */
export const hasFeatherlightFletching = (c: Character): boolean => (c.equipment ?? []).some(e => e.id === FEATHERLIGHT_FLETCHING_ID);
export const hasMonsterHunterFeat = (c: Character): boolean => has(c, 'monster-hunter', 'YTTJqRKH8QZl6al2');
export const hasLegendaryMonsterHunterFeat = (c: Character): boolean => has(c, 'legendary-monster-hunter', 'Veyt4x2Kb5YcPGTv');

/** Base increment without character modifiers. */
export function getBaseRangeIncrement(weapon: RangeWeapon): { value: number | null; source: WeaponRangeInfo['source'] } {
    if (weapon.range && weapon.range > 0) return { value: weapon.range, source: 'data' };
    const fallback = WEAPON_RANGE_FALLBACK[slugOf(weapon.name)];
    if (fallback) return { value: fallback, source: 'fallback' };
    const thrown = (weapon.traits || []).map(t => /^thrown-(\d+)$/.exec(t)).find(Boolean);
    if (thrown) return { value: Number(thrown[1]), source: 'thrown' };
    return { value: null, source: 'none' };
}

/** True for ranged or thrown weapons (the ones that have, or should have, a range increment). */
export function hasRangeIncrement(weapon: RangeWeapon): boolean {
    if (weapon.rangeIsMax) return false; // a maximum range has no increments: no range choice, no penalty per increment
    return (weapon.range ?? 0) > 0 || (weapon.traits || []).some(t => t === 'thrown' || /^thrown-\d+$/.test(t))
        || slugOf(weapon.name) in WEAPON_RANGE_FALLBACK;
}

export function getWeaponRange(character: Character, weapon: RangeWeapon, runes?: WeaponRunes): WeaponRangeInfo {
    // A maximum range with no increments (granted Strike `range: { max }`): only the maximum; Far Shot, Strong Arm and the Impossible rune work on increments
    if (weapon.rangeIsMax && (weapon.range ?? 0) > 0) return { base: null, increment: null, max: weapon.range ?? null, source: 'data', farShot: false, impossible: false };
    const { value, source } = getBaseRangeIncrement(weapon);
    const farShot = hasFarShotFeat(character);
    const impossible = !!runes?.propertyRunes?.includes('impossible');
    if (value === null) return { base: null, increment: null, max: null, source, farShot, impossible };
    // Order as Foundry's AdjustStrike (every one has priority 110, so the order is the rules'): «upgrade» (Far Lobber 30 / Uncanny Bombs 60 on the bombs: never
    // below the weapon's own), then «add» (Strong Arm +10 on a thrown weapon), then «multiply» (Far Shot, Impossible: ×2)
    // Bomb Launcher (item, spunta «bomb-launcher»): the bombs fired with it have an increment of 60 ft. Crossbow Crack Shot (spunta «crossbow-crack-shot»:
    // the first reload of the round, declared by the player): +10 ft on a crossbow
    const toggles = getEffectiveToggles(character);
    const launcher = isFiredFromLauncher(character, weapon) ? 60 : 0;
    const upgraded = isBomb(weapon) ? Math.max(value, getBombRangeIncrement(character), launcher) : value;
    const crackShot = String(weapon.group ?? '').toLowerCase() === 'crossbow' && has(character, 'crossbow-crack-shot', 's6h0xkdKf3gecLk6')
        && toggles.has(CROSSBOW_CRACK_SHOT_TOGGLE) && crackShotApplies(character, weapon.instanceId ?? weapon.id) ? 10 : 0;
    // Strong Arm: «when you Strike with a thrown weapon»: a bomb fired from the Bomb Launcher is not thrown (60 ft, not 70)
    const beforeWinds = upgraded + (isThrownNow(character, weapon) && hasStrongArmFeat(character) ? 10 : 0) + crackShot;
    // Favorable Winds (spunta, a Strike): «if your weapon has a range increment of 10 feet or less, +10 feet», not for an unarmed attack (the check is on the increment
    // the weapon has when the rule applies, after the other additions and before the multiplications: AdjustStrike `lte item:range-increment 10`)
    // (the weapon has a range increment here: `value` is not null, fallback and thrown-N included)
    const winds = toggles.has(FAVORABLE_WINDS_TOGGLE) && hasFavorableWindsFeat(character)
        && String(weapon.category ?? '').toLowerCase() !== 'unarmed' && beforeWinds <= 10 ? 10 : 0;
    const base = beforeWinds + winds;
    // The ×2 and ×0.5 of the effects the player switches on: Featherlight Fletching (one chosen weapon) doubles, Aquatic Combat halves
    // (not with the underwater rune), all with Far Shot and the Impossible rune
    // Featherlight Fletching lasts 1 minute after it is activated, even once the consumable is gone: the toggle is the activated state, not the item in the inventory
    const doubled = toggles.has(FEATHERLIGHT_FLETCHING_PREFIX + slugOf(weapon.name));
    const increment = base * (farShot ? 2 : 1) * (impossible ? 2 : 1) * (doubled ? 2 : 1) * aquaticRangeFactor(character, runes);
    return { base, increment, max: increment * MAX_RANGE_INCREMENTS, source, farShot, impossible };
}

/** Water changes range increments, never fixed ranges. */
export function aquaticRangeFactor(character: Character, runes?: WeaponRunes): number {
    const position = aquaticPosition(character);
    return position && position !== 'through-water' && !runes?.propertyRunes?.includes('underwater') ? 0.5 : 1;
}

export interface RangePenaltyReminder {
    id: 'legendary-shot' | 'hunt-prey' | 'masterful-hunter' | 'far-throw';
    /** The range penalty is ignored up to and including this increment (2 = penalty of the 2nd increment) */
    upToIncrement: number;
}

/**
 * Range penalties the character may ignore against the hunted prey. Reminders only: the target is chosen by the
 * player. Hunt Prey ignores the 2nd increment's penalty; Masterful Hunter (level 17, master weapon) the 2nd and 3rd;
 * Legendary Shot (master weapon) up to the 5th.
 */
/**
 * Hunt Prey is on (Ranger class feature, or the Rogue Avenger racket's action, with the sheet's «Hunt Prey» switch): «ignore the penalty for … ranged attacks
 * within your second range increment against the prey» (Player Core, Hunt Prey). It holds for every ranged attack, a weapon's or a battle form's Strike.
 */
export function isHuntingPrey(character: Character): boolean {
    return ((hasClassFeatureOf(character, 'Ranger') || hasAvengerRacket(character)) && getEffectiveToggles(character).has('self:effect:hunt-prey')) || hasSharedHuntersEdge(character);
}

export function getRangePenaltyReminders(character: Character, weapon: WeaponLike): RangePenaltyReminder[] {
    const out: RangePenaltyReminder[] = [];
    // Hunt Prey: Ranger class feature, or the Rogue Avenger racket's action (with Dual Class either may be the second class)
    const ranger = hasClassFeatureOf(character, 'Ranger');
    const isRanger = ranger || hasAvengerRacket(character);
    const huntingPrey = getEffectiveToggles(character).has('self:effect:hunt-prey');
    const master = getWeaponProficiencyRankForWeapon(character, weapon) >= 6;
    if (isRanger && huntingPrey) {
        out.push({ id: 'hunt-prey', upToIncrement: 2 });
        // Masterful Hunter is the Ranger's (the Avenger has no such feature)
        if (character.level >= 17 && master && ranger) out.push({ id: 'masterful-hunter', upToIncrement: 3 });
    }
    // Far Throw (Rogue): thrown weapons take -1 (not -2) per extra range increment; a penalty note, nothing is ignored
    if (hasFarThrowFeat(character) && isThrownNow(character, weapon)) out.push({ id: 'far-throw', upToIncrement: 0 });
    if (hasLegendaryShotFeat(character) && master) out.push({ id: 'legendary-shot', upToIncrement: 5 });
    return out;
}

/** Highest increment whose penalty is ignored (0 when none). */
export function maxIgnoredIncrement(reminders: RangePenaltyReminder[]): number {
    return reminders.reduce((m, r) => Math.max(m, r.upToIncrement), 0);
}

// ---------------------------------------------------------------------------
// The range increment chosen on the attack roll
// ---------------------------------------------------------------------------

/**
 * How the penalty of a range increment is worked out (Player Core, Range: -2 for each increment beyond the first, impossible beyond the sixth).
 * `step` is the penalty per extra increment (2; Far Throw 1), `plus` is added to the penalty of an increment that has one (Triangulate, Distant Archer:
 * -4 becomes -3), `ignoreUpTo` is the last increment whose penalty is ignored (Foundry `ignore-range-penalty:N`; 99 = all): it does NOT move the scale,
 * so with «ignore up to the 2nd» the 3rd still costs -4.
 */
export interface RangePenaltyRules { step: number; plus: number; ignoreUpTo: number }
export const DEFAULT_RANGE_RULES: RangePenaltyRules = { step: 2, plus: 0, ignoreUpTo: 0 };
const IGNORE_ALL = 99;
/** The roll option of the Jistkan War Crossbow's Bolt of War (a switch of the item, not a feat) */
const BOLT_OF_WAR_TOGGLE = 'bolt-of-war';

/** The penalty of the n-th range increment (0 at the first, never above 0), or null when the attack is impossible (not 1..6) */
export function rangePenaltyFor(increment: number, rules: RangePenaltyRules): number | null {
    if (!Number.isInteger(increment) || increment < 1 || increment > MAX_RANGE_INCREMENTS) return null;
    if (increment === 1 || increment <= rules.ignoreUpTo) return 0;
    return Math.min(0, -rules.step * (increment - 1) + rules.plus);
}

/** Rules of a ticked modifier (Triangulate) joined with the always-on ones: the highest of each, never the sum */
export function combineRangeRules(base: RangePenaltyRules, ticked: ReadonlyArray<{ ignoreUpTo?: number; plus?: number; step?: number }>): RangePenaltyRules {
    return ticked.reduce<RangePenaltyRules>((r, t) => ({
        step: Math.min(r.step, t.step ?? r.step), plus: Math.max(r.plus, t.plus ?? 0), ignoreUpTo: Math.max(r.ignoreUpTo, t.ignoreUpTo ?? 0),
    }), base);
}

const isBomb = (weapon: { group?: string }): boolean => String(weapon.group ?? '').toLowerCase() === 'bomb';
/** A thrown weapon: the thrown trait, or a bomb (Player Core 2, equipment chapter: bombs are martial thrown weapons, yet they carry no thrown trait) */
const isThrown = (weapon: { traits?: string[]; group?: string }): boolean => (weapon.traits || []).some(t => t === 'thrown' || /^thrown-\d+$/.test(t)) || isBomb(weapon);
/** A bomb loaded in the Bomb Launcher (its toggle on, the item in the inventory): it is fired, not thrown */
const isFiredFromLauncher = (character: Character, weapon: { group?: string }): boolean =>
    isBomb(weapon) && getEffectiveToggles(character).has(BOMB_LAUNCHER_TOGGLE) && (character.equipment ?? []).some(e => e.id === BOMB_LAUNCHER_ID);
/** Thrown now: a thrown weapon, except the bomb the launcher fires (no Strong Arm, Far Throw or Twirling Throw for it) */
const isThrownNow = (character: Character, weapon: { traits?: string[]; group?: string }): boolean => isThrown(weapon) && !isFiredFromLauncher(character, weapon);

/**
 * The range penalty rules the character always has for this weapon: Far Throw (thrown: -1 per increment), Distant Archer (bow group: one less),
 * Unerring Shot and Shootist's Edge (master weapon: ignore all / the 2nd and 3rd), and the hunted-prey ones that the sheet's «Hunt Prey» switch declares
 * (Hunt Prey 2nd, Masterful Hunter 3rd, Legendary Shot up to the 5th). What depends on a condition at the table (Triangulate) is a tick on the roll.
 */
export function getRangePenaltyRules(character: Character, weapon: WeaponLike): RangePenaltyRules {
    const master = getWeaponProficiencyRankForWeapon(character, weapon) >= 6;
    const huntingPrey = getEffectiveToggles(character).has('self:effect:hunt-prey');
    let ignoreUpTo = maxIgnoredIncrement(getRangePenaltyReminders(character, weapon).filter(r => r.id !== 'legendary-shot' || huntingPrey));
    if (characterHasEffectiveFeatId(character, 'unerring-shot', 'JSkaMCO6pzKYZrZe') && master) ignoreUpTo = IGNORE_ALL;
    if (hasClassFeatureOf(character, 'Gunslinger') && character.level >= 17 && master) ignoreUpTo = Math.max(ignoreUpTo, 3);
    // Legion's Aim (Golden Legionnaire): ranged attacks with alchemical bombs ignore the penalty within the second range increment
    if (isBomb(weapon) && hasLegionsAimFeat(character)) ignoreUpTo = Math.max(ignoreUpTo, 2);
    // Jistkan War Crossbow, Bolt of War: «Make a Strike ..., ignoring the penalty for making a Strike within your second or third range increment» (the item's switch is on)
    if (slugOf(weapon.name) === 'jistkan-war-crossbow' && getEffectiveToggles(character).has(BOLT_OF_WAR_TOGGLE)) ignoreUpTo = Math.max(ignoreUpTo, 3);
    // Student of Archery: «With this weapon, you ignore the penalty for making ranged attacks within your second range increment»
    const studied = getBackgroundWeaponPick(character);
    if (studied && matchesWeaponPredicate(`item:base:${studied}`, weapon)) ignoreUpTo = Math.max(ignoreUpTo, 2);
    // Preda condivisa da un Ranger (Shared Prey / Warden's Boon / Triple Threat): i benefici di Hunt Prey, tra cui la gittata, mentre l'effetto e' attivo
    if (hasSharedHuntersEdge(character)) ignoreUpTo = Math.max(ignoreUpTo, 2);
    return {
        step: hasFarThrowFeat(character) && isThrownNow(character, weapon) ? 1 : 2,
        plus: characterHasEffectiveFeatId(character, 'distant-archer', 'UlbviuA09S5bldJE') && String(weapon.group ?? '').toLowerCase() === 'bow' ? 1 : 0,
        ignoreUpTo,
    };
}

/** What the weapon window knows of a weapon's range: its increment (null = unknown) and the rules that are always true for the character */
/** `canMelee`: a thrown weapon that is also a melee weapon (dagger): the same window serves the melee Strike (increment 0: no range) and the thrown one (1-6) */
export interface WeaponRangeRoll { incrementFt: number | null; rules: RangePenaltyRules; canMelee?: boolean }

/**
 * The range data of a weapon's roll window, or undefined for a weapon with no range increment. `canMelee`: a weapon that has no `range` of its own
 * (isRangedWeapon false) but a thrown trait is a melee weapon that can also be thrown (dagger); a weapon whose range comes only from the fallback table
 * (Hardened Harrow Deck: hurled like a dart) is no melee weapon.
 */
export function buildWeaponRangeRoll(character: Character, weapon: RangeWeapon & WeaponLike, runes?: WeaponRunes): WeaponRangeRoll | undefined {
    if (!hasRangeIncrement(weapon)) return undefined;
    const ranged = (weapon.range ?? 0) > 0;
    const canMelee = !ranged && !(slugOf(weapon.name) in WEAPON_RANGE_FALLBACK);
    return { incrementFt: getWeaponRange(character, weapon, runes).increment, rules: getRangePenaltyRules(character, weapon), ...(canMelee ? { canMelee: true } : {}) };
}

/**
 * The weapon as it is when thrown: a ranged Strike (Player Core: «make a ranged Strike with a thrown weapon»), so it reads as a weapon with a range
 * (isRangedWeapon true: Dexterity, ranged-attack selectors). The same attack functions as the melee Strike then give the thrown numbers.
 */
export function asThrownWeapon<T extends RangeWeapon>(weapon: T, baseIncrement?: number | null): T & { thrownUse: true } {
    // `baseIncrement`: the increment of the Strike's own traits when they differ from the loaded weapon's (Hurl at the Horizon gives a thrown-15 trait to a sword)
    const value = baseIncrement ?? getBaseRangeIncrement(weapon).value;
    // `thrownUse` is what the item predicates read (item:ranged and item:thrown-melee true, item:melee false: weaponPredicateFilter.ts)
    return { ...weapon, ...(value ? { range: value } : {}), thrownUse: true };
}

/** The increment the window starts from: 1 for a ranged weapon, 0 (melee Strike, no range) for a melee weapon that can also be thrown */
export function defaultRangeIncrement(range: WeaponRangeRoll | undefined): number {
    return range?.canMelee ? 0 : 1;
}

/**
 * The attack penalty of the increment the player declares, with the rules of the ticks that are armed (Triangulate): 0 for a weapon the window knows
 * no range of, null when the attack is impossible (beyond the sixth increment). A declaration of the player, not a measure: the sheet has no map.
 */
export function attackRangePenalty(range: WeaponRangeRoll | undefined, increment: number, armedRules: ReadonlyArray<{ ignoreUpTo?: number; plus?: number; step?: number }> = []): number | null {
    if (!range) return 0;
    if (increment === 0 && range.canMelee) return 0;
    return rangePenaltyFor(increment, combineRangeRules(range.rules, armedRules));
}

/**
 * Aquatic Combat (spunta): «-2 circumstance penalty to your attack roll for bludgeoning or slashing attacks that pass through water». Whether the attack passes
 * through water is a fact at the table, so a tick on the attack roll for a bludgeoning / slashing weapon (never piercing). (An amphibious or aquatic creature takes no penalty: not modelled, the player does not tick it.)
 */
export function getAquaticCombatTicks(character: Character, damageType: string | undefined, runes?: WeaponRunes): OptionalRollModifier[] {
    if (!isAquaticCombatOn(character)) return [];
    // The underwater rune: no penalty (the rule's `not item:rune:property:underwater`)
    if (runes?.propertyRunes?.includes('underwater')) return [];
    const type = String(damageType ?? '').toLowerCase();
    if (type !== 'bludgeoning' && type !== 'slashing') return [];
    return [{
        id: 'aquatic-combat:attack', name: 'Aquatic Combat', bonus: -2, bonusType: 'circumstance', selectors: ['attack'],
        conditions: ['the attack passes through water'], source: 'Aquatic Combat', sourceIt: 'Combattimento Acquatico',
    }];
}

/** Triangulate (Sniping Duo): «as long as both you and your spotter can see the target»: a condition at the table, so a tick on the roll with the rule it brings */
export function getRangeIncrementTicks(character: Character, weapon: WeaponLike): OptionalRollModifier[] {
    return [...getTwirlingThrowTicks(character, weapon), ...getTriangulateTicks(character, weapon)];
}

/**
 * Twirling Throw (Swashbuckler 4, a finisher: needs panache): a thrown weapon Strike that ignores the range penalty within the second and third increment,
 * and the weapon comes back unless the attack is a critical failure. A finisher is an action the player chooses to make, so a tick on the attack roll with the rule it brings, for a ranged Strike
 * with a thrown weapon: a dagger thrown (the thrown Strike of a melee weapon), a javelin, a bomb; never the melee Strike or a bow.
 */
function getTwirlingThrowTicks(character: Character, weapon: WeaponLike): OptionalRollModifier[] {
    if (!characterHasEffectiveFeatId(character, 'twirling-throw', 'WGGLlrhV8cKFn1v0')) return [];
    if (!getEffectiveToggles(character).has('self:effect:panache')) return [];
    if (!((weapon.range ?? 0) > 0 && isThrownNow(character, weapon))) return [];
    return [{
        id: 'range:twirling-throw', name: 'Twirling Throw', bonus: 0, bonusType: 'untyped', selectors: ['ranged-attack'],
        conditions: ['finisher'], source: 'Twirling Throw', sourceIt: 'Lancio Roteante',
        reminderText: 'Finisher: ignore the range penalty up to the 3rd increment (declare the increment in the range choice); the weapon returns to your hand unless the attack is a critical failure',
        reminderTextIt: 'Finalizzatore: ignori la penalità di gittata fino al 3° incremento (dichiara l\'incremento nella scelta di gittata); l\'arma ti torna in mano a meno che l\'attacco sia un fallimento critico',
        rangeRule: { ignoreUpTo: 3 },
        outcomeNotes: twirlingThrowNotes(),
    }];
}

/** Triangulate: a condition at the table, so a tick on the roll with the range rule it brings */
function getTriangulateTicks(character: Character, weapon: WeaponLike): OptionalRollModifier[] {
    const group = String(weapon.group ?? '').toLowerCase();
    if (!characterHasEffectiveFeatId(character, 'triangulate', 'xtRcWpprFBiXeCOB') || (group !== 'crossbow' && group !== 'firearm')) return [];
    return [{
        id: 'range:triangulate', name: 'Triangulate', bonus: 0, bonusType: 'untyped', selectors: ['ranged-attack'],
        conditions: ['you and your spotter can both see the target'], source: 'Triangulate', sourceIt: 'Triangolare',
        reminderText: 'Range: no penalty at the 2nd increment, -3 at the 3rd, then -5, -7 and -9 (declare the increment in the range choice)',
        reminderTextIt: 'Gittata: nessuna penalità al 2° incremento, -3 al 3°, poi -5, -7 e -9 (dichiara l\'incremento nella scelta di gittata)',
        // no penalty at the 2nd increment, -3 at the 3rd and 2 more for each further one: the penalty of the 3rd+ increments is one less
        rangeRule: { ignoreUpTo: 2, plus: 1 },
    }];
}
