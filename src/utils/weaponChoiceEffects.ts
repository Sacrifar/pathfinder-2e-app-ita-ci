/**
 * Effects of the library whose rules name a weapon the player picks (`selector: "{item|flags.pf2e.rulesSelections.<flag>}-damage"`): the spellhearts' «- Weapon»
 * effects (Sanguine Fang, Thorn Triad...), the War Blood Mutagens, Weapon Surge, Shillelagh. The pick is the `instanceId` of an inventory entry, saved in
 * `ActiveEffect.choices[<flag>]` like a designated weapon (designatedItems.ts); the effect reaches the Strike of THAT entry and no other. The Handwraps of
 * Mighty Blows stand for every unarmed Strike. A pick whose object is gone stays saved and does nothing.
 *
 * What the Strike gets:
 *  - `getWeaponEffectStrikeData`: the part with no condition (extra damage, typed bonuses, virtual runes, damage type), applied by `getEquippedStrikeItems`;
 *  - `getWeaponEffectModifiers`: the rest (persistent damage, critical hits only, target conditions), as the buttons and ticks of that Strike.
 * These rules never reach the general readers (effectRulesOf drops them): the situational panel has no row for them.
 *
 * Reads the weapon catalog (loader): call inside functions, never at module level.
 */
import type { ActiveEffect, Buff, BonusType, Character, EquippedItem } from '../types/character';
import { effectNameIt, getEffectById, type EffectChoice, type EffectDef, type EffectRule } from '../data/effectLibrary';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { effectLevelOnSheet, effectPickedRollOptions, substituteFormula } from './effectInstances';
import { designatedLabel, ownedWeaponEntries } from './designatedItems';
import { getWeaponOwnRuleModifiers } from './weaponOwnRules';
import { isPersistentWeaponRule, resolveWeaponFormula, usesWeaponFormula, type WeaponFormulaInput } from './weaponFormula';
import { evaluateRuleNumber } from './ruleValues';
import { getFistWeapon, HANDWRAPS_ID } from './fistStrike';
import { getGrantedUnarmedStrikes, grantedStrikeId, heritageAttackReplacesFist } from './grantedUnarmedStrikes';
import { getShields } from '../data/pf2e-loader';
import { rollTwiceNote } from './rollTwice';
import type { SourcedOutcomeNote } from './strikeOutcomeNotes';
import type { OptionalRollModifier } from './situationalEffects';
import { getHigherClassOrSpellDC } from './classOrSpellDc';
import { getEffectiveFeats } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';

/** A selector or id that names a choice of the effect: `{item|flags.pf2e.rulesSelections.<flag>}` with its suffix */
const CHOICE_SELECTOR = /^\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)\}-(damage|attack|attack-roll)$/;
const CHOICE_REF = /^\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)\}$/;

/** `item:id:{item|flags…rulesSelections.weapon}` (or `item:{…}`, Mutate Weapon): the atom that names the picked weapon (Blood and Spirit's unholy line names no flag: it is the effect's weapon) */
const NAMES_PICK = /^item:(?:(?:id|slug):)?\{item\|flags\.(?:pf2e|system)\.rulesSelections(?:\.([\w-]+))?\}$/;

interface PropertyRule {
    kind: 'trait' | 'material' | 'crit-spec';
    value: unknown;
    /** The flag of the weapon choice the rule names, when it writes one */
    flag?: string;
    /** The rest of its condition (`blood-and-spirit:holy`) */
    rest: unknown[];
}

