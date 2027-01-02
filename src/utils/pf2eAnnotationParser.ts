/**
 * PF2E Annotation Parser
 * Converts FoundryVTT-style annotations (@Damage, @Check, @Template, @UUID, @Localize)
 * into readable text with Italian translation support.
 */

import { getContentNameIt, getContentNameItByBase, getLoreNameFromId, getLoreNameIt } from '../data/translations';
import { EFFECT_NAME_IT_OVERRIDES } from '../data/effectNamesIt';
import { damageIt, persistentDamageIt, DAMAGE_TYPE_IT_MAP } from '../data/damageTypes';
import { evaluateFormula } from './formulaEvaluatorCore';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { creatureNameIt } from './creatureNames';
import type { ContentCategory } from '../data/i18n';
import { humanizeFoundryFormula, humanizeResidualFormulas, RAW_FORMULA_PATTERN } from './foundryFormulaText';
import { resolveEmbeds } from './embedResolver';
import { stripFoundryUiNotes } from './foundryUiNotes';
import { skills as SKILL_DEFINITIONS } from '../data/skills';
import { formatDistance } from './formatDistance';
import { agreeIndefiniteArticleWithNoun } from './italianArticles';

/**
 * Marker (never present in Foundry text) placed after a produced text to detect a repeated following word.
 * Must stay at the top of the module: it is used while the loader initialises (TDZ in the minified production build).
 */
const REPEAT_MARKER = '\u0001';

// Type for language context
export type ParseLanguage = 'en' | 'it';

export interface ParseOptions {
    /** English «2d8 healing Hit Points» left as it is: only `cleanCreatureText`, whose output keys the Italian creature texts */
    keepHealingType?: boolean;
}

// Interface for level scaling information
export interface LevelScaling {
    baseLevel: number;      // The level at which this scaling starts
    interval: number;        // The level interval (e.g., every 3 levels)
    distanceIncrease?: number; // Distance increase per interval (in feet)
    damageIncrease?: {
        diceCount: number;    // Number of dice to add
        dieSize: number;      // Size of dice (d4, d6, d8, d10, d12)
    };
}

// Italian translations for game terms
export const ITALIAN_TRANSLATIONS = {
    // Save types
    'fortitude': 'Tempra',
    'reflex': 'Riflessi',
    'will': 'Volontà',

    // Damage types: the words of the one table (`damageIt` uses them too), never a second list here
    ...DAMAGE_TYPE_IT_MAP,
    'persistent': 'persistente',
    'healing': 'guarigione',
    'negative': 'negativo',
    'positive': 'positivo',

    // Template shapes
    'burst': 'esplosione',
    'cone': 'cono',
    'cylinder': 'cilindro',
    'cube': 'cubo',
    'emanation': 'emanazione',
    'line': 'linea',
    'square': 'quadrato',

    // Other terms
    'basic': 'base',
    'feet': 'ft',
    'foot': 'ft',
    'status': 'status',
    'area': 'area',
    'damage': 'danno',
};

/**
 * Parse level scaling information from description
 * Extracts patterns like "Level (+3) The damage increases by 1d12"
 * Returns scaling info or undefined if not found
 */
function parseLevelScaling(description: string): LevelScaling | undefined {
    // Pattern: "Level (+X) ..." where X is the level interval
    const levelMatch = description.match(/Level\s*\(\s*\+(\d+)\s*\)/i);
    if (!levelMatch) return undefined;

    const interval = parseInt(levelMatch[1], 10);

    // Look for damage increase: "increases by 1d12" or "increases by 1d6"
    const damageMatch = description.match(/damage\s+(?:increases|increases by)\s+(\d+)d(\d+)/i);

    // Look for distance increase: "increases by 5 feet"
    const distanceMatch = description.match(/length\s+(?:increases|increases by)\s+(\d+)\s*feet/i) ||
                           description.match(/increases\s+by\s+(\d+)\s*feet/i);

    return {
        baseLevel: 0, // Will be calculated from feat level
        interval,
        distanceIncrease: distanceMatch ? parseInt(distanceMatch[1], 10) : undefined,
        damageIncrease: damageMatch ? {
            diceCount: parseInt(damageMatch[1], 10),
            dieSize: parseInt(damageMatch[2], 10)
        } : undefined
    };
}

/**
 * Calculate scaled value based on character level
 * @param baseValue - Base value at the feat's level
 * @param scaling - Scaling information
 * @param characterLevel - Current character level
 * @returns Scaled value
 */
function calculateScaledValue(baseValue: number, scaling: LevelScaling, characterLevel: number, featLevel: number): number {
    if (characterLevel <= featLevel) return baseValue;

    const levelsAbove = characterLevel - featLevel;
    const intervals = Math.floor(levelsAbove / scaling.interval);

    return baseValue + (intervals * (scaling.distanceIncrease || 0));
}

/**
 * Calculate scaled damage based on character level
 * @param baseDiceCount - Base dice count at feat's level
 * @param scaling - Scaling information
 * @param characterLevel - Current character level
 * @returns Scaled damage formula (e.g., "3d12")
 */
function calculateScaledDamage(baseDiceCount: number, scaling: LevelScaling, characterLevel: number, featLevel: number): string {
    if (!scaling.damageIncrease || characterLevel <= featLevel) {
        return `${baseDiceCount}d12`; // Default die size
    }

    const levelsAbove = characterLevel - featLevel;
    const intervals = Math.floor(levelsAbove / scaling.interval);
    const additionalDice = intervals * scaling.damageIncrease.diceCount;

    return `${baseDiceCount + additionalDice}d${scaling.damageIncrease.dieSize}`;
}

/**
 * Helper function to extract content between balanced brackets
 * Handles nested brackets correctly
 * @param fullText - The full text to search in
 * @param tag - The tag name (without @ and [])
 * @param startIndex - Optional starting index (if not provided, searches for the tag)
 */
function extractBracketContent(fullText: string, tag: string, startIndex?: number): string | null {
    let actualStart = startIndex;
    if (actualStart === undefined) {
        const tagStart = `@${tag}[`;
        actualStart = fullText.indexOf(tagStart);
        if (actualStart === -1) return null;
        // Skip past the tag name to the opening bracket
        actualStart += tagStart.length;
    } else {
        // startIndex is the position of '@', skip past '@TagName['
        const tagStart = `@${tag}[`;
        actualStart += tagStart.length;
    }

    let bracketDepth = 0;
    let endIndex = -1;

    for (let i = actualStart; i < fullText.length; i++) {
        if (fullText[i] === '[') {
            bracketDepth++;
        } else if (fullText[i] === ']') {
            if (bracketDepth === 0) {
                endIndex = i;
                break;
            }
            bracketDepth--;
        }
    }

    if (endIndex === -1) return null;

    return fullText.substring(actualStart, endIndex);
}

/**
 * Replaces every `@Tag[content]{label}` annotation (balanced brackets, so nested `[type]` brackets inside the content are fine,
 * optional display label) using `replacer(content, label, after, before)` (`after` = the text following the annotation, `before` = up to 80 chars preceding it). The replacer may return `{ text, consumeAfter }` to also drop that many characters following the annotation. The label is `undefined` when absent or blank.
 * Shared by this parser and the loader's plain-text cleaners so a label is never left behind as `{label}`.
 */
export function replaceFoundryAnnotation(text: string, tag: string, replacer: (content: string, label: string | undefined, after: string, before: string, allBefore: string) =>string | { text: string; consumeAfter: number; trimBefore?: boolean; rewriteBefore?: (kept: string) => string }): string {
    const opener = `@${tag}[`;
    let result = '';
    let cursor = 0;
    for (;;) {
        const start = text.indexOf(opener, cursor);
        if (start === -1) break;
        const content = extractBracketContent(text, tag, start);
        if (content === null) break;
        let end = start + opener.length + content.length + 1;
        const labelMatch = /^\{([^}]*)\}/.exec(text.slice(end));
        if (labelMatch) end += labelMatch[0].length;
        const replacement = replacer(content, labelMatch?.[1].trim() ? collapseRepeatedWords(labelMatch[1].trim()) : undefined, text.slice(end), text.slice(Math.max(0, start - 80), start), text.slice(0, start));
        let kept = text.slice(cursor, start);
        // The replacer may fix the words just before the annotation (Italian article agreement)
        if (typeof replacement !== 'string' && replacement.rewriteBefore) kept = replacement.rewriteBefore(kept);
        // An annotation that vanishes ("Diplomazia @Check[...]." once the skill is already written) must not leave "Diplomazia ."
        result += (typeof replacement !== 'string' && replacement.trimBefore ? kept.replace(/[ \t]+$/, '') : kept) + (typeof replacement === 'string' ? replacement : replacement.text);
        // The replacer may also swallow words following the annotation that its output already says
        cursor = end + (typeof replacement === 'string' ? 0 : replacement.consumeAfter);
    }
    return result + text.slice(cursor);
}

