/**
 * Strike damage of the class features the generic rule pipeline applies (Precise Strike, Arcane Cascade, Overdrive,
 * Precision hunter's edge...), per weapon.
 *
 * The Foundry FlatModifier / DamageDice rules of those features have `item:*` predicates (melee, agile or finesse...),
 * so they can only be evaluated against a weapon. For each rule:
 *   - it passes with the weapon facts and no strike action: the flat bonus / dice always apply to that weapon,
 *   - it only passes when a strike action (`finisher`) or the target (`target:mark:hunted-prey`) is known: an
 *     optional roll modifier the player ticks for the roll.
 * Sheet toggles (panache, arcane cascade, hunt prey...) stay required: a rule behind an off toggle gives nothing.
 */

import { getWeapons } from '../data/pf2e-loader';
import { getEffectiveToggles } from './situationalToggles';
import { weaponToggledFlatDamage } from './weaponOwnRules';
import { getRageDamageType, getRageStrikeDamage, getRageStrikeOtherTypeFlat, canUseMightyRage } from './barbarianRage';
import { isAnimalInstinctStrike } from './barbarianAnimalInstinct';
import { en, it } from '../i18n/barbarianLabels';
import { getBloodragerBleed, getFuriousFinishBonus, hasBarbarianFeat } from './barbarianFeatEffects';
import { getIntensifiedSmokePoison } from './thaumaturgeExploitVulnerability';
import { getAnimalStrengthModifiers } from './rangerFeatEffects';
import { armorBoostApplies, getMegatonStrikeDice, getOffensiveBoostDice, getPersistentBoost, offersOverdriveFire, OVERDRIVE_FIRE_TOGGLE } from './inventorWeapon';
import { synchronizedMedium } from './animistEffects';
import type { Character } from '../types';
import {
    buildRuleFlags, buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, foundrySlug,
    getActiveRules, getAppliedClassFeatureRules, getClassFeatureRules, type ActiveRule, type SheetFacts,
} from './activeRules';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { getSlingerPrecision } from './gunslingerPrecision';
import { getGunslingerWay } from './gunslingerWay';
import { getOneShotOneKillDice } from './gunslingerDeeds';
import { addedDiceAlterations, readDamageDice, type OptionalRollModifier } from './situationalEffects';
import { getSpiritStrikingBonus } from './exemplarStrikes';
import { viewForClass } from './classFeatureOf';
import { getActiveEnergizedType } from './exemplarSpark';
import { getExemplarStrikeEffects } from './exemplarImmanence';
import { resolveWeaponFormula, usesWeaponFormula } from './weaponFormula';
import { HUNTERS_EDGE_PRECISION_GROUP } from './sharedHuntersEdge';
import { finisherStrikeKind } from './swashbucklerSimpleFeats';
import { FIRST_INCREMENT_ATOM } from './rangeToggles';

/** Weapon data the strike atoms are built from (a LoadedWeapon, or an unarmed strike). */
export interface StrikeWeapon {
    /** Equipment/weapon id (Exemplar: arma legata a un ikon) */
    id?: string;
    /** The inventory entry of a wielded weapon's Strike (armor innovation: the one weapon the Offensive Boost reaches) */
    instanceId?: string;
    name: string;
    traits: string[];
    group?: string;
    category?: string;
    range: number | null;
    innovation?: boolean;
    /** Weapon damage dice (base + striking): `@weapon.system.damage.dice` in rule values (Implement's Empowerment) */
    damageDice?: number;
    /** Extra dice added by striking (0-3): none for a weapon that does not gain them (more than one own die...) */
    strikingBonus?: number;
    /** The GRADE of the weapon's striking rune, or of the progression (0-3): `@weapon.system.runes.striking` in the rules (Runic Optimization). Independent of the dice added; falls back to `strikingBonus` */
    strikingGrade?: number;
    /** The Strike is a melee weapon thrown (weaponRange.ts `asThrownWeapon`): Foundry's `item:thrown-melee` */
    thrownUse?: boolean;
}

/** Selectors of a Strike damage roll. `melee-strike-damage` only counts for melee Strikes. */
const STRIKE_DAMAGE_SELECTORS = new Set(['strike-damage', 'damage', 'weapon-damage']);