/** A rule that gives the picked weapon a trait, a material or its critical specialization (Weapon Surge, Precious Gleam, Celestial Armaments) */
function propertyRule(rule: EffectRule): PropertyRule | undefined {
    const definition = Array.isArray(rule.definition) ? rule.definition as unknown[] : [];
    const predicate = Array.isArray(rule.predicate) ? rule.predicate as unknown[] : [];
    const atoms = [...definition, ...predicate];
    const named = atoms.find((a): a is string => typeof a === 'string' && NAMES_PICK.test(a));
    if (!named) return undefined;
    const kind = rule.key === 'CriticalSpecialization' ? 'crit-spec'
        : (rule.key === 'AdjustStrike' || rule.key === 'ItemAlteration') && rule.mode === 'add' && rule.property === 'traits' ? 'trait'
            : rule.key === 'AdjustStrike' && rule.mode === 'add' && rule.property === 'materials' ? 'material'
                : undefined;
    if (!kind) return undefined;
    return { kind, value: rule.value, flag: NAMES_PICK.exec(named)![1], rest: atoms.filter(a => a !== named) };
}

/** Whether a rule that names the picked weapon is read here (Strike data, properties, runes, buttons or ticks); the loader audit counts the other rules as not applied */
export function isWeaponChoiceRule(rule: EffectRule): boolean {
    if (propertyRule(rule)) return true;
    const picks = [rule.selector, rule.selectors].flat().flatMap(s => (typeof s === 'string' ? CHOICE_SELECTOR.exec(s)?.[2] ?? [] : []));
    if (picks.length === 0 && !(typeof rule.itemId === 'string' && CHOICE_REF.test(rule.itemId))) return false;
    // Dice are read on the damage only; a conditional modifier becomes a tick only on the damage (an always-on one, or one the effect's own picks settle, also on the attack)
    if (rule.key === 'DamageDice') return picks.includes('damage');
    if (rule.key === 'FlatModifier') return rule.predicate === undefined || rule.settledByPick === true || picks.includes('damage');
    if (rule.key === 'RollTwice') return picks.some(p => p !== 'damage');
    if (rule.key === 'StrikeNote') return true;
    if (rule.key === 'AdjustModifier') return rule.mode === 'upgrade';
    // `hardness` is the picked shield's (effectShieldHardness.ts)
    if (rule.key === 'ItemAlteration') {
        return rule.property === 'hardness' ? rule.mode === 'add' : rule.mode === 'upgrade' && (rule.property === 'runes-potency' || rule.property === 'runes-striking');
    }
    if (rule.key === 'DamageAlteration' && rule.boltMode) return true;
    return rule.key === 'DamageAlteration' && rule.property === 'damage-type' && rule.mode === 'override' && rule.slug === 'base';
}

/* ------------------------------------------------------------------ the weapon pick ------------------------------------------------------------------ */

/** The `item:*` conditions of a ChoiceSet of weapons, on an inventory weapon; an atom the sheet cannot answer keeps the weapon in the list */
function weaponMatches(predicate: unknown, weapon: LoadedWeapon, entry: EquippedItem): boolean {
    if (predicate === undefined) return true;
    if (Array.isArray(predicate)) return predicate.every(p => weaponMatches(p, weapon, entry));
    if (typeof predicate === 'string') {
        const [, kind, ...rest] = predicate.split(':');
        const value = rest.join(':');
        // The Strike a feat gives (Mutate Weapon: «gained with Living Weapon»): the id carries its source (grantedStrikeId)
        if (kind === 'granted-by') return weapon.id.startsWith(grantedStrikeId(value, ''));
        if (kind === 'ranged') return (weapon.range ?? 0) > 0;
        if (kind === 'melee') return !((weapon.range ?? 0) > 0);
        if (kind === 'group') return String(weapon.group ?? '').toLowerCase() === value;
        if (kind === 'category') return String(weapon.category ?? '').toLowerCase() === value;
        if (kind === 'trait') return (weapon.traits ?? []).some(t => String(t).toLowerCase() === value);
        if (predicate.startsWith('item:damage:type:')) {
            const type = predicate.slice('item:damage:type:'.length);
            // A versatile weapon deals the other type too
            return weapon.damageType === type || (weapon.traits ?? []).some(t => String(t).toLowerCase() === `versatile-${type[0]}`);
        }
        if (predicate.startsWith('item:rune:property:')) {
            const rune = predicate.slice('item:rune:property:'.length);
            return ((entry.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes ?? []).includes(rune);
        }
        return true;
    }
    if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if (Array.isArray(p.or)) return p.or.some(x => weaponMatches(x, weapon, entry));
        if (Array.isArray(p.and)) return p.and.every(x => weaponMatches(x, weapon, entry));
        if (p.not !== undefined) return !weaponMatches(p.not, weapon, entry);
        if (Array.isArray(p.lte) && p.lte[0] === 'item:reload') {
            const reload = Number(weapon.reload);
            return Number.isFinite(reload) && reload <= Number(p.lte[1]);
        }
    }
    return true;
}