// Match only a level-based count plus a constant (also in reverse order for
// Rallying Banner). Some healing rolls add a second, separately scaled term.
function levelDiceFields(formula: string, withLevel = false) {
    if (!formula.includes('@actor.level')) return;
    // Stitching Strike and Shed Spirit (PC 187): base dice plus a nonnegative increase every other level.
    const familiar = /^(\(\d+\+max\(0,\(ceil\(\(@actor\.level\s*-\s*\d+\)\/2\)\*2\)\)\))d(\d+)$/.exec(formula);
    if (familiar) return { count: familiar[1], faces: familiar[2], extra: undefined };
    // Psi Burst wraps the whole roll, Waters of Creation just the count. Keep the
    // catalogue wording without a character level, and never discard a trailing term.
    if (withLevel) {
        const body = formula.replace(/^\((.*d\d+)\)$/, '$1');
        const half = /^((?:ceil|floor)\(@actor\.level\/2\)|\((?:ceil|floor)\(@actor\.level\/2\)\)|\(3\*\(floor\(\(@actor\.level - 2\)\/2\)\)\))d(\d+)$/.exec(body);
        if (half) return { count: half[1], faces: half[2], extra: undefined };
    }
    const body = formula.startsWith('((') && formula.endsWith(')') ? formula.slice(1, -1) : formula;
    const dice = /^(\((?:[\d\s()+*/.,-]|@actor\.level|floor|ceil|max|min)+\))\s*d(\d+)(?:\+((?:[\d\s()+*/.,-]|@actor\.level|floor|ceil|max|min)+))?$/.exec(body);
    if (dice && (/\)\s*\+\s*\d+\s*\)$/.test(dice[1]) || /^\(max\(\d+,\(\d+\s*\+\s*floor/.test(dice[1]))) {
        return { count: dice[1], faces: dice[2], extra: dice[3] };
    }
}

/** Rebuild the plain description from the same formulas the formatted text uses. */
export function hasLevelDiceWithAddend(html: string, includeHalfLevel = false): boolean {
    for (const match of html.matchAll(/@Damage\[([^[\]|]+)/g)) {
        if (levelDiceFields(match[1], includeHalfLevel)) return true;
    }
    return false;
}

/**
 * Helper function to simplify damage formulas
 * Extracts the base dice count from complex formulas like (floor((@actor.level -4)/3)+2)d12
 * If character level is provided, calculates the actual damage based on level scaling
 * Examples:
 *   (floor((@actor.level -4)/3)+2)d12 → 2d12 (or calculated value with scaling)
 *   8d6 → 8d6
 *   (floor(@actor.level/2)+1)d8 → 1d8
 */
function simplifyDamageFormula(formula: string, characterLevel?: number, scaling?: LevelScaling, featLevel?: number): string {
    // Trim whitespace
    formula = formula.trim();

    // Level-threshold ternaries (Acrid Barrage: ternary(gte(@actor.level,18),7,ternary(gte(@actor.level,15),6,5))d6): show the BASE value (the innermost «otherwise» branch,
    // 5d6). The description text that follows says when the dice grow («increases to 6d6 at 15th level…»; checked case by case, R2), so the words «7 if your level is 18 or
    // higher, otherwise…» are not needed. Only @actor.level thresholds; ranks, skill ranks and any other variable keep the wordy rendering.
    // With the character's level (the sheet passes it) each ternary is EVALUATED, innermost first: a level 18 character reads 7d6, not the base 5d6.
    const LEVEL_TERNARY = /ternary\(\s*gte\(\s*@actor\.level\s*,\s*(\d+)\s*\)\s*,\s*([^(),]+?)\s*,\s*(\d+)\s*\)/;
    let reducedTernary = formula;
    while (LEVEL_TERNARY.test(reducedTernary)) {
        reducedTernary = reducedTernary.replace(LEVEL_TERNARY, (_m, threshold: string, whenTrue: string, otherwise: string) =>
            characterLevel && characterLevel >= Number(threshold) ? whenTrue : otherwise);
    }
    if (reducedTernary !== formula && !reducedTernary.includes('@') && !/ternary/.test(reducedTernary)) formula = reducedTernary.replace(/\((\d+)\)/g, '$1');

    // Pattern 0: dice with a FIXED modifier and nothing that depends on the actor or the item, e.g. (2d6+4), (2d10-2), (1d6+1d4+3): kept whole, without the parentheses
    // (the old patterns below kept only the last dice term and dropped the «+4» / «-2»)
    if (/^\(?[\dd+\-\s]+\)?$/i.test(formula) && /\dd\d/i.test(formula) && /[+-]\s*\d/.test(formula) && !/\)\s*d/i.test(formula)) {
        return formula.replace(/[()\s]/g, '');
    }

    // The addend alone is not the base count (Fling Magic starts at 3d4). Resolve the
    // complete level-only count once, before the fallback that infers scaling from prose.
    const dice = levelDiceFields(formula, !!characterLevel);
    if (dice) {
        const start = /@actor\.level\s*-\s*(\d+)/.exec(dice.count);
        const level = Math.max(characterLevel ?? 1, featLevel ?? 1, Number(start?.[1] ?? 1));
        const context = { actor: { level } };
        const count = evaluateFormula(dice.count, context);
        const extra = dice.extra ? evaluateFormula(dice.extra, context) : 0;
        if (typeof count === 'number' && Number.isFinite(count) && count >= 1 && typeof extra === 'number' && Number.isFinite(extra)) {
            return Math.floor(count) + 'd' + dice.faces + (extra ? (extra > 0 ? '+' : '') + extra : '');
        }
    }

    // Pattern 1: Look for (formula+X)dY where X is the base count (most common pattern)
    // Example: (floor((@actor.level -4)/3)+2)d12 → 2d12 (base value)
    // The number X is between + and ), then d follows: +X)dY
    const baseCountMatch = formula.match(/\+(\d+)\)\s*d/i);
    if (baseCountMatch) {
        const baseCount = parseInt(baseCountMatch[1], 10);
        const dieMatch = formula.match(/d\s*(\d+)/i);
        if (dieMatch) {
            const dieSize = parseInt(dieMatch[1], 10);

            // If scaling is provided, calculate the actual damage
            if (characterLevel && scaling && scaling.damageIncrease && featLevel !== undefined) {
                return calculateScaledDamage(baseCount, scaling, characterLevel, featLevel);
            }

            return `${baseCount}d${dieSize}`;
        }
    }

    // Pattern 2: Simple XdY format (no formula)
    // Example: 8d6 → 8d6
    const simpleMatch = formula.match(/^(\d+)\s*d\s*(\d+)$/i);
    if (simpleMatch) {
        return `${simpleMatch[1]}d${simpleMatch[2]}`;
    }

    // Pattern 3: Formula at start, then XdY
    // Example: something+4d6 → 4d6
    const formulaWithDiceMatch = formula.match(/(\d+)\s*d\s*(\d+)\)?$/i);
    if (formulaWithDiceMatch) {
        return `${formulaWithDiceMatch[1]}d${formulaWithDiceMatch[2]}`;
    }

    // Pattern 4: Last number before 'd' is the count
    // Example: (floor(@actor.level/2)+1)d8 → 1d8
    const lastNumberMatch = formula.match(/.*?(\d+)\s*d\s*(\d+)/i);
    if (lastNumberMatch) {
        return `${lastNumberMatch[1]}d${lastNumberMatch[2]}`;
    }

    // If all else fails, try to find any XdY pattern
    const anyDiceMatch = formula.match(/(\d+)\s*d\s*(\d+)/i);
    if (anyDiceMatch) {
        return `${anyDiceMatch[1]}d${anyDiceMatch[2]}`;
    }

    return formula; // Return original if can't simplify
}

/**
 * Readable text for a roll formula that depends on the spell rank / actor level / modifiers (Acid Splash:
 * "(ceil(@item.level/2))" persistent acid; "(floor(@actor.level/2))d6"; "max(2, @item.level)"...).
 * The value is not known here, so it is described in words, not computed. See foundryFormulaText.ts.
 */
function humanizeFormulaExpression(formula: string, language: ParseLanguage): string {
    return humanizeFoundryFormula(formula, language);
}

/**
 * «(1d6 + @actor.level + @actor.system.abilities.int.mod)» (Restorative Teleportation): dice plus values of the character are said
 * in words; the shortcuts below would keep «1d6» alone. Only plain sums of `@actor` values: no creature text has this shape.
 */
function diceWithActorTerms(formula: string, language: ParseLanguage): string | undefined {
    return /^\(?\s*\d+d\d+(?:\s*\+\s*@actor(?:\.\w+)+)+\s*\)?$/.test(formula) ? humanizeFormulaExpression(formula, language) : undefined;
}

/** «(1d4+@item.system.damage.dice)» when the weapon is not known here: said in words, the term is never dropped */
function perWeaponDie(formula: string, language: ParseLanguage): string | undefined {
    const match = /^\(\s*(\d+d\d+)\s*\+\s*@item\.system\.damage\.dice\s*\)$/.exec(formula);
    if (!match) return undefined;
    // In parentheses: «danni persistenti da veleno» follows the whole expression
    return language === 'it' ? `(${match[1]} + 1 per dado di danno dell'arma)` : `(${match[1]} + 1 per weapon damage die)`;
}

/**
 * IT «(5+floor((@actor.level - 4)/2))d6» with a known level (the character's or the feat's): the number of dice at that level,
 * as the manual prints it. English stays as it is: it keys the creature texts.
 */
function italianLevelStepDice(formula: string, language: ParseLanguage, characterLevel?: number, featLevel?: number): string | undefined {
    const steps = /^\(\s*(\d+)\s*\+\s*floor\(\s*\(\s*@actor\.level\s*-\s*(\d+)\s*\)\s*\/\s*(\d+)\s*\)\s*\)\s*d(\d+)$/.exec(formula.trim());
    const level = Math.max(characterLevel ?? 0, featLevel ?? 0);
    if (language !== 'it' || !steps || level < Number(steps[2])) return undefined;
    return `${Number(steps[1]) + Math.floor((level - Number(steps[2])) / Number(steps[3]))}d${steps[4]}`;
}

/** Splits «5[fire],(2d6)[mental]» at the commas outside brackets and parentheses (the comma of «4d8[fire,slashing]» stays inside its instance) */
function splitDamageInstances(damagePart: string): string[] {
    const instances: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < damagePart.length; i++) {
        const c = damagePart[i];
        if (c === '[' || c === '(') depth++;
        else if (c === ']' || c === ')') depth--;
        else if (c === ',' && depth === 0) { instances.push(damagePart.slice(start, i).trim()); start = i + 1; }
    }
    instances.push(damagePart.slice(start).trim());
    return instances;
}

/** English: after «persistent poison damage equal to » the formula does not repeat «persistent poison». */
export function dropSaidPersistentType(before: string, parsed: string): string {
    const said = /\b(persistent \w+) damage equal to $/i.exec(before)?.[1];
    return said && parsed.endsWith(` ${said}`) ? parsed.slice(0, -said.length - 1) : parsed;
}

/**
 * Parse @Damage[XdY[type]] annotation
 * Examples:
 *   @Damage[8d6[void]]
 *   @Damage[6d12[cold]|options:area-damage]
 *   @Damage[(floor((@actor.level -4)/3)+2)d12[electricity]|options:area-damage]
 *   @Damage[4d8[fire,slashing]]
 */
export function parseDamageAnnotation(content: string, language: ParseLanguage, characterLevel?: number, scaling?: LevelScaling, featLevel?: number): string {
    // Parse damage formula and type (split by | to separate options)
    const parts = content.split('|');
    const damagePart = parts[0];

    // Several damage instances in one annotation («@Damage[5[fire],5[mental]]»): each one on its own, joined by « + » (the greedy bracket match below would keep only the last)
    const instances = splitDamageInstances(damagePart);
    if (instances.length > 1) return instances.map(instance => parseDamageAnnotation(instance, language, characterLevel, scaling, featLevel)).join(' + ');

    // Simple approach: find the FIRST ']' that comes after a '['
    // This assumes the type bracket is the only bracket in the damage part
    const bracketMatch = damagePart.match(/^(.*)\[([^\]]+)\]$/);

    if (bracketMatch) {
        const formula = bracketMatch[1].trim();
        const typesStr = bracketMatch[2];
        const types = typesStr.split(',');

        // Simplify the formula to show only base dice count (or calculate with level)
        const simplifiedFormula = perWeaponDie(formula, language)
            ?? diceWithActorTerms(formula, language)
            ?? italianLevelStepDice(formula, language, characterLevel, featLevel)
            ?? simplifyDamageFormula(formula, characterLevel, scaling, featLevel);
        // Rank/level-dependent formulas without a dice count (Acid Splash persistent damage): describe them in words
        const displayFormula = RAW_FORMULA_PATTERN.test(simplifiedFormula) ? humanizeFormulaExpression(simplifiedFormula, language) : simplifiedFormula;

        // Translate damage types
        const translatedTypes = types.map(type => {
            // Damage type taken from a character choice (@actor.flags...damageType): not known here
            if (type.trim().startsWith('@')) return humanizeFormulaExpression(type.trim(), language);
            const lowerType = type.trim().toLowerCase();
            return language === 'it'
                ? (ITALIAN_TRANSLATIONS[lowerType as keyof typeof ITALIAN_TRANSLATIONS] || type)
                : type;
        });

        // English persistent damage reads «persistent fire», never «persistent, fire», whatever the order in the data.
        // The Italian join must stay «, »: italianPersistentDamage rebuilds it to find the dice
        const isPersistent = (type: string) => type.trim().toLowerCase() === 'persistent';
        const typeStr = language === 'en' && types.some(isPersistent)
            ? ['persistent', translatedTypes.filter((_, i) => !isPersistent(types[i])).map(type => type.trim()).join(', ')].filter(Boolean).join(' ')
            : translatedTypes.join(', ');

        // Build output based on language
        return `${displayFormula} ${typeStr}`;
    }

    // Fallback: try to extract just the dice formula if no type bracket found
    const simpleMatch = damagePart.match(/(.*?d\d+)/);
    if (simpleMatch) {
        const simplified = italianLevelStepDice(simpleMatch[1], language, characterLevel, featLevel)
            ?? simplifyDamageFormula(simpleMatch[1], characterLevel, scaling, featLevel);
        return RAW_FORMULA_PATTERN.test(simplified) ? humanizeFormulaExpression(simplified, language) : simplified;
    }

    // No dice and no type (@Damage[(@actor.level)|options:area-damage]): describe the formula
    return RAW_FORMULA_PATTERN.test(damagePart) ? humanizeFormulaExpression(damagePart, language) : content;
}

