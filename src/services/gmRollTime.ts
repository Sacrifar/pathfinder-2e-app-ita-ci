type Clears = { initiativeClearedAt: number; rollsClearedAt: number };
const neverCleared: Clears = { initiativeClearedAt: 0, rollsClearedAt: 0 };
// Page-local, including the SDK's pending writes. The dice provider must not
// import Firebase or ask the server which encounter a delayed throw was for.
const seen = new Map<string, Clears>();
export function rememberClears(code: string, session: Partial<Clears> | null) {
    if (!session) { seen.delete(code); return; }
    seen.set(code, { initiativeClearedAt: session.initiativeClearedAt ?? 0, rollsClearedAt: session.rollsClearedAt ?? 0 });
}
export function rollClears(code: string) {
    return seen.get(code) ?? neverCleared;
}

export interface RollClock extends Partial<Clears> {
    timestamp: number;
    createdAt?: { toMillis(): number } | null;
}

/** Comparable time within one encounter/log. Only old rolls need a date cutoff.
 * null = local serverTimestamp still pending, undefined = no matching server clock. */
export function rollTimeAfterClear(roll: RollClock, local?: number, server?: number | null, field: keyof Clears = 'initiativeClearedAt'): number | undefined {
    const sent = roll.timestamp ?? 0;
    const received = roll.createdAt?.toMillis?.();
    if (roll[field] !== undefined) return roll[field] === (local ?? 0) ? received ?? sent : undefined;
    if (server === null) {
        return roll.createdAt === null && sent > (local ?? 0) ? sent : undefined;
    }
    const time = received === undefined ? sent : received - sent > 120_000 ? sent : received;
    // Without a server cutoff keep the old protection against a fast device.
    const comparable = server === undefined && local !== undefined ? Math.min(time, sent) : time;
    const cutoff = server ?? local;
    return cutoff !== undefined && comparable <= cutoff ? undefined : comparable;
}