/** A pick that is an unarmed Strike of the sheet (the Fist or one a rule gives), not an inventory entry */
const STRIKE_PICK = 'strike:';

/** The unarmed Strikes the sheet always has or is given: the ones `getEquippedStrikeItems` shows without an inventory entry */
function unarmedStrikes(character: Character): LoadedWeapon[] {
    const fist = heritageAttackReplacesFist(character) ? [] : [getFistWeapon(character)];
    return [...fist, ...getGrantedUnarmedStrikes(character)].filter(w => w.category === 'unarmed');
}

/** What a weapon choice offers: inventory `instanceId`s (the Handwraps too, where the effect takes unarmed attacks), shields, unarmed Strikes (`strike:<id>`) */
export function weaponChoiceValues(character: Character, choice: EffectChoice): string[] {
    if (!choice.weapon) return [];
    const { predicate, handwraps, strikes, strikesOnly, shields } = choice.weapon;
    const out = strikesOnly ? [] : ownedWeaponEntries(character)
        .filter(o => o.entry.id !== HANDWRAPS_ID && weaponMatches(predicate, o.weapon, o.entry))
        .map(o => o.entry.instanceId!);
    if (shields) {
        const catalog = new Set(getShields().map(s => s.id));
        out.push(...(character.equipment ?? []).filter(e => e.instanceId && catalog.has(e.id) && !out.includes(e.instanceId)).map(e => e.instanceId!));
    }
    if (handwraps) out.push(...(character.equipment ?? []).filter(e => e.id === HANDWRAPS_ID && e.instanceId).map(e => e.instanceId!));
    if (strikes) out.push(...unarmedStrikes(character).filter(w => weaponMatches(predicate, w, {} as EquippedItem)).map(w => `${STRIKE_PICK}${w.id}`));
    return out;
}

/** The name of the picked object; `gone` when it is not on the sheet any more */
export function weaponPickLabel(character: Character, value: string, language: 'en' | 'it', gone: string): string {
    if (value.startsWith(STRIKE_PICK)) {
        const strike = unarmedStrikes(character).find(w => `${STRIKE_PICK}${w.id}` === value);
        return strike ? (language === 'it' && (strike as { nameIt?: string }).nameIt) || strike.name : gone;
    }
    const entry = (character.equipment ?? []).find(e => e.instanceId === value);
    if (entry?.id === HANDWRAPS_ID) return language === 'it' ? 'Fasciature dei Colpi Possenti' : entry.name;
    const shield = entry && getShields().find(s => s.id === entry.id);
    if (shield) return (language === 'it' && (shield as { nameIt?: string }).nameIt) || shield.name;
    return designatedLabel(character, value, gone, language);
}

/** The effect with the options of its weapon choices filled from this character's inventory (the other choices as they are) */
export function withWeaponOptions(def: EffectDef, character: Character, language: 'en' | 'it', gone: string): EffectDef {
    if (!hasWeaponChoice(def)) return def;
    return {
        ...def,
        choices: def.choices.map(c => (c.weapon
            ? { ...c, options: weaponChoiceValues(character, c).map(value => ({ value, label: weaponPickLabel(character, value, language, gone) })) }
            : c)),
    };
}

export const hasWeaponChoice = (def: Pick<EffectDef, 'choices'>): boolean => def.choices.some(c => !!c.weapon);

/* ------------------------------------------------------------------ the rules for one Strike ------------------------------------------------------------------ */

