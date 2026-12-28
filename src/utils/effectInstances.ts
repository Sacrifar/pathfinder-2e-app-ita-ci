/**
 * Switched-on effects of the effect library (`Character.activeEffects`) turned into rule elements.
 *
 * Pure helpers (no import of activeRules.ts: that module reads them). An effect's rules reference its item level
 * (`@item.level`: the spell rank for a spell effect, the item level otherwise) and its ChoiceSet picks
 * (`{item|flags.pf2e.rulesSelections.<flag>}`, resolved by the usual selections map, and the formula form
 * `@item.flags.pf2e.rulesSelections.<flag>`, substituted here).
 */

import type { ActiveEffect, Character } from '../types';
import { getEffectById, type EffectChoice, type EffectDef, type EffectRule } from '../data/effectLibrary';
import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats } from './featSlotUsage';
import { REMINDER_ONLY_CONDITIONS, conditionSlugOfUuid } from './reminderConditions';
import { withMutantInnervation, withoutSuppressedDrawbacks } from './mutagenRules';

/** The Bulk limit changes an effect makes (Cognitive Mutagen's drawback), read by `getBulkLimitAddends` (equipmentRules.ts) */
export function isBulkLimitRule(rule: { key?: unknown; path?: unknown }): boolean {
    return rule.key === 'ActiveEffectLike' && (rule.path === 'inventory.bulk.encumberedAfterAddend' || rule.path === 'inventory.bulk.maxAddend');
}

/**
 * A roll option the effect sets just by being on (`core-cannon`: Core Cannon's cannon form, which the feat's Strike waits for): no toggle, no predicate,
 * no reference to the item's own data. The others (toggleable, with `{item|...}`) stay out as before.
 */
export function isPlainRollOption(rule: EffectRule): boolean {
    return rule.key === 'RollOption' && typeof rule.option === 'string' && !rule.option.includes('{') && rule.toggleable === undefined
        && rule.predicate === undefined && rule.suboptions === undefined && rule.disabledIf === undefined
        // a fixed option for every roll: no value (a number/choice the rule sets) and the default domain
        && rule.value === undefined && (rule.domain === undefined || rule.domain === 'all');
}

/**
 * Rule keys of an effect that the sheet applies; every other rule of a library entry is ignored (entries are chosen so none matters).
 * `TempHP` is read once, when the effect is switched on (effectActivation.ts), not by the recalculation; so is `LoseHitPoints`.
 */
export const EFFECT_RULE_KEYS: ReadonlySet<string> = new Set(['Resistance', 'Weakness', 'Immunity', 'FastHealing', 'FlatModifier', 'BaseSpeed', 'Sense', 'TempHP', 'LoseHitPoints', 'DexterityModifierCap']);

/**
 * Extra rule keys applied only for the hand-written catalog entries of the allies' buffs that declare `extraRuleKeys` (`EffectDef.allyExtraRules`):
 * Share Hunter's Edge needs the multiple attack penalty of Flurry and the precision dice. A library effect never gets them (they stay dropped).
 */
export const ALLY_EXTRA_RULE_KEYS: ReadonlySet<string> = new Set(['MultipleAttackPenalty', 'DamageDice', 'AdjustStrike']);

/** Rule keys beyond `EFFECT_RULE_KEYS` the sheet reads for these library effects only: the others keep dropping those rules */
export const LIBRARY_EXTRA_RULE_KEYS: Record<string, ReadonlySet<string>> = {
    'Sky and Heaven Stance': new Set(['Strike']), // getActiveStrikeStance reads the exclusive Strike
    // The extra dice of one Strike (`horns-damage`) of a feat's effect (lotto I1): Kishin Rage, «your horns deal an additional 1d4 electricity damage»
    'Kishin Rage': new Set(['DamageDice']),
    'Effect: Kishin Rage': new Set(['DamageDice']),
    // An unarmed attack of its own, with the striking runes of the level
    'Invoke Offense': new Set(['Strike', 'ItemAlteration']),
    // «Whenever you score a hit with a melee weapon, add 1d4/1d6/2d6 damage of the attuned energy type» (the Lesser one is a flat bonus)
    'Energy Mutagen (Moderate)': new Set(['DamageDice']),
    'Energy Mutagen (Greater)': new Set(['DamageDice']),
    'Energy Mutagen (Major)': new Set(['DamageDice']),
    // «Your Strikes gain the benefits of a ghost touch property rune»; the toggle «Strikes deal spirit damage» and the damage type it gives (errataSystem)
    'One with the Spirits': new Set(['AdjustStrike', 'RollOption', 'ItemAlteration']),
};

