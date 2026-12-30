/**
 * Formula Evaluator for FoundryVTT-style Formulas
 *
 * This module provides a centralized system for evaluating formulas found in
 * FoundryVTT JSON data. Instead of manually parsing formulas in multiple places,
 * use this evaluator for consistent behavior.
 *
 * Supported formula patterns:
 * - @actor.level
 * - @actor.abilities.str.mod
 * - @item.level
 * - ternary(condition, trueValue, falseValue)
 * - btwn(value, min, max)
 * - gte(a, b) - greater than or equal
 * - lte(a, b) - less than or equal
 * - gt(a, b) - greater than
 * - lt(a, b) - less than
 * - btwn(v, min, max) - between, inclusive
 * - floor(x), ceil(x), round(x)
 * - max(a, b, ...), min(a, b, ...)
 * - clamp(value, min, max)
 * - Arithmetic: +, -, *, /, %
 *
 * Usage:
 * ```typescript
 * const context = {
 *     actor: { level: 10, abilities: { str: { mod: 4 } } },
 *     item: { level: 5 },
 * };
 *
 * const result = evaluateFormula('@actor.level + @actor.abilities.str.mod', context);
 * // result = 14
 * ```
 */

import type { Character } from '../types/character';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { getEffectiveReinforcingRune } from './baseRunes';
import { SHIELD_FUNDAMENTAL_RUNES } from '../data/shieldRunes';
import { getConditionSlug } from './conditionModifiers';
import { getShields } from '../data/pf2e-loader';
import { isArmorSuppressedByForm } from './armorSuppressionCore';
import { isProjection } from './projectionMark';
import { getAbilityModifier } from './abilityModifier';
import { getProficiencyBonusForRank } from './proficiencyBonus';

// ============================================================================
// CONTEXT TYPES
// ============================================================================

export interface FormulaContext {
    actor?: {
        level?: number;
        abilities?: {
            str?: { mod: number; value: number };
            dex?: { mod: number; value: number };
            con?: { mod: number; value: number };
            int?: { mod: number; value: number };
            wis?: { mod: number; value: number };
            cha?: { mod: number; value: number };
        };
        [key: string]: unknown;
    };
    item?: {
        level?: number;
        [key: string]: unknown;
    };
    [key: string]: unknown;
}

// ============================================================================
// FORMULA EVALUATION
// ============================================================================

/**
 * Evaluate a formula string with given context
 */
export function evaluateFormula(
    formula: string | number,
    context: FormulaContext
): number | string {
    // If already a number, return it
    if (typeof formula === 'number') {
        return formula;
    }

    // If empty or null, return 0
    if (!formula || formula.trim() === '') {
        return 0;
    }

    try {
        // Replace all @ variables with their values
        let processed = replaceVariables(formula, context);

        // Process functions
        processed = processFunctions(processed);

        // Evaluate arithmetic
        const result = evaluateArithmetic(processed);

        return result;
    } catch (error) {
        console.warn(`Failed to evaluate formula: ${formula}`, error);
        return 0;
    }
}

/**
 * Replace @variable references with their values
 */
function replaceVariables(formula: string, context: FormulaContext): string {
    let result = formula;

    // Match @path.to.value patterns
    const variablePattern = /@([\w.]+)/g;
    const matches = [...formula.matchAll(variablePattern)];

    for (const match of matches) {
        const path = match[1];
        const value = getNestedValue(context, path);

        if (value !== undefined) {
            // Replace the @variable with its value
            result = result.replace(match[0], String(value));
        } else if (/^actor\.flags\./.test(path)) {
            // An absent actor flag is just "not set": counters count from zero.
            result = result.replace(match[0], '0');
        } else if (/^(?:weapon|armor|shield)\./.test(path)) {
            // Rune/strike rules refer to the weapon or armor they are fitted to; evaluated without that item (sheet-wide
            // recalculation) they legitimately read 0. Debug level: it fired ~30 times per imported character.
            console.debug(`Formula variable not found: @${path}`);
            result = result.replace(match[0], '0');
        } else {
            console.warn(`Formula variable not found: @${path}`);
            result = result.replace(match[0], '0');
        }
    }

    return result;
}

/**
 * Get a nested value from an object using dot notation
 */