/** True for the three saving throws (@Check[fortitude|will|reflex], also in the `type:` form). */
export function isSaveCheckType(type: string): boolean {
    return /^(?:fortitude|reflex|will)$/i.test(type.trim().replace(/^type:/i, ''));
}

const SKILL_NAME_IT: Record<string, string> = {
    ...Object.fromEntries(SKILL_DEFINITIONS.map(skill => [skill.id, skill.nameIt])),
    perception: 'Percezione',
};

/**
 * Readable name of a non-save @Check type: a skill ("Athletics" / "Atletica"), Perception, "Flat" ("prova semplice" in Italian)
 * or a lore, with the name of its row on the sheet ("Warfare Lore" / "Sapienza (Guerra)"). Unknown types (impulse, class, ...) are just capitalised.
 */
export function checkTypeName(type: string, language: ParseLanguage): string {
    const key = type.trim().replace(/^type:/i, '').toLowerCase();
    const words = (value: string) => value.replace(/-/g, ' ').replace(/(^|\s)(\w)/g, (_m, space: string, letter: string) => space + letter.toUpperCase());
    if (key === 'flat') return language === 'it' ? 'prova semplice' : 'Flat';
    const lore = /^(.+)-lore$/.exec(key);
    if (lore) return (language === 'it' ? getLoreNameIt(getLoreNameFromId(key)) : undefined) ?? `${words(lore[1])} Lore`;
    if (language === 'it' && SKILL_NAME_IT[key]) return SKILL_NAME_IT[key];
    return words(key);
}

const FLAT_HEAD_ARTICLES: Record<string, string> = {
    una: 'una', un: 'una', la: 'la', il: 'la', lo: 'la',
    alla: 'alla', al: 'alla', della: 'della', del: 'della', dalla: 'dalla', dal: 'dalla', nella: 'nella', nel: 'nella', sulla: 'sulla', sul: 'sulla',
};

/**
 * Italian flat checks are a "prova semplice" (flat check = prova semplice: glossary, as in the creature texts; QA n240 FL13 replaced
 * the older "tiro puro"): "una prova @Check[flat|dc:5]", "la @Check[flat]", "un tiro puro @Check[flat]" and the legacy "prova piatta
 * @Check[flat]" all become "una prova semplice @Check[flat...]" (feminine article), so parseCheckAnnotation only has to add the DC.
 */
export function normalizeFlatCheckHead(text: string): string {
    return text.replace(
        /(?<![\p{L}])(?:(una?|il|la|lo|al|alla|del|della|dal|dalla|nel|nella|sul|sulla)\s+)?(prova(?:\s+(?:semplice|piatta))?|tiro\s+puro)?(\s*)(?=@Check\[(?:type:)?flat\b)/giu,
        (match: string, article: string | undefined, noun: string | undefined, space: string) => {
            if (!article && !noun) return match;
            const mapped = article ? (FLAT_HEAD_ARTICLES[article.toLowerCase()] ?? article) : '';
            // keep an initial capital ("Il @Check[flat]" -> "La prova semplice")
            const lead = article && article[0] === article[0].toUpperCase() ? mapped.charAt(0).toUpperCase() + mapped.slice(1) : mapped;
            return `${lead}${lead ? ' ' : ''}prova semplice${space || ' '}`;
        },
    );
}

/**
 * " DC 25" / " CD 25" for the `dc:` value of a @Check. A DC taken from the actor or the item (`dc:@self.level`,
 * `dc:@self.dc`, `dc:resolve(5+@item.badge.value)`) is not a number: the surrounding text already says how it is set
 * ("a standard DC for your level", "equal to 5 + your stupefied value"), so it is dropped instead of showing the raw
 * formula. Any other formula is described in words.
 */
export function checkDcWords(dc: string, language: ParseLanguage): string {
    if (!dc) return '';
    if (/@(?:self|item\.badge)\b/i.test(dc)) return '';
    const readable = dc.includes('@') || RAW_FORMULA_PATTERN.test(dc) ? humanizeFormulaExpression(dc, language) : dc;
    return language === 'it' ? ` CD ${readable}` : ` DC ${readable}`;
}

/**
 * Italian text sometimes names the skill again after the annotation ("una prova di @Check[performance|dc:@self.level] di
 * Esibizione per..."): length of the " di Esibizione" that follows a non-save @Check and would stutter, 0 otherwise.
 */
export function repeatedCheckNameLength(content: string, after: string): number {
    const parts = content.split('|').map(p => p.trim());
    const typePart = parts.find(p => p.startsWith('type:'));
    const type = typePart ? typePart.slice(5).trim() : parts.find(p => !/^[a-z]+:/i.test(p) && p !== 'basic') ?? '';
    if (!type || isSaveCheckType(type) || type.toLowerCase() === 'flat') return 0;
    const name = checkTypeName(type, 'it').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`^\\s+(?:di\\s+)?${name}(?![\\p{L}])`, 'iu').exec(after);
    return match ? match[0].length : 0;
}

/**
 * The text right after a @Check that the translation wrote with a space before the punctuation ("(tiro salvezza@Check[fortitude|basic] )",
 * "@Check[will] , diventando"): the space goes, so no "su Tempra )" / "su Volontà ,". Shared by the rich parser and the loader's plain text.
 */
export function tightenAfterAnnotation(after: string): string {
    return after.replace(/^[ \t]+(?=[,;.)])/, '');
}

/**
 * IT: the words after a save @Check that the annotation already says («@Check[reflex|dc:19] tiro salvezza su Riflessi»):
 * «tiro salvezza», then «base» if the save is basic, then «su/di <the same ability>». Returns how many characters of `after`
 * (leading spaces included) to drop; 0 when it does not start with «tiro salvezza». `parsed` is what the annotation shows
 * («tiro salvezza base su Riflessi CD 19»). Shared by the rich parser and the loader's plain text (revisione #485, B3).
 */
export function italianSaveWordsAfter(after: string, parsed: string): number {
    const m = /^\s*(?:tiro\s+salvezza|salvezza)(?![A-Za-zÀ-ÿ])(\s+base(?![A-Za-zÀ-ÿ]))?(\s+(?:su|di)\s+(Tempra|Riflessi|Volont[àa])(?![A-Za-zÀ-ÿ]))?/i.exec(after);
    if (!m) return 0;
    const words = m[0].length - (m[1]?.length ?? 0) - (m[2]?.length ?? 0);
    if (m[1] && !/\bbase\b/.test(parsed)) return words;
    const ability = /\bsu (\S+?)(?: CD|$)/.exec(parsed)?.[1]?.toLowerCase();
    return words + (m[1]?.length ?? 0) + (m[2] && m[3].toLowerCase() === ability ? m[2].length : 0);
}

/**
 * Two annotations separated only by whitespace ("@Check[fortitude] @Check[reflex] @Check[will]", a list of saves or of
 * DCs) would read as one run of words once cleaned: a comma keeps them apart.
 */
export function separateAdjacentChecks(text: string): string {
    return text.replace(/(@Check\[[^\]]*\](?:\{[^}]*\})?)[ \t]+(?=@Check\[)/g, '$1, ');
}

/**
 * IT: the words naming a save written just before a save @Check ("un tiro @Check[reflex]", "un tiro salvezza @Check[...]",
 * "un tiro salvezza su Tempra @Check[...]", "tiro salvezza base @Check[reflex|basic]", "tiro salvezza su Riflessi base
 * @Check[...|basic]"): processAnnotations drops them, the annotation says them itself (the written "base" too).
 */
export const ITALIAN_SAVE_HEAD = /\b(?:tiro salvezza|salvezza|tiro)(?:\s+base(?![A-Za-zÀ-ÿ]))?\s*(?:(?:di|su|sulla|sulle|sul|sui)\s*)?(?:(?:Tempra|Riflessi|Volont[àa])\s*)?(?:base(?![A-Za-zÀ-ÿ])\s*)?$/i;

/**
 * Parse @Check[ability|dc:X|basic|options:...] annotation
 * Examples:
 *   @Check[fortitude|dc:31|basic]
 *   @Check[will|dc:33|options:inflicts:doomed]
 *   @Check[reflex|dc:25]
 *   @Check[reflex|against:kineticist|basic|options:area-effect]
 */
export function parseCheckAnnotation(content: string, language: ParseLanguage, before = ''): string {
    // Parse parts separated by |
    const parts = content.split('|').map(p => p.trim());

    let ability = '';
    let dc = '';
    let isBasic = false;

    for (const part of parts) {
        if (part === 'basic') {
            isBasic = true;
        } else if (part.startsWith('dc:')) {
            dc = part.substring(3);
        } else if (part.startsWith('type:')) {
            // @Check[type:will|...]: explicit form of the check type
            if (!ability) ability = part.substring(5).trim();
        } else if (/^[a-z]+:/i.test(part) && !part.startsWith('dc:')) {
            // against:, options:, name:, showDC:, traits:... carry no check type
            continue;
        } else if (!ability) {
            // First non-matched parameter is the ability
            ability = part;
        }
    }

    const dcWords = checkDcWords(dc, language);
    if (!isSaveCheckType(ability)) {
        // Skill / Perception / flat / lore check: it is not a saving throw, so no "save" / "tiro salvezza"
        const name = checkTypeName(ability, language);
        const head = before.replace(/<[^>]*>/g, '');
        if (language === 'it' && ability.trim().toLowerCase() === 'flat') {
            // "una prova semplice @Check[flat|dc:11]": the text already says it (normalizeFlatCheckHead rewrites "una prova" / "tiro puro")
            if (/\bprova\s+semplice\s*$/i.test(head)) return dcWords.trim();
            // alone, at the start of a sentence, it is a heading: "Prova semplice CD 5" (sentence case, like the other Italian labels)
            if (!head.trim() || /[.!?:]\s*$/.test(head)) return `Prova semplice${dcWords}`;
        } else if (head && new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'iu').test(head)) {
            // "prova di Atletica @Check[athletics|dc:10]": the name is already written just before the annotation
            return dcWords.trim();
        }
        return `${name}${dcWords}`;
    }

    // Translate ability name
    const translatedAbility = language === 'it'
        ? (ITALIAN_TRANSLATIONS[ability as keyof typeof ITALIAN_TRANSLATIONS] || ability)
        : ability;

    // Build output based on language
    if (language === 'it') {
        // Sempre «tiro salvezza (base) su Tempra/Riflessi/Volontà» (glossario, decisione utente 2026-12-04)
        const save = `${isBasic ? 'base ' : ''}su ${translatedAbility}${dcWords}`;
        // Il grassetto e il corsivo arrivano come tag (percorso HTML) o come i marcatori U+E010-U+E013 della vista ricca
        // (parseDescriptionBlocks: E011 chiude il grassetto, E013 il corsivo); scritti qui, senza importarli da richDescription
        // i tag diventano uno spazio: «…Mantide</h2><p><strong>Tiro salvezza» non deve leggersi «MantideTiro salvezza» (revisione #485, B1)
        const plain = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/[-]/g, '');
        // dopo un'etichetta «<strong>Tiro salvezza</strong>» (afflizioni) le parole non si ripetono: «Tiro salvezza su Tempra CD 19»
        if (/(?:<\/(?:strong|b|em|i)>|[])\s*$/i.test(before) && /(?<![\p{L}])tiro\s+salvezza\s*$/iu.test(plain(before))) return save;
        // le parole scritte prima dell'annotazione («un tiro salvezza su Tempra @Check[...]») le toglie chi chiama
        // (processAnnotations): la maiuscola dipende da ciò che resta, solo a inizio frase, a inizio blocco o da sola
        const rawHead = before.replace(ITALIAN_SAVE_HEAD, '');
        const head = plain(rawHead);
        const blockStart = /(?:<(?:p|li|td|th|br|div|tr|h[1-6])\b[^>]*>|<\/h[1-6]>)\s*$/i.test(rawHead.replace(/[]+\s*$/, ''));
        const lead = blockStart || !head.trim() || /[.!?:]\s*$/.test(head) ? 'Tiro salvezza' : 'tiro salvezza';
        return `${lead} ${save}`;
    } else {
        const basicStr = isBasic ? 'basic ' : ''; // Note: space after for "basic Reflex"
        // after a bold «Saving Throw» label (afflictions) the words are not repeated: «Saving Throw Fortitude DC 19» (QA n241, FL12)
        if (followsEnglishSaveLabel(before)) return `${basicStr}${ability.charAt(0).toUpperCase()}${ability.slice(1)}${dcWords}`;
        return `${basicStr}${translatedAbility} save${dcWords}`;
    }
}

