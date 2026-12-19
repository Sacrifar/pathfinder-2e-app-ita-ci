/**
 * The bonuses and penalties that reach a minion (animal companion, familiar, construct, summoned creature): its own effects and conditions
 * (`Character.minionStates`), the auras of the character and what the character gives to «you and your allies». Minions are allies; they are
 * not in the character's statistics, so their numbers are changed where they are shown (minionView.ts), never in the calculators
 * (companionStats.ts must not import this module: allyOffers reaches it back).
 * Flat modifiers change the numbers; resistances, weaknesses and immunities join the minion's own (minionDefenses.ts);
 * everything else stays the text of the card.
 */
import type { AbilityName, ActiveEffect, BonusType, Character, MinionCondition, Pet } from '../types/character';
import type { EffectDef, EffectRule } from '../data/effectLibrary';
import { effectBaseName, effectNameIt, getEffectById } from '../data/effectLibrary';
import { getAllyBuffEntry, ALLY_BUFF_CATALOG, allyRulesEffectId } from '../data/allyBuffCatalog';
import { getConditions, getFeats, getSpells } from '../data/pf2e-loader';
import { getConditionNameIt } from '../data/translations';
import { getAllyOffers, ownCardEffect, resolveAllyBuff, type AllyBuffEntry } from './allyOffers';
import { effectLevelOnSheet, effectPickedRollOptions, effectRulesOf, substituteFormula } from './effectInstances';
import { evaluateFormula } from './formulaEvaluator';
import { getActiveRules } from './activeRules';
import { isToggleOn } from './situationalToggles';
import { activeFamiliarAbilityIds } from './familiarEffects';
import { addMinionEffect, getMinionState } from './minionStates';
import { timedLibraryEffect } from './compositionDuration';
import { ruleTypes } from './recalcDefenses';
import { hasDefenses, highestDefenses, noDefenses, type MinionDefenses } from './minionDefenses';
import {
    calculateConditionPenalties, combineSelectedBuffs, getACPenaltyParts, getAttackPenaltyParts, getConditionSlug,
    getDamagePenaltyParts, getPerceptionPenaltyParts, getSavePenaltyParts, getSkillPenaltyParts,
    type ConditionPenaltyParts,
} from './conditionModifiers';

/** What decides what a minion can receive */
export interface MinionNature {
    level: number;
    /** Immune to mental effects */
    mindless: boolean;
    /** Understands a language: linguistic effects reach it */
    speaks: boolean;
    /** Condition and trait slugs it is immune to */
    immunities: readonly string[];
}

/** The familiar ability that lets it understand and speak a language (Player Core, «Familiars») */
const SPEECH_ABILITY = 'fam_speech';

/** Animal companions, familiars and summoned creatures; not the eidolon (not a minion) */
export function getPetNature(master: Character, pet: Pet): MinionNature {
    const level = master.level || 1;
    if (pet.type === 'familiar') {
        const data = pet.data as Parameters<typeof activeFamiliarAbilityIds>[0];
        return { level, mindless: false, speaks: activeFamiliarAbilityIds(data, master).has(SPEECH_ABILITY), immunities: [] };
    }
    if (pet.type === 'summon') {
        const statblock = (pet.data as { statblock: { level: number; traits: string; immunities: string; languages: string } }).statblock;
        const list = (text: string) => (text || '').toLowerCase().split(/[,;]/).map(s => s.trim()).filter(Boolean);
        const immunities = list(statblock.immunities);
        return {
            level: statblock.level,
            mindless: list(statblock.traits).includes('mindless') || immunities.includes('mental'),
            speaks: list(statblock.languages).length > 0,
            immunities,
        };
    }
    // An animal does not understand a language (Player Core, «Animal Companions»)
    return { level, mindless: false, speaks: false, immunities: [] };
}

/** The construct companion: no mind immunity (roughly as intelligent as an animal); a language only with Miracle Gears */
export function getConstructNature(master: Character, stats: { immunities: readonly string[]; miracle?: { language?: string } }): MinionNature {
    return { level: master.level || 1, mindless: false, speaks: !!stats.miracle?.language, immunities: stats.immunities };
}

// ---------------------------------------------------------------- where the modifiers come from

export interface MinionModifier {
    selectors: string[];
    type: BonusType;
    value: number;
    /** A condition the sheet cannot know: counts only when its box is ticked */
    tickKey?: string;
    ticked?: boolean;
    /** The atoms of that condition, for the label of the box */
    atoms?: string[];
}