function getNestedValue(obj: unknown, path: string): unknown {
    const keys = path.split('.');
    let current = obj;

    for (const key of keys) {
        if (current === null || current === undefined) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[key];
    }

    return current;
}

/**
 * Process function calls in the formula
 */
function processFunctions(formula: string): string {
    let result = formula;

    // Process nested functions from innermost to outermost
    let hasChanges = true;
    let iterations = 0;
    const maxIterations = 100; // Prevent infinite loops

    while (hasChanges && iterations < maxIterations) {
        hasChanges = false;
        iterations++;

        // Plain parentheses with only arithmetic inside: floor((19 - 1) / 4) -> floor(18 / 4)
        result = result.replace(/(^|[^\w])\(([0-9+\-*/%. ]+)\)/g, (match, prefix, expr) => {
            hasChanges = true;
            return `${prefix}${evaluateArithmetic(expr.trim())}`;
        });

        // ternary(condition, trueValue, falseValue)
        result = result.replace(
            /ternary\(([^(),]+),([^(),]+),([^(),]+)\)/g,
            (match, cond, trueVal, falseVal) => {
                hasChanges = true;
                const condition = evaluateArithmetic(cond.trim());
                return condition ? trueVal.trim() : falseVal.trim();
            }
        );

        // eq(a, b)
        result = result.replace(/eq\(([^(),]+),([^(),]+)\)/g, (_match, a, b) => {
            hasChanges = true;
            return evaluateArithmetic(a.trim()) === evaluateArithmetic(b.trim()) ? '1' : '0';
        });

        // btwn(value, min, max): min <= value <= max (Deadly Aim)
        result = result.replace(/btwn\(([^(),]+),([^(),]+),([^(),]+)\)/g, (_match, v, lo, hi) => {
            hasChanges = true;
            const n = evaluateArithmetic(v.trim());
            return n >= evaluateArithmetic(lo.trim()) && n <= evaluateArithmetic(hi.trim()) ? '1' : '0';
        });

        // Foundry match/when: the FIRST true case wins, with or without a default
        // (`Math.match = (...args) => args.find(a => a !== null) ?? 0`, `Math.when = (c, t) => c ? t : null`).
        // Leave cases with nested functions alone until those functions are reduced.
        // A trailing plain value is the default: `match(when(lte(@item.level, 3), 5), when(lte(@item.level, 7), 10), 12)`.
        // Data written so that the LAST case should win (Operatic Adventurer) is a Foundry data error,
        // fixed through errataSystem (fixKnownFeatRules), not by a different evaluation order here.
        result = result.replace(/match\(((?:\s*when\([^()]*\)\s*,?\s*)+)([^(),]*)\)/g, (_match, cases: string, fallback: string) => {
            let value = fallback.trim() !== '' ? fallback.trim() : '0';
            for (const entry of cases.matchAll(/when\(([^(),]+),([^(),]+)\)/g)) {
                if (!evaluateArithmetic(entry[1].trim())) continue;
                value = entry[2].trim();
                break;
            }
            hasChanges = true;
            return value;
        });

        // gte(a, b) - greater than or equal
        // gte(a, b) - greater than or equal
        result = result.replace(/gte\(([^(),]+),([^(),]+)\)/g, (match, a, b) => {
            hasChanges = true;
            const numA = evaluateArithmetic(a.trim());
            const numB = evaluateArithmetic(b.trim());
            return numA >= numB ? '1' : '0';
        });

        // lte(a, b) - less than or equal
        result = result.replace(/lte\(([^(),]+),([^(),]+)\)/g, (match, a, b) => {
            hasChanges = true;
            const numA = evaluateArithmetic(a.trim());
            const numB = evaluateArithmetic(b.trim());
            return numA <= numB ? '1' : '0';
        });

        // gt(a, b) - greater than
        result = result.replace(/gt\(([^(),]+),([^(),]+)\)/g, (match, a, b) => {
            hasChanges = true;
            const numA = evaluateArithmetic(a.trim());
            const numB = evaluateArithmetic(b.trim());
            return numA > numB ? '1' : '0';
        });

        // lt(a, b) - less than
        result = result.replace(/lt\(([^(),]+),([^(),]+)\)/g, (match, a, b) => {
            hasChanges = true;
            const numA = evaluateArithmetic(a.trim());
            const numB = evaluateArithmetic(b.trim());
            return numA < numB ? '1' : '0';
        });

        // btwn(value, min, max) - inclusive on both ends
        result = result.replace(/btwn\(([^(),]+),([^(),]+),([^(),]+)\)/g, (_match, v, lo, hi) => {
            hasChanges = true;
            const value = evaluateArithmetic(v.trim());
            return value >= evaluateArithmetic(lo.trim()) && value <= evaluateArithmetic(hi.trim()) ? '1' : '0';
        });

        // floor(x)
        result = result.replace(/floor\(([^()]+)\)/g, (match, x) => {
            hasChanges = true;
            const num = evaluateArithmetic(x.trim());
            return String(Math.floor(num));
        });

        // ceil(x)
        result = result.replace(/ceil\(([^()]+)\)/g, (match, x) => {
            hasChanges = true;
            const num = evaluateArithmetic(x.trim());
            return String(Math.ceil(num));
        });

        // round(x)
        result = result.replace(/round\(([^()]+)\)/g, (match, x) => {
            hasChanges = true;
            const num = evaluateArithmetic(x.trim());
            return String(Math.round(num));
        });

        // max(a, b, ...)
        result = result.replace(/max\(([^()]+)\)/g, (match, args) => {
            hasChanges = true;
            const values = args.split(',').map((v: string) => evaluateArithmetic(v.trim()));
            return String(Math.max(...values));
        });

        // min(a, b, ...)
        result = result.replace(/min\(([^()]+)\)/g, (match, args) => {
            hasChanges = true;
            const values = args.split(',').map((v: string) => evaluateArithmetic(v.trim()));
            return String(Math.min(...values));
        });

        // clamp(value, min, max)
        result = result.replace(/clamp\(([^(),]+),([^(),]+),([^(),]+)\)/g, (match, val, minVal, maxVal) => {
            hasChanges = true;
            const value = evaluateArithmetic(val.trim());
            const min = evaluateArithmetic(minVal.trim());
            const max = evaluateArithmetic(maxVal.trim());
            // Foundry's Math.clamp order: min(max(value, min), max); wins with max when min > max
            return String(Math.min(Math.max(value, min), max));
        });
    }

    return result;
}