/** What the Strike is, for the effects that may reach it */
export interface WeaponEffectTarget {
    /** Inventory entry of the Strike (absent for the Fist and the Strikes a rule gives) */
    instanceId?: string;
    unarmed: boolean;
    damageType: string;
    traits: readonly string[];
    propertyRunes: readonly string[];
    /** The weapon's own id: an unarmed Strike picked by itself (`strike:<id>`) */
    strikeId?: string;
    /** Weapon group (Temper Armament: not a shield) */
    group?: string | null;
}

interface PickedEffect {
    effect: ActiveEffect;
    def: EffectDef;
    level: number;
    /** The choice flags of this effect that point at the Strike */
    flags: ReadonlySet<string>;
}

function effectsOn(character: Character, target: WeaponEffectTarget): PickedEffect[] {
    const active = character.activeEffects ?? [];
    if (active.length === 0) return [];
    const handwraps = new Set((character.equipment ?? []).filter(e => e.id === HANDWRAPS_ID && e.instanceId).map(e => e.instanceId!));
    return active.flatMap((effect): PickedEffect[] => {
        const def = getEffectById(effect.effectId);
        if (!def || !hasWeaponChoice(def)) return [];
        const flags = new Set(def.choices.filter(c => {
            const pick = c.weapon ? effect.choices?.[c.flag] : undefined;
            if (!pick) return false;
            return pick === target.instanceId || (target.unarmed && (handwraps.has(pick) || pick === `${STRIKE_PICK}${target.strikeId}`));
        }).map(c => c.flag));
        if (flags.size === 0) return [];
        const { level, active: on } = effectLevelOnSheet(def, effect, character);
        return on ? [{ effect, def, level, flags }] : [];
    });
}

/** `Compendium.pf2e.equipment-srd.Item.Sanguine Fang (Greater)` -> `sanguine-fang-greater`; any other value as it is */
const itemSlug = (value: string): string => (value.startsWith('Compendium.')
    ? value.slice(value.indexOf('.Item.') + '.Item.'.length).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : value);

type Settled = true | false | { open: unknown };

/** A predicate with the atoms the sheet knows (the effect's own picks, the weapon's traits and runes) already answered; what is left stays to confirm */
function settle(predicate: unknown, atom: (a: string) => boolean | undefined): Settled {
    if (typeof predicate === 'string') return atom(predicate) ?? { open: predicate };
    const all = (list: unknown[]): Settled => {
        const parts = list.map(p => settle(p, atom));
        if (parts.includes(false)) return false;
        const open = parts.flatMap(p => (typeof p === 'object' ? [p.open] : []));
        return open.length === 0 ? true : { open: open.length === 1 ? open[0] : { and: open } };
    };
    const any = (list: unknown[]): Settled => {
        const parts = list.map(p => settle(p, atom));
        if (parts.includes(true)) return true;
        const open = parts.flatMap(p => (typeof p === 'object' ? [p.open] : []));
        return open.length === 0 ? false : { open: open.length === 1 ? open[0] : { or: open } };
    };
    const not = (s: Settled): Settled => (typeof s === 'boolean' ? !s : { open: { not: s.open } });
    if (Array.isArray(predicate)) return all(predicate);
    if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if (Array.isArray(p.and)) return all(p.and);
        if (Array.isArray(p.or)) return any(p.or);
        if (Array.isArray(p.nor)) return not(any(p.nor));
        if (p.not !== undefined) return not(settle(p.not, atom));
    }
    return { open: predicate };
}

interface ResolvedRule {
    rule: EffectRule;
    /** `damage` / `attack`, from the suffix of its selectors (both for Valorous Coin) */
    damage: boolean;
    attack: boolean;
}