/** `item:*` roll options of a weapon used for a Strike. */
export function buildStrikeAtoms(weapon: StrikeWeapon): Set<string> {
    const atoms = new Set<string>();
    const ranged = weapon.range !== null && weapon.range !== undefined && weapon.range > 0;
    atoms.add(ranged ? 'item:ranged' : 'item:melee');
    const traits = (weapon.traits || []).map(t => String(t).toLowerCase());
    for (const t of traits) {
        atoms.add(`item:trait:${t}`);
        // thrown-10 is also the thrown trait
        if (/^thrown-\d+$/.test(t)) atoms.add('item:trait:thrown');
    }
    if (ranged && traits.some(t => t === 'thrown' || /^thrown-\d+$/.test(t))) atoms.add('item:thrown');
    // The thrown use of a melee weapon (dagger, Light Hammer): the rules that tell it from a ranged weapon read `item:thrown-melee`
    if (weapon.thrownUse) atoms.add('item:thrown-melee');
    if (weapon.group) atoms.add(`item:group:${foundrySlug(weapon.group)}`);
    if (weapon.category) atoms.add(`item:category:${weapon.category.toLowerCase()}`);
    atoms.add(`item:slug:${foundrySlug(weapon.name)}`);
    return atoms;
}

function ruleSelectors(rule: ActiveRule['rule']): string[] {
    return (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
}

/** The rule's damage selectors apply to this Strike (`melee-strike-damage` only in melee). */
function appliesToStrike(rule: ActiveRule['rule'], melee: boolean): boolean {
    return ruleSelectors(rule).some(s => STRIKE_DAMAGE_SELECTORS.has(s) || (s === 'melee-strike-damage' && melee));
}

/** True for a class-feature rule that is rolled per Strike (excluded from the generic optional modifiers). */
export function isStrikeDamageRule(rule: ActiveRule['rule']): boolean {
    if (rule.key !== 'FlatModifier' && rule.key !== 'DamageDice') return false;
    return ruleSelectors(rule).some(s => STRIKE_DAMAGE_SELECTORS.has(s) || s === 'melee-strike-damage');
}

/** Whether a branch of an `or` requires a `finisher:<slug>` atom (a finisher feat) that the character has not taken. */
function needsMissingFinisher(predicate: unknown, facts: SheetFacts): boolean {
    if (typeof predicate === 'string') {
        const slug = predicate.match(/^finisher:(.+)$/)?.[1];
        return !!slug && !facts.featSlugs.has(slug);
    }
    if (Array.isArray(predicate)) return predicate.some(p => needsMissingFinisher(p, facts));
    if (predicate && typeof predicate === 'object' && 'and' in predicate) return needsMissingFinisher((predicate as { and: unknown }).and, facts);
    return false;
}

/** Roll atoms (finisher, target:mark:hunted-prey...) a predicate still waits for under the given facts. */
function conditionalAtoms(predicate: unknown, facts: SheetFacts, out: string[] = []): string[] {
    const outcome = (p: unknown) => evaluateSheetPredicate(p, facts);
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    if (typeof predicate === 'string') {
        if (outcome(predicate) === 'conditional' && !out.includes(predicate)) out.push(predicate);
    } else if (Array.isArray(predicate)) {
        predicate.forEach(p => conditionalAtoms(p, facts, out));
    } else if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if ('or' in p) {
            const options = list(p.or);
            // A branch that needs a finisher the character does not have (`finisher:twirling-throw` without the feat) is no alternative to offer
            // Only the first admitted branch: the alternatives are never flattened into a list the tick would read as «all of these»
            if (!options.some(o => outcome(o) === 'pass')) {
                const first = options.find(o => outcome(o) === 'conditional' && !needsMissingFinisher(o, facts));
                if (first !== undefined) conditionalAtoms(first, facts, out);
            }
        } else if ('and' in p) list(p.and).forEach(o => conditionalAtoms(o, facts, out));
        else if ('not' in p) list(p.not).forEach(o => conditionalAtoms(o, facts, out));
    }
    return out;
}

export interface ClassFeatureStrikeFlat {
    name: string;
    value: number;
    bonusType: string;
    /** Damage type of the extra damage when it differs from the weapon's (Arcane Cascade: force) */
    damageType?: string;
}