/**
 * EN: the text right before a save @Check ends with a bold or italic «Saving Throw» label («<strong>Saving Throw</strong> @Check[…]»,
 * afflictions), as an HTML tag or as the rich view's markers U+E011 / U+E013 (end of bold / italic).
 */
export function followsEnglishSaveLabel(before: string): boolean {
    if (!/(?:<\/(?:strong|b|em|i)>|[])\s*$/i.test(before)) return false;
    return /(?<![\p{L}])saving\s+throw\s*$/iu.test(before.replace(/<[^>]*>/g, ' ').replace(/[-]/g, ''));
}

/**
 * IT: l'articolo indeterminativo davanti a @Template si accorda col nome che il testo reso mostra: la prima parola
 * dell'etichetta `{…}` se c'è, altrimenti la traduzione della forma (linea, esplosione, emanazione, cono…).
 * «in un» + linea → «in una»; «Un» + emanazione → «Un'»; «un'» + cono → «un». Nomi fuori dall'elenco chiuso di
 * `italianArticles.ts`: testo invariato (B539, B588).
 */
export function agreeItalianArticleBeforeTemplate(before: string, templateContent: string, label?: string): string {
    if (label && label.trim()) return agreeIndefiniteArticleWithNoun(before, label);
    const shapePart = templateContent.split('|').map(p => p.trim()).find(p => p.startsWith('type:') || !/^[a-z]+:/i.test(p)) ?? '';
    const shape = shapePart.replace(/^type:/, '').trim();
    const nome = ITALIAN_TRANSLATIONS[shape as keyof typeof ITALIAN_TRANSLATIONS];
    if (!nome) return before;
    return agreeIndefiniteArticleWithNoun(before, nome);
}

/**
 * Parse @Template[shape|distance:X] annotation
 * Examples:
 *   @Template[cone|distance:30]
 *   @Template[emanation|distance:20]{20-foot area}
 *   @Template[burst|distance:10]
 */
function parseTemplateAnnotation(content: string, language: ParseLanguage, characterLevel?: number, scaling?: LevelScaling, featLevel?: number): string {
    // Parse parts separated by |
    const parts = content.split('|').map(p => p.trim());

    let shape = '';
    let distance = '';

    for (const part of parts) {
        if (part.startsWith('distance:')) {
            distance = part.substring(9);
        } else if (part.startsWith('type:')) {
            // @Template[type:burst|distance:120]: explicit form of the shape
            shape = part.substring(5).trim();
        } else if (!shape && !/^[a-z]+:/i.test(part)) {
            shape = part;
        }
        // other options (width:5, direction:..., traits:...) do not name the shape
    }

    // Calculate scaled distance if scaling is provided
    let finalDistance = distance;
    if (characterLevel && scaling && scaling.distanceIncrease && featLevel !== undefined) {
        const baseDistance = parseInt(distance, 10);
        finalDistance = calculateScaledValue(baseDistance, scaling, characterLevel, featLevel).toString();
    }

    // Translate shape
    const translatedShape = language === 'it'
        ? (ITALIAN_TRANSLATIONS[shape as keyof typeof ITALIAN_TRANSLATIONS] || shape)
        : shape;

    // Build output based on language
    if (language === 'it') {
        return `${translatedShape} di ${formatDistance(Number(finalDistance), 'it')}`;
    } else {
        return `${finalDistance}-foot ${translatedShape}`;
    }
}

/**
 * Parse @UUID[Compendium.pf2e.category.Item.ID] annotation
 * Since we can't resolve UUIDs to actual items, we'll extract meaningful info
 */
// Compendium packs whose item names have Italian translations (src/data/translations.ts, src/data/i18n)
const UUID_PACK_CATEGORIES: Record<string, ContentCategory> = {
    'conditionitems': 'condition',
    'actionspf2e': 'action',
    'spells-srd': 'spell',
    'feats-srd': 'feat',
    'equipment-srd': 'equipment',
    'backgrounds': 'background',
};

/**
 * The item name of a compendium path: what follows «.Item.» (longer paths, names with a dot or ending in «...» too: «A Little Bird Told Me...»);
 * without that marker, the fifth segment. Backslash escapes are dropped. Shared by the rich parser and the loader's plain-text cleaner.
 */
export function uuidItemName(content: string): string {
    const marker = content.indexOf('.Item.');
    return (marker >= 0 ? content.slice(marker + '.Item.'.length) : content.split('.')[4] || '').replace(/\\/g, '').trim();
}

const JOURNAL_PAGE_LINK = /\.JournalEntryPage\.[^.#\]]*(?:#([^\]]*))?$/;

/**
 * A link to a journal page without a label shows the anchor made readable («#quick-alchemy-benefits» → «quick alchemy benefits»), never the page id.
 * `undefined` when the path is not a journal page; `''` when there is no anchor (the link is dropped by `dropAnchorlessJournalLinks`).
 */
export function journalPageLinkText(content: string): string | undefined {
    const m = JOURNAL_PAGE_LINK.exec(content);
    return m ? (m[1] ?? '').replace(/-/g, ' ').trim() : undefined;
}

/**
 * Unlabeled links to a journal page, before the generic @UUID handling (shared by the rich parser and the loader):
 *  - no anchor: the link is dropped with the space before it (nothing readable to show), and a paragraph left empty by that is removed too;
 *  - with an anchor: the readable anchor, without repeating the word that follows it («#quick-alchemy-benefits] benefits» → «quick alchemy benefits»).
 */
export function resolveJournalPageLinks(text: string): string {
    let dropped = false;
    let out = text.replace(/\s*@UUID\[[^\]]*\.JournalEntryPage\.[^.#\]]*\](?!\{)/g, () => { dropped = true; return ''; });
    if (dropped) out = out.replace(/<p>\s*<\/p>/g, '');
    return out.replace(/@UUID\[([^\]]*\.JournalEntryPage\.[^.#\]]*#[^\]]*)\](?!\{)(\s+\p{L}+)?/gu, (_m, content: string, next?: string) => {
        const readable = journalPageLinkText(content) ?? '';
        const last = /(\p{L}{4,})$/u.exec(readable)?.[1];
        return next && last && next.trim().toLowerCase() === last.toLowerCase() ? readable : readable + (next ?? '');
    });
}

const EFFECT_LINK = String.raw`@UUID\[(?:Compendium\.pf2e\.[^.\]]*effects\.[^\]]+|[^\]]*\.Item\.(?:Spell Effect|Effect): [^\]]+)\](?:\{[^}]*\})?`;
const JOURNAL_ONLY_PARAGRAPH = /<p(?:\s[^>]*)?>\s*@UUID\[[^\]]*\.JournalEntryPage\.[^\]]*\](?:\{[^}]*\})?[\s.]*<\/p>/g;
const EFFECT_ONLY_PARAGRAPH =new RegExp(String.raw`<p(?:\s[^>]*)?>(?:[\s.,;:()]*${EFFECT_LINK})+[\s.,;:()]*</p>`, 'g');
const EFFECT_ONLY_LINE = new RegExp(String.raw`(<hr\s*/?>|<br\s*/?>|\n)[ \t]*${EFFECT_LINK}[ \t.]*(?=<hr|<br|<p[\s>]|\n|$)`, 'g');
// The same link alone after the end of a sentence, closing the paragraph («…alle sue Velocità. @UUID[…Effect: …]</p>»)
const EFFECT_ONLY_LAST_SENTENCE = new RegExp(String.raw`([.!?](?:</(?:em|strong)>|\))*)(?:[ \t]+${EFFECT_LINK})+[ \t.]*(?=</p>|</li>|<hr|<br|<p[\s>]|\n|$)`, 'g');

/**
 * A paragraph (or a line, or the last «sentence» of a paragraph) that holds only a link to an effect is there to drag the effect
 * onto a token in Foundry: it goes (a link inside a sentence stays). Only for the Italian views: the English output of
 * `cleanCreatureText` keys the creature texts.
 */
export function dropEffectOnlyParagraphs(html: string): string {
    // A paragraph holding only a link to a journal page («Taumaturgo», «Scheggia Gelida»): Foundry navigation, a stray name here
    // Not the lists of choices (Cathartic Mage emotions: several anchored links) nor a paragraph introduced by «…:»
    const alone = (html.match(JOURNAL_ONLY_PARAGRAPH)?.length ?? 0) === 1;
    const kept = html.replace(JOURNAL_ONLY_PARAGRAPH, (match: string, offset: number) =>
        (!alone && match.includes('#')) || /:\s*(?:<\/(?:strong|em)>\s*)*<\/p>\s*$/.test(html.slice(0, offset)) ? match : '');
    const out = (kept.trim() ? kept : html).replace(EFFECT_ONLY_PARAGRAPH, '').replace(EFFECT_ONLY_LINE, '$1').replace(EFFECT_ONLY_LAST_SENTENCE, '$1');
    return out === html ? html : out.replace(/<li>\s*<\/li>/g, '').replace(/<ul>\s*<\/ul>/g, '');
}

export function parseUUIDAnnotation(content: string, language: ParseLanguage): string {
    // Try to extract meaningful info from the path
    const parts = content.split('.');

    // Get category (e.g., "spell-effects", "conditionitems", "equipment-srd")
    const category = parts[2] || '';

    // Get item name if present (e.g., "Spell Effect: Ray of Frost")
    const page = journalPageLinkText(content);
    if (page !== undefined) return page;
    const itemName = uuidItemName(content);

    // Format based on what we found
    if (itemName) {
        const name = itemName.replace(/_/g, ' ');
        if (language === 'it') {
            // Effect items: only the translated name, without the Foundry prefix ("Spell Effect: Light" -> "Luce"); an explicit {label} wins upstream
            const effect = /^(Spell Effect|Effect|Stance|Aura):\s*(.+)$/.exec(name);
            if (effect) {
                const lookupOne = (n: string): string | undefined => getContentNameIt('spell', n) || getContentNameIt('feat', n)
                    || getContentNameIt('equipment', n) || getContentNameIt('action', n) || getContentNameIt('background', n);
                // «Follow The Expert» (effect) is «Follow the Expert» (feat): the small words of a title are tried in lower case too
                const lookupExact = (n: string): string | undefined => lookupOne(n) ?? lookupOne(n.replace(/\s(The|Of|A|An|And|To|In|On|For|By)\s/g, m => m.toLowerCase()));
                // The effect of an item that the data has with a grade or a variant carries the base name («Effect: Sulfur Bomb» ← «Sulfur Bomb (Lesser)»,
                // «Manacles» ← «Manacles (Average)»): the translation of the first qualified name, without its qualifier
                // The hand-written names of the effects library come first, like in the library itself (effectNameIt): one map, one name
                const lookup = (n: string): string | undefined => EFFECT_NAME_IT_OVERRIDES[n] ?? lookupExact(n)
                    ?? (['equipment', 'feat', 'spell', 'action', 'background'] as const).map(c => getContentNameItByBase(c, n)).find(Boolean);
                const inner = effect[2];
                // "Rejuvenating Flames (Bonus)": a trailing "(...)" qualifier is kept as written, only the name is translated
                const qualified = /^(.*?)\s*(\([^)]*\))$/.exec(inner);
                const baseIt = qualified && qualified[1] ? lookup(qualified[1]) : undefined;
                // A qualifier that is a degree of success («Effect: Disarm (Success)») is translated with the words of the degrees (situational.degree.*); the others stay as written
                // «Ghosts in the Storm (Move)»: the Move trait is «Movimento» (traits.move)
                const degreeIt: Record<string, string> = { 'Success': 'Successo', 'Critical Success': 'Successo critico', 'Failure': 'Fallimento', 'Critical Failure': 'Fallimento critico', 'Move': 'Movimento' };
                const qualifier = qualified ? (degreeIt[qualified[2].slice(1, -1).trim()] ? `(${degreeIt[qualified[2].slice(1, -1).trim()]})` : qualified[2]) : '';
                // «Clay Sphere - Armor»: the item translated as above, the suffix with the words of the items' parts (only when the item itself is translated: no mixed text)
                const suffixed = /^(.*\S) - (Armor|Weapon|Melee Weapon|Ranged Weapon)$/.exec(inner);
                const suffixIt: Record<string, string> = { 'Armor': 'Armatura', 'Weapon': 'Arma', 'Melee Weapon': 'Arma da Mischia', 'Ranged Weapon': 'Arma a Distanza' };
                const suffixedIt = suffixed && lookup(suffixed[1]) ? `${lookup(suffixed[1])} - ${suffixIt[suffixed[2]]}` : undefined;
                const innerIt = lookup(inner) || suffixedIt || (baseIt ? `${baseIt} ${qualifier.replace(/^\(Stage (\d+)\)$/, '(Stadio $1)')}` : inner);
                return innerIt;
            }
            // Class features (e.g. the Thaumaturge implements Amulet, Bell, ...): names in classFeatureNamesIt
            if (parts[3] === 'Actor') return creatureNameIt(name);
            if (category === 'classfeatures') return getClassFeatureNameIt(name) || name;
            const cat = UUID_PACK_CATEGORIES[category];
            return (cat && getContentNameIt(cat, name)) || name;
        }
        return name;
    }

    // Fallback to just showing the category in a readable way
    return category.replace(/-/g, ' ');
}