/** The rules of the effect that reach this Strike, with the picks, the item level and the settled conditions written in */
function rulesFor(character: Character, picked: PickedEffect, target: WeaponEffectTarget): ResolvedRule[] {
    const { def, effect, level, flags } = picked;
    const choices = effect.choices ?? {};
    const options = effectPickedRollOptions(def, choices);
    const atom = (a: string): boolean | undefined => {
        // A version of an item is stored as its compendium reference; the rules name it by slug (`sanguine-fang:sanguine-fang-greater`)
        for (const [name, value] of Object.entries(options)) if (a.startsWith(`${name}:`)) return a === `${name}:${itemSlug(value)}`;
        if (a.startsWith('item:trait:')) return target.traits.map(t => String(t).toLowerCase()).includes(a.slice('item:trait:'.length));
        if (a.startsWith('item:rune:property:')) return target.propertyRunes.includes(a.slice('item:rune:property:'.length));
        // A Strike is a weapon (Temper Armament: the damage bonus of a weapon, not of the shield that bashes)
        if (a.startsWith('item:type:')) return a === 'item:type:weapon';
        if (a.startsWith('item:group:')) return target.group === a.slice('item:group:'.length);
        return undefined;
    };
    const fromChoice = (v: unknown): unknown => {
        if (typeof v !== 'string') return v;
        const whole = CHOICE_REF.exec(v);
        if (whole) return choices[whole[1]];
        // `1{item|flags...dieSize}` (Lightning Armillary)
        return v.replace(/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)\}/g, (m, flag: string) => choices[flag] ?? m);
    };
    const number = (v: unknown): number | undefined => evaluateRuleNumber(substituteFormula(v, level, choices), character, choices);

    // Grudgestone (Greater): an AdjustModifier raises the bonus of the rule with the same slug
    const upgrades = def.rules.filter(r => r.key === 'AdjustModifier' && r.mode === 'upgrade' && typeof r.slug === 'string' && settle(r.predicate ?? [], atom) === true);

    return def.rules.flatMap((raw): ResolvedRule[] => {
        const selectors = [raw.selector, raw.selectors].flat().filter((s): s is string => typeof s === 'string');
        const mine = selectors.map(s => CHOICE_SELECTOR.exec(s)).filter((m): m is RegExpExecArray => !!m && flags.has(m[1]));
        const itemId = typeof raw.itemId === 'string' ? CHOICE_REF.exec(raw.itemId) : null;
        if (mine.length === 0 && !(itemId && flags.has(itemId[1]))) return [];
        if (raw.key === 'AdjustModifier') return [];
        const rule: EffectRule = { ...raw };
        if (raw.predicate !== undefined) {
            const s = settle(raw.predicate, atom);
            if (s === false) return [];
            if (s === true) delete rule.predicate;
            else rule.predicate = Array.isArray(s.open) ? s.open : [s.open];
        }
        if (rule.damageType !== undefined) rule.damageType = fromChoice(rule.damageType);
        if (rule.dieSize !== undefined) rule.dieSize = fromChoice(rule.dieSize);
        if (rule.override && typeof rule.override === 'object') {
            const o = rule.override as { damageType?: unknown };
            if (o.damageType !== undefined) rule.override = { ...o, damageType: fromChoice(o.damageType) };
        }
        if (typeof rule.diceNumber === 'string') {
            const n = number(rule.diceNumber);
            if (n === undefined) return [];
            rule.diceNumber = n;
        }
        if (rule.key === 'FlatModifier' && typeof rule.value === 'string' && !usesWeaponFormula(rule.value)) {
            const n = number(rule.value);
            if (n === undefined) return [];
            rule.value = n;
        }
        const raised = upgrades.find(u => u.slug === raw.slug);
        if (raised && typeof rule.value === 'number' && typeof raised.value === 'number') rule.value = Math.max(rule.value, raised.value);
        return [{ rule, damage: mine.some(m => m[2] === 'damage'), attack: mine.some(m => m[2] !== 'damage') }];
    });
}

const isConditional = (rule: EffectRule): boolean =>
    rule.predicate !== undefined || typeof rule.critical === 'boolean' || isPersistentWeaponRule(rule) || rule.category === 'splash' || rule.damageCategory === 'splash'
    // The dice of ONE Strike (Extract Poison) are a tick that ends the effect
    || rule.singleUse === true;