export interface MinionCard {
    /** Instance id of an own effect, or the key of the catalog entry */
    key: string;
    /** `card`: put on this minion (removable); `aura` and `offer`: from the character, for as long as it holds there */
    kind: 'card' | 'aura' | 'offer';
    name: string;
    /** Library effect of an own card, for its Italian name */
    def?: EffectDef;
    nameIt?: string;
    effect?: ActiveEffect;
    /** Why the effect does not reach this minion */
    blocked?: 'mindless' | 'language';
    modifiers: MinionModifier[];
    defenses: MinionDefenses;
}

type Traits = NonNullable<AllyBuffEntry['traits']>;

/** Mental and linguistic of a library effect: from its catalog entry, else from the spell or feat that grants it */
function effectTraits(def: EffectDef): Traits {
    const entry = ALLY_BUFF_CATALOG.find(e => (e.source.type === 'library' ? e.source.effectId === def.id : allyRulesEffectId(e.key) === def.id));
    if (entry) return entry.traits ?? [];
    const found = new Set<Traits[number]>();
    for (const source of def.sources ?? []) {
        const origin = source.kind === 'spell' ? getSpells().find(s => s.name === source.name)
            : source.kind === 'feat' ? getFeats().find(f => f.name === source.name) : undefined;
        for (const trait of origin?.traits ?? []) if (trait === 'mental' || trait === 'linguistic') found.add(trait);
    }
    return [...found];
}

const blockedBy = (traits: Traits, nature: MinionNature): MinionCard['blocked'] =>
    traits.includes('mental') && nature.mindless ? 'mindless' : traits.includes('linguistic') && !nature.speaks ? 'language' : undefined;

/** True, false, or unknown (`undefined`): the sheet knows only the choices of the effect, not the situation of the roll */
function holds(predicate: unknown, picked: Record<string, string>): boolean | undefined {
    if (typeof predicate === 'string') {
        const at = predicate.lastIndexOf(':');
        if (at < 0 || picked[predicate.slice(0, at)] === undefined) return undefined;
        return picked[predicate.slice(0, at)] === predicate.slice(at + 1);
    }
    if (Array.isArray(predicate)) {
        const results = predicate.map(p => holds(p, picked));
        return results.includes(false) ? false : results.includes(undefined) ? undefined : true;
    }
    const node = (predicate ?? {}) as Record<string, unknown>;
    const not = (value: boolean | undefined) => (value === undefined ? undefined : !value);
    const any = (list: unknown) => {
        const results = (Array.isArray(list) ? list : []).map(p => holds(p, picked));
        return results.includes(true) ? true : results.includes(undefined) ? undefined : false;
    };
    if ('or' in node) return any(node.or);
    if ('nor' in node) return not(any(node.nor));
    if ('and' in node) return holds(node.and, picked);
    if ('nand' in node) return not(holds(node.nand, picked));
    if ('not' in node) return not(holds(node.not, picked));
    return undefined;
}

/** The string atoms of a predicate, in the order written (the label of the box) */
function atomsOf(predicate: unknown): string[] {
    if (typeof predicate === 'string') return [predicate];
    if (Array.isArray(predicate)) return predicate.flatMap(atomsOf);
    return predicate && typeof predicate === 'object' ? Object.values(predicate).flatMap(atomsOf) : [];
}

const BONUS_TYPES: Record<string, BonusType> = { status: 'status', circumstance: 'circumstance', item: 'item', untyped: 'penalty' };

function flatModifiers(rules: readonly EffectRule[], level: number, key: string, picked: Record<string, string>, ticks: readonly string[]): MinionModifier[] {
    return rules.flatMap((rule, index): MinionModifier[] => {
        if (rule.key !== 'FlatModifier') return [];
        const type = BONUS_TYPES[String(rule.type ?? 'untyped')];
        const raw = rule.value;
        const value = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(evaluateFormula(raw, { actor: { level } })) : NaN;
        const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
        if (!type || !Number.isFinite(value) || value === 0 || selectors.length === 0) return [];
        const result = rule.predicate === undefined ? true : holds(rule.predicate, picked);
        if (result === false) return [];
        if (result === true) return [{ selectors, type, value }];
        const tickKey = `${key}|${index}`;
        return [{ selectors, type, value, tickKey, ticked: ticks.includes(tickKey), atoms: atomsOf(rule.predicate).filter(a => !a.includes('oath-trait')) }];
    });
}