export interface ClassFeatureStrikeDamage {
    /** Flat bonuses that always apply to this Strike */
    flat: ClassFeatureStrikeFlat[];
    /** Extra dice that always apply to this Strike */
    dice: Array<{ name: string; dice: string; damageType?: string; weaponDie?: boolean }>;
    /** Needs the strike action or the target: optional modifiers for the roll */
    optional: OptionalRollModifier[];
}

const STACKING_TYPES = new Set(['circumstance', 'status', 'item']);

/**
 * Features whose dice replace their flat bonus instead of adding to it (Precise Strike: 2 precision damage, or
 * 2d6 if the Strike is part of a finisher). The optional dice modifier then also carries the negative flat.
 */
const DICE_REPLACE_FLAT = new Set(['precise-strike']);

/** Flat damage of a type OTHER than the Strike's own, kept apart from its total (resistances, weaknesses and immunities work per type: Player Core, «Damage Rolls»). Precision is a category of the Strike's damage, not a type: it stays in the total. */
export interface OtherTypeDamage { damageType: string; value: number }

/** One value per damage type (the class features, the custom extras and the ticks can all give «force») */
export function mergeTypedDamage(list: ReadonlyArray<OtherTypeDamage>): OtherTypeDamage[] {
    const byType = new Map<string, number>();
    for (const e of list) byType.set(e.damageType, (byType.get(e.damageType) ?? 0) + e.value);
    return [...byType].filter(([, v]) => v !== 0).map(([damageType, value]) => ({ damageType, value }));
}

/**
 * The flat bonuses of a Strike split by damage type, AFTER the stacking rules (Player Core, «Damage Rolls»: of several bonuses of the same type, circumstance / status /
 * item, only the highest counts; the rule is on the damage roll, so a +2 status to slashing and a +1 status to fire do not both count: Foundry applies it before it groups the
 * modifiers by damage type). `same`: what is added to the Strike's own total (precision included); `other`: one value per other damage type, apart from the total.
 */
export function splitStrikeFlat(flat: ClassFeatureStrikeFlat[], weaponDamageType: string): { same: ClassFeatureStrikeFlat[]; other: OtherTypeDamage[] } {
    const best = new Map<string, ClassFeatureStrikeFlat>();
    for (const f of flat) {
        if (f.value > 0 && STACKING_TYPES.has(f.bonusType) && (best.get(f.bonusType)?.value ?? 0) < f.value) best.set(f.bonusType, f);
    }
    const counted = flat.filter(f => !(f.value > 0 && STACKING_TYPES.has(f.bonusType)) || best.get(f.bonusType) === f);
    const isOther = (f: ClassFeatureStrikeFlat) => !!f.damageType && f.damageType !== weaponDamageType && f.bonusType !== 'precision';
    const byType = new Map<string, number>();
    for (const f of counted.filter(isOther)) byType.set(f.damageType as string, (byType.get(f.damageType as string) ?? 0) + f.value);
    return {
        same: counted.filter(f => !isOther(f)),
        other: [...byType].filter(([, v]) => v !== 0).map(([damageType, value]) => ({ damageType, value })),
    };
}

/** Total of the flat bonuses under the typed stacking rules (highest of each circumstance/status/item type). */
export function sumStrikeFlat(flat: ClassFeatureStrikeFlat[]): number {
    let total = 0;
    const best = new Map<string, number>();
    for (const f of flat) {
        if (f.value > 0 && STACKING_TYPES.has(f.bonusType)) best.set(f.bonusType, Math.max(best.get(f.bonusType) ?? 0, f.value));
        else total += f.value;
    }
    for (const v of best.values()) total += v;
    return total;
}

/** Weapon-independent part of the Strike damage rules: built once per character object (characters are immutable). */
interface StrikeContext {
    rules: ActiveRule[];
    /** `AdjustModifier` multipliers of a feature's own modifier by slug (Greater Runic Optimization doubles Runic Optimization) */
    multipliers: Map<string, number>;
    base: SheetFacts;
    flags: ReturnType<typeof buildRuleFlags>;
}
const strikeContexts = new WeakMap<Character, StrikeContext>();