/**
 * The traits, materials and critical specialization the effects on this Strike give it. `sheetHas` answers the part of a condition the sheet itself decides
 * (Blood and Spirit: holy or unholy, picked with the feat); a condition nothing answers gives nothing.
 */
export function getWeaponEffectProperties(character: Character, target: WeaponEffectTarget, sheetHas: (atom: string) => boolean): { traits: string[]; materials: string[]; critSpec: boolean } {
    const traits = new Set<string>();
    const materials = new Set<string>();
    let critSpec = false;
    for (const { def, effect, flags } of effectsOn(character, target)) {
        const choices = effect.choices ?? {};
        const options = effectPickedRollOptions(def, choices);
        const atom = (a: string): boolean => {
            for (const [name, value] of Object.entries(options)) if (a.startsWith(`${name}:`)) return a === `${name}:${itemSlug(value)}`;
            return sheetHas(a);
        };
        for (const rule of def.rules) {
            const p = propertyRule(rule);
            if (!p || (p.flag !== undefined && !flags.has(p.flag)) || settle(p.rest, atom) !== true) continue;
            if (p.kind === 'crit-spec') { critSpec = true; continue; }
            const ref = typeof p.value === 'string' ? CHOICE_REF.exec(p.value) : null;
            const value = ref ? choices[ref[1]] : p.value;
            if (typeof value === 'string' && value) (p.kind === 'trait' ? traits : materials).add(value);
        }
    }
    return { traits: [...traits], materials: [...materials], critSpec };
}

/** The runes the effects on this Strike give it (Shillelagh: +1 striking): the Strike takes the higher of these and its own, never the sum */
export function getWeaponEffectRunes(character: Character, target: WeaponEffectTarget): { potency: number; striking: number } {
    const out = { potency: 0, striking: 0 };
    for (const picked of effectsOn(character, target)) {
        for (const { rule } of rulesFor(character, picked, target)) {
            if (rule.key !== 'ItemAlteration' || rule.mode !== 'upgrade' || typeof rule.value !== 'number') continue;
            if (rule.property === 'runes-potency') out.potency = Math.max(out.potency, rule.value);
            if (rule.property === 'runes-striking') out.striking = Math.max(out.striking, rule.value);
        }
    }
    return out;
}

export interface WeaponEffectStrikeData {
    /** The damage type the effect gives the Strike's own damage (Herald's Weapon: spirit) */
    damageType?: string;
    /** Extra damage of every hit with this weapon */
    extraDamage: Array<{ amount: string; damageType: string }>;
    /** Attack and damage bonuses and penalties, with their type, so they stack like any other buff */
    buffs: Buff[];
    /** The weapon's damage die goes up one step (Mutate Weapon) */
    dieStep?: boolean;
}

/** The texts under the outcome of this Strike's attack (Celestial Armaments' save on a critical hit) */
export function getWeaponEffectNotes(character: Character, target: WeaponEffectTarget): SourcedOutcomeNote[] {
    return effectsOn(character, target).flatMap(picked => rulesFor(character, picked, target)
        .filter(r => r.rule.key === 'StrikeNote')
        .map(({ rule }): SourcedOutcomeNote => ({
            outcomes: rule.outcomes as SourcedOutcomeNote['outcomes'], text: noteText(character, String(rule.noteEn), 'en'), textIt: noteText(character, String(rule.noteIt), 'it'),
            source: picked.def.name, sourceIt: effectNameIt(picked.def) ?? picked.def.name,
        })));
}

const CELESTIAL_ARMAMENTS_IDS = ['celestial-armaments', 'hSm66XVNVjPdbL2c'];

