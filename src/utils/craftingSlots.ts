/**
 * Daily-crafting "entries" (Foundry `system.crafting.entries.<entry>.maxSlots|batchSize`): Advanced Alchemy,
 * Snare Specialist, Gadget Specialist, Talisman Esoterica, Witch cauldron, archetype entries...
 * The feats that grow them are `ActiveEffectLike` rules; this applies them (Foundry priority order:
 * multiply, add, downgrade, upgrade, override) to a base value supplied by the caller.
 */
import type { Character } from '../types';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules, type SheetFacts } from './activeRules';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';
import { evaluateFormula, type FormulaContext } from './formulaEvaluator';
import { classes } from '../data';
import { classViews } from './classFeatureOf';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { getAbilityModifier } from './abilityModifier';

const PROF_RANK: Record<string, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };
const MODE_ORDER = ['multiply', 'add', 'downgrade', 'upgrade', 'override'];

function evalValue(value: unknown, character: Character, timesTaken: number): number | undefined {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string') return undefined;
    const abilityMod = (k: string) => getAbilityModifier(((character.abilityScores as unknown) as Record<string, number>)[k]);
    let f = value.replace(/@item\.timesTaken/g, String(timesTaken));
    f = f.replace(/@actor\.(?:system\.)?abilities\.(\w+)\.mod/g, (_m, k: string) => String(abilityMod(k)));
    f = f.replace(/@actor\.system\.skills\.(\w+)\.rank/g, (_m, k: string) => {
        const s = (character.skills || []).find(x => x.name.toLowerCase() === k.toLowerCase());
        return String(PROF_RANK[s?.proficiency ?? 'untrained'] ?? 0);
    });
    const r = Number(evaluateFormula(f, { actor: { level: character.level } } as FormulaContext));
    return isNaN(r) ? undefined : r;
}

/**
 * Value of `system.crafting.entries.<entry>.<field>` after the active feat rules, starting from `base`.
 * `timesTaken` = how many times the feat is on the character (Foundry `@item.timesTaken`).
 */
