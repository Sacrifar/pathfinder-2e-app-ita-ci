/** Value for a newly added condition: valued conditions use the chosen value (min 1, max 9), others none. */
export function resolveConditionValue(isValued: boolean, chosen?: number | null, fallback?: number | null): number | undefined {
    if (!isValued) return undefined;
    const raw = chosen ?? fallback ?? 1;
    if (!Number.isFinite(raw)) return 1;
    return Math.min(9, Math.max(1, Math.floor(raw)));
}