function getStrikeContext(character: Character): StrikeContext {
    let ctx = strikeContexts.get(character);
    if (!ctx) {
        // Plus the `@weapon.*` Strike damage of an ACTIVE EFFECT that has no predicate (Serene Mutagen: -1 per weapon die): it always applies
        // while the effect is on, so it joins the base damage here instead of being a tick (situationalEffects.ts leaves it out)
        const effectRules = getActiveRules(character, ['FlatModifier']).filter(r => r.source.kind === 'effect' && r.rule.predicate === undefined
            && typeof r.rule.critical !== 'boolean' && usesWeaponFormula(r.rule.value) && isStrikeDamageRule(r.rule));
        const rules = [...getAppliedClassFeatureRules(character, ['FlatModifier', 'DamageDice']).filter(r => isStrikeDamageRule(r.rule)), ...effectRules];
        // No rules (most characters): skip the facts and flags, which are the expensive part
        const base = rules.length ? buildSheetFacts(character) : ({} as SheetFacts);
        const flags = rules.length ? buildRuleFlags(character, getClassFeatureRules(character, ['ActiveEffectLike']), base) : {};
        const multipliers = new Map<string, number>();
        if (rules.length) {
            for (const { rule } of getAppliedClassFeatureRules(character, ['AdjustModifier'])) {
                if (rule.mode !== 'multiply' || typeof rule.value !== 'number' || typeof rule.slug !== 'string') continue;
                if (!ruleSelectors(rule).some(sel => STRIKE_DAMAGE_SELECTORS.has(sel))) continue;
                multipliers.set(rule.slug, (multipliers.get(rule.slug) ?? 1) * rule.value);
            }
        }
        ctx = { rules, multipliers, base, flags };
        strikeContexts.set(character, ctx);
    }
    return ctx;
}

