/**
 * Pubblicazione dei tiri alla sessione GM: alla sessione (lista iniziativa, registro tiri) arriva solo il risultato
 * FINALE. `rollDice` genera subito un totale casuale provvisorio per poter mostrare il tiro, ma quando i dadi 3D
 * atterrano il risultato fisico lo sostituisce: il provvisorio non deve mai uscire dal dispositivo.
 */
import type { DiceRoll } from '../types/dice';
import { diceThrowFormula } from './rollFrom3DResults';

/** True when the formula has dice the 3D box will throw (a flat modifier alone never fires onRollComplete). */
export function hasPhysicalDice(formula: string): boolean {
    return /\d+d\d+/i.test(formula);
}

/** The roll will be replaced by the result of the 3D dice: its stored total is provisional until then.
 *  Manual rolls (physical d20 typed in, prepared totals) already carry their final value and throw no dice. */
export function awaitsPhysicalDice(roll: Pick<DiceRoll, 'formula' | 'spellDamage' | 'manual'>): boolean {
    return !roll.manual && hasPhysicalDice(diceThrowFormula(roll));
}

/** The panel hides the total only while the last roll still waits for its dice: a roll already final (`landed`, or a manual roll
 *  that throws nothing) is shown even if `waitingForDice` (the panel state) was left on by an earlier roll. */
export function isTotalHidden(waitingForDice: boolean, lastRoll: Pick<DiceRoll, 'landed' | 'formula' | 'spellDamage' | 'manual'> | undefined): boolean {
    return waitingForDice && !!lastRoll && !lastRoll.landed && awaitsPhysicalDice(lastRoll);
}

/** Once the dice have actually been thrown (armPending), if their result never comes back the pre-rolled value is published after this delay.
 *  It never runs while the library is still loading or the dice have not been thrown: that wait has no timeout. */
export const PENDING_ROLL_FALLBACK_MS = 45_000;

type Timers = {
    set: (callback: () => void, ms: number) => unknown;
    clear: (handle: unknown) => void;
};

/** A roll waiting for its 3D dice that was saved before a page reload is sent only if it is younger than this: an older one is a stale roll nobody is waiting for. */
export const PENDING_ROLL_MAX_AGE_MS = 5 * 60_000;

/** Where the rolls still waiting for their dice are kept so they survive a reload: the shape of a `sessionStorageSlot` (it never throws). */
export interface PendingRollStore {
    read(): string | null;
    write(value: string): unknown;
    remove(): void;
}

/** The session and the player a pending roll was made for (the active session when it entered the wait): a saved roll is sent only to the same session, by the same player. */
export interface PendingRollOwner { code: string; uid: string }
export interface PersistedPendingRoll { roll: DiceRoll; at: number; owner?: PendingRollOwner | null }

const isOwner = (value: unknown): value is PendingRollOwner =>
    !!value && typeof (value as PendingRollOwner).code === 'string' && !!(value as PendingRollOwner).code && typeof (value as PendingRollOwner).uid === 'string' && !!(value as PendingRollOwner).uid;
const sameOwner = (a: PendingRollOwner | null | undefined, b: PendingRollOwner | null | undefined) => !!a && !!b && a.code === b.code && a.uid === b.uid;

/** The saved rolls that are still worth sending: well-formed, with an id, still waiting for dice, younger than `maxAgeMs`, one per id. Never throws. */
export function restorePendingRolls(raw: string | null, now: number, maxAgeMs = PENDING_ROLL_MAX_AGE_MS): PersistedPendingRoll[] {
    if (!raw) return [];
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const kept: PersistedPendingRoll[] = [];
    for (const item of parsed) {
        const entry = item as Partial<PersistedPendingRoll> | null;
        const roll = entry?.roll;
        if (!roll || typeof roll.id !== 'string' || !roll.id || typeof roll.formula !== 'string' || typeof entry?.at !== 'number') continue;
        if (seen.has(roll.id) || !awaitsPhysicalDice(roll) || now - entry.at > maxAgeMs || entry.at - now > maxAgeMs) continue;
        seen.add(roll.id);
        kept.push({ roll, at: entry.at, owner: isOwner(entry.owner) ? { code: entry.owner.code, uid: entry.owner.uid } : null });
    }
    return kept;
}