/**
 * Resistances, weaknesses and immunities of the rules of a card, resolved with its picks. A rule with a situation the picks
 * do not decide (the kineticist's own junction on Thermal Nimbus) is left to the text of the card.
 */
function defensesOf(rules: readonly EffectRule[], level: number, picked: Record<string, string>, choices: Record<string, string>): MinionDefenses {
    const out = noDefenses();
    for (const rule of rules) {
        const list = rule.key === 'Resistance' ? out.resistances : rule.key === 'Weakness' ? out.weaknesses : rule.key === 'Immunity' ? out.immunities : undefined;
        // A minion has no boxes like the character's `self:effect:` ones: they are off (the Oath's reaction bonus)
        if (!list || (rule.predicate !== undefined && holds(rule.predicate, { 'self:effect': '', ...picked }) !== true)) continue;
        const raw = rule.value;
        const value = rule.key === 'Immunity' ? undefined
            : typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(evaluateFormula(raw, { actor: { level } })) : NaN;
        if (value !== undefined && !(value > 0)) continue;
        const exceptions = Array.isArray(rule.exceptions) ? rule.exceptions.filter((e): e is string => typeof e === 'string') : [];
        for (const type of ruleTypes(rule.type, choices, rule.label, {}, rule.definition)) {
            list.push({
                type, ...(value ? { value } : {}), ...(exceptions.length ? { exceptions } : {}),
                ...(rule.type === 'custom' ? { situational: true } : {}),
            });
        }
    }
    return out;
}

/** A continuous aura reaches the allies only while its switch on the character's sheet is on: one switch for everybody */
function auraSwitchedOn(master: Character, entry: AllyBuffEntry): boolean {
    if (entry.key.startsWith('aura:champion:')) return isToggleOn(master, 'self:effect:champions-aura');
    if (entry.key.startsWith('aura:kineticist:')) return isToggleOn(master, 'self:effect:kinetic-aura');
    if (entry.source.type !== 'library') return true;
    const name = getEffectById(entry.source.effectId)?.name;
    if (!name) return true;
    const derived = getActiveRules(master).filter(r => r.fromAura === effectBaseName(name));
    if (derived.length === 0) return true;
    return derived.some(r => (Array.isArray(r.rule.predicate) ? r.rule.predicate : [])
        .every(atom => typeof atom !== 'string' || !atom.startsWith('self:effect:') || isToggleOn(master, atom)));
}

interface Shared {
    entry: AllyBuffEntry;
    kind: 'aura' | 'offer';
    rank?: number;
    choices?: Record<string, string>;
}

/** What the character gives to its minions without being asked: auras, compositions, and what covers «you and your allies» or all the allies in an area */
function sharedWithMinions(master: Character): Shared[] {
    const out: Shared[] = [];
    for (const offer of getAllyOffers(master)) {
        const entry = getAllyBuffEntry(offer.key);
        if (!entry) continue;
        if (entry.category === 'aura') {
            if (auraSwitchedOn(master, entry)) out.push({ entry, kind: 'aura', rank: offer.rank, choices: offer.choices });
        } else if (entry.category === 'composition' || entry.includesSelf || entry.areaAllies) {
            out.push({ entry, kind: 'offer', rank: offer.rank, choices: offer.choices });
        }
    }
    // Switched on from the character's own cards without offering it (no session): it is the same «you and your allies»
    const offered = new Set(out.map(s => s.entry.key));
    const own = (master.activeEffects ?? []).filter(e => !e.fromAlly);
    if (own.length === 0) return out;
    for (const entry of ALLY_BUFF_CATALOG) {
        if (offered.has(entry.key) || (entry.category !== 'composition' && !entry.includesSelf && !entry.areaAllies)) continue;
        // A stance of the kinetic aura is lit from the own bar with the very effect its allies receive
        const def = ownCardEffect(entry) ?? (entry.areaAllies && entry.source.type === 'library' ? getEffectById(entry.source.effectId) : undefined);
        const card = def ? own.find(e => e.effectId === def.id) : undefined;
        if (card) out.push({ entry, kind: 'offer', rank: card.rank ?? (entry.rankIsLevel ? master.level : undefined), choices: card.choices });
    }
    return out;
}

/** The name of a card in the sheet language */
export function minionCardName(card: MinionCard, language: string): string {
    if (language !== 'it') return card.name;
    return card.nameIt ?? (card.def ? effectNameIt(card.def) : undefined) ?? card.name;
}

