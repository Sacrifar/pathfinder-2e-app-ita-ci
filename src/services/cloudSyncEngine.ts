import { auth } from './firebase';
import { archiveAccepts } from '../utils/archiveSession';
import type { User } from 'firebase/auth';

export const CLOUD_SYNC_MIN_INTERVAL_MS = 30000;
const RETRY_DELAYS_MS = [2000, 8000, 30000];
const SAVE_DEBOUNCE_MS = 500;

/** How long a sync waits for ONE Firestore write before giving up on it (offline, a write neither resolves nor rejects until the network is back). */
export const CLOUD_WRITE_TIMEOUT_MS = 10000;

/** A write did not settle in time (offline?). The write itself stays queued in the SDK; local data (tombstones included) is untouched. */
export class CloudWriteTimeoutError extends Error {
    constructor() {
        super('Timed out waiting for a cloud write (offline?)');
        this.name = 'CloudWriteTimeoutError';
    }
}

/** Writes started and not settled yet, by document path + content: a retry while one is pending shares it instead of queueing another. */
const inflightWrites = new Map<string, Promise<void>>();

/**
 * Runs one Firestore write bounded by `CLOUD_WRITE_TIMEOUT_MS`: offline a `setDoc` never settles, and an unbounded `await` would keep the
 * sync "in flight" forever (later syncs skipped, the logout waiting for ever). On timeout it rejects with `CloudWriteTimeoutError` and the
 * write stays pending in the SDK. The same document with the same content is not written twice while the first write is still pending.
 */
export function boundedWrite(path: string, data: unknown, write: () => Promise<void>, ms = CLOUD_WRITE_TIMEOUT_MS): Promise<void> {
    const key = `${path}\u0000${JSON.stringify(data)}`;
    let pending = inflightWrites.get(key);
    if (!pending) {
        const started = write();
        pending = started;
        inflightWrites.set(key, started);
        const free = () => { if (inflightWrites.get(key) === started) inflightWrites.delete(key); };
        started.then(free, free);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new CloudWriteTimeoutError()), ms);
    });
    return Promise.race([pending, timeout]).finally(() => { if (timer) clearTimeout(timer); });
}

/** Forgets the pending writes (sign-out / test reset): a write started for a previous account must not be reused. */
export function resetBoundedWrites(): void {
    inflightWrites.clear();
}

/**
 * Scheduling shared by the local-first archives that mirror a Firestore collection (same behaviour as the GM item
 * library): throttled foreground syncs, debounced push after local edits, retry with backoff, a `flush` that drains
 * everything before sign-out (and rejects when the final upload fails, so the caller keeps local data), and an epoch
 * that cancels work belonging to a previous account.
 * `syncOnce` does one pull-merge-push round; it must stop (return null) as soon as `isStale()` is true.
 */
export function createCloudSync<R>(syncOnce: (isStale: () => boolean, user?: User | null) => Promise<R | null>) {
    let epoch = 0;
    const active = new Set<Promise<R | null>>();
    let inflight: Promise<R | null> | null = null;
    let rerunRequested = false;
    let lastStartedAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let flushing = false;

    function sync(user?: User | null): Promise<R | null> {
        const mine = epoch;
        const uid = (user || auth.currentUser)?.uid;
        const stale = () => mine !== epoch || (!!uid && !archiveAccepts(uid));
        if (stale()) return Promise.resolve(null);
        const pending = syncOnce(stale, user);
        active.add(pending);
        const settled = () => { active.delete(pending); };
        void pending.then(settled, settled);
        return pending;
    }

    function scheduleRun(attempt: number, delay: number): void {
        clearTimeout(timer);
        const mine = epoch;
        timer = setTimeout(() => {
            timer = undefined;
            if (mine === epoch) void run(attempt);
        }, delay);
    }

    function run(attempt: number, flush = false): Promise<R | null> {
        if (inflight) { rerunRequested = true; return inflight; }
        const mine = epoch;
        lastStartedAt = Date.now();
        const p: Promise<R | null> = sync()
            .catch(err => {
                if (mine !== epoch) return null;
                if (flush) throw err;
                console.error('Cloud sync failed:', err);
                if (!flushing && attempt < RETRY_DELAYS_MS.length) scheduleRun(attempt + 1, RETRY_DELAYS_MS[attempt]);
                return null;
            })
            .finally(() => {
                if (mine !== epoch) return;
                if (inflight === p) inflight = null;
                if (rerunRequested && !flushing) { rerunRequested = false; void run(0); }
            });
        inflight = p;
        return p;
    }

    return {
        sync,
        /** Opening the page / foreground / login / online: skipped inside the throttle window unless forced. */
        throttled(options: { force?: boolean } = {}): Promise<R | null> | null {
            if (!auth.currentUser) return null;
            if (flushing || inflight) { if (options.force) rerunRequested = true; return inflight; }
            if (!options.force && Date.now() - lastStartedAt < CLOUD_SYNC_MIN_INTERVAL_MS) return null;
            return run(0);
        },
        /** After a local mutation: push soon (debounced, with retry). */
        notifyChanged(): void {
            if (!auth.currentUser) return;
            if (flushing) { rerunRequested = true; return; }
            scheduleRun(0, SAVE_DEBOUNCE_MS);
        },
        async flush(): Promise<void> {
            const mine = epoch;
            flushing = true;
            clearTimeout(timer); timer = undefined;
            try {
                await Promise.allSettled([...active]);
                if (inflight) await inflight;
                let attempt = 0;
                do {
                    if (mine !== epoch || !auth.currentUser) return;
                    rerunRequested = false;
                    try {
                        await run(0, true);
                        attempt = 0;
                    } catch (err) {
                        // A write that timed out means offline: retrying now would only wait again, the caller must know right away
                        if (err instanceof CloudWriteTimeoutError || attempt++ >= RETRY_DELAYS_MS.length) throw err;
                        rerunRequested = true;
                    }
                } while (rerunRequested);
            } finally {
                if (mine === epoch) flushing = false;
            }
        },
        reset(): void {
            epoch++;
            resetBoundedWrites();
            active.clear();
            flushing = false;
            inflight = null; rerunRequested = false; lastStartedAt = 0; clearTimeout(timer); timer = undefined;
        },
    };
}
