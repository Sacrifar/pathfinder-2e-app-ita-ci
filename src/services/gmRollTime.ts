type Clears = { initiativeClearedAt: number; rollsClearedAt: number };
// Page-local, including the SDK's pending writes. The dice provider must not
// import Firebase or ask the server which encounter a delayed throw was for.
const seen = new Map<string, Clears>();
type LocalClear = { code: string; field: keyof Clears; value: number; done: Promise<void> };
const pending = new Set<LocalClear>();
// A 3D throw may land after the rejection. Keep the old number for that throw too.
const rejected = new Map<string, Map<number, number>>();
export function rememberClears(code: string, session: Partial<Clears> | null) {
    if (!session) {
        seen.delete(code);
        for (const clear of pending) if (clear.code === code) pending.delete(clear);
        rejected.delete(code + 'initiativeClearedAt');
        rejected.delete(code + 'rollsClearedAt');
        return;
    }
    seen.set(code, { initiativeClearedAt: session.initiativeClearedAt ?? 0, rollsClearedAt: session.rollsClearedAt ?? 0 });
}
export function rollClears(code: string) {
    let result: Partial<Clears> | undefined = seen.get(code);
    for (const clear of pending) {
        if (clear.code === code) result = { ...result, [clear.field]: clear.value };
    }
    return result;
}

/** Overlay clicks on snapshots until each serialized write settles. */
export function trackClear(code: string, field: keyof Clears, value: number, done: Promise<void>) {
    const clear = { code, field, value, done };
    const previous = rollClears(code)?.[field] ?? 0;
    pending.add(clear);
    const key = code + field;
    return done.then(() => {
        if (!pending.delete(clear)) return;
        // The commit can be confirmed before the listener receives the new snapshot.
        const current = seen.get(code);
        if (current && current[field] === (rejected.get(key)?.get(previous) ?? previous)) seen.set(code, { ...current, [field]: value });
        rejected.delete(key);
    }, error => {
        if (!pending.delete(clear)) throw error;
        const failed = rejected.get(key) ?? new Map<number, number>();
        const restore = failed.get(previous) ?? previous;
        const current = seen.get(code);
        if (current?.[field] === value) seen.set(code, { ...current, [field]: restore });
        failed.set(value, restore);
        rejected.set(key, failed);
        throw error;
    });
}

export function pendingRollClears(code: string, roll: Partial<Clears>) {
    return [...pending].filter(c => c.code === code && roll[c.field] === c.value);
}

export function afterRejectedClear<T extends Partial<Clears>>(code: string, roll: T): T {
    for (const field of ['initiativeClearedAt', 'rollsClearedAt'] as const) {
        const value = roll[field];
        const previous = value !== undefined ? rejected.get(code + field)?.get(value) : undefined;
        if (previous !== undefined) roll = { ...roll, [field]: previous };
    }
    return roll;
}

export interface RollClock extends Partial<Clears> {
    timestamp: number;
    createdAt?: { toMillis(): number } | null;
    /** This device still had the roll in its outbox when it cleared this table/log. */
    clearedBySender?: Partial<Clears>;
}

/** A matching number proves the throw is current. A missing or stale number
 * (including a delayed snapshot on another device) leaves the dates to decide.
 * null = local serverTimestamp still pending, undefined = no matching server clock. */
export function rollTimeAfterClear(roll: RollClock, local?: number, server?: number | null, field: keyof Clears = 'initiativeClearedAt'): number | undefined {
    if (local !== undefined && roll.clearedBySender?.[field] === local) return undefined;
    const sent = roll.timestamp ?? 0;
    const received = roll.createdAt?.toMillis?.();
    if (roll[field] === (local ?? 0)) return received ?? sent;
    if (server === null) {
        return roll.createdAt === null && sent > (local ?? 0) ? sent : undefined;
    }
    const time = received === undefined ? sent : received - sent > 120_000 ? sent : received;
    // Without a server cutoff keep the old protection against a fast device.
    const comparable = server === undefined && local !== undefined ? Math.min(time, sent) : time;
    const cutoff = server ?? local;
    return cutoff !== undefined && comparable <= cutoff ? undefined : comparable;
}