/**
 * Parse @Localize[PF2E.NPC.Abilities.Glossary.TermName] annotation
 * Extracts the term name from the localization key
 */
function parseLocalizeAnnotation(content: string, _language: ParseLanguage): string {
    // Extract the last part of the key (the actual term)
    const parts = content.split('.');
    const term = parts[parts.length - 1] || '';

    // Convert from PascalCase or camelCase to readable text
    const readable = term
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/_/g, ' ');

    return readable;
}

const TIME_UNIT_COMMENTS: Record<string, [string, string]> = {
    round: ['round', 'round'], rounds: ['rounds', 'round'],
    minute: ['minute', 'minuto'], minutes: ['minutes', 'minuti'],
    hour: ['hour', 'ora'], hours: ['hours', 'ore'],
    day: ['day', 'giorno'], days: ['days', 'giorni'],
};

/**
 * Readable text for a roll inline command ([[/r 1d4 #rounds]], [[/gmr ...]], [[/br ...]]) without a display label:
 * the formula, plus the time unit when the #comment is one ("1d4 rounds").
 */
function parseRollCommand(content: string, language: ParseLanguage): string {
    const [rawFormula, ...commentParts] = content.split('#');
    let formula = rawFormula.trim().replace(/^\{([^{}]*)\}$/, '$1').replace(/\{([^{}]*)\}/g, '$1').trim();
    if (RAW_FORMULA_PATTERN.test(formula)) formula = humanizeFormulaExpression(formula, language);
    const comment = commentParts.join('#').trim().toLowerCase();
    const unit = TIME_UNIT_COMMENTS[comment];
    return unit ? `${formula} ${unit[language === 'it' ? 1 : 0]}` : formula;
}

/**
 * Replaces Foundry inline commands with readable text: [[/act ...]], [[/check ...]], [[/r ...]], [[/gmr ...]], [[/br ...]]
 * (and any other [[/cmd ...]]). The display label {…} wins; otherwise the action name / check / roll formula is shown.
 */
export function cleanInlineCommands(text: string, language: ParseLanguage = 'en'): string {
    // "@UUID[...Item.Shove] [[/act shove ...]]" / "@UUID[...Item.Trip] ([[/act trip ...]])": the link already names the action,
    // so the inline command (and its parentheses) would only repeat it ("Shove Shove", "Trip (Trip)")
    const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    text = text.replace(/(@UUID\[[^\]]*\.Item\.([^\]]+)\](?:\{[^}]*\})?)\s*(\()?\s*\[\[\/act\s+([^\]\s]+)[^\]]*\]\](\s*\))?/gi,
        (match, link: string, itemName: string, open: string | undefined, action: string, close: string | undefined) =>
            compact(itemName) === compact(action) && !open === !close ? link : match);
    // Each replacement is followed by a marker so a word the source text repeats right after it ("[[/r 1d4 #rounds]] rounds")
    // can be dropped once, instead of reading "1d4 rounds rounds".
    return text.replace(/\[\[\/([a-z]+)\s*([^\]]*)\]\](?:\{([^}]*)\})?/gi, (_match, rawCommand: string, content: string, label?: string) => {
        return `${replaceInlineCommand(rawCommand, content, label, language)}${REPEAT_MARKER}`;
    }).replace(new RegExp(`(?<!\\p{L})(\\p{L}{4,})${REPEAT_MARKER}\\s+\\1(?!\\p{L})`, 'giu'), '$1').replace(new RegExp(REPEAT_MARKER, 'g'), '');
}

/**
 * Appends `following` to `produced`, dropping the first word of `following` when it just repeats the last word of
 * `produced` ("3d4 healing" + " healing and"): the annotation already says it. Words shorter than 4 letters are kept.
 */
/** Foundry labels sometimes repeat a word by mistake ("{spirit damage damage equal to your level}"): keep it once. */
export function collapseRepeatedWords(label: string): string {
    return label.replace(/(?<!\p{L})(\p{L}{4,})\s+\1(?!\p{L})/giu, '$1');
}

export function dropRepeatedLeadingWord(produced: string, following: string): string {
    const last = /(?<!\p{L})(\p{L}{4,})$/u.exec(produced.trim())?.[1];
    if (!last) return following;
    const lead = /^(\s+)(\p{L}+)(?!\p{L})/u.exec(following) ?? /^()(\p{L}+)(?!\p{L})/u.exec(following);
    return lead && lead[2].toLowerCase() === last.toLowerCase() ? following.slice(lead[0].length) : following;
}

/** Type adjectives that can follow «danni persistenti» in the translated texts («danni persistenti mentali») */
const PERSISTENT_TYPE_ADJECTIVE = /^\s+danni\s+persistenti\s+(?:acidi|mentali|contundenti|taglienti|perforanti|sonori|sonici|vitali|spirituali|positivi|negativi|velenosi|elettrici|di)(?!\p{L})/u;

/** The other order, the one `persistentDamageIt` writes: «danni spirituali persistenti» */
const ADJECTIVE_THEN_PERSISTENT = /^\s+dann[oi]\s+(?:acid[oi]|mental[ei]|contundent[ei]|taglient[ei]|perforant[ei]|sonic[oi]|sonor[oi]|vital[ei]|spiritual[ei])\s+persistent[ei](?!\p{L})/u;

/** Type words (and adjectives) that can follow «danni» in the translated texts: the type is already said */
const PLAIN_TYPE_WORDS: Record<string, string> = {
    acido: 'acid', acidi: 'acid', sanguinamento: 'bleed', contundente: 'bludgeoning', contundenti: 'bludgeoning', freddo: 'cold', elettricità: 'electricity', elettrici: 'electricity',
    fuoco: 'fire', forza: 'force', mentale: 'mental', mentali: 'mental', perforante: 'piercing', perforanti: 'piercing', veleno: 'poison', velenosi: 'poison',
    tagliente: 'slashing', taglienti: 'slashing', sonico: 'sonic', sonoro: 'sonic', sonici: 'sonic', sonori: 'sonic', vitalità: 'vitality', vitali: 'vitality',
    vuoto: 'void', spirituale: 'spirit', spirituali: 'spirit',
};
const PLAIN_TYPE_SAID = /^\s+danni\s+(?:(?:da|di)\s+)?(\p{L}+)/u;
const PLAIN_DAMAGE_TYPES = ['acid', 'bleed', 'bludgeoning', 'cold', 'electricity', 'fire', 'force', 'mental', 'piercing', 'poison', 'slashing', 'sonic', 'vitality', 'void', 'spirit', 'untyped'];

/**
 * The roll of a healing-only annotation without its type words («2d8 healing, vitality» → «2d8»); undefined for anything else.
 * `typeWord` is how `parseDamageAnnotation` wrote each type in `parsed`.
 */
function healingDice(parsed: string, content: string, typeWord: (type: string) => string): string | undefined {
    const instances = splitDamageInstances(content.split('|')[0]);
    const bracket = instances.length === 1 ? /\[([^\]]*)\]$/.exec(instances[0]) : null;
    const types = bracket ? bracket[1].split(',') : [];
    if (!types.some(x => x.trim().toLowerCase() === 'healing')) return undefined;
    const typeStr = types.map(typeWord).join(', ');
    return parsed.endsWith(` ${typeStr}`) ? parsed.slice(0, parsed.length - typeStr.length).trim() : undefined;
}

/** The words before an annotation, in the same sentence only (a dot inside «@actor.level» does not end it), without annotations and tags */
function sentenceBefore(before: string): string {
    return before.split(/[.!?](?=\s|<|$)|<\/(?:p|li|h\d|tr)>|<(?:hr|br)\b[^>]*>/).pop()!
        .replace(/@\w+\[(?:[^[\]]|\[[^\]]*\])*\]/g, ' ').replace(/<[^>]*>/g, ' ');
}