/** The name of a condition in the sheet language, from the id of the data (or the slug of an older save) */
export function minionConditionName(id: string, language: string): string {
    const def = getConditions().find(c => c.id === id);
    if (!def) return id;
    return (language === 'it' ? getConditionNameIt(getConditionSlug(id)) : undefined) ?? def.name;
}

/** What the numbers count, by name: for a reader without the boxes of the card (the printed sheet) */
export function countedOnMinion(n: MinionNumbers, language: string): string[] {
    return [
        ...n.conditions.filter(c => !c.immune).map(c => `${minionConditionName(c.id, language)}${c.value ? ` ${c.value}` : ''}`),
        ...n.cards.filter(card => card.modifiers.some(m => !m.tickKey || m.ticked)
            || [...card.defenses.resistances, ...card.defenses.weaknesses, ...card.defenses.immunities].some(d => !d.situational))
            .map(card => minionCardName(card, language)),
    ];
}

/** An effect picked from the library put on the minion, with the counter its written duration gives (as on the character's own cards) */
export function activateMinionEffect(character: Character, minionId: string, effect: ActiveEffect): Character {
    return addMinionEffect(character, minionId, timedLibraryEffect({ ...character, activeEffects: getMinionState(character, minionId).effects ?? [] }, effect));
}

/** Everything that applies to this minion, its own cards first */
export function getMinionCards(master: Character, minionId: string, nature: MinionNature): MinionCard[] {
    const state = getMinionState(master, minionId);
    const ticks = state.ticks ?? [];
    const cards: MinionCard[] = [];
    const ownEffects = new Set<string>();

    for (const effect of state.effects ?? []) {
        const def = getEffectById(effect.effectId);
        if (!def) continue;
        // An ally's card does not hide what the character gives: the two can differ in rank, the higher one counts
        if (!effect.fromAlly) ownEffects.add(def.id);
        const choices = effect.choices ?? {};
        const { level, active } = effectLevelOnSheet(def, effect, master);
        const blocked = blockedBy(effect.fromAlly ? getAllyBuffEntry(effect.fromAlly.key)?.traits ?? [] : effectTraits(def), nature);
        const rules = blocked || !active ? [] : effectRulesOf(def, level, choices);
        const picked = effectPickedRollOptions(def, choices);
        const modifiers = flatModifiers(rules, nature.level, effect.id, picked, ticks);
        const nameIt = effect.fromAlly ? getAllyBuffEntry(effect.fromAlly.key)?.nameIt : undefined;
        cards.push({ key: effect.id, kind: 'card', name: def.name, ...(nameIt ? { nameIt } : {}), def, effect, blocked, modifiers, defenses: defensesOf(rules, nature.level, picked, choices) });
    }

    for (const { entry, kind, rank, choices: offered } of sharedWithMinions(master)) {
        const def = entry.source.type === 'library' ? getEffectById(entry.source.effectId) : undefined;
        if (def && ownEffects.has(def.id)) continue;
        const resolved = resolveAllyBuff(entry);
        if (!resolved) continue;
        const level = rank ?? resolved.level;
        const choices: Record<string, string> = { ...offered, ...entry.fixedChoices };
        const rules = def ? effectRulesOf(def, level, choices)
            : resolved.rules.map(r => (r.value === undefined ? r : { ...r, value: substituteFormula(r.value, level, choices) as EffectRule['value'] }));
        const picked: Record<string, string> = {};
        for (const choice of def?.choices ?? entry.choices ?? []) {
            const value = choices[choice.flag];
            if (choice.rollOption && value !== undefined) picked[choice.rollOption] = value;
        }
        const blocked = blockedBy(entry.traits ?? [], nature);
        cards.push({
            key: entry.key, kind, name: entry.name, nameIt: entry.nameIt, blocked,
            modifiers: blocked ? [] : flatModifiers(rules, nature.level, entry.key, picked, ticks),
            defenses: blocked ? noDefenses() : defensesOf(rules, nature.level, picked, choices),
        });
    }
    return cards;
}

// ---------------------------------------------------------------- numbers

export interface MinionConditionRow extends MinionCondition {
    /** The minion is immune: listed, not applied */
    immune: boolean;
}

export type MinionCheck = 'ac' | 'fortitude' | 'reflex' | 'will' | 'perception';

/** A bonus already written in the numbers being changed (a statblock): the same type does not add up with it */
export interface BakedBonus { type: BonusType; bonus: number }