/**
 * `AdjustModifier` that suppresses a typed bonus to AC (`suppress`, selector `ac`, predicate `bonus:type:<type>`: Vapor Form / Body of Air,
 * "You lose any item bonus to your AC"): kept in the instance and read by `getAC` (sheetStats.ts). Other AdjustModifier rules stay ignored.
 */
export function isAcBonusSuppression(rule: { key?: unknown; suppress?: unknown; selector?: unknown }): boolean {
    return rule.key === 'AdjustModifier' && rule.suppress === true && String(rule.selector).toLowerCase() === 'ac';
}

/** Highest spell rank the effect picker offers */
export const MAX_EFFECT_RANK = 10;

/** Spell rank offered by default: the effect's own (base) rank; the picker's Rank select lets the player raise it */
export function defaultEffectRank(def: EffectDef): number {
    return Math.min(effectMaxRank(def), def.level);
}

/** Highest `@item.level` the player can pick: a spell rank tops at 10, an effect whose number is a creature level (`rankIsLevel`) can go further */
export function effectMaxRank(def: Pick<EffectDef, 'maxRank'>): number {
    return def.maxRank ?? MAX_EFFECT_RANK;
}

/** `@item.level` of the effect: the chosen rank for a rankable spell effect, otherwise the effect's own level */
export function effectItemLevel(def: EffectDef, effect: Pick<ActiveEffect, 'rank'>): number {
    return def.rankable ? Math.max(def.level, Math.min(effectMaxRank(def), effect.rank ?? def.level)) : def.level;
}