/** The numbers of this sheet in a note: `{rank}` = half the level rounded up; `{dc}` = the DC of the feat's owner, only if the feat is on this sheet (an ally can switch the effect on too) */
function noteText(character: Character, note: string, language: 'en' | 'it'): string {
    return note.replace('{rank}', () => String(getAutoHeightenRank(character.level))).replace('{dc}', () => {
        const owner = getEffectiveFeats(character).some(f => CELESTIAL_ARMAMENTS_IDS.includes(f.featId));
        if (!owner) return language === 'it' ? 'la CD di classe o degli incantesimi (la più alta) di chi ha benedetto l\'arma' : 'the class DC or spell DC (the higher) of whoever blessed the weapon';
        const dc = getHigherClassOrSpellDC(character);
        return language === 'it' ? `la CD ${dc} (la più alta tra CD di classe e degli incantesimi)` : `DC ${dc} (the higher of your class DC and spell DC)`;
    });
}

/** The part of the effects with no condition: part of the Strike itself */
export function getWeaponEffectStrikeData(character: Character, target: WeaponEffectTarget, formula: WeaponFormulaInput): WeaponEffectStrikeData {
    const out: WeaponEffectStrikeData = { extraDamage: [], buffs: [] };
    for (const picked of effectsOn(character, target)) {
        const name = picked.def.name;
        for (const { rule, damage, attack } of rulesFor(character, picked, target)) {
            const override = (rule.override as { damageType?: unknown } | undefined)?.damageType;
            if (rule.key === 'DamageDice' && typeof override === 'string') { out.damageType = override; continue; }
            if (rule.key === 'DamageAlteration' && rule.property === 'damage-type' && rule.mode === 'override' && rule.slug === 'base' && rule.predicate === undefined && typeof rule.value === 'string') {
                out.damageType = rule.value;
                continue;
            }
            if (isConditional(rule)) continue;
            if (rule.key === 'DamageDice' && (rule.override as { upgrade?: unknown } | undefined)?.upgrade === true) { out.dieStep = true; continue; }
            if (rule.key === 'DamageDice' && typeof rule.dieSize === 'string' && /^d\d+$/.test(rule.dieSize)) {
                const n = typeof rule.diceNumber === 'number' ? rule.diceNumber : 1;
                if (n >= 1) out.extraDamage.push({ amount: `${n}${rule.dieSize}`, damageType: typeof rule.damageType === 'string' ? rule.damageType : target.damageType });
                continue;
            }
            if (rule.key !== 'FlatModifier') continue;
            let value: number | undefined = typeof rule.value === 'number' ? rule.value : undefined;
            if (usesWeaponFormula(rule.value)) {
                const resolved = resolveWeaponFormula(rule.value, formula);
                value = resolved === undefined ? undefined : evaluateRuleNumber(resolved, character);
            }
            if (!value) continue;
            const type = typeof rule.type === 'string' && /^(circumstance|status|item)$/.test(rule.type) ? rule.type as BonusType : undefined;
            const buff = (selector: 'strike-attack' | 'strike-damage'): Buff => ({ id: `weapon-effect:${picked.effect.id}:${selector}`, name, source: name, bonus: value!, type: type ?? 'untyped' as BonusType, selector });
            if (attack) out.buffs.push(buff('strike-attack'));
            if (!damage) continue;
            // An untyped bonus of another damage type is extra damage of its own (Sun's Fury: 1 spirit)
            if (!type && value > 0) out.extraDamage.push({ amount: String(value), damageType: typeof rule.damageType === 'string' ? rule.damageType : target.damageType });
            else out.buffs.push(buff('strike-damage'));
        }
    }
    return out;
}

/**
 * The ticks that are not a plain conditional damage rule: the one Strike of an effect (Extract Poison's dice, Commanding Draw's two d20), which switch the effect off, and
 * the other way to attack with the weapon (Starlit Transformation's bolt: d4 force without Strength)
 */