/**
 * Evaluate arithmetic expression
 */
function evaluateArithmetic(expr: string): number {
    try {
        // Clean the expression
        const cleaned = expr.trim();

        // If it's already a number, return it (parseFloat alone would read "25/2" as 25)
        if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
            return parseFloat(cleaned);
        }

        // Use Function constructor for safe evaluation
        // Only allow basic arithmetic operators
        if (!/^[0-9+\-*/%().\s]+$/.test(cleaned)) {
            console.warn(`Invalid arithmetic expression: ${cleaned}`);
            return 0;
        }

        // Evaluate using Function (safer than eval)
        const result = new Function(`return ${cleaned}`)();

        return typeof result === 'number' && !isNaN(result) ? result : 0;
    } catch (error) {
        console.warn(`Failed to evaluate arithmetic: ${expr}`, error);
        return 0;
    }
}

// ============================================================================
// CHARACTER CONTEXT BUILDERS
// ============================================================================

/**
 * Build formula context from Character object
 */
export interface CharacterFormulaOptions {
    selections?: Record<string, unknown>;
    timesTaken?: number;
    itemLevel?: number;
    flags?: Record<string, unknown>;
    speeds?: Record<string, number>;
    /** Only rules whose predicates pass; collected by the rule reader, not the numeric parser. */
    flagRules?: FormulaFlagRule[];
}

export interface FormulaFlagRule {
    path: string;
    mode: string;
    value: unknown;
    priority?: number;
    selections?: Record<string, unknown>;
    timesTaken?: number;
}