/** «restore», «heals you for»… at the end of the sentence: the roll is what is regained */
const ENGLISH_REGAIN_VERB = /(?<!\p{L})(?:(?:regain|recover|restor)(?:e|es|s|ed|ing)?|heal(?:s|ed|ing)?(?:\s+\p{L}+){0,3}?\s+for)(?:\s+(?:an?\s+additional|additional|another|immediately|instead|also))*\s*$/iu;

/**
 * English healing, the same rule as the Italian one: «regain @Damage[10d6[healing]] Hit Points» is not «10d6 healing Hit Points».
 * The dice, plus the words the sentence still needs («Hit Points», «healing») or nothing.
 */
export function englishHealing(parsed: string, following: string, content: string, before: string): string {
    const dice = healingDice(parsed, content, type => type);
    return dice === undefined ? parsed : englishHealingWords(dice, following, before);
}

/** A roll written by the old wording in an already cleaned text: the dice, then «healing» with or without the energy type */
const OLD_HEALING_ROLL = /(\(?\d+(?:d\d+)?(?:\s?[+-]\s?\d+(?:d\d+)?)*\)?) (?:(?:vitality|void), ?)?healing(?:, ?(?:vitality|void))?(?![\p{L}])/gu;

/**
 * The same rule on a creature text, which keeps the old wording («2d8 healing Hit Points») because that text keys its Italian
 * translation: for SHOWN text only, never for what is saved or looked up.
 */
export function showEnglishHealing(text: string): string {
    return text.replace(OLD_HEALING_ROLL, (match: string, dice: string, offset: number) => {
        const following = text.slice(offset + match.length);
        const before = text.slice(0, offset);
        // «1d6+2 healing damage» is not a roll of Hit Points, unless the sentence is already healing it («healing 2d6 damage»)
        if (/^\s+damage(?!\p{L})/u.test(following) && !/heal(?:s|ed|ing)?\s*$/iu.test(before)) return match;
        return englishHealingWords(dice, following, before);
    }).replace(OLD_HEALING_FORMULA_IN_WORDS, '');
}

/** «20 × the spell's rank healing Hit Points»: a formula written in words, where only the type word goes */
const OLD_HEALING_FORMULA_IN_WORDS = /(?<=(?:level|rank|modifier)) (?:(?:vitality|void), ?)?healing(?:, ?(?:vitality|void))?(?= (?:Hit Points?|HP)(?!\p{L}))/gu;

function englishHealingWords(dice: string, following: string, before: string): string {
    // «10d6 Hit Points»: the words after already name what is regained
    if (/^\s+(?:(?:additional|temporary)\s+)?(?:Hit Points?|HP|points? of healing)(?!\p{L})/iu.test(following)) return dice;
    // «receiving 1d4 healing» (the following «healing» is then dropped as a repeated word)
    if (/^\s+healing(?!\p{L})/iu.test(following)) return `${dice} healing`;
    const sentence = sentenceBefore(before);
    // «restore 2d8;»: nothing says what is regained
    if (ENGLISH_REGAIN_VERB.test(sentence)) return `${dice} Hit Points`;
    // «The amount of Hit Points restored increases to 5d8+20»: already said
    if (/(?<!\p{L})(?:Hit Points?|HP|heal(?:s|ed|ing)?|cur(?:e|es|ed|ing))(?!\p{L})/iu.test(sentence)) return dice;
    return `${dice} healing`;
}

/** Italian healing: the dice, plus the words the sentence still needs («Punti Ferita», «di guarigione») or nothing */
function italianHealing(dice: string, before: string, following: string): string {
    // «10d6 Punti Ferita»: the words after already name what is regained
    if (/^\s+(?:Punt[io] Ferita|PF|punti di guarigione)(?!\p{L})/iu.test(following)) return dice;
    // «riceve 1d4 di guarigione» (the following «guarigione» is then dropped as a repeated word)
    if (/^\s+guarigione(?!\p{L})/iu.test(following)) return `${dice} di guarigione`;
    const sentence = sentenceBefore(before);
    // «recuperi 2d8;»: nothing says what is regained
    if (/(?<!\p{L})(?:recuper|ripristin)\p{L}*(?:\s+(?:altri|invece|immediatamente))*\s*$/iu.test(sentence)) return `${dice} Punti Ferita`;
    // «La quantità di Punti Ferita recuperati aumenta a 5d8+20»: already said
    if (/(?<!\p{L})(?:Punt[io] Ferita|PF|guarigione|cur(?:a|e|i|at[aoei]))(?!\p{L})/iu.test(sentence)) return dice;
    return `${dice} di guarigione`;
}

/**
 * Non-persistent damage in Italian, same logic as the persistent one. «@Damage[6d6[fire]] danni da fuoco» is parsed as «6d6 fuoco» + «danni da fuoco»
 * (type said twice) and «@Damage[1d8[bludgeoning]] danni» as «1d8 contundente» + «danni» (wrong word order). When the text after the annotation
 * already names the SAME type («danni da fuoco», «danni mentali», «danni senza tipo») only the dice are kept; with just «danni» it becomes «1d8 danni contundenti»
 * or «6d6 danni da fuoco» (`damageIt`: aggettivo per contundente, perforante, tagliente, mentale, spirituale, sonoro; «da <tipo>» per gli altri).
 * Left as it is: no «danni» after the annotation, an unknown type («danni da schizzo»), a different type in the text after («2d6 [cold]» + «danni da fuoco»),
 * and several damage instances in one annotation («@Damage[5[fire],5[mental]]»).
 */
function italianPlainDamage(parsed: string, following: string, content: string, before: string): { parsed: string; following: string } {
    const instances = splitDamageInstances(content.split('|')[0]);
    // Healing: «recupera @Damage[10d6[healing]] Punti Ferita» is not «10d6 guarigione Punti Ferita» (italianHealing)
    const dice = healingDice(parsed, content, x => ITALIAN_TRANSLATIONS[x.trim().toLowerCase() as keyof typeof ITALIAN_TRANSLATIONS] || x.trim());
    if (dice !== undefined) return { parsed: italianHealing(dice, before, following), following };
    const kinds: { slug: string; persistent: boolean; typeStr: string }[] = [];
    for (const instance of instances) {
        const bracket = /^(.*)\[([^\]]+)\]$/.exec(instance);
        const types = bracket ? bracket[2].split(',').map(x => x.trim().toLowerCase()) : [];
        const persistent = types.includes('persistent');
        const slug = persistent ? (types.length === 2 ? types.find(x => x !== 'persistent') ?? '' : '') : types.length === 1 ? types[0] : '';
        if (!PLAIN_DAMAGE_TYPES.includes(slug) || (persistent && instances.length === 1)) return { parsed, following };
        kinds.push({ slug, persistent, typeStr: types.map(x => ITALIAN_TRANSLATIONS[x as keyof typeof ITALIAN_TRANSLATIONS] || x).join(', ') });
    }
    // each instance is shown as «<dice> <type>» (several: joined by « + » by parseDamageAnnotation)
    // (cut at « <type> + »: a formula can contain « + » itself, «(3 + floor(…))d6»)
    const diceOf: string[] = [];
    let rest = parsed;
    for (const [i, kind] of kinds.entries()) {
        const last = i === kinds.length - 1;
        const cut = last ? (rest.endsWith(` ${kind.typeStr}`) ? rest.length - kind.typeStr.length : -1) : rest.indexOf(` ${kind.typeStr} + `);
        if (cut < 0) return { parsed, following };
        diceOf.push(rest.slice(0, cut).trim());
        rest = last ? '' : rest.slice(cut + kind.typeStr.length + 4);
    }
    const said = /^\s+danni\s+senza\s+tipo(?!\p{L})/u.test(following) ? 'untyped' : (() => { const w = PLAIN_TYPE_SAID.exec(following)?.[1]?.toLowerCase(); return w ? PLAIN_TYPE_WORDS[w] : undefined; })();
    if (said) {
        if (kinds.length === 1) return said === kinds[0].slug ? { parsed: diceOf[0], following } : { parsed, following };
        // several instances: the text after already names all of their types («danni contundenti e da fuoco»): only the dice, joined
        // (only the first sentence: the search stops at the first . ; : , or «<»)
        const sentence = following.split(/[.;:,<]/)[0].slice(0, 80);
        const textSlugs = [...sentence.matchAll(/\p{L}+/gu)].map(m => PLAIN_TYPE_WORDS[m[0].toLowerCase()]).filter(Boolean);
        if (!kinds.every(k => textSlugs.includes(k.slug))) return { parsed, following };
        if (!kinds.some(k => k.persistent)) return { parsed: diceOf.join(' + '), following };
        // a persistent instance: the dice alone would lose «persistenti». The phrase «danni (da) <tipo> [e (da) <tipo>]» is consumed and each instance is said in full
        let consumed = /^\s+danni(?:\s+(?:da|di))?\s+\p{L}+/u.exec(following)![0];
        for (let m = /^\s+e\s+(?:(?:da|di)\s+)?(\p{L}+)/u.exec(following.slice(consumed.length)); m && PLAIN_TYPE_WORDS[m[1].toLowerCase()]; m = /^\s+e\s+(?:(?:da|di)\s+)?(\p{L}+)/u.exec(following.slice(consumed.length))) consumed += m[0];
        // «danni spirituali persistenti»: the instance already says «persistenti»
        consumed += /^\s+persistent[ei](?!\p{L})/u.exec(following.slice(consumed.length))?.[0] ?? '';
        return { parsed: diceOf.map((d, i) => kinds[i].persistent ? persistentDamageIt(d, [ITALIAN_TRANSLATIONS[kinds[i].slug as keyof typeof ITALIAN_TRANSLATIONS] || kinds[i].slug]) : damageIt(d, kinds[i].slug)).join(' e '), following: following.slice(consumed.length) };
    }
    const danni = (kinds.length > 1 ? /^\s+danni(?!\p{L})(?:\s+persistenti(?!\p{L}))?/u : /^\s+danni(?!\p{L})(?!\s+persistenti(?!\p{L}))/u).exec(following);
    if (!danni) return { parsed, following };
    // Several instances with «danni persistenti» after: «… danni persistenti da acido» names the type again, already said by the instance (otherwise «danni persistenti da acido da acido»)
    let consumed = danni[0].length;
    if (kinds.length > 1) {
        const typeAgain = /^\s+(?:da|di)\s+(\p{L}+)/u;
        for (let m = typeAgain.exec(following.slice(consumed)); m && kinds.some(k => PLAIN_TYPE_WORDS[m![1].toLowerCase()] === k.slug); m = typeAgain.exec(following.slice(consumed))) consumed += m[0].length;
    }
    return { parsed: diceOf.map((d, i) => kinds[i].persistent ? persistentDamageIt(d, [ITALIAN_TRANSLATIONS[kinds[i].slug as keyof typeof ITALIAN_TRANSLATIONS] || kinds[i].slug]) : damageIt(d, kinds[i].slug)).join(' e '), following: following.slice(consumed) };
}

/**
 * Persistent damage in Italian. «@Damage[1d6[persistent,fire]] danni» is parsed as «1d6 persistente, fuoco» + «danni»
 * (wrong word order, the type order in the data varies too). It becomes «1d6 danni persistenti da fuoco» (the form of the glossary).
 * When the text after the annotation already names the type («danni da veleno», «danni persistenti da veleno», «danni persistenti mentali»)
 * only the dice are kept so nothing is said twice; «danni persistenti» without a type gets the type added.
 */