const normName = (name: string): string => name.replace(/[’‘`]/g, "'").toLowerCase().trim();

/** Name (normalized) of the one `rankIsLevel` library effect that has no feat source: it belongs to whoever has the water aura junction */
const AURA_JUNCTION_WATER = 'aura junction (water)';

/**
 * Lowest sheet level at which a `rankIsLevel` effect the character makes itself works, or undefined when the character is not its
 * creator (picked by hand without the source, received from an ally: the rank picked or offered stays). The creator holds the source of
 * the effect: the feat it names (the feat's own level counts too), or, for an effect with no named source, the water aura junction
 * (Aura Junction (Water)).
 */
function ownEffectMinLevel(def: EffectDef, character: Character): number | undefined {
    const featNames = def.sources.filter(s => s.kind === 'feat').map(s => normName(s.name));
    if (featNames.length > 0) {
        let min: number | undefined;
        for (const f of getActiveFeats(character)) {
            const feat = getFeatById(f.featId);
            if (feat && featNames.includes(normName(feat.name))) min = Math.min(min ?? Infinity, Math.max(def.level, f.level));
        }
        return min;
    }
    // An effect with no named source is the creator's own only for Aura Junction (Water) (the only such `rankIsLevel` entry): any other is
    // never "own", so its picked rank stays whatever the sheet level.
    if (normName(def.name) !== AURA_JUNCTION_WATER) return undefined;
    // The water aura junction, whatever the sheet level (a junction above the level stays chosen: the effect just does nothing then).
    // Read straight from the choices: classFeatureChoices.ts reaches activeRules.ts (import cycle).
    const isWater = (id: unknown): boolean => typeof id === 'string' && /^water_(?:gate_)?aura_junction$/.test(id);
    const junctions = character.kineticistJunctions as Record<string, unknown> | undefined;
    if (!junctions) return undefined;
    let min: number | undefined;
    if (Array.isArray(junctions.baseJunctions) && junctions.baseJunctions.some(isWater)) min = def.level;
    for (const [key, value] of Object.entries(junctions)) {
        const threshold = value as { choice?: string; junctionIds?: unknown[] } | undefined;
        if (/^\d+$/.test(key) && threshold?.choice === 'expand_the_portal' && threshold.junctionIds?.some(isWater)) min = Math.min(min ?? Infinity, Math.max(def.level, Number(key)));
    }
    return min;
}

/**
 * `@item.level` of a switched-on effect on this sheet. An effect whose number is a creature level (`rankIsLevel`) that the character makes
 * itself follows the CURRENT level of the sheet (builder: the level goes up and down); below the lowest level at which the effect works
 * (`active: false`) it stays in the list but applies no rules, and it comes back when the level rises again.
 */
export function effectLevelOnSheet(def: EffectDef, effect: Pick<ActiveEffect, 'rank' | 'fromAlly' | 'rankFixed'>, character?: Character): { level: number; active: boolean; minLevel?: number } {
    // An ally's offer and a rank the GM sent keep the number they carry: only the creator's own effect follows the sheet
    const min = character && def.rankIsLevel && !effect.fromAlly && !effect.rankFixed ? ownEffectMinLevel(def, character) : undefined;
    if (character === undefined || min === undefined) return { level: effectItemLevel(def, effect), active: true };
    return { level: effectItemLevel(def, { rank: character.level }), active: character.level >= min, minLevel: min };
}

/**
 * Number the picker shows for an effect that follows the sheet level: exactly what the recalculation would use if the effect were
 * switched on now (`active: false` below the lowest level at which the effect works: the picker warns instead of showing a level).
 */
export function effectPickerSheetLevel(def: EffectDef, character: Character): { level: number; active: boolean; minLevel?: number } {
    return effectLevelOnSheet(def, { rank: character.level }, character);
}

/**
 * Whether a `rankIsLevel` effect the character switches on by hand takes its number from the sheet level (the character holds the source:
 * the feat, or the water aura junction). Then the picker has nothing to ask: the Level select would be ignored by the recalculation.
 */
export function effectFollowsSheetLevel(def: EffectDef, character: Character): boolean {
    return !!def.rankIsLevel && ownEffectMinLevel(def, character) !== undefined;
}

/** Picks currently made, as `<rollOption>` -> value (what predicates of the effect's rules read) */
export function effectPickedRollOptions(def: EffectDef, choices: Record<string, string> | undefined): Record<string, string> {
    const out: Record<string, string> = {};
    for (const c of def.choices) {
        const value = choices?.[c.flag];
        if (c.rollOption && value !== undefined) out[c.rollOption] = value;
    }
    return out;
}

/**
 * Roll options the character's sheet sets by itself (a feat's unconditional RollOption: Defensive Armaments' `weapon-parry`): the facts a choice's
 * bare predicate atom is checked against. Built by `effectChoiceFacts(character)` (effectChoiceFacts.ts; this module cannot import activeRules.ts).
 * Without it (no sheet at hand: the GM applying an effect, an ally's offer) the sheet has no such fact, so those choices are not asked.
 */
export type ChoiceFacts = ReadonlySet<string>;

function choiceApplies(choice: EffectChoice, picks: Record<string, string>, facts?: ChoiceFacts): boolean {
    if (choice.predicate === undefined) return true;
    const atoms = Array.isArray(choice.predicate) ? choice.predicate : [choice.predicate];
    for (const atom of atoms) {
        if (typeof atom !== 'string') continue;
        const sep = atom.lastIndexOf(':');
        // A bare atom (`weapon-parry` of the Parry effect's weapon-bonus question) is a fact of the sheet that this effect's own picks do not set: it holds
        // only if the character's sheet has it (a feat's own RollOption); with no sheet at hand the choice is not asked
        if (sep <= 0) { if (!(atom in picks) && !facts?.has(atom)) return false; continue; }
        const option = atom.slice(0, sep);
        if (option in picks && picks[option] !== atom.slice(sep + 1)) return false;
    }
    return true;
}

/**
 * Truth of a predicate node about the picks of this effect: true/false when it only reads `<rollOption>:<value>` atoms
 * of a roll option the effect's ChoiceSets set, undefined when it reads anything else (then it is never held against an option).
 */
function predicateHolds(node: unknown, picks: Record<string, string>): boolean | undefined {
    if (typeof node === 'string') {
        const sep = node.lastIndexOf(':');
        const option = sep > 0 ? node.slice(0, sep) : '';
        return option && option in picks ? picks[option] === node.slice(sep + 1) : undefined;
    }
    if (Array.isArray(node)) return allOf(node.map(n => predicateHolds(n, picks)));
    if (!node || typeof node !== 'object') return undefined;
    const rec = node as Record<string, unknown>;
    const list = (v: unknown): Array<boolean | undefined> => (Array.isArray(v) ? v : [v]).map(n => predicateHolds(n, picks));
    if ('not' in rec) { const v = predicateHolds(rec.not, picks); return v === undefined ? undefined : !v; }
    if ('nor' in rec) { const vs = list(rec.nor); return vs.includes(true) ? false : vs.every(v => v === false) ? true : undefined; }
    if ('or' in rec) { const vs = list(rec.or); return vs.includes(true) ? true : vs.every(v => v === false) ? false : undefined; }
    if ('and' in rec) return allOf(list(rec.and));
    return undefined;
}

function allOf(values: Array<boolean | undefined>): boolean | undefined {
    if (values.includes(false)) return false;
    return values.every(v => v === true) ? true : undefined;
}

/** Options of a choice still offered given the picks made (Chromatic Armor: the second colour cannot repeat the first) */
function availableOptions(choice: EffectChoice, picks: Record<string, string>): EffectChoice['options'] {
    return choice.options.filter(o => o.predicate === undefined || predicateHolds(o.predicate, picks) !== false);
}

/** ChoiceSets the player must answer: the ones whose own predicate holds given the earlier picks, with the options still allowed */
export function visibleEffectChoices(def: EffectDef, choices: Record<string, string> | undefined, facts?: ChoiceFacts): EffectChoice[] {
    const picks = effectPickedRollOptions(def, choices);
    return def.choices.filter(c => choiceApplies(c, picks, facts)).map(c => ({ ...c, options: availableOptions(c, picks) }));
}

/**
 * Makes a set of picks consistent, choice by choice in order: the picks that stopped applying are dropped and a pick that is
 * no longer allowed (or missing) becomes the first allowed option. Changing the first colour of Chromatic Armor to the one
 * already used by the second therefore moves the second to the next free colour.
 */
export function normalizeEffectChoices(def: EffectDef, choices: Record<string, string> | undefined, facts?: ChoiceFacts): Record<string, string> {
    const out: Record<string, string> = {};
    const picks: Record<string, string> = {};
    for (const c of def.choices) {
        if (!choiceApplies(c, picks, facts)) continue;
        const options = availableOptions(c, picks);
        const current = choices?.[c.flag];
        const value = options.find(o => o.value === current)?.value ?? options[0]?.value;
        if (value === undefined) continue;
        out[c.flag] = value;
        if (c.rollOption) picks[c.rollOption] = value;
    }
    return out;
}

/** First allowed option of every visible choice (used as the starting point of the picker, and by tests) */
export function defaultEffectChoices(def: EffectDef, facts?: ChoiceFacts): Record<string, string> {
    return normalizeEffectChoices(def, undefined, facts);
}

/** Whether every visible choice of the effect has a valid pick */
export function effectChoicesComplete(def: EffectDef, choices: Record<string, string> | undefined, facts?: ChoiceFacts): boolean {
    return visibleEffectChoices(def, choices, facts).every(c => c.options.some(o => o.value === choices?.[c.flag]));
}

// `@item.origin.level` = level of whoever makes the effect (the kineticist for an impulse effect): for an effect whose number is a
// creature level (`rankIsLevel`) the picked number is that level, so it is substituted like `@item.level`
const ITEM_LEVEL = /@item\.(?:origin\.)?level\b/g;
const ITEM_SELECTION = /@item\.flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)/g;

export function substituteFormula(value: unknown, level: number, choices: Record<string, string>): unknown {
    if (typeof value !== 'string') return value;
    return value
        .replace(ITEM_LEVEL, String(level))
        .replace(ITEM_SELECTION, (match, flag: string) => (choices[flag] !== undefined && /^-?\d+(\.\d+)?$/.test(choices[flag]) ? choices[flag] : match));
}

export interface EffectInstance {
    def: EffectDef;
    /** The rules the sheet applies, with `@item.level` and numeric picks substituted */
    rules: EffectRule[];
    /** ChoiceSet picks by flag, for `{item|flags...rulesSelections.<flag>}` references */
    selections: Record<string, unknown>;
    itemLevel: number;
}

export function instantiateEffect(effect: ActiveEffect, character?: Character): EffectInstance | undefined {
    const def = getEffectById(effect.effectId);
    if (!def) return undefined;
    const choices = effect.choices ?? {};
    const { level: itemLevel, active } = effectLevelOnSheet(def, effect, character);
    const rules = !active ? [] : withMutantInnervation(withoutSuppressedDrawbacks(effectRulesOf(def, itemLevel, choices), def, effect, character), def, character);
    return { def, rules, selections: { ...choices }, itemLevel };
}

/** `GrantItem` of a condition (`Compendium.pf2e.conditionitems.Item.<Name>`) */
export function isConditionGrant(rule: { key?: unknown; uuid?: unknown }): boolean {
    // Not the reminders (Core Cannon: Immobilized changes no number): they stay text
    return rule.key === 'GrantItem' && typeof rule.uuid === 'string' && /Compendium\.pf2e\.conditionitems\.Item\./.test(rule.uuid) && !REMINDER_ONLY_CONDITIONS.has(conditionSlugOfUuid(rule.uuid));
}

const PICKED_WEAPON_SELECTOR = /^\{item\|flags\.(?:pf2e|system)\.rulesSelections\.[\w-]+\}-(?:damage|attack|attack-roll)$/;
const namesPickedWeapon = (rule: EffectRule): boolean => [rule.selector, rule.selectors].flat().some(s => typeof s === 'string' && PICKED_WEAPON_SELECTOR.test(s));

/**
 * The rules of an effect that the sheet applies, with `@item.level` and numeric picks substituted.
 * `allyExtraRules` (hand-written ally catalog entries only): also `MultipleAttackPenalty` and `DamageDice`, whose dice number can hold `@item.level`.
 */
export function effectRulesOf(def: EffectDef, itemLevel: number, choices: Record<string, string>): EffectRule[] {
    return def.rules
        // A rule on the weapon the player picked (`{item|flags…}-damage`) is read per Strike by weaponChoiceEffects.ts, never as a rule of the whole sheet
        .filter(rule => !namesPickedWeapon(rule))
        // A degree adjustment is read by the roll (situationalEffects.ts: tick, or applied on its own when it has no condition); not part of EFFECT_RULE_KEYS (accepted ally rules).
        // The same for RollTwice (fortune / misfortune): a tick on the roll of its selector (situationalEffects.ts), never an always-on number
        // A plain roll option (`core-cannon`) is set just by the effect being on (isPlainRollOption)
        // A condition the effect puts on the character (Enlarge: Clumsy 1, Leaden Steps, Divine Vessel) is read by grantedConditions.ts as a derived condition, with the effect as source
        .filter(rule => EFFECT_RULE_KEYS.has(String(rule.key)) || rule.key === 'AdjustDegreeOfSuccess' || rule.key === 'RollTwice' || isAcBonusSuppression(rule) || isPlainRollOption(rule) || isConditionGrant(rule)
            // A size the effect gives (Enlarge: Large / Huge): read by getCharacterSize and getCharacterReach (size and reach), like the size rules of a feat
            || rule.key === 'CreatureSize'
            // A longer reach (Bendy-Arm Mutagen): read by getCharacterReach
            || (rule.key === 'ActiveEffectLike' && rule.path === 'system.attributes.reach.base')
            // The Bulk limits an effect changes (Cognitive Mutagen): read by getBulkLimitAddends
            || isBulkLimitRule(rule)
            || (!!def.allyExtraRules && ALLY_EXTRA_RULE_KEYS.has(String(rule.key)))
            || !!LIBRARY_EXTRA_RULE_KEYS[def.name]?.has(String(rule.key)))
        .map(rule => ({
            ...rule,
            ...(rule.value !== undefined ? { value: substituteFormula(rule.value, itemLevel, choices) } : {}),
            ...(def.allyExtraRules && rule.diceNumber !== undefined ? { diceNumber: substituteFormula(rule.diceNumber, itemLevel, choices) } : {}),
        }));
}

/** `<rollOption>` -> pick of every switched-on effect (read by `buildSheetFacts` for predicates like `elemental-absorption:water`) */
export function effectRollOptions(character: Character, facts?: ChoiceFacts): Record<string, string> {
    const out: Record<string, string> = {};
    for (const effect of character.activeEffects ?? []) {
        const def = getEffectById(effect.effectId);
        // Only the picks of questions that are asked count: a pick saved for a choice that does not apply (Parry's `parry-bonus-upgrade: yes` on a sheet that
        // has no `weapon-parry`) is ignored. `facts` = the sheet's own roll options (buildSheetFacts reads the picks twice: before them, without, and after)
        if (def) Object.assign(out, effectPickedRollOptions(def, shownChoices(def, effect.choices, facts)));
    }
    return out;
}

/** The picks of the choices that are visible (asked) now; a saved pick of a choice that does not apply is dropped. */
function shownChoices(def: EffectDef, choices: Record<string, string> | undefined, facts?: ChoiceFacts): Record<string, string> | undefined {
    if (!choices || def.choices.every(c => c.predicate === undefined)) return choices;
    const visible = new Set(visibleEffectChoices(def, choices, facts).map(c => c.flag));
    return Object.fromEntries(Object.entries(choices).filter(([flag]) => visible.has(flag) || !def.choices.some(c => c.flag === flag)));
}

/** A new switched-on effect with the player's picks */
export function createActiveEffect(def: EffectDef, id: string, opts: { rank?: number; choices?: Record<string, string> } = {}): ActiveEffect {
    return {
        id,
        effectId: def.id,
        ...(def.rankable ? { rank: opts.rank ?? def.level } : {}),
        ...(def.choices.length > 0 && opts.choices ? { choices: opts.choices } : {}),
    };
}