/** Numeric actor flags are rebuilt in Foundry priority order, without mutating stored character data. */
function applyFormulaFlags(context: FormulaContext, rules: FormulaFlagRule[]): void {
    const flags: Record<string, unknown> = {};
    const set = (path: string, value: number) => {
        const keys = path.replace(/^flags\./, '').split('.');
        let node = flags;
        for (const key of keys.slice(0, -1)) {
            if (!node[key] || typeof node[key] !== 'object') node[key] = {};
            node = node[key] as Record<string, unknown>;
        }
        node[keys[keys.length - 1]] = value;
    };
    const numeric = rules.filter(rule => /^flags\.(system|pf2e)\.[\w.]+$/.test(rule.path)
        && (typeof rule.value === 'number' || (typeof rule.value === 'string'
            && (isFormula(rule.value) || /^[\d+\-*/%().\s]+$/.test(rule.value)))));
    // Missing counters start at zero, including counters referenced before their first increment.
    for (const rule of numeric) set(rule.path, 0);
    const priority: Record<string, number> = { multiply: 10, add: 20, subtract: 20, downgrade: 30, upgrade: 40, override: 50 };
    context.actor!.flags = flags;
    for (const rule of [...numeric].sort((a, b) => (a.priority ?? priority[a.mode] ?? 50) - (b.priority ?? priority[b.mode] ?? 50))) {
        const ruleContext: FormulaContext = { ...context, item: {
            ...context.item, timesTaken: rule.timesTaken,
            flags: { system: { rulesSelections: rule.selections ?? {} } },
        } };
        const value = Number(evaluateFormula(rule.value as string | number, ruleContext));
        const current = Number(getNestedValue(flags, rule.path.slice('flags.'.length))) || 0;
        if (rule.mode === 'add') set(rule.path, current + value);
        else if (rule.mode === 'subtract') set(rule.path, current - value);
        else if (rule.mode === 'multiply') set(rule.path, current * value);
        else if (rule.mode === 'upgrade') set(rule.path, Math.max(current, value));
        else if (rule.mode === 'downgrade') set(rule.path, Math.min(current, value));
        else if (rule.mode === 'override') set(rule.path, value);
    }
}