/**
 * Holds back rolls that wait for the 3D dice and publishes each roll exactly once, in its final form.
 * - `add`: final rolls are published at once; provisional ones wait (no timeout) until their dice are thrown (`armPending`).
 * - `complete`: the physical result landed, publish it and drop the wait.
 * - `settleOthers` / `settleAll`: the 3D result of those rolls will not come (a newer roll replaced them, the library
 *   failed): their pre-rolled value IS the roll, publish it.
 */
export function createPendingRollTracker(
    publish: (roll: DiceRoll) => void,
    timers: Timers = { set: (cb, ms) => setTimeout(cb, ms), clear: handle => clearTimeout(handle as ReturnType<typeof setTimeout>) },
    fallbackMs = PENDING_ROLL_FALLBACK_MS,
    options: { store?: PendingRollStore; now?: () => number; maxAgeMs?: number; owner?: () => PendingRollOwner | null } = {},
) {
    const { store, now = () => Date.now(), maxAgeMs = PENDING_ROLL_MAX_AGE_MS, owner: currentOwner } = options;
    // `restored`: read back from the store after a page reload (its dice are gone: it waits only for the session to be connected, see `settleRestored`)
    // `owner`: the active session and player when the roll entered the wait (with `options.owner`); a restored roll is sent only if they are still the active ones
    const pending = new Map<string, { roll: DiceRoll; timer?: unknown; at: number; restored?: boolean; owner?: PendingRollOwner | null }>();

    /** Keeps the store equal to the pending map (a reload then finds the rolls still waiting); an empty map removes the key. */
    function persist() {
        if (!store) return;
        try {
            if (pending.size === 0) store.remove();
            else store.write(JSON.stringify([...pending.values()].map(({ roll, at, owner }) => ({ roll, at, owner: owner ?? null }))));
        } catch { /* the slot never throws; a failure here only loses the survival of a reload */ }
    }
    function release(id: string) {
        const entry = pending.get(id);
        if (!entry) return null;
        if (entry.timer !== undefined) timers.clear(entry.timer);
        pending.delete(id);
        persist();
        return entry;
    }
    function settle(id: string) {
        const entry = release(id);
        if (!entry) return;
        if (entry.restored) {
            // A restored roll that grew too old while waiting for the session is dropped, not sent
            if (now() - entry.at > maxAgeMs) return;
            // ...and so is one made for another session or another player (the player came back into session B, or signed in with another account)
            if (currentOwner && !sameOwner(entry.owner, currentOwner())) return;
        }
        publish(entry.roll);
    }
    return {
        add(roll: DiceRoll) {
            if (!roll.id || !awaitsPhysicalDice(roll)) { publish(roll); return; }
            // A newer roll replaces the 3D dice of the older ones: their result cannot arrive any more.
            for (const id of [...pending.keys()]) if (id !== roll.id) settle(id);
            release(roll.id);
            pending.set(roll.id, { roll, at: now(), owner: currentOwner?.() ?? null });
            persist();
        },
        /** After a page reload: takes back the rolls saved while they waited for their dice (younger than `maxAgeMs`, one per id). Returns how many. */
        restore() {
            if (!store) return 0;
            let count = 0;
            for (const { roll, at, owner } of restorePendingRolls(store.read(), now(), maxAgeMs)) {
                if (pending.has(roll.id!)) continue;
                pending.set(roll.id!, { roll, at, owner, restored: true });
                count++;
            }
            persist();
            return count;
        },
        /** The session is connected again: publish the restored rolls (their pre-rolled value IS the roll, the dice are gone), each exactly once, and forget them. */
        settleRestored() {
            for (const [id, entry] of [...pending]) if (entry.restored) settle(id);
        },
        hasRestored() { return [...pending.values()].some(entry => entry.restored); },
        /** The 3D dice of the pending rolls have been thrown: from now on a missing result is a failure, not a wait. */
        armPending() {
            for (const [id, entry] of pending) {
                if (entry.timer === undefined) entry.timer = timers.set(() => settle(id), fallbackMs);
            }
        },
        complete(roll: DiceRoll) {
            if (roll.id) release(roll.id);
            publish(roll);
        },
        settleAll() { for (const id of [...pending.keys()]) settle(id); },
        /** The panel closed before the dice were thrown: rolls never armed will not get a physical result, so their pre-rolled value
         *  IS the roll. Armed ones (dice thrown) keep their timeout fallback. */
        settleUnarmed() {
            for (const [id, entry] of [...pending]) if (entry.timer === undefined) settle(id);
        },
        isPending(id: string) { return pending.has(id); },
        get size() { return pending.size; },
    };
}