export function italianPersistentDamage(parsed: string, following: string, content: string, before = ''): { parsed: string; following: string } {
    const bracket = /^(.*)\[([^\]]+)\]$/.exec(content.split('|')[0]);
    if (!bracket) return { parsed, following };
    const types = bracket[2].split(',').map(x => x.trim());
    if (types.some(x => x.startsWith('@'))) return { parsed, following };
    if (splitDamageInstances(content.split('|')[0]).length > 1 || !types.some(x => x.toLowerCase() === 'persistent')) return italianPlainDamage(parsed, following, content, before);
    const others = types.filter(x => x.toLowerCase() !== 'persistent').map(x => ITALIAN_TRANSLATIONS[x.toLowerCase() as keyof typeof ITALIAN_TRANSLATIONS] || x);
    const typeStr = types.map(x => ITALIAN_TRANSLATIONS[x.toLowerCase() as keyof typeof ITALIAN_TRANSLATIONS] || x).join(', ');
    if (!parsed.endsWith(` ${typeStr}`)) return { parsed, following };
    const dice = parsed.slice(0, parsed.length - typeStr.length).trim();
    // Already said by the text that follows: only the dice
    if (/^\s+danni\s+(?:da|di)\s+\p{L}/u.test(following) || /^\s+danni\s+persistenti\s+(?:da|di)\s+\p{L}/u.test(following) || PERSISTENT_TYPE_ADJECTIVE.test(following) || ADJECTIVE_THEN_PERSISTENT.test(following)) return { parsed: dice, following };
    // «damage» is the English word left in a description that is not translated yet: consumed like «danni»
    const danni = /^\s+danni\s+persistenti(?!\p{L})/u.exec(following) ?? /^\s+(?:danni|damage)(?!\p{L})/u.exec(following);
    // Without «danni» after the annotation the text stays as it is: «più 1d6 danni persistenti del tipo scelto»
    return { parsed: persistentDamageIt(dice, others), following: danni ? following.slice(danni[0].length) : following };
}

/** «Make An Impression» → «Make an Impression», «Cast A Spell» → «Cast a Spell»: parole brevi in minuscolo, tranne la prima */
function actionNameMinorWords(readable: string): string {
    return readable.replace(/(?!^)\b(A|An|The|Of|To|In|On|For|And|Or|With|From|Into|At|By)\b/g, word => word.toLowerCase());
}

/**
 * EN, display paths only (revisione #518 B2): «[[/act make-an-impression]]» without a label reads «Make an Impression», not
 * «Make An Impression». The command gets that label. Not in `cleanAndParseDescription`: through `cleanCreatureText` its English
 * output is the key of the Italian creature texts, and many creatures have these commands. Skipped right after an @UUID link, where
 * `cleanInlineCommands` drops the command because the link already names the action.
 */
export function labelEnglishActionLinks(html: string): string {
    return html.replace(/\[\[\/act\s+([^\]\s]+)([^\]]*)\]\](?!\{)/gi, (match: string, slug: string, _rest: string, offset: number, whole: string) => {
        const name = slug.replace(/^["']|["']$/g, '');
        const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
        const link = /@UUID\[[^\]]*\.Item\.([^\]]+)\](?:\{[^}]*\})?\s*\(?\s*$/i.exec(whole.slice(Math.max(0, offset - 300), offset));
        if (link && compact(link[1]) === compact(name)) return match;
        if (name.includes('=')) return match;
        const readable = name.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
        const minor = actionNameMinorWords(readable);
        return minor === readable ? match : `${match}{${minor}}`;
    });
}

function replaceInlineCommand(rawCommand: string, content: string, label: string | undefined, language: ParseLanguage): string {
    const command = rawCommand.toLowerCase();
    if (label?.trim()) return label.trim();
    if (command !== 'act' && command !== 'check') return parseRollCommand(content, language);
    const tokens: string[] = content.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const parameters = Object.fromEntries(tokens.filter(token => token.includes('=')).map(token => {
        const index = token.indexOf('=');
        return [token.slice(0, index), token.slice(index + 1).replace(/^["']|["']$/g, '')];
    }));
    const positional = tokens.find(token => !token.includes('='));
    const name = command.toLowerCase() === 'act' ? positional || parameters.action || '' : parameters.type || parameters.skill || positional || '';
    const readable = name.replace(/^["']|["']$/g, '').replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
    if (command.toLowerCase() === 'act') {
        // «make-an-impression» → «Make An Impression», ma il nome dell'azione è «Make an Impression»: in italiano si cerca anche
        // con le parole brevi in minuscolo (QA n242 FL3). In inglese il testo resta «Make An Impression»: è la chiave dei testi
        // italiani delle creature (cleanCreatureText); la forma giusta la mette labelEnglishActionLinks nei soli percorsi di vista.
        if (language !== 'it') return readable;
        return getContentNameIt('action', readable) || getContentNameIt('action', actionNameMinorWords(readable)) || readable;
    }
    const dc = parameters.dc ? `|dc:${parameters.dc}` : '';
    const basic = parameters.basic === 'true' || tokens.includes('basic') ? '|basic' : '';
    if (['fortitude', 'reflex', 'will'].includes(name)) return parseCheckAnnotation(`${name}${dc}${basic}`, language);
    return `${readable} ${language === 'it' ? 'prova' : 'check'}${parameters.dc ? ` ${language === 'it' ? 'CD' : 'DC'} ${parameters.dc}` : ''}`;
}

/**
 * Process annotations one by one, replacing them with parsed content
 * This ensures we handle multiple annotations correctly and don't match too much text
 */
function processAnnotations(text: string, language: ParseLanguage, characterLevel?: number, featLevel?: number, options: ParseOptions = {}): string {
    // Inline commands can carry parameters and an optional display label, like UUID links.
    const kept = language === 'it' ? dropEffectOnlyParagraphs(text) : text;
    let result = separateAdjacentChecks(cleanInlineCommands(resolveJournalPageLinks(kept), language));
    if (language === 'it') result = normalizeFlatCheckHead(result);
    let processed = true;
    let iterationCount = 0;
    const maxIterations = 50; // Safety limit

    // Parse level scaling from description first
    const scaling = parseLevelScaling(result);

    // Keep processing until no more annotations are found
    while (processed && iterationCount < maxIterations) {
        processed = false;
        iterationCount++;

        // Process @Damage annotations
        const damageMatch = result.indexOf('@Damage[');
        if (damageMatch !== -1) {
            const content = extractBracketContent(result, 'Damage', damageMatch);
            if (content !== null) {
                const fullMatch = `@Damage[${content}]`;
                // Optional display label right after the bracket: @Damage[...]{Label}. As in Foundry the label wins.
                const labelMatch = /^\{([^}]*)\}/.exec(result.substring(damageMatch + fullMatch.length));
                const label = labelMatch?.[1].trim() ? collapseRepeatedWords(labelMatch[1].trim()) : undefined;
                let parsed = label || parseDamageAnnotation(content, language, characterLevel, scaling, featLevel);
                let following = result.substring(damageMatch + fullMatch.length + (labelMatch ? labelMatch[0].length : 0));
                if (!label && language === 'it') ({ parsed, following } = italianPersistentDamage(parsed, following, content, result.substring(0, damageMatch)));
                // «persistent poison damage equal to @Damage[…[persistent,poison]]» (Spider Gun): the type is already said before the formula
                if (!label && language === 'en') parsed = dropSaidPersistentType(result.substring(0, damageMatch), parsed);
                if (!label && language === 'en' && !options.keepHealingType) parsed = englishHealing(parsed, following, content, result.substring(0, damageMatch));
                // "@Damage[3d4[healing]] healing": the text after the annotation may repeat the last word it produced
                const afterDamage = dropRepeatedLeadingWord(parsed, following);
                result = result.substring(0, damageMatch) + parsed + afterDamage;
                processed = true;
            }
        }

        // Process @Check annotations
        let checkMatch = result.indexOf('@Check[');
        if (checkMatch !== -1) {
            const content = extractBracketContent(result, 'Check', checkMatch);
            if (content !== null) {
                const fullMatch = `@Check[${content}]`;
                // Optional display label right after the bracket: @Check[perception]{Perception check}. The label wins.
                const checkLabelMatch = /^\{([^}]*)\}/.exec(result.substring(checkMatch + fullMatch.length));
                const checkLabel = checkLabelMatch?.[1].trim();
                if (checkLabelMatch) {
                    result = result.substring(0, checkMatch) + (checkLabel || parseCheckAnnotation(content, language)) + result.substring(checkMatch + fullMatch.length + checkLabelMatch[0].length);
                    processed = true;
                    continue;
                }
                const parsed = parseCheckAnnotation(content, language, result.substring(Math.max(0, checkMatch - 80), checkMatch));
                // The Italian text often names the save before the annotation ("un tiro salvezza su Tempra @Check[fortitude...]"),
                // and the annotation already reads "tiro salvezza base su Tempra": drop the duplicated words
                const isSaveCheck = /^(?:type:)?(?:fortitude|reflex|will)\b/i.test(content.trim());
                if (language === 'it') {
                    // "un tiro @Check[reflex]" / "un tiro salvezza @Check[...]" / "un tiro salvezza su Tempra @Check[...]"
                    // ("tiro salvezza base @Check[reflex|basic]" / "tiro salvezza su Riflessi base @Check[...|basic]": the written "base"
                    // goes too, the annotation says "base" itself)
                    const headPattern = isSaveCheck
                        ? ITALIAN_SAVE_HEAD
                        :/\b(?:tiro salvezza|salvezza)\s*(?:(?:di|su|sulla|sulle|sul|sui)\s*)?(?:(?:Tempra|Riflessi|Volont[àa])\s*)?$/i;
                    const head = result.substring(0, checkMatch).replace(headPattern, '');
                    if (head !== result.substring(0, checkMatch)) {
                        result = head + result.substring(checkMatch);
                        checkMatch = head.length;
                    }
                    // ...and sometimes after it ("@Check[will|basic] base su Volontà"): the annotation already says both
                    if (isSaveCheck) {
                        const abilityIt = /\bsu (\S+)/.exec(parsed)?.[1]?.toLowerCase();
                        // "[base] [su|di] <Abilità>" right after the annotation, e.g. " base su Volontà", " di Riflessi", " Tempra"
                        const tail = /^(\s+base(?![A-Za-zÀ-ÿ]))?(\s+(?:su|di))?(\s+(Tempra|Riflessi|Volont[àa])(?![A-Za-zÀ-ÿ]))?/i.exec(result.substring(checkMatch + fullMatch.length));
                        let consumed = '';
                        if (tail) {
                            const baseOk = !tail[1] || /\bbase\b/.test(parsed);
                            if (tail[1] && baseOk) consumed += tail[1];
                            if (tail[3] && baseOk && tail[4].toLowerCase() === abilityIt) consumed += (tail[2] ?? '') + tail[3];
                        }
                        if (consumed) {
                            result = result.substring(0, checkMatch + fullMatch.length) + result.substring(checkMatch + fullMatch.length + consumed.length);
                        }
                    }
                } else if (parsed.startsWith('basic ')) {
                    // "a basic @Check[reflex|basic] save": "basic" is already part of the annotation
                    const head = result.substring(0, checkMatch).replace(/\bbasic\s+$/i, '');
                    if (head !== result.substring(0, checkMatch)) {
                        result = head + result.substring(checkMatch);
                        checkMatch = head.length;
                    }
                }

                // "una prova di @Check[performance|dc:10] di Esibizione": the skill is not named twice
                if (language === 'it' && !isSaveCheck) {
                    const tailStart = checkMatch + fullMatch.length;
                    const repeatedLength = repeatedCheckNameLength(content, result.substring(tailStart));
                    if (repeatedLength) result = result.substring(0, tailStart) + result.substring(tailStart + repeatedLength);
                }
                // "prova di Diplomazia @Check[diplomacy|dc:@self.level]. La CD": the annotation leaves nothing, so no "Diplomazia ."
                if (!parsed && /^[\s.,;:)!?]/.test(result.substring(checkMatch + fullMatch.length))) {
                    const trimmedHead = result.substring(0, checkMatch).replace(/[ \t]+$/, '');
                    result = trimmedHead + result.substring(checkMatch);
                    checkMatch = trimmedHead.length;
                }

                // Check if "save" (or Italian "salvezza" / "tiro salvezza") follows the annotation
                const afterAnnotation = result.substring(checkMatch + fullMatch.length).trim();
                const saveWordPattern = language === 'it'
                    ? /^(salvezza|tiro salvezza)\b/i
                    : /^(?:save|saving throw)\b/i;

                // IT «@Check[reflex|dc:19] tiro salvezza su Riflessi»: the words and the same ability after them go (revisione #485, B3)
                if (isSaveCheck && language === 'it') {
                    const rawAfter = result.substring(checkMatch + fullMatch.length);
                    const consumedIt = italianSaveWordsAfter(rawAfter, parsed);
                    if (consumedIt) {
                        result = result.substring(0, checkMatch) + parsed + rawAfter.substring(consumedIt);
                        processed = true;
                        continue;
                    }
                }
                // If "save" follows, consume it from source (don't remove from parsed output to avoid duplication)
                if (isSaveCheck && saveWordPattern.test(afterAnnotation)) {
                    const saveWordMatch = afterAnnotation.match(saveWordPattern);
                    if (saveWordMatch) {
                        const beforeParsed = result.substring(0, checkMatch);
                        // Skip the matched word AND the space that follows it
                        const skipLength = saveWordMatch[0].length + 1;
                        const afterParsed = result.substring(checkMatch + fullMatch.length + skipLength);
                        result = beforeParsed + parsed + afterParsed;
                        processed = true;
                        continue;
                    }
                }

                result = result.substring(0, checkMatch) + parsed + tightenAfterAnnotation(result.substring(checkMatch + fullMatch.length));
                processed = true;
            }
        }

        // Process @Template annotations
        const templateMatch = result.indexOf('@Template[');
        if (templateMatch !== -1) {
            const content = extractBracketContent(result, 'Template', templateMatch);
            if (content !== null) {
                // Check for custom description after the annotation: {...}
                const afterAnnotation = result.substring(templateMatch + `@Template[${content}]`.length);
                const customDescMatch = afterAnnotation.match(/^\{([^}]+)\}/);
                let customDesc = '';
                let skipLength = 0;

                if (customDescMatch) {
                    customDesc = customDescMatch[1];
                    skipLength = customDescMatch[0].length;
                }

                const parsed = parseTemplateAnnotation(content, language, characterLevel, scaling, featLevel);

                // If we have a custom description and it's Italian, translate "N-foot" to "N ft"
                let finalParsed = parsed;
                if (customDesc && language === 'it') {
                    finalParsed = customDesc.replace(/(\d+)-foot\s*/gi, '$1 ft ');
                }

                const fullMatch = `@Template[${content}]`;
                let before = result.substring(0, templateMatch);
                // Le descrizioni IT scrivono «un @Template[line…]»: l'articolo si accorda col nome reso, anche quello
                // dell'etichetta {…} (B539, B588)
                if (language === 'it') before = agreeItalianArticleBeforeTemplate(before, content, customDesc);
                result = before + finalParsed + result.substring(templateMatch + fullMatch.length + skipLength);
                processed = true;
            }
        }

        // Process @UUID annotations
        const uuidMatch = result.indexOf('@UUID[');
        if (uuidMatch !== -1) {
            const content = extractBracketContent(result, 'UUID', uuidMatch);
            if (content !== null) {
                const fullMatch = `@UUID[${content}]`;
                // Optional display label right after the bracket: @UUID[...]{Label}
                const after = result.substring(uuidMatch + fullMatch.length);
                const labelMatch = after.match(/^\{([^}]*)\}/);
                const parsed = labelMatch && labelMatch[1].trim()
                    ? labelMatch[1].trim()
                    : parseUUIDAnnotation(content, language);
                const consumed = fullMatch.length + (labelMatch ? labelMatch[0].length : 0);
                result = result.substring(0, uuidMatch) + parsed + result.substring(uuidMatch + consumed);
                processed = true;
            }
        }

        // Process @Localize annotations
        const localizeMatch = result.indexOf('@Localize[');
        if (localizeMatch !== -1) {
            const content = extractBracketContent(result, 'Localize', localizeMatch);
            if (content !== null) {
                const fullMatch = `@Localize[${content}]`;
                const localizeLabelMatch = /^\{([^}]*)\}/.exec(result.substring(localizeMatch + fullMatch.length));
                const parsed = localizeLabelMatch?.[1].trim() || parseLocalizeAnnotation(content, language);
                result = result.substring(0, localizeMatch) + parsed + result.substring(localizeMatch + fullMatch.length + (localizeLabelMatch ? localizeLabelMatch[0].length : 0));
                processed = true;
            }
        }
    }

    if (iterationCount >= maxIterations) {
        console.error('[PF2E Parser] Max iterations reached, possible infinite loop!');
    }

    return result;
}