export function buildCharacterContext(character: Character, options: CharacterFormulaOptions = {}): FormulaContext {
    const ranks = ['untrained', 'trained', 'expert', 'master', 'legendary'];
    const rank = (proficiency: string) => Math.max(0, ranks.indexOf(proficiency));
    const proficiencies = (entries: Array<{ category: string; proficiency: string }>, defaults: string[]) => ({
        ...Object.fromEntries(defaults.map(key => [key, { rank: 0 }])),
        ...Object.fromEntries(entries.map(entry => [entry.category, { rank: rank(entry.proficiency) }])),
    });
    const skills = Object.fromEntries('acrobatics arcana athletics crafting deception diplomacy intimidation medicine nature occultism performance religion society stealth survival thievery'
        .split(' ').map(skill => [skill, { rank: 0 }]));
    Object.assign(skills, Object.fromEntries((character.skills || []).map(skill => [
        skill.name.toLowerCase().replace(/\s+/g, '-'), { rank: rank(skill.proficiency) },
    ])));
    const conditions: Record<string, { badge: { value: number }; value?: number }> = {
        doomed: { badge: { value: 0 } }, wounded: { badge: { value: 0 } },
    };
    for (const condition of character.conditions || []) {
        const slug = getConditionSlug(condition.id);
        conditions[slug] = { badge: { value: Math.max(conditions[slug]?.badge.value ?? 0, condition.value ?? 1) } };
    }
    // The Oracle's Cursebound value in force (`@actor.conditions.cursebound.value`: On Borrowed Time's dice); same bounds as getOracleCurseboundApplied (not imported: oracleCurseEffects pulls the mystery tables)
    const curse = character.oracleCurse;
    if (curse) {
        const applied = Math.max(0, Math.min(4, curse.curseboundValue ?? 0, curse.maxCurseboundValue ?? 4));
        conditions.cursebound = { badge: { value: applied }, value: applied };
    }
    // @actor.wornArmor / @actor.heldShield (Disarming Intercept, Repositioning Block): only when something is equipped
    const armorRunes = character.equippedArmor
        ? getEquippedArmorEntry(character)?.runes as { potencyRune?: number } | undefined
        : undefined;
    // Potency of the armor's rune. With the Automatic Bonus Progression the potency runes are removed (GM Core, as Foundry's
    // automatic-bonus-progression.ts sets them to 0), so it is 0 even though the AC gets the ABP defense bonus. Vapor Form / Body of
    // Air: the armor's effects are lost, so it counts 0 (checked only when there is a potency to lose: this builds on every formula)
    let potency = character.equippedArmor && !character.variantRules?.automaticBonusProgression ? armorRunes?.potencyRune ?? 0 : 0;
    if (potency > 0 && isArmorSuppressedByForm(character)) potency = 0;
    const wornArmor = character.equippedArmor ? { system: { runes: { potency } } } : undefined;
    const shield = character.equippedShield ? getShields().find(sh => sh.id === character.equippedShield) : undefined;
    const grade = shield && getEffectiveReinforcingRune(shield.id, getEquippedShieldEntry(character));
    const runeLevel = grade ? SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === grade)?.level : 0;
    const heldShield = shield ? { system: { level: { value: Math.max(shield.level, runeLevel ?? 0) } } } : undefined;
    // @actor.system.attributes.classDC.totalModifier / .value (Snarecrafter Dedication, Snare Expert, Lethargy Poisoner: AdjustModifier on
    // inline-dc): the class DC of the sheet as derived by the recalculation (key attribute modifier + proficiency, no item bonuses)
    // Dual Class: the character reads the higher of its class DCs (the first class's own and the second class's `dedicated` entry);
    // the second class's view (a projection: its classKeyAbility / classDCProficiency are the second class's own) reads only its own.
    const classDCTotalOf = (ability: keyof Character['abilityScores'] | undefined, proficiency: string | undefined): number =>
        (ability ? getAbilityModifier(character.abilityScores[ability]) : 0)
        + getProficiencyBonusForRank(proficiency, character.level, character.variantRules?.proficiencyWithoutLevel);
    const classDCTotal = Math.max(
        classDCTotalOf(character.classKeyAbility, character.classDCProficiency),
        ...(isProjection(character) ? [] : (character.classDCs ?? []).filter(entry => entry.dedicated).map(entry => classDCTotalOf(entry.ability, entry.proficiency))),
    );
    const context: FormulaContext = {
        actor: {
            level: character.level,
            ...(wornArmor ? { wornArmor } : {}),
            ...(heldShield ? { heldShield } : {}),
            conditions,
            flags: options.flags ?? {},
            system: {
                skills,
                attributes: {
                    classDC: { totalModifier: classDCTotal, value: 10 + classDCTotal },
                    hp: { max: character.hitPoints?.max ?? 0 },
                },
                proficiencies: {
                    attacks: proficiencies(character.weaponProficiencies || [], ['unarmed', 'simple', 'martial', 'advanced']),
                    defenses: proficiencies(character.armorProficiencies || [], ['unarmored', 'light', 'medium', 'heavy']),
                },
                movement: { speeds: Object.fromEntries(Object.entries(options.speeds ?? character.speed ?? {})
                    .map(([key, value]) => [key, { value }])) },
            },
            abilities: {
                str: {
                    mod: getAbilityModifier(character.abilityScores.str),
                    value: character.abilityScores.str,
                },
                dex: {
                    mod: getAbilityModifier(character.abilityScores.dex),
                    value: character.abilityScores.dex,
                },
                con: {
                    mod: getAbilityModifier(character.abilityScores.con),
                    value: character.abilityScores.con,
                },
                int: {
                    mod: getAbilityModifier(character.abilityScores.int),
                    value: character.abilityScores.int,
                },
                wis: {
                    mod: getAbilityModifier(character.abilityScores.wis),
                    value: character.abilityScores.wis,
                },
                cha: {
                    mod: getAbilityModifier(character.abilityScores.cha),
                    value: character.abilityScores.cha,
                },
            },
        },
        // @armor.system.runes.potency (Armor Specialist, Unshaken in Iron, Hellknight Preferment, Armor Expertise): the worn armor
        ...(wornArmor ? { armor: wornArmor } : {}),
        item: {
            level: options.itemLevel,
            timesTaken: options.timesTaken,
            flags: { system: { rulesSelections: options.selections ?? {} } },
        },
        // @blast.flags.system.attackItemBonus (Porta del Fuoco: critico = danno persistente pari al bonus d'oggetto all'attacco
        // dell'Esplosione): il più alto bonus d'oggetto dei buff d'attacco/attacco d'impulso, 0 se assente.
        blast: { flags: { system: { attackItemBonus: Math.max(0, ...(character.buffs ?? [])
            .filter(buff => buff.type === 'item' && (buff.selector === 'attack' || buff.selector === 'impulse-attack') && !buff.weaponTraits?.length)
            .map(buff => buff.bonus)) } } },
    };
    (context.actor!.system as Record<string, unknown>).abilities = context.actor!.abilities;
    if (options.flagRules) applyFormulaFlags(context, options.flagRules);
    return context;
}

