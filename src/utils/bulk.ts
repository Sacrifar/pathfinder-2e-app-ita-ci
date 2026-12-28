/**
 * Bulk helpers. Bulk is stored as a number where 0.1 means "Light" (L): 10 Light = 1 Bulk.
 * All arithmetic is done in integer tenths to avoid float noise (e.g. 2.3000000000000003).
 */

/** Convert a bulk number to integer tenths (Light units). */
export function bulkToLight(bulk: number | null | undefined): number {
    if (!bulk || bulk <= 0) return 0;
    return Math.round(bulk * 10);
}

/** Sum bulk values exactly (returns bulk as a clean number, in tenths precision). */
export function sumBulk(values: Array<number | null | undefined>): number {
    return values.reduce<number>((acc, v) => acc + bulkToLight(v), 0) / 10;
}

/** Whole bulk value used for carrying limits: 10 Light = 1 Bulk, leftover Light is ignored. */
export function totalBulkValue(bulk: number): number {
    return Math.floor(bulkToLight(bulk) / 10);
}

/**
 * Format a bulk amount per the rules: "-" for none, "L" for light,
 * "N" for whole bulk, and "N; M L" when there are leftover Light units.
 */
export function formatBulk(bulk: number | null | undefined, noneLabel: string = '-'): string {
    const light = bulkToLight(bulk);
    if (light === 0) return noneLabel;
    const whole = Math.floor(light / 10);
    const rest = light % 10;
    if (whole === 0) return rest === 1 ? 'L' : `${rest} L`;
    return rest === 0 ? `${whole}` : `${whole}; ${rest} L`;
}