export function getClassFeatureStrikeDamage(character: Character, weapon: StrikeWeapon): ClassFeatureStrikeDamage {
    const result: ClassFeatureStrikeDamage = { flat: [], dice: [], optional: [] };
    // Persistent Boost (Inventor): persistent damage is a roll of its own (the Strike's «Persistent damage» buttons), never dice of the damage roll: a piece, no `dice`
    const persistentBoostTick = (): OptionalRollModifier | undefined => {
        const persistent = getPersistentBoost(character);
        if (!persistent) return undefined;
        const name = `Persistent Boost (${persistent.dice} persistent ${persistent.damageType})`;
        // No amount or type in the sources: the persistent button already prints them
        return { id: 'inventor:persistent-boost', name, bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Persistent Boost', sourceIt: 'Potenziamento Persistente', persistent: true, persistentDice: persistent.dice, damageType: persistent.damageType };
    };
    if (!weapon.innovation && armorBoostApplies(character, weapon)) {
        const boost = getOffensiveBoostDice(character);
        if (boost) result.dice.push({ name: 'Offensive Boost', dice: boost.dice, damageType: boost.damageType });
        // the armor innovation's unarmed Strikes get the Persistent Boost too (feat description: «your weapon or armor innovation»)
        const armorPersistent = persistentBoostTick();
        if (armorPersistent) result.optional.push(armorPersistent);
    }
    if (weapon.innovation) {
        const boost = getOffensiveBoostDice(character);
        if (boost) result.dice.push({ name: 'Offensive Boost', dice: boost.dice, damageType: boost.damageType });
        const opt = (id: string, name: string, nameIt: string, dice: string): OptionalRollModifier => ({
            id: `inventor:${id}`, name, bonus: 0, dice, weaponDie: true, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: name, sourceIt: nameIt,
        });
        const damage = (weapon as StrikeWeapon & { damage?: string }).damage;
        const megaton = damage ? getMegatonStrikeDice(character, damage, false) : undefined;
        if (megaton && damage) {
            result.optional.push(opt('megaton-strike', `Megaton Strike (${megaton})`, `Colpo Megatonico (${megaton})`, megaton));
            const extra = `1d${damage.match(/d(\d+)/)![1]}`;
            result.optional.push(opt('megaton-strike-unstable', `Megaton Strike, unstable function (+${extra}, unstable trait)`, `Colpo Megatonico, funzione instabile (+${extra}, tratto instabile)`, extra));
        }
        const weaponPersistent = persistentBoostTick();
        if (weaponPersistent) result.optional.push(weaponPersistent);
    }
    // Classe Doppia: i sistemi dell'Esemplare e del Pistolero girano sulla vista della loro classe (prima o seconda): classFeatureOf.ts
    const exemplar = viewForClass(character, 'Exemplar');
    const gunslinger = viewForClass(character, 'Gunslinger');
    // Exemplar Spirit Striking / Greater Spirit Striking: danni spirituali fissi dipendenti dal rango dell'arma
    if (synchronizedMedium(character)) result.flat.push({ name: 'Invocation of Synchronization', value: 2, bonusType: 'untyped', damageType: 'spirit' });
    const spirit = getSpiritStrikingBonus(exemplar, { ...weapon, category: weapon.category ?? '' });
    if (spirit) result.flat.push({ name: spirit.name, value: spirit.value, bonusType: 'untyped', damageType: getActiveEnergizedType(exemplar)?.damageType ?? 'spirit' });
    // Exemplar: immanenza degli ikon d'arma e talenti ikon con interruttore (arma legata all'ikon)
    const ikonEffects = getExemplarStrikeEffects(exemplar, { ...weapon, damage: (weapon as StrikeWeapon & { damage?: string }).damage });
    for (const f of ikonEffects.flat) result.flat.push({ name: f.name, value: f.value, bonusType: f.bonusType ?? 'untyped', ...(f.damageType ? { damageType: f.damageType } : {}) });
    result.dice.push(...ikonEffects.dice);
    result.optional.push(...ikonEffects.optional);
    // A typed flat bonus of the weapon's own rules behind its own switch (Retribution Axe: +2 circumstance while «Target was last creature to damage you» is on): in the damage with its type, the
    // switch is the confirmation (untyped ones, «1 extra cold», are the Strike's extra damage: strikeData.deriveRuleExtraDamage)
    const ownDef = weapon.id ? getWeapons().find(w => w.id === weapon.id) : undefined;
    if (ownDef) {
        for (const f of weaponToggledFlatDamage(ownDef.rules as Array<Record<string, unknown>> | undefined, getEffectiveToggles(character), ownDef.damageType)) {
            if (f.bonusType !== 'untyped') result.flat.push({ name: ownDef.name, value: Number(f.amount), bonusType: f.bonusType });
        }
    }
    const slinger = getSlingerPrecision(gunslinger, weapon);
    if (slinger?.flat) result.flat.push({ name: "Slinger's Precision", value: slinger.flat, bonusType: 'precision' });
    if (slinger?.dice) result.dice.push({ name: "Slinger's Precision", dice: slinger.dice, damageType: 'precision' });
    // Spellshot, Energy Shot (initial deed): first three Strikes of the encounter with a firearm or crossbow, +1 energy damage
    // per weapon damage die, type chosen per Strike. Situational (after initiative): optional modifier the player ticks.
    if (getGunslingerWay(gunslinger)?.id === 'spellshot' && (weapon.group === 'firearm' || weapon.group === 'crossbow')) {
        const dice = weapon.damageDice ?? 1;
        for (const type of ['acid', 'cold', 'electricity', 'fire']) {
            result.optional.push({
                id: `gunslinger:energy-shot:${type}`, name: 'Energy Shot', bonus: dice, bonusType: 'untyped',
                selectors: ['damage'], conditions: [], source: 'Energy Shot', sourceIt: 'Colpo di Energia', damageType: type,
                exclusiveGroup: 'gunslinger:energy-shot',
            });
        }
    }
    // Sniper, One Shot, One Kill (initial deed): first successful Strike of the encounter with a firearm or crossbow, extra precision dice
    if (getGunslingerWay(gunslinger)?.id === 'sniper' && (weapon.group === 'firearm' || weapon.group === 'crossbow')) {
        const dice = getOneShotOneKillDice(character.level || 1);
        result.optional.push({
            id: 'gunslinger:one-shot-one-kill', name: `One Shot, One Kill (+${dice} precision)`, bonus: 0, dice, bonusType: 'precision',
            selectors: ['damage'], conditions: [], source: 'One Shot, One Kill', sourceIt: `Un Colpo, Un Morto (+${dice} precisione)`,
        });
    }
    if (character.activeRage && hasBarbarianFeat(character, 'furious-finish')) {
        result.optional.push({
            id: 'barbarian:furious-finish', name: en['barbarian.furiousFinish'], source: en['barbarian.furiousFinish'],
            sourceIt: it['barbarian.furiousFinish'], bonus: getFuriousFinishBonus(character), bonusType: 'circumstance',
            selectors: ['damage'], conditions: [],
        });
    }
    // The player confirms Quick-Tempered and the first Strike (even a missed Strike counts).
    if (canUseMightyRage(character)) {
        const atoms = buildStrikeAtoms(weapon);
        const bonus = getRageStrikeDamage(character, {
            isRanged: atoms.has('item:ranged'), isThrown: atoms.has('item:thrown'),
            isAgile: atoms.has('item:trait:agile'), isAnimalAttack: isAnimalInstinctStrike(weapon.id),
        });
        if (bonus) result.optional.push({
            id: 'barbarian:mighty-rage', name: en['barbarian.mightyStrike'], source: en['barbarian.mightyStrike'],
            sourceIt: it['barbarian.mightyStrike'], bonus, bonusType: 'untyped', conditions: [],
            selectors: ['damage'], damageType: getRageDamageType(character, '') || undefined,
        });
    }
    // Bloodrager (Blood Rage): physical attacks while raging add persistent bleed = half the Rage damage (optional, ticked per Strike)
    const bleed = getBloodragerBleed(character);
    if (bleed) {
        result.optional.push({
            // Persistent: a roll of its own (the Strike's «Persistent damage» buttons), never a flat added to the damage roll's total
            id: 'barbarian:blood-rage-bleed', name: `Blood Rage (${bleed} persistent bleed)`, bonus: 0, bonusType: 'untyped',
            // No amount in the Italian source: the persistent button already prints it, with the type
            selectors: ['damage'], conditions: [], source: 'Blood Rage', sourceIt: 'Furia di Sangue',
            persistentRoll: { base: String(bleed), multiplies: true, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
        });
    }
    result.optional.push(...getAnimalStrengthModifiers(character, weapon.name));
    // Thaumaturge, censer intensified: the persistent poison is a button of the Strike (the class rules' persistent dice are skipped below)
    const smoke = getIntensifiedSmokePoison(character);
    if (smoke) result.optional.push(smoke);
    const { rules, multipliers, base, flags } = getStrikeContext(character);
    if (rules.length === 0) return result;

    const strike = buildStrikeAtoms(weapon);
    const melee = strike.has('item:melee');
    const settled: SheetFacts = { ...base, strike, strikeActionsOff: true };
    const open: SheetFacts = { ...base, strike, strikeActionsOff: !base.toggles.has('self:effect:panache') };

    const flatBySource = new Map<string, number>();
    const replacing = new Map<string, string>();
    const addedAlterations = addedDiceAlterations(character);
    rules.forEach((ar, index) => {
        const { rule, source, selections } = ar;
        if (!appliesToStrike(rule, melee)) return;
        const isDice = rule.key === 'DamageDice';
        let value = 0;
        let dice: { dice: string; damageType?: string } | undefined;
        if (isDice) {
            dice = readDamageDice(ar, character, flags, undefined, addedAlterations);
            // Persistent dice are a roll of their own (the Strike's «Persistent damage»), never extra dice of this damage
            if (!dice || (dice as { persistent?: boolean }).persistent) return;
        } else {
            // The same `@weapon.*` replacement the feats' ticks use (weaponFormula.ts); a token it does not know leaves the rule off
            const raw = typeof rule.value === 'string'
                // `runes.striking` is the GRADE of the rune (Runic Optimization), not the dice it adds (0 on a weapon with several dice)
                ? resolveWeaponFormula(rule.value, { damageDice: weapon.damageDice ?? 1, strikingBonus: weapon.strikingGrade ?? weapon.strikingBonus ?? 0 }) ?? ''
                : rule.value;
            // Runic Optimization: the text asks for a striking rune, the Foundry formula alone would give +1 without one
            if (typeof rule.value === 'string' && rule.value.includes('@weapon.system.runes.striking') && !(weapon.strikingGrade ?? weapon.strikingBonus)) return;
            value = evaluateRuleNumber(raw, character, selections, { flags }) ?? 0;
            const slugRule = typeof rule.slug === 'string' ? rule.slug : undefined;
            if (value && slugRule && multipliers.has(slugRule)) value *= multipliers.get(slugRule)!;
            if (!value) return;
        }
        const bonusType = rule.damageCategory === 'precision' || rule.category === 'precision' ? 'precision' : typeof rule.type === 'string' ? rule.type : 'untyped';

        const now = evaluateSheetPredicate(rule.predicate, settled);
        // Foundry `critical`: only on a critical hit (true) / only when not critical (false): a tick filtered by the roll's outcome
        const critical = typeof rule.critical === 'boolean' ? rule.critical : undefined;
        if (now === 'pass' && critical !== undefined) {
            result.optional.push({
                id: `classFeature:${source.slug}:${index}:${isDice ? 'dice' : 'flat'}`,
                name: source.name, bonus: dice ? 0 : value, ...(dice ? { dice: dice.dice } : {}), critical,
                bonusType, selectors: ['damage'], conditions: [], source: source.name,
            });
            return;
        }
        if (now === 'pass') {
            if (dice) result.dice.push({ name: source.name, dice: dice.dice, damageType: dice.damageType });
            else {
                // Weapon Innovation: the player may turn the Overdrive extra damage into fire (the row of the situational panel)
                const fire = source.slug === 'overdrive' && base.toggles.has(OVERDRIVE_FIRE_TOGGLE) && offersOverdriveFire(character, base.toggles);
                const damageType = fire ? 'fire' : typeof rule.damageType === 'string' ? rule.damageType : undefined;
                result.flat.push({ name: source.name, value, bonusType, ...(damageType ? { damageType } : {}) });
                flatBySource.set(source.slug, (flatBySource.get(source.slug) ?? 0) + value);
            }
            return;
        }
        if (evaluateSheetPredicate(rule.predicate, open) !== 'conditional') return;
        // A rule already conditional on a plain Strike (Flying Blade: first range increment, `not: finisher`) lists only what is open on that Strike:
        // `finisher` is false there, so it is no condition to confirm
        const conditions = conditionalAtoms(rule.predicate, now === 'conditional' ? settled : open);
        result.optional.push({
            id: `classFeature:${source.slug}:${index}:${isDice ? 'dice' : 'flat'}`,
            name: source.name,
            bonus: dice ? 0 : value,
            ...(dice ? { dice: dice.dice } : {}),
            bonusType,
            ...(critical !== undefined ? { critical } : {}),
            selectors: ['damage'],
            conditions,
            source: source.name,
            // The Ranger's own Precision die and the ones shared by other rangers are alternatives: one die on the first hit of the round (sharedHuntersEdge.ts)
            ...(dice && source.slug === 'precision' ? { exclusiveGroup: HUNTERS_EDGE_PRECISION_GROUP } : {}),
        });
        if (dice && DICE_REPLACE_FLAT.has(source.slug)) replacing.set(result.optional[result.optional.length - 1].id, source.slug);
    });
    // The dice replace the flat bonus the same feature already gives this Strike: take it off when they are ticked
    for (const m of result.optional) {
        const slug = replacing.get(m.id);
        if (slug) m.bonus = -(flatBySource.get(slug) ?? 0);
    }
    return result;
}

/** Flat Strike damage the class features add to this weapon right now. */
export function getClassFeatureStrikeFlat(character: Character, weapon: StrikeWeapon): number {
    return sumStrikeFlat(getClassFeatureStrikeDamage(character, weapon).flat);
}

/**
 * Flat class-feature damage of a type other than the weapon's (Arcane Cascade force, the Rage of a spirit / draconic / elemental instinct): NOT in the total of the roll,
 * a value of its own with its type (`DiceRoll.typedExtras`, like Oath of the Slayer on a spell). Same numbers `getWeaponDamageParts` leaves out of the Strike's total.
 */
export function getStrikeOtherTypeFlat(character: Character, weapon: StrikeWeapon, weaponDamageType: string): OtherTypeDamage[] {
    const byType = new Map<string, number>();
    for (const o of splitStrikeFlat(getClassFeatureStrikeDamage(character, weapon).flat, weaponDamageType).other) byType.set(o.damageType, o.value);
    // Rage bonus of a type other than the weapon's (spirit / draconic / elemental rage)
    const atoms = buildStrikeAtoms(weapon);
    for (const r of getRageStrikeOtherTypeFlat(character, {
        isRanged: atoms.has('item:ranged'), isThrown: atoms.has('item:thrown'),
        isAgile: atoms.has('item:trait:agile'),
    }, weaponDamageType)) byType.set(r.damageType, (byType.get(r.damageType) ?? 0) + r.value);
    return [...byType].filter(([, v]) => v !== 0).map(([damageType, value]) => ({ damageType, value }));
}

/** Precision flat damage of the class features (Precise Strike): part of the Strike's own total, named in the label of the roll («+2 precision») */
export function getStrikePrecisionFlat(character: Character, weapon: StrikeWeapon): OtherTypeDamage[] {
    const total = getClassFeatureStrikeDamage(character, weapon).flat.filter(f => f.bonusType === 'precision').reduce((n, f) => n + f.value, 0);
    return total !== 0 ? [{ damageType: 'precision', value: total }] : [];
}

/** "+1 force" note for the label of a roll: the damage that stays inside the total (precision), doubled on a critical hit. The other types are apart (`typedExtras`) */
export function formatTypedDamageNote(extra: Array<{ damageType: string; value: number }> | undefined, critical = false, factor: 2 | 3 = 2, used?: OptionalRollModifier[]): string {
    if (!extra?.length) return '';
    // A crossbow's flat precision was included in the base total. Label only the portion kept on this hit.
    const adjustment = used?.find(m => m.exclusiveGroup === 'paired-shots:omit-precision')?.bonus;
    if (adjustment && extra[0].damageType === 'precision') {
        const value = extra[0].value + adjustment;
        extra = value > 0 ? [{ ...extra[0], value }, ...extra.slice(1)] : extra.slice(1);
    }
    return extra.map(e => `${e.value > 0 ? '+' : ''}${critical ? e.value * factor : e.value} ${e.damageType}`).join(' ');
}

/**
 * Multiple attack penalty rules of the class features (Flurry: -3, -2 agile, against hunted prey) as optional
 * modifiers of the attack roll: they need the target, so the player ticks them for the roll. `mapPenalty` is the
 * penalty of the second attack (the third doubles it) that replaces the standard one.
 */
export function getStrikeMapModifiers(character: Character, weapon: StrikeWeapon): OptionalRollModifier[] {
    // Class features (Flurry) and feats (Combination Finisher) alike
    const rules = [...getAppliedClassFeatureRules(character, ['MultipleAttackPenalty']), ...getActiveRules(character, ['MultipleAttackPenalty'])];
    if (rules.length === 0) return [];
    const strikeRank = getWeaponProficiencyIndexForWeapon(character, { ...weapon, traits: weapon.traits || [], category: weapon.category || 'martial' });
    const open: SheetFacts = { ...buildSheetFacts(character), strike: buildStrikeAtoms(weapon), strikeRank, strikeActionsOff: false };
    const out: OptionalRollModifier[] = [];
    const masterful = new Set<string>();
    rules.forEach(({ rule, source }, index) => {
        if (!ruleSelectors(rule).includes('attack') || typeof rule.value !== 'number') return;
        // Agile Grace applies to every agile Strike: it is part of the always-on MAP (strikeMap.ts), not a tick
        if (source.slug === 'agile-grace') return;
        const finisher = source.slug === 'combination-finisher' && finisherStrikeKind(character, weapon);
        if (source.slug === 'combination-finisher' && (!finisher || !open.toggles.has('self:effect:panache'))) return;
        // Foundry's bare `agile` roll option is the weapon's `item:trait:agile`
        const predicate = JSON.parse(JSON.stringify(rule.predicate ?? []).replace(/"agile"/g, '"item:trait:agile"'));
        if (evaluateSheetPredicate(predicate, open) !== 'conditional') return;
        if (source.slug === 'masterful-hunter-flurry') masterful.add('flurry');
        out.push({
            id: `classFeature:${source.slug}:${index}:map`,
            name: source.name,
            bonus: 0,
            bonusType: 'untyped',
            selectors: ['attack'],
            conditions: [...conditionalAtoms(predicate, open), ...(finisher === 'thrown' ? [FIRST_INCREMENT_ATOM] : [])],
            source: source.name,
            mapPenalty: Math.abs(rule.value),
        });
    });
    // Masterful Hunter (Flurry) with a master weapon replaces the Flurry penalty, it does not add to it
    return masterful.size ? out.filter(m => !m.id.startsWith('classFeature:flurry:')) : out;
}