export function getCraftingEntryValue(character: Character, entry: string, field: 'maxSlots' | 'batchSize', base: number): number {
    const path = `system.crafting.entries.${entry}.${field}`;
    // A predicated rule counts only when the sheet passes it (Snarecrafter Dedication: Survival only for `class:ranger`, first or second class)
    let facts: SheetFacts | undefined;
    const passes = (predicate: unknown) => predicate === undefined || evaluateSheetPredicate(predicate, facts ??= buildSheetFacts(character)) === 'pass';
    const matches = getActiveRules(character, ['ActiveEffectLike']).filter(r => r.rule.path === path && passes(r.rule.predicate));
    const ordered = [...matches].sort((a, b) => MODE_ORDER.indexOf(String(a.rule.mode)) - MODE_ORDER.indexOf(String(b.rule.mode)));
    let result = base;
    const seen = new Set<string>();
    for (const { rule, source } of ordered) {
        // each feat entry carries its own rules; a repeated feat shows up once per take, so count takes explicitly
        const key = `${source.id}|${String(rule.mode)}|${JSON.stringify(rule.value)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        // effective: a copy that gives nothing (non-repeatable, also granted by an origin) is not a second take
        const timesTaken = Math.max(1, getEffectiveFeats(character).filter(f => f.featId === source.id).length);
        const v = evalValue(rule.value, character, timesTaken);
        if (v === undefined) continue;
        switch (rule.mode) {
            case 'multiply': result *= v; break;
            case 'add': result += v; break;
            case 'downgrade': result = Math.min(result, v); break;
            case 'upgrade': result = Math.max(result, v); break;
            case 'override': result = v; break;
        }
    }
    return result;
}

export function getMunitionSlots(character: Character): number {
    const ability = getActiveRules(character, ['CraftingAbility']).find(({ source, rule }) =>
        source.slug === 'munitions-crafter' && rule.slug === 'advanced-alchemy' && rule.isDailyPrep === true);
    return ability ? evalValue(ability.rule.maxSlots, character, 1) ?? 0 : 0;
}

/** Herbalist's daily batch: modern data uses maxSlots; older entries use batchSize.
 * These are item counts, not a multiplier (four items, not four batches of four).
 */
export function getHerbalItemBatchSize(character: Character): number {
    const ability = getActiveRules(character, ['CraftingAbility']).find(({ source, rule }) =>
        source.slug === 'herbalist-dedication' && rule.slug === 'advanced-alchemy' && rule.isDailyPrep === true);
    if (!ability) return 0;
    const base = evalValue(ability.rule.maxSlots ?? ability.rule.batchSize, character, 1) ?? 4;
    const slots = getCraftingEntryValue(character, 'advancedAlchemy', 'maxSlots', base);
    const batchSize = getCraftingEntryValue(character, 'advancedAlchemy', 'batchSize', slots);
    return Math.max(0, Math.floor(batchSize) - (character.crafting?.herbalistPreparationsInWilderness === false ? 2 : 0));
}

/**
 * Snares prepared each day (Snare Specialist / Snarecrafter Dedication): base 4, 2 x Crafting rank
 * (6 master, 8 legendary), then the feat rules (Ubiquitous Snares and Plentiful Snares `multiply` x2).
 * `entry` is the Foundry crafting entry key the feat rules target.
 */
export function getPreparedSnareSlots(character: Character, entry: 'snareSpecialist' | 'snarecrafter'): number {
    const rank = PROF_RANK[(character.skills || []).find(s => s.name.toLowerCase() === 'crafting')?.proficiency ?? 'untrained'] ?? 0;
    return getCraftingEntryValue(character, entry, 'maxSlots', Math.max(4, 2 * rank));
}

export interface PreparedSnareEntry { entry: 'snareSpecialist' | 'snarecrafter'; slots: number }

/**
 * Daily prepared-snare entries the character actually owns. Snare Crafting alone only grants formulas,
 * the daily preparation comes from Snare Specialist (Ranger) and/or Snarecrafter Dedication.
 */
export function getPreparedSnareEntries(character: Character): PreparedSnareEntry[] {
    const entries: PreparedSnareEntry[] = [];
    // Con effetto (livello della voce <= livello del PG): sotto il livello del talento niente trappole preparate
    if (characterHasEffectiveFeatId(character, 'snare-specialist') || characterHasEffectiveFeatId(character, '0haS0qXR9xTYKoTG')) {
        entries.push({ entry: 'snareSpecialist', slots: getPreparedSnareSlots(character, 'snareSpecialist') });
    }
    if (characterHasEffectiveFeatId(character, 'snarecrafter-dedication') || characterHasEffectiveFeatId(character, '4MUbwilvb9dI0X59')) {
        entries.push({ entry: 'snarecrafter', slots: getPreparedSnareSlots(character, 'snarecrafter') });
    }
    return entries;
}

/**
 * Snarecrafter Dedication: "the DC of any saving throw [a snare] requires uses the higher of your class DC or the snare's DC".
 * The class DC to compare with (Dual Class: the higher of the two); `undefined` without the Dedication.
 */
export function getSnarecrafterClassDC(character: Character): number | undefined {
    if (!getPreparedSnareEntries(character).some(e => e.entry === 'snarecrafter')) return undefined;
    const dcs = classViews(character).map(view =>
        calculateClassDCWithConditions(view, normalizeKeyAbilityOptions(classes.find(c => c.id === view.classId)?.keyAbility))?.value ?? 0);
    return Math.max(...dcs) || undefined;
}

/**
 * Temporary gadgets created each day with Gadget Specialist (inventor): max(2, Crafting rank)
 * (3 master, 4 legendary), +2 for each Ubiquitous Gadgets taken (the feat can be taken twice from level 14).
 * Returns 0 without Gadget Specialist.
 */
export function getPreparedGadgetSlots(character: Character): number {
    if (!characterHasEffectiveFeatId(character, 'DQN7YC7s7T0pL6Aa')) return 0;
    const rank = PROF_RANK[(character.skills || []).find(s => s.name.toLowerCase() === 'crafting')?.proficiency ?? 'untrained'] ?? 0;
    const base = getCraftingEntryValue(character, 'gadgetSpecialist', 'maxSlots', Math.max(2, rank));
    // getCraftingEntryValue counts a repeated feat once: add the extra Ubiquitous Gadgets takes by hand
    const takes = getEffectiveFeats(character).filter(f => (featIdMatches(f.featId, 'ny0nfGTDUE4p8TtO')) && f.level <= character.level).length;
    return base + 2 * Math.max(0, takes - 1);
}
