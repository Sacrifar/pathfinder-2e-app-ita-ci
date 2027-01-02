// No game-data imports: descriptions are evaluated during pf2e-loader initialization.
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
export function getNestedValue(obj: unknown, path: string): unknown {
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