/**
 * Main function to parse all PF2E annotations in a text
 * @param html - The HTML or text containing PF2E annotations
 * @param language - Target language ('en' or 'it')
 * @param characterLevel - Optional character level for dynamic scaling calculation
 * @param featLevel - Optional feat level for scaling calculation
 * @returns Cleaned text with annotations converted to readable format
 */
export function parsePF2EAnnotations(html: string, language: ParseLanguage = 'en', characterLevel?: number, featLevel?: number, options?: ParseOptions): string {
    if (!html) return '';

    let result = html;

    // Process all annotations with level scaling support
    result = processAnnotations(result, language, characterLevel, featLevel, options);

    // Formulas written inline in the text (not in an annotation): "Hardness @item.level*2 or lower"
    result = humanizeResidualFormulas(result, language);

    // Clean up remaining HTML entities and extra whitespace
    result = result
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&ldquo;/g, '"')
        .replace(/&rdquo;/g, '"')
        .replace(/&lsquo;/g, "'")
        .replace(/&rsquo;/g, "'")
        .replace(/&#8217;/g, "'")
        .replace(/\\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (language === 'it') {
        // Headings that survive in descriptions without an Italian translation
        result = result
            .replace(/\bHeightened \((\+\d+)\)/g, 'Intensificato ($1)')
            .replace(/\bHeightened \((\d+)(?:st|nd|rd|th)\)/g, 'Intensificato ($1°)');
    }

    return result;
}

/**
 * Helper function to parse annotations for a description
 * This wraps parsePF2EAnnotations and also handles HTML tags
 * @param html - The HTML or text containing PF2E annotations
 * @param language - Target language ('en' or 'it')
 * @param characterLevel - Optional character level for dynamic scaling calculation
 * @param featLevel - Optional feat level for scaling calculation
 * @returns Cleaned text with annotations converted to readable format
 */
/** «the flat check to target @UUID[…Hidden] creatures to @Check[flat|dc:5]»: the sentence already names the flat check */
const ENGLISH_FLAT_CHECK_DC = /(\bflat\s+check\b(?:[^.!?<@]|@UUID\[[^\]]*\](?:\{[^}]*\})?|<[^>]*>)*?\bto\s+)@Check\[(flat\b[^\]]*)\](?!\{)/gi;

/**
 * EN, display paths only (QA n242 FL7, Cat's Eye Elixir): «reduce the flat check … to @Check[flat|dc:5]» reads «to DC 5», not
 * «to Flat DC 5». The check gets the label «DC 5». Not in `cleanAndParseDescription`: through `cleanCreatureText` its English output
 * is the key of the Italian creature texts, and some creatures have this same sentence.
 */
export function labelEnglishFlatChecks(html: string): string {
    return html.replace(ENGLISH_FLAT_CHECK_DC, (match: string, head: string, content: string) => {
        const words = checkDcWords(/(?:^|\|)dc:([^|]+)/.exec(content)?.[1] ?? '', 'en').trim();
        return words ? `${head}@Check[${content}]{${words}}` : match;
    });
}

export function cleanAndParseDescription(html: string, language: ParseLanguage = 'en', characterLevel?: number, featLevel?: number, options?: ParseOptions): string {
    if (!html) return '';

    // @Embed[...] markers become the (cleaned below with the rest) description of the referenced item
    // Remove HTML tags but preserve content
    // Block-level tags become a space; inline tags (em, strong, a, span...) just vanish, as in HTML, so "<em>Heal</em>, " never reads "Heal , ".
    const noted = stripFoundryUiNotes(html);
    let cleaned = resolveEmbeds(language === 'it' ? dropEffectOnlyParagraphs(noted) : noted, language)
        .replace(/(?:<\/?(?:p|li|ul|ol|h[1-6]|tr|td|th|table|thead|tbody|div|section|blockquote)\b[^>]*>|<br\s*\/?>|<hr\s*\/?>)+/gi, ' ')
        .replace(/<[^>]*>/g, '');

    // Parse PF2E annotations with level scaling
    cleaned = parsePF2EAnnotations(cleaned, language, characterLevel, featLevel, options);

    return breakDegreeOfSuccessLines(cleaned);
}

const DEGREE_LABEL_RE = /(Successo Critico|Fallimento Critico|Critical Success|Critical Failure|Successo|Fallimento|Success|Failure)(?=[:.]? [A-ZÀ-ÖØ-Þ0-9(@"'])/g;
const DEGREE_STOPWORDS = new Set([
    'a', 'an', 'the', 'of', 'on', 'in', 'with', 'or', 'and', 'is', 'as', 'at', 'to', 'for', 'by', 'if',
    'un', 'uno', 'una', 'di', 'del', 'dello', 'della', 'dal', 'con', 'o', 'e', 'in', 'su', 'per', 'da', 'il', 'lo', 'la', 'al', 'nel', 'se',
]);

/**
 * Puts each degree-of-success heading on its own line and adds a missing colon.
 * Only capitalised labels used as headings are split: lowercase prose such as "in caso di successo"
 * or "on a Success," (no capitalised text following) is left untouched.
 */
export function breakDegreeOfSuccessLines(text: string): string {
    return text.replace(DEGREE_LABEL_RE, (label: string, _g: string, offset: number) => {
        const before = text.slice(0, offset).replace(/\s+$/, '');
        if (before && !/[.!?:;)\]"'»]$/.test(before)) {
            const lastWord = (before.match(/([A-Za-zÀ-ÿ]+)$/) || [])[1];
            if (lastWord && DEGREE_STOPWORDS.has(lastWord.toLowerCase())) return label;
        }
        const punctuation = /^[:.]/.test(text.slice(offset + label.length)) ? '' : ':';
        return (before ? '\n' : '') + label + punctuation;
    }).replace(/ *\n */g, '\n');
}