/**
 * Build formula context with item data
 */
export function buildItemContext(character: Character, itemLevel: number): FormulaContext {
    return {
        ...buildCharacterContext(character),
        item: {
            level: itemLevel,
        },
    };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Evaluate formula with character as context
 */
export function evaluateFormulaWithCharacter(
    formula: string | number,
    character: Character
): number | string {
    const context = buildCharacterContext(character);
    return evaluateFormula(formula, context);
}

/**
 * Check if a string contains formula syntax
 */
export function isFormula(value: string): boolean {
    if (!value || typeof value !== 'string') {
        return false;
    }

    // Check for @ variables or function calls
    return /@[\w.]+/.test(value) || /\w+\([^)]*\)/.test(value);
}

/**
 * Parse damage formula (e.g., "1d6+@actor.level")
 */
export function parseDamageFormula(
    formula: string,
    context: FormulaContext
): { dice: string; bonus: number; total: string } {
    // Split into dice and modifiers
    const match = formula.match(/^(\d+d\d+)(.*)$/);

    if (!match) {
        // No dice, just a flat value
        const value = evaluateFormula(formula, context);
        return {
            dice: '',
            bonus: typeof value === 'number' ? value : 0,
            total: String(value),
        };
    }

    const dice = match[1];
    const modifiers = match[2].trim();

    // Evaluate modifiers
    const bonus = modifiers ? evaluateFormula(modifiers, context) : 0;
    const bonusNum = typeof bonus === 'number' ? bonus : 0;

    return {
        dice,
        bonus: bonusNum,
        total: bonusNum !== 0 ? `${dice}${bonusNum >= 0 ? '+' : ''}${bonusNum}` : dice,
    };
}

/**
 * Common formula patterns used in PF2e
 */
export const COMMON_FORMULAS = {
    /** Character level */
    LEVEL: '@actor.level',

    /** Half character level (rounded down) */
    HALF_LEVEL: 'floor(@actor.level / 2)',

    /** STR modifier */
    STR_MOD: '@actor.abilities.str.mod',

    /** DEX modifier */
    DEX_MOD: '@actor.abilities.dex.mod',

    /** CON modifier */
    CON_MOD: '@actor.abilities.con.mod',

    /** INT modifier */
    INT_MOD: '@actor.abilities.int.mod',

    /** WIS modifier */
    WIS_MOD: '@actor.abilities.wis.mod',

    /** CHA modifier */
    CHA_MOD: '@actor.abilities.cha.mod',

    /** Item level */
    ITEM_LEVEL: '@item.level',
};

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate a formula (check syntax without evaluating)
 */
export function validateFormula(formula: string): { valid: boolean; error?: string } {
    if (!formula || typeof formula !== 'string') {
        return { valid: false, error: 'Formula is empty or not a string' };
    }

    // Check for basic syntax errors
    const openParens = (formula.match(/\(/g) || []).length;
    const closeParens = (formula.match(/\)/g) || []).length;

    if (openParens !== closeParens) {
        return { valid: false, error: 'Mismatched parentheses' };
    }

    // Check for invalid characters (after variable replacement)
    const testFormula = formula.replace(/@[\w.]+/g, '1');
    const validPattern = /^[\w+\-*/(). ,]+$/;

    if (!validPattern.test(testFormula)) {
        return { valid: false, error: 'Contains invalid characters' };
    }

    return { valid: true };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
    evaluateFormula,
    evaluateFormulaWithCharacter,
    buildCharacterContext,
    buildItemContext,
    isFormula,
    parseDamageFormula,
    validateFormula,
    COMMON_FORMULAS,
};
