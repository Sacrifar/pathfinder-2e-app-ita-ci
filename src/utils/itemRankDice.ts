/**
 * Dice counts written with the rank of the spell (`@item.rank` / `@item.level`). A module without dependencies: the rich description
 * (richDescription.ts) and the spell damage (spellDescriptionDamage.ts) both use it.
 */

/**
 * Sostituisce @item.rank/@item.level col rango e calcola i conteggi di dadi "(max(3,floor(6/2)))d12" → "3d12" (solo max/min/floor/ceil e aritmetica).
 * Il nome della funzione davanti alla parentesi fa parte del conteggio: "floor(@item.rank/2)d6" al rango 9 → "4d6", non "floor4.5d6" (revisione #485, M1).
 */
export function resolveItemRankInDice(description: string, rank: number): string {
    const withRank = description.replace(/@item\.(?:rank|level)\b/g, String(rank));
    return withRank.replace(/(\b(?:max|min|floor|ceil))?\(((?:[^()]|\([^()]*(?:\([^()]*\)[^()]*)*\))*)\)(?=d\d)/g, (m, fn: string | undefined, inner: string) =>
        evaluateArithmetic(fn ? `${fn}(${inner})` : inner) ?? m);
}

/** Il valore (mai negativo) di un'espressione di soli numeri e max/min/floor/ceil ("3*5" → "15"); `undefined` se c'è altro (dadi, riferimenti). */
export function evaluateArithmetic(expr: string): string | undefined {
    if (!/^[\d\s+\-*/(),a-z]+$/i.test(expr) || /[a-z]/i.test(expr.replace(/\b(?:max|min|floor|ceil)\b/g, ''))) return undefined;
    try {
        const value = Function('max', 'min', 'floor', 'ceil', `"use strict"; return (${expr});`)(Math.max, Math.min, Math.floor, Math.ceil);
        return typeof value === 'number' && Number.isFinite(value) ? String(Math.max(0, value)) : undefined;
    } catch { return undefined; }
}