function specialTicks(character: Character, picked: PickedEffect, target: WeaponEffectTarget, strengthDamage: number): OptionalRollModifier[] {
    const { def, effect } = picked;
    const nameIt = effectNameIt(def) ?? def.name;
    const base = (kind: string) => ({ id: `fx:${effect.id}:${kind}`, name: def.name, nameIt, source: def.name, sourceIt: nameIt, bonus: 0, bonusType: 'untyped', conditions: [] as string[], fromEffect: effect.id });
    return rulesFor(character, picked, target).flatMap(({ rule, attack }): OptionalRollModifier[] => {
        if (rule.key === 'RollTwice' && attack) {
            const keep = rule.keep === 'lower' ? 'lower' : 'higher';
            return [{ ...base('twice'), selectors: ['attack', 'ranged-attack'], rollTwice: keep, degreeNote: rollTwiceNote(keep, 'en'), degreeNoteIt: rollTwiceNote(keep, 'it'), endsEffect: effect.id }];
        }
        if (rule.key === 'DamageDice' && rule.singleUse === true && typeof rule.diceNumber === 'number' && typeof rule.dieSize === 'string') {
            return [{ ...base('once'), selectors: ['damage', 'ranged-damage'], dice: `${rule.diceNumber}${rule.dieSize}`, diceType: String(rule.damageType), endsEffect: effect.id }];
        }
        const bolt = rule.boltMode as { damageType: string; name: string; nameIt: string } | undefined;
        if (rule.key === 'DamageAlteration' && bolt && typeof rule.value === 'number') {
            return [{
                ...base('bolt'), name: bolt.name, nameIt: bolt.nameIt, source: bolt.name, sourceIt: bolt.nameIt, selectors: ['damage', 'ranged-damage'],
                bonus: 0 - strengthDamage, dieChange: { size: `d${rule.value}` }, setsDamageType: bolt.damageType,
            }];
        }
        return [];
    });
}

/**
 * The conditional part (persistent damage, critical hits only, target conditions): the buttons and ticks of this Strike.
 * `strengthDamage`: the Strength the Strike adds to damage (0 when it adds another ability or none), which a bolt of starlight leaves out
 */
export function getWeaponEffectModifiers(character: Character, target: WeaponEffectTarget, weaponDie: string | undefined, formula: WeaponFormulaInput, strengthDamage = 0): OptionalRollModifier[] {
    return effectsOn(character, target).flatMap(picked => {
        const special = specialTicks(character, picked, target, strengthDamage);
        const rules = rulesFor(character, picked, target)
            .filter(r => r.damage && isConditional(r.rule) && r.rule.singleUse !== true && (r.rule.key === 'DamageDice' || r.rule.key === 'FlatModifier'))
            .map(({ rule }) => {
                const resolved = usesWeaponFormula(rule.value) ? resolveWeaponFormula(rule.value, formula) : undefined;
                return { ...rule, ...(resolved !== undefined ? { value: evaluateRuleNumber(resolved, character) } : {}), selector: '{item|id}-damage', selectors: undefined };
            });
        // A variant of the same damage (Funeral Flames against undead) keeps its own name: its roll is never summed with the plain one
        const variants = [...new Set(rules.map(r => (r as EffectRule).variant as string | undefined))];
        // Conductive Weapon: the die the tick takes the place of
        const replaces = rules.map(r => (r as EffectRule).replaces as { dice: string; damageType: string } | undefined).find(r => r);
        return [...special, ...variants.flatMap((variant, i) => {
            const own = rules.filter(r => (r as EffectRule).variant === variant);
            const name = variant ? `${picked.def.name} (${variant})` : picked.def.name;
            const baseIt = effectNameIt(picked.def);
            const nameIt = baseIt && variant ? `${baseIt} (${VARIANT_IT[variant] ?? variant})` : baseIt;
            // Funeral Flames: the fire of the Dismiss is not the Strike's damage (errata `notFromStrike`)
            const notFromStrike = own.some(r => (r as EffectRule).notFromStrike === true);
            return getWeaponOwnRuleModifiers({ id: `fx:${picked.effect.id}:${i}`, name, rules: own }, new Set(), {}, {}, weaponDie)
                .map(m => ({ ...m, ...(nameIt ? { nameIt, sourceIt: nameIt } : {}), ...(notFromStrike ? { notFromStrike } : {}), ...(replaces && m.dice ? { replacesDice: replaces } : {}) }));
        })];
    });
}

const VARIANT_IT: Record<string, string> = { undead: 'non morti' };