/** What changes on each number of the minion, stacking rules applied: every function returns the difference to add */
export interface MinionNumbers {
    cards: MinionCard[];
    conditions: MinionConditionRow[];
    /** What the cards give, the highest per type: it joins the minion's own (minionDefenses.ts) */
    defenses: MinionDefenses;
    check(stat: MinionCheck, baked?: readonly BakedBonus[]): number;
    attack(ability: AbilityName, ranged: boolean, baked?: readonly BakedBonus[]): number;
    damage(ranged: boolean): number;
    skill(name: string, ability: AbilityName, baked?: readonly BakedBonus[]): number;
    spellAttack(baked?: readonly BakedBonus[]): number;
    spellDc(): number;
    /** Nothing changes any number */
    none: boolean;
}

const CHECK_SELECTORS: Record<MinionCheck, string[]> = {
    ac: ['ac', 'dex-based', 'all'],
    fortitude: ['fortitude', 'saving-throw', 'all-saves', 'con-based', 'all'],
    reflex: ['reflex', 'saving-throw', 'all-saves', 'dex-based', 'all'],
    will: ['will', 'saving-throw', 'all-saves', 'wis-based', 'all'],
    perception: ['perception', 'perception-check', 'wis-based', 'all'],
};

export function getMinionNumbers(master: Character, minionId: string, nature: MinionNature): MinionNumbers {
    const cards = getMinionCards(master, minionId, nature);
    const conditions = (getMinionState(master, minionId).conditions ?? [])
        .map(c => ({ ...c, immune: nature.immunities.includes(getConditionSlug(c.id)) }));
    const penalties = calculateConditionPenalties(conditions.filter(c => !c.immune));
    const modifiers = cards.flatMap(c => c.modifiers).filter(m => !m.tickKey || m.ticked);

    const delta = (selectors: string[], parts: ConditionPenaltyParts, baked: readonly BakedBonus[] = []): number => {
        const matching = modifiers.filter(m => m.selectors.some(s => selectors.includes(s))).map(m => ({ type: m.type, bonus: m.value }));
        return combineSelectedBuffs([...matching, ...baked], 0, parts) - combineSelectedBuffs([...baked], 0);
    };
    const attackSelectors = (ability: AbilityName, ranged: boolean): string[] => [
        'attack', 'attack-roll', 'strike-attack-roll', 'unarmed-attack-roll', 'unarmed-attacks', 'all',
        ...(ranged ? ['ranged-attack-roll', 'ranged-strike-attack-roll'] : ['melee-attack-roll', 'melee-strike-attack-roll']),
        `${ability}-attack`, `${ability}-based`,
    ];
    const damageSelectors = (ranged: boolean): string[] => [
        'damage', 'strike-damage', 'attack-damage', 'unarmed-damage',
        ...(ranged ? ['ranged-damage', 'ranged-strike-damage'] : ['melee-damage', 'melee-strike-damage', 'str-damage']),
    ];

    const checkParts = (stat: MinionCheck): ConditionPenaltyParts =>
        stat === 'ac' ? getACPenaltyParts(penalties)
            : stat === 'perception' ? getPerceptionPenaltyParts(penalties)
                : getSavePenaltyParts(stat === 'fortitude' ? 'con' : stat === 'reflex' ? 'dex' : 'wis', penalties);

    const defenses: MinionDefenses = {
        resistances: highestDefenses(cards.flatMap(c => c.defenses.resistances)),
        weaknesses: highestDefenses(cards.flatMap(c => c.defenses.weaknesses)),
        immunities: highestDefenses(cards.flatMap(c => c.defenses.immunities)),
    };

    return {
        cards,
        conditions,
        defenses,
        check: (stat, baked) => delta(CHECK_SELECTORS[stat], checkParts(stat), baked),
        attack: (ability, ranged, baked) => delta(attackSelectors(ability, ranged), getAttackPenaltyParts(penalties, ability), baked),
        damage: ranged => delta(damageSelectors(ranged), getDamagePenaltyParts(penalties, !ranged)),
        skill: (name, ability, baked) => delta(['skill-check', name.toLowerCase(), `${ability}-based`, 'all'], getSkillPenaltyParts(ability, penalties), baked),
        spellAttack: baked => delta(['attack', 'attack-roll', 'spell-attack', 'spell-attack-roll', 'all'], getAttackPenaltyParts(penalties), baked),
        spellDc: () => delta(['spell-dc', 'all'], { status: penalties.all, other: 0 }),
        none: modifiers.length === 0 && conditions.every(c => c.immune) && !hasDefenses(defenses),
    };
}
