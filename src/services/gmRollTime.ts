/** null = local serverTimestamp still pending, undefined = old or GM-less table. */
export interface RollClock {
    timestamp: number;
    createdAt?: { toMillis(): number } | null;
}

/** Comparable time, or undefined if the roll belongs to the previous log/encounter.
 * A queued roll delivered over two minutes late keeps its original time. */
export function rollTimeAfterClear(roll: RollClock, local?: number, server?: number | null): number | undefined {
    const sent = roll.timestamp ?? 0;
    const received = roll.createdAt?.toMillis?.();
    if (server === null) {
        return roll.createdAt === null && sent > (local ?? 0) ? sent : undefined;
    }
    const time = received === undefined ? sent : received - sent > 120_000 ? sent : received;
    // Without a server cutoff keep the old protection against a fast device.
    const comparable = server === undefined && local !== undefined ? Math.min(time, sent) : time;
    const cutoff = server ?? local;
    return cutoff !== undefined && comparable <= cutoff ? undefined : comparable;
}
