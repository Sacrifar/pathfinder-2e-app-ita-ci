import { FieldPath, arrayRemove, arrayUnion, collection,deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocs, getDocsFromServer, onSnapshot, query, orderBy, runTransaction, serverTimestamp, setDoc, updateDoc, waitForPendingWrites, writeBatch, type DocumentSnapshot, type Transaction } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebase';
import type { DiceRoll } from '../types/dice';
import type { GMMonster } from '../data/gmMonsters';
import { addMonsterBatch, batchCopyCount, SESSION_MISSING, type MonsterBatchItem } from './gmSessionBatch';
import { deleteSessionData, type SessionDeletionStore } from './gmSessionDelete';
import { expandGroupInitiativeRoll, syncGroupInitiative } from './gmGroupInitiative';
import { afterRejectedClear, pendingRollClears, rememberClears, rollClears, rollTimeAfterClear, trackClear } from './gmRollTime';
import { prepareMonsterRoll, syncMonsterInitiative, type MonsterInitiativeCheck, type MonsterRollMetadata } from './gmSessionMonsterRolls';
import type { SessionCharacterStats } from './gmSessionCharacter';
import type { EquippedItem } from '../types/character';
import { COIN_GIFT_ID_PREFIX, COIN_GIFT_MAX_CP, type SessionEffectPayload, type SessionGift } from '../utils/sessionGift';
import { isInactiveGrantedItem } from '../utils/grantedItemsActive';
import { appendCombatant, cooldownTickTarget, deduplicateRolls, keepTableNames, npcField, renameCombatant, resolveRollVisibility, sessionAfterMemberRemoval, sessionRollForSender, sessionRollPayload, setCombatantConditions, setCombatantNpc, showMonsterRoll } from './gmSessionLogic';
import { mergeMonsterSkills, mergeMonsterStats, mergeRollSecrets, splitMonsterSkills, splitMonsterStats, splitRollSecret, type RollSecret } from './gmRollSecrets';
import { applyStatsOp, publishedHealthBand, reconcileStats, withHealthBands, type CombatantStats, type StatsOp } from './gmCombatantStats';
import { applyConditionOp, applyPlayerConditionOp, samePlayerConditions, sanitizePlayerConditions, type ConditionOp, type PlayerConditions } from './gmCombatantConditions';
import { latestInitiatives, turnAfterRemoval, type InitiativeEntry, type PendingTurn, type RolledInitiatives, type SessionRoll } from './gmSessionLogic';
import { getFailedCustomKeys, safeSetItem } from '../utils/safeStorage';
import { getSessionTurn } from '../utils/sessionTurnStore';
import { ACTIVE_SESSION_KEY, activeSessionSlot, joinWithSessionMember, lastSessionCodeSlot, refreshSessionSlotsFromStorage, sessionMemberSlot, sessionStorageSlot } from '../utils/sessionMemberStorage';
import { SESSION_ROLL_NOT_SENT } from './sessionRollNotSent';
import { dismissGmless, pendingGmless, rememberGmless } from './pendingGmless';
import { memberNames } from '../utils/sessionPlayerNames';
import { sessionScopedKeys } from '../utils/sessionLocalKeys';
export type { SessionRoll, InitiativeEntry } from './gmSessionLogic';
type ClearDelay = { forClear: number; ms: number; previousCutoff?: number };
/** A gmless session has no GM account (gmUid is ''): every member manages the initiative table. See firestore.rules. */
export interface Session { gmUid: string; gmless?: boolean;
    pendingTurn?: PendingTurn;
    /** Local view only, never sent to the session. */
    monsterEditPending?: boolean;
    monsterEditSlow?: boolean;
    monsterEditFailed?: boolean;
    initiativeClearedAtServer?: number | null;
    initiativeClearedAtServerFor?: number;
    initiativeClearDelay?: ClearDelay;
    rollsClearedAtServer?: number | null;
    rollsClearedAtServerFor?: number;
    rollsClearDelay?: ClearDelay;
    rolledPlayerInitiatives?: RolledInitiatives;
    /** The GM closed the table (UX-01): players see it as closed; roster and initiative stay. Reopened when the GM joins again with the code. */
    closed?: boolean; showRolls: boolean; hiddenPlayers: string[]; currentTurn: string; round?: number; monsters: InitiativeEntry[]; showMonsterHealth?: boolean; secretRollIds?: string[]; manualPlayerInitiatives?: Record<string, number>; rollsClearedAt?: number; initiativeClearedAt?: number;
    /** F6 L17-10: informative conditions on the player rows (member uid -> list). Public, written only by the GM; absent in gmless sessions. Read it with `readPlayerConditions`. */
    playerConditions?: PlayerConditions;
    /** Servant rows the GM hid because the creature is already among the monsters (`minionKey`). Only the GM views read it; absent in gmless sessions (the rules refuse the field). */
    hiddenMinions?: string[];
    /** «Delete session» started (with `closed`): the rules refuse to update the table or to write anything new under it, so it never comes back. */
    deleting?: boolean;
    /** Players the GM removed: their member document is gone, «Delete session» finds their pending gifts from here. */
    removedUids?: string[] }
// The same field is writable at tables with and without a GM. Any explicit turn or reset replaces the pending step.
type StoredSession = Omit<Session, 'currentTurn' | 'pendingTurn' | 'monsterEditPending' | 'monsterEditSlow' | 'monsterEditFailed'> & { currentTurn: string | PendingTurn };
// Session listeners expose numbers as before. Legacy documents already contain milliseconds.
function clearTime(value: number | { toMillis(): number } | null | undefined) {
    return typeof value === 'number' ? value : value?.toMillis?.();
}

// Older clients replace only the number, leaving the previous server timestamp behind.
function serverTime(stamp: number | null | undefined, forClear?: number, delay?: ClearDelay) {
    if (forClear === undefined) return undefined;
    const time = stamp === null ? null : clearTime(stamp);
    // A client that knows about timestamps but not delays can leave an older delay behind.
    if (time == null || delay?.forClear !== forClear || !Number.isFinite(delay.ms)) return time;
    const cutoff = time - Math.max(0, delay.ms);
    const previous = delay.previousCutoff;
    return previous !== undefined && Number.isFinite(previous) ? Math.max(cutoff, previous) : cutoff;
}

function readSession(data: Session): Session {
    const initiativeClearedAt = clearTime(data.initiativeClearedAt);
    const rollsClearedAt = clearTime(data.rollsClearedAt);
    const initiativeClearedAtServer = data.initiativeClearedAtServerFor === initiativeClearedAt
        ? serverTime(data.initiativeClearedAtServer, initiativeClearedAt, data.initiativeClearDelay) : undefined;
    const rollsClearedAtServer = data.rollsClearedAtServerFor === rollsClearedAt
        ? serverTime(data.rollsClearedAtServer, rollsClearedAt, data.rollsClearDelay) : undefined;
    // Legacy rolls can lack createdAt. Even those were necessarily present by
    // the server time of the cleanup that saved their totals.
    const saved = data.rolledPlayerInitiatives;
    const savedBy = rollsClearedAtServer ?? rollsClearedAt;
    const rolledPlayerInitiatives = saved && savedBy
        ? Object.fromEntries(Object.entries(saved).map(([uid, value]) =>
            [uid, value.initiativeClearedAt !== undefined ? value : { ...value, timestamp: Math.min(value.timestamp, savedBy) }]))
        : saved;
    return { ...data, initiativeClearedAt, rollsClearedAt, initiativeClearedAtServer, rollsClearedAtServer, rolledPlayerInitiatives };
}
export interface Member extends SessionCharacterStats { uid: string; rollerName: string; characterId: string; connected: boolean; lastSeen?: number; left?: boolean; previousNames?: string[] }
export interface ActiveSession { code: string; uid: string; gm: boolean }

/** Firestore rejects undefined and direct arrays of arrays. Keep SDK values (timestamps, transforms) intact. */
function sessionFields<T>(value: T): T {
    if (Array.isArray(value)) {
        return value.map(entry => {
            if (Array.isArray(entry)) throw new Error('nested-array');
            if (entry === undefined) throw new Error('undefined-array-entry');
            return sessionFields(entry);
        }) as T;
    }
    if (value && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
        return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, sessionFields(v)])) as T;
    }
    return value;
}
// B606: the active session, the last code and the local member survive a full or blocked localStorage in memory (see sessionStorageSlot):
// writing them never throws, and the GM session keeps working until the page is closed. ONE slot per key (sessionMemberStorage): every reader
// goes through it, never through localStorage directly. Slots are created on first use (not at load): the session modules import each other.
const activeStorage = activeSessionSlot;
const lastCodeStorage = lastSessionCodeSlot;
function readSessionMember(): Member | null {
    try { const raw = sessionMemberSlot().read(); return raw ? JSON.parse(raw) as Member : null; } catch { return null; }
}
export function activeSession(): ActiveSession | null {
    try { const s = JSON.parse(activeStorage().read() || 'null') as ActiveSession | null; return s?.uid === auth.currentUser?.uid ? s : null; } catch { return null; }
}
/** Sessions this device already said goodbye to: several listeners see the same deletion, one notice. */
const announced = new Set<string>();
// The active slot can disappear before the server identifies the reason. Keep the audience in memory only.
let lastActive: ActiveSession | null = null;
const SESSION_END_KEY = 'pf2e-session-end';
let endSignal: ReturnType<typeof sessionStorageSlot> | undefined;
type EndReason = 'removed' | 'deleted' | 'left';
function relayEnd(code: string, uid: string, reason: EndReason) {
    // Other tabs read StorageEvent.newValue, never a saved notice on startup.
    endSignal ??= sessionStorageSlot(SESSION_END_KEY);
    endSignal.write(JSON.stringify({ code, uid, reason }));
    endSignal.remove();
}
function announceEnd(code: string, reason: EndReason, relay = true) {
    const uid = lastActive?.uid;
    if (!uid || uid !== auth.currentUser?.uid || lastActive?.code !== code || announced.has(code) || activeSession()) return;
    announced.add(code);
    if (relay) relayEnd(code, uid, reason);
    window.dispatchEvent(new Event(`pf2e-session-${reason}`));
}
// Even entering another table and leaving it again invalidates a request still awaiting the server.
let entryVersion = 0;
let entryUid: string | undefined;
/** Editing the choice after a timeout also withdraws consent to its late activation. */
export function cancelPendingEntry() {
    entryVersion++;
    entryUid = undefined;
}
function beginEntry(uid: string) {
    entryUid = uid;
    const version = ++entryVersion;
    const previous = activeStorage().read();
    return () => version === entryVersion && auth.currentUser?.uid === uid && previous === activeStorage().read();
}
export function activateSession(s: ActiveSession | null) {
    entryVersion++;
    if (s) {
        announced.delete(s.code);
        activeStorage().write(JSON.stringify(s));
        if (!s.gm) dismissGmless(s.uid, s.code);
    } else activeStorage().remove();
    window.dispatchEvent(new Event('pf2e-session'));
}
// On a cold load auth resolves after the first read of activeSession() (it compares the stored uid with auth.currentUser):
// announce every auth change so open consumers (sheet dot, initiative panels, session link) realign.
// The callback fires asynchronously, at whatever moment auth resolves: re-check `window` then (a test stubs a partial window for one case, and with
// isolate:false the late callback of the first import lands in a later file: "window.dispatchEvent is not a function" as an unhandled rejection)
if (typeof window !== 'undefined') onAuthStateChanged(auth, user => {
    if (entryUid && user?.uid !== entryUid) cancelPendingEntry();
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event('pf2e-session'));
});
export const sessionRef = (code: string) => doc(db, 'gmSessions', code);
async function createTable(uid: string, gmless: boolean): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
        const code = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
        const made = await runTransaction(db, async tx => {
            const ref = sessionRef(code); if ((await tx.get(ref)).exists()) return false;
            tx.set(ref, { gmUid: gmless ? '' : uid, gmless, showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], secretRollIds: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() }); return true;
        });
        if (made) {
            rememberClears(code, null);
            if (gmless) rememberGmless(uid, code);
            return code;
        }
    }
    throw new Error('collision');
}
// A retry waits for the original transaction, including a late confirmation after the UI timeout.
const creations = new Map<string, Promise<string>>();
export async function createSession(options: { gmless?: boolean } = {}): Promise<string> {
    const uid = auth.currentUser?.uid; if (!uid) throw new Error('auth');
    const gmless = options.gmless === true;
    const current = beginEntry(uid);
    const saved = gmless && pendingGmless(uid);
    if (saved) {
        const gone = await discardMissingGmless(uid, saved);
        if (!current() || pendingGmless(uid) !== (gone ? '' : saved)) throw new Error('superseded');
        if (!gone) return saved;
    }
    const key = `${uid}/${gmless}`;
    let work = creations.get(key);
    if (!work) {
        work = createTable(uid, gmless);
        creations.set(key, work);
        work.then(() => { if (gmless) creations.delete(key); }, () => creations.delete(key));
    }
    const code = await confirmedWithin(work);
    if (!current()) throw new Error('superseded');
    creations.delete(key);
    // Without a GM, joinSession must register the member before any listener or publisher starts.
    if (!gmless) {
        lastCodeStorage(uid).write(code);
        activateSession({ code, uid, gm: true });
    }
    return code;
}
export async function joinSessionAsGM(code: string) {
    code = code.trim().toUpperCase();
    const uid = auth.currentUser?.uid; if (!uid) throw new Error('auth');
    const current = beginEntry(uid);
    const snap = await confirmedWithin(getDoc(sessionRef(code)));
    if (!current()) return;
    if (!snap.exists()) throw new Error('missing');
    if (snap.data().gmUid !== uid) throw new Error('not-gm');
    rememberClears(code, readSession(snap.data() as Session));
    lastCodeStorage(uid).write(code);
    activateSession({ code, uid, gm: true });
    // The GM coming back reopens a table closed with «Chiudi sessione». A table being deleted is not reopened: the panel offers to finish.
    if (snap.data().closed === true && snap.data().deleting !== true) await confirmedWithin(updateDoc(sessionRef(code), { closed: false, updatedAt: serverTimestamp() }));
}
/** GM only: reopen a closed table (e.g. from a second GM device that stayed on it when another device closed it). */
export function reopenSession(code: string) {
    return updateDoc(sessionRef(code), { closed: false, updatedAt: serverTimestamp() });
}
/** GM only (firestore.rules: gm update). Marks the table closed for the players and leaves it on this device. Members and initiative are NOT touched. */
export async function closeSession() {
    const s = activeSession(); if (!s?.gm) return;
    await updateDoc(sessionRef(s.code), { closed: true, updatedAt: serverTimestamp() });
    activateSession(null);
}
/** Sessions this device is deleting right now: its own listeners losing access (or the document) is expected, not an error. */
const deletingHere = new Set<string>();
/** Deletions already reported (the answer of a last batch may arrive after we stopped waiting for it). */
const finished = new Set<string>();
/** Deletion whose outcome the server has not told yet. */
export const DELETION_UNCONFIRMED = 'unconfirmed';
const SESSION_TIMEOUT_MS = 20000;
const SERVER_STATE_TIMEOUT_MS = 8000;
/** Rejects with `timeout` when the server has not answered in time: that is «not known», never «it did not happen». */
function confirmedWithin<T>(work: Promise<T>, ms = SESSION_TIMEOUT_MS): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout')), ms);
        work.then(value => { clearTimeout(timer); resolve(value); }, e => { clearTimeout(timer); reject(e); });
    });
}
/** What the SERVER says about the session document: a cache miss or a dropped connection proves nothing. */
async function serverState(code: string): Promise<'gone' | 'deleting' | 'here' | 'unknown'> {
    try {
        const snap = await confirmedWithin(getDocFromServer(sessionRef(code)), SERVER_STATE_TIMEOUT_MS);
        return !snap.exists() ? 'gone' : snap.data().deleting === true ? 'deleting' : 'here';
    } catch { return 'unknown'; }
}
/** A missing network response must not cost the player a table already created. */
export async function discardMissingGmless(uid: string, code: string) {
    if (await serverState(code) !== 'gone') return false;
    dismissGmless(uid, code);
    return true;
}
/**
 * Reads go to the server on purpose: a list from the cache would leave documents behind. Writes are TRANSACTIONS: a transaction needs the
 * connection and never enters the SDK's persistent write queue, so nothing is deleted later, on its own, after we reported a failure.
 */
function sessionDeletionStore(code: string): SessionDeletionStore {
    const path = (sub: string) => `gmSessions/${code}/${sub}`;
    const inTransaction = (work: (tx: Transaction, data: Record<string, unknown>) => void) => runTransaction(db, async tx => {
        const snap = await tx.get(sessionRef(code));
        if (!snap.exists()) throw new Error(SESSION_MISSING);
        work(tx, snap.data());
    });
    return {
        read: async () => { const snap = await confirmedWithin(getDocFromServer(sessionRef(code))); return snap.exists() ? snap.data() : null; },
        mark: () => confirmedWithin(inTransaction((tx, data) => {
            if (data.deleting !== true) tx.update(sessionRef(code), { closed: true, deleting: true, updatedAt: serverTimestamp() });
        })),
        list: async sub => (await confirmedWithin(getDocsFromServer(collection(db, path(sub))))).docs.map(d => ({ id: d.id, data: d.data() })),
        remove: paths => {
            const commit = inTransaction(tx => paths.forEach(sub => tx.delete(sub ? doc(db, path(sub)) : sessionRef(code))));
            // The last batch may be confirmed after we stopped waiting: the outcome still reaches the device
            if (paths.includes('')) commit.then(() => finishDeletion(code), () => undefined);
            return confirmedWithin(commit);
        },
    };
}
/** Everything this device keeps about a session that no longer exists: waiting rolls, GM notes of the table, last code, active session. */
function forgetSession(code: string) {
    knownClosed.delete(code);
    rememberClears(code, null);
    localStats.delete(code);
    healthVisibility.delete(code);
    try { sessionScopedKeys(code).forEach(key => localStorage.removeItem(key)); } catch { /* storage blocked: nothing was kept */ }
    if (lastCodeStorage().read() === code) lastCodeStorage().remove();
    const waiting = queue(), rest = waiting.filter(q => q.code !== code);
    if (rest.length !== waiting.length) saveQueue(rest);
    if (activeSession()?.code === code) activateSession(null);
}
/** The session this device deleted is gone, says the server: forget it and tell the screens, once. */
function finishDeletion(code: string) {
    if (finished.has(code)) return;
    finished.add(code);
    announced.add(code);
    const active = activeSession();
    forgetSession(code);
    if (active?.code === code) relayEnd(code, active.uid, 'deleted');
    window.dispatchEvent(new CustomEvent('pf2e-session-delete-done', { detail: { code } }));
}
const runningDeletions = new Map<string, Promise<void>>();
/**
 * GM owner only: deletes the session and everything under it, for good (see gmSessionDelete.ts). Works on an open or a closed table, from
 * the active session or by code. The players' sheets are not part of the session and are not touched. Rejects with `not-gm`,
 * `SESSION_MISSING`, `DELETION_UNCONFIRMED` (the server has not told the outcome) or the error that stopped it: the table then stays
 * «deleting» and a second call finishes the job. Two calls for the same code share one run.
 */
export function deleteSession(code: string): Promise<void> {
    const key = code.trim().toUpperCase();
    let run = runningDeletions.get(key);
    if (!run) {
        run = runDeletion(key).finally(() => runningDeletions.delete(key));
        runningDeletions.set(key, run);
    }
    return run;
}
function deletionNotStarted(error: unknown, confirmedIntact = false) {
    const cause = error as Error & { code?: string };
    return Object.assign(new Error(cause.message, { cause }), { code: cause.code, deletionStarted: false, confirmedIntact });
}
async function runDeletion(code: string): Promise<void> {
    const uid = auth.currentUser?.uid; if (!uid) throw new Error('auth');
    const store = sessionDeletionStore(code);
    // From the first write on, only the server can say how it ended
    let started = false;
    deletingHere.add(code);
    finished.delete(code);
    try {
        await deleteSessionData(uid, {
            ...store,
            mark: () => { started = true; return store.mark(); },
            list: sub => { started = true; return store.list(sub); },
        });
    } catch (e) {
        const message = (e as Error).message;
        if (!started) {
            if (message === SESSION_MISSING) forgetSession(code);
            throw deletionNotStarted(e);
        }
        // Gone all the same (another GM device finished first, or our last answer got lost): that is success
        const state = await serverState(code);
        // A rejected transaction cannot mark the table later. A timeout can still be followed by a late commit.
        if (state === 'here' && message !== 'timeout') throw deletionNotStarted(e, true);
        if (state !== 'gone') throw state === 'unknown' || message === 'timeout' ? new Error(DELETION_UNCONFIRMED) : e;
    } finally { deletingHere.delete(code); }
    finishDeletion(code);
}
/** True only when the SERVER says the session document is not there (a cache miss, or our own pending delete, proves nothing). */
function saysGone(snap: { exists(): boolean; metadata?: { fromCache?: boolean; hasPendingWrites?: boolean } }) {
    return !snap.exists() && snap.metadata?.fromCache === false && !snap.metadata.hasPendingWrites;
}
/** A deleted session (for a player also one being deleted): leave it and say why, once. */
function dropDeletedSession(code: string) {
    const s = activeSession();
    // Another table is active by now (another tab of this browser): not ours to touch
    if (deletingHere.has(code) || announced.has(code) || (s && s.code !== code)) return;
    forgetSession(code);
    // The shared storage was already cleared by another tab: this one still shows the table
    if (!s) window.dispatchEvent(new Event('pf2e-session'));
    announceEnd(code, 'deleted');
}
// Firestore may keep a member write queued offline. Share just the write, never its caller's activation.
interface Registration {
    id: string;
    write: Promise<void>;
    previous?: Partial<Member>;
}
const registrations = new Map<string, Registration>();
// Only legacy initiative rolls lack the character ID. Bound the history
// and carry it through reconnects, never through a change of sheet.
function namesForSheet(next: Pick<Member, 'characterId' | 'characterName'>, previous?: Partial<Member>) {
    if (!previous || previous.characterId !== next.characterId) return [];
    const names = Array.isArray(previous.previousNames) ? previous.previousNames.filter(n => typeof n === 'string') : [];
    if (previous.characterName && previous.characterName !== next.characterName) names.push(previous.characterName);
    return [...new Set(names)].slice(-10);
}
function inRoster(data: { left?: boolean; registrationId?: string; characterId?: string }) {
    return !data.left && (!data.registrationId || !!data.characterId);
}
function registerMember(code: string, uid: string, previous?: Partial<Member>): Registration {
    const key = `${code}/${uid}`;
    const ref = doc(db, 'gmSessions', code, 'members', uid);
    // Only the GM can delete a member. The queued write can outlive even the signed-in
    // account. Merge just a receipt: preserve a disconnected character if there is one.
    const id = crypto.randomUUID();
    const write = Promise.resolve(setDoc(ref, {
        uid, registrationId: id,
        // Creation requires both stamps. Never recreate a member the GM
        // deleted while a returning player's receipt was in the offline queue.
        ...(!previous && { createdAt: serverTimestamp() }), updatedAt: serverTimestamp(),
    }, { merge: true })).finally(() => { if (registrations.get(key)?.id === id) registrations.delete(key); });
    const registration = { id, write, previous };
    registrations.set(key, registration);
    return registration;
}
// SessionQueue may still be loading when the first session starts. Keep the notice
// in this tab only, until the queue picks it up or the player leaves.
let pendingJoinNotice: (ActiveSession & { failed?: boolean }) | null = null;
export function takeJoinNotice() {
    const notice = pendingJoinNotice;
    pendingJoinNotice = null;
    return notice;
}
export async function joinSession(code: string, member: Member, entryVisible?: () => boolean) {
    code = code.trim().toUpperCase();
    member = { ...member, ...memberNames(member.uid, member.characterName, member.rollerName) };
    const latest = beginEntry(member.uid);
    const active = activeSession();
    if (active?.code === code && active.uid === member.uid && !active.gm) {
        // Already seated: queue each choice in order, just like edits to the selected sheet.
        // No late acknowledgement can change the local choice or reconnect a player who left.
        updateSessionCharacter(active, member);
        activateSession(active);
        return;
    }
    const created = pendingGmless(member.uid) === code;
    const current = () => latest() && (!created || pendingGmless(member.uid) === code);
    const failed = (error: unknown) => {
        if (current() && entryVisible && !entryVisible()) {
            pendingJoinNotice = { code, uid: member.uid, gm: false, failed: true };
            window.dispatchEvent(new Event('pf2e-join-failed'));
        }
        throw error;
    };
    const complete = (registration: Promise<Registration>) => {
        // The timer releases the form. Keep listening for a definitive
        // rejection as well as a confirmation after the form has gone.
        const work = registration.then(async ({ write, previous }) => {
            await write;
            if (!current()) return;
            const previousNames = namesForSheet(member, previous);
            const recent = lastCodeStorage(member.uid);
            if (recent.read() === code) recent.remove();
            const ref = doc(db, 'gmSessions', code, 'members', member.uid);
            // Queue presence before any subsequent disconnect.
            void Promise.resolve(updateDoc(ref, {
                ...sessionFields(member), ...missingDefenseFields(member).deletions, tacticSignal: deleteField(),
                previousNames, left: false, connected: true, updatedAt: serverTimestamp(),
            })).catch(e => reportSessionWriteError(code, e, 'Session presence unavailable'));
            await joinWithSessionMember({ ...member, previousNames }, async () => {
                const session = { code, uid: member.uid, gm: false };
                pendingJoinNotice = entryVisible && !entryVisible() ? session : null;
                activateSession(session);
            });
        });
        return confirmedWithin(work.catch(failed));
    };
    // The receipt belongs to the account at this table, even if the player
    // picked another sheet. Only the current choice publishes its character.
    const key = `${code}/${member.uid}`;
    const pending = registrations.get(key);
    if (pending) {
        const ref = doc(db, 'gmSessions', code, 'members', member.uid);
        // Only a new explicit retry can start a fresh registration. A queued
        // merge masks removal even in getDocFromServer, so read independently.
        const read = pending.previous ? runTransaction(db, tx => tx.get(ref)) : getDocFromServer(ref);
        // A late read must never start a new write after the form has timed out.
        const check = confirmedWithin(read, 10000).then(snap => {
            if (pending.previous && saysGone(snap) && current()) return registerMember(code, member.uid);
            // A lost acknowledgement can leave the write pending after commit.
            if (!snap.exists() || snap.metadata.fromCache || snap.metadata.hasPendingWrites
                || snap.data().registrationId !== pending.id) return pending;
            if (registrations.get(key) === pending) registrations.delete(key);
            return { ...pending, write: Promise.resolve() };
        }, () => pending);
        // A successful write can finish immediately. A refusal of the old
        // receipt must not preempt the result of the retry's independent read.
        const retry = Promise.race([pending.write.then(() => pending, () => check), check]);
        return complete(retry.then(registration => ({
            ...registration,
            write: registration.write.catch(async error => {
                // This path skipped the table read. Report a deleted table only on server confirmation.
                const table = await getDocFromServer(sessionRef(code)).catch(() => undefined);
                if (table && (saysGone(table) || table.data()?.deleting === true)) throw new Error('missing');
                throw error;
            }),
        })));
    }
    const [snap, prior] = await confirmedWithin(Promise.all([
        getDoc(sessionRef(code)), getDoc(doc(db, 'gmSessions', code, 'members', member.uid)),
    ])).catch(failed);
    if (!snap.exists()) {
        if (created && !snap.metadata.fromCache && !snap.metadata.hasPendingWrites) dismissGmless(member.uid, code);
        return failed(new Error('missing'));
    }
    const isGm = snap.data().gmUid === member.uid;
    // Being deleted: for a player it is already gone (the GM may still go in, to finish)
    if (!isGm && snap.data().deleting === true) return failed(new Error('missing'));
    if (!current()) return;
    rememberClears(code, readSession(snap.data() as Session));
    if (isGm) {
        lastCodeStorage(member.uid).write(code);
        activateSession({ code, uid: member.uid, gm: true });
        return;
    }
    return complete(Promise.resolve(registerMember(code, member.uid, prior.data())));
}
/** BF5b: the initiative skills of the table's monsters are GM-only (`gmState/monsterSkills`); see gmRollSecrets.ts. */
const monsterSkillsRef = (code: string) => doc(db, 'gmSessions', code, 'gmState', 'monsterSkills');
interface MonsterSkillsDoc { skills: Record<string, string> }
/* F6 L2: hit points, AC and the comment of the table's combatants are GM-only too (`gmState/monsterStats`, { stats: { [entryId]: { hp?, ac?, note? } } }).
 * If the rules do not (yet) allow that document, the values stay on this device (memory only) and the panel keeps working: no error is shown. */
const monsterStatsRef = (code: string) => doc(db, 'gmSessions', code, 'gmState', 'monsterStats');
interface MonsterStatsDoc { stats: Record<string, CombatantStats> }
type StatsMap = Record<string, CombatantStats>;
/** `stats`: the last values known on this device (read from, or written to, the document): the only copy once `cloud` is false (the rules refuse
 *  the document), and never read while the cloud works, so another device's change is not hidden by it.
 *  `chain`: the statistic operations of a session run one after the other, so each reads what the previous one left. */
const localStats = new Map<string, { stats: StatsMap; cloud: boolean; chain: Promise<void>;
    /** Combatants changed while in local mode, each with the value it started from (what the document / this device had then). At the recovery
     *  the local value wins only if the document still holds that base: otherwise another device changed it later and the document wins. */
    dirty: Map<string, CombatantStats | undefined>;
    /** After a failed recovery, no new attempt before this time (an offline device must not wait for the timeout on every operation) */
    recoverNotBefore?: number;
    /** The stats snapshot listener failed (it is gone): the device's copy is what the GM view must keep showing */
    snapshotLost?: boolean }>();
const statsListeners = new Set<() => void>();
/* F6 L3: whether the table shows the players a health band for its monsters (`session.showMonsterHealth`, public: it is only a switch). The GM's
 * writes of `monsters` need it to compute the bands; it is refreshed from every read/watch of the session. Unknown = the bands are left as they are. */
const healthVisibility = new Map<string, boolean>();
function statsMemory(code: string) {
    let memory = localStats.get(code);
    if (!memory) { memory = { stats: {}, cloud: true, chain: Promise.resolve(), dirty: new Map() }; localStats.set(code, memory); }
    return memory;
}
const isRefused = (e: unknown) => (e as { code?: string } | null)?.code === 'permission-denied';
function fallBackToLocalStats(code: string, warn = true) {
    const memory = statsMemory(code);
    if (warn && memory.cloud) console.warn('Monster stats unavailable in the cloud: kept on this device only');
    memory.cloud = false;
    statsListeners.forEach(listener => listener());
}
/** Same stats whatever the order of their keys (the document may give them back in another order). */
const statsKey = (value: unknown): string => JSON.stringify(value, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) : v)) ?? 'undefined';
function markLocalChange(memory: ReturnType<typeof statsMemory>, id: string, before: CombatantStats | undefined) {
    if (!memory.dirty.has(id)) memory.dirty.set(id, before);
}
const RECOVERY_RETRY_MS = 30000;
/**
 * Local mode is not forever: before the next write the device tries to put its copy back into the document, in one transaction. Same merge as
 * `reconcileStats` (stored values kept, missing ones taken from here, rows that left the table dropped). A combatant changed while local wins
 * over the document only if the document still holds the value it started from; if another GM device changed it later, the document wins.
 * Success = back to the cloud (the notice goes away); a refusal or no connection leaves the device local, silently, and no new attempt is made
 * for 30 s (offline, an operation must show at once). Values written before a reload are not recoverable: they only lived in memory.
 */
async function recoverCloudStats(code: string, ids: readonly string[]): Promise<boolean> {
    const memory = statsMemory(code);
    if (memory.cloud) return true;
    if (memory.recoverNotBefore !== undefined && Date.now() < memory.recoverNotBefore) return false;
    try {
        const out: { stats?: StatsMap } = {};
        const upload = runTransaction(db, async tx => {
            const snap = await tx.get(monsterStatsRef(code));
            const stored = snap.exists() ? (snap.data() as MonsterStatsDoc).stats || {} : {};
            const keep: StatsMap = { ...stored };
            const mine: StatsMap = { ...memory.stats };
            for (const [id, before] of memory.dirty) {
                if (statsKey(stored[id]) === statsKey(before)) delete keep[id];
                else delete mine[id];
            }
            out.stats = reconcileStats(keep, mine, ids).stats;
            tx.set(monsterStatsRef(code), { stats: sessionFields(out.stats), updatedAt: serverTimestamp() });
        });
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('timeout')), 5000);
            upload.then(() => { clearTimeout(timer); resolve(); }, e => { clearTimeout(timer); reject(e); });
        });
        memory.stats = out.stats ?? {};
        memory.cloud = true;
        memory.dirty.clear();
        delete memory.recoverNotBefore;
        statsListeners.forEach(listener => listener());
        return true;
    } catch {
        memory.recoverNotBefore = Date.now() + RECOVERY_RETRY_MS;
        return false;
    }
}
/** F6 L2 follow-up: true once the rules refused `gmState/monsterStats` (hit points and AC then live on this device only). */
export function monsterStatsLocalOnly(code: string): boolean { return !statsMemory(code).cloud; }
/** Calls `next` now and every time that answer may have changed (a refusal fell the session back to this device). Returns the unsubscribe. */
export function watchMonsterStatsLocalOnly(code: string, next: (localOnly: boolean) => void): () => void {
    const listener = () => next(monsterStatsLocalOnly(code));
    statsListeners.add(listener);
    listener();
    return () => { statsListeners.delete(listener); };
}
/** Runs `work` after the ones queued before it. The returned promise rejects if `work` does (the caller may show it); the queue goes on regardless. */
function enqueueStats(code: string, work: () => Promise<void>): Promise<void> {
    const memory = statsMemory(code);
    const run = memory.chain.then(work);
    memory.chain = run.catch(e => { console.warn('Monster stats operation failed', e); });
    return run;
}
/** Settles with the write, or without it after `ms` (offline: the write waits in the SDK and the next operation must not wait for it). */
function acknowledgedWithin(write: Promise<unknown>, ms: number): Promise<void> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        write.then(() => { clearTimeout(timer); resolve(); }, e => { clearTimeout(timer); reject(e); });
    });
}
async function readMonsterStats(code: string): Promise<StatsMap> {
    const memory = statsMemory(code);
    if (!memory.cloud) return memory.stats;
    try {
        const snap = await getDoc(monsterStatsRef(code));
        // The document is the truth (getDoc already includes this device's pending writes): another tab's change is not hidden by this device's copy
        memory.stats = snap.exists() ? (snap.data() as MonsterStatsDoc).stats || {} : {};
        return memory.stats;
    } catch (e) {
        console.warn('Monster stats unavailable', e);
        if (isRefused(e)) fallBackToLocalStats(code);
        return memory.stats;
    }
}
/** After a write of the table: drops the stats of combatants that left it and takes those of new ones (see `reconcileStats`). Existing values are
 *  never overwritten by a table write: only `updateSessionMonsterStats` changes them. Not awaited by the table write: a refusal by the rules must not break the table. */
function reconcileMonsterStats(code: string, incoming: StatsMap, ids: string[]) {
    enqueueStats(code, async () => {
        const memory = statsMemory(code);
        await recoverCloudStats(code, ids);
        if (memory.cloud) {
            try {
                const out: { stats?: StatsMap } = {};
                await runTransaction(db, async tx => {
                    const snap = await tx.get(monsterStatsRef(code));
                    const result = reconcileStats(snap.exists() ? (snap.data() as MonsterStatsDoc).stats || {} : {}, incoming, ids);
                    out.stats = result.stats;
                    if (result.changed) tx.set(monsterStatsRef(code), { stats: sessionFields(result.stats), updatedAt: serverTimestamp() });
                });
                if (out.stats) memory.stats = out.stats;
                return;
            } catch (e) {
                console.warn('Monster stats not reconciled', e);
                if (!isRefused(e)) return;
                fallBackToLocalStats(code);
            }
        }
        const result = reconcileStats(memory.stats, incoming, ids);
        if (result.changed) { memory.stats = result.stats; statsListeners.forEach(listener => listener()); }
    }).catch(() => undefined);
}
/** Writes the stats of ONE combatant (field `stats.<id>`): operations on different combatants never overwrite each other. */
async function writeMonsterStatsEntry(code: string, id: string, value: CombatantStats) {
    value = sessionFields(value);
    const field = new FieldPath('stats', id);
    try { await updateDoc(monsterStatsRef(code), field, value, 'updatedAt', serverTimestamp()); } catch (e) {
        if ((e as { code?: string } | null)?.code !== 'not-found') throw e;
        // Create the document if it is still missing (a transaction: if it appeared in the meantime from another tab, nothing of it changes), then write
        // the field again. It must be created WITH `stats` (firestore.rules require `stats is map`: a bare `{ updatedAt }` was refused with
        // permission-denied and the session fell back to «hit points on this device only»), and never with `setDoc(merge, { stats: {} })`, which
        // would REPLACE the whole map (checked on the emulator).
        await runTransaction(db, async tx => {
            if (!(await tx.get(monsterStatsRef(code))).exists()) tx.set(monsterStatsRef(code), { stats: {}, updatedAt: serverTimestamp() });
        });
        await updateDoc(monsterStatsRef(code), field, value, 'updatedAt', serverTimestamp());
    }
}
/**
 * FL-F1: what the session listeners already open (`watchSession`, `watchSessionClosed`: initiative panel, session link, /join) last said about «closed».
 * No listener of its own: a code never seen is «not known», and its rolls go out as before. `shareSessionRoll` reads it.
 */
const knownClosed = new Map<string, boolean>();
function noteSessionClosed(code: string, data: { closed?: unknown } | undefined) { knownClosed.set(code, data?.closed === true); }
export { SESSION_ROLL_NOT_SENT };
/** Listeners that must learn that a document is gone: without the metadata changes the server's confirmation of an absence already seen in
 *  the cache raises no event. */
const WITH_SERVER_ANSWER = { includeMetadataChanges: true };
/** What the session listeners do before showing a snapshot. Returns the data, or `null` when there is nothing to show. */
function sessionData(code: string, s: { exists(): boolean; data(): unknown; metadata?: { fromCache?: boolean; hasPendingWrites?: boolean } }, asGm: boolean): Session | null {
    if (!s.exists()) { if (saysGone(s)) dropDeletedSession(code); return null; }
    const data = readSession(s.data() as Session);
    if (asGm && data.initiativeClearedAtServer === undefined &&
        pendingRollClears(code, { initiativeClearedAt: data.initiativeClearedAt }).length) {
        data.initiativeClearedAtServer = null;
    }
    // A table being deleted is over for the players; the GM stays, to finish the job
    if (!asGm && data.deleting === true) { dropDeletedSession(code); return null; }
    noteSessionClosed(code, data);
    rememberClears(code, data);
    const turn = (data as StoredSession).currentTurn;
    if (turn && typeof turn === 'object') return { ...data, currentTurn: '', pendingTurn: turn };
    return data;
}
// Pending edits are functions, never a cached replacement for the shared array.
// The same projection runs before the first network call and on each snapshot.
type MonsterEdit = (rows: InitiativeEntry[], session: Session) => InitiativeEntry[];
interface EditOptions {
    /** The projected edit itself checks the roll against the current encounter. */
    publishingRoll?: boolean;
    remove?: { id: string; order: InitiativeEntry[]; manual: boolean };
    showMonsterHealth?: boolean; reveal?: SessionRoll;
    statsId?: string;
}
interface PendingEdit {
    code: string; uid?: string; encounter?: number; edit: MonsterEdit; options: EditOptions;
    slow?: boolean;
    previousStats?: CombatantStats;
    appliedStats?: CombatantStats;
    written?: InitiativeEntry[];
}
// One private receipt per GM page for relative operations. A lost commit
// response is not proof of failure, even if another GM has since changed HP.
let statsWriter: string | undefined;
const pendingEdits = new Set<PendingEdit>();
const monsterChains = new Map<string, Promise<void>>();
const waitingEditors = new Set<ActiveSession>();
/** Show suspended writes only to their author, until the right table and role resume. */
export function waitingTables(uid = auth.currentUser?.uid): string[] {
    if (!uid || uid !== auth.currentUser?.uid) return [];
    const active = activeSession();
    return [...waitingEditors].filter(actor => actor.uid === uid &&
        (active?.code !== actor.code || active.gm !== actor.gm)).map(actor => actor.code);
}
// Account changes (including in another tab) suspend this page's edits.
// Leaving a table while still signed in continues to cancel them.
function waitForEditor(actor: ActiveSession) {
    return new Promise<void>(resolve => {
        waitingEditors.add(actor);
        const resume = () => {
            const active = activeSession();
            if (active?.uid !== actor.uid || active.code !== actor.code || active.gm !== actor.gm) return;
            waitingEditors.delete(actor);
            window.removeEventListener('pf2e-session', resume);
            resolve();
        };
        window.addEventListener('pf2e-session', resume);
        resume();
    });
}
type TableSnapshot = DocumentSnapshot;
interface TableView {
    code: string; uid?: string; snapshot: TableSnapshot;
    // A reset can follow the condition write before its snapshot arrives.
    submittedConditions?: PlayerConditions;
    // The transaction promise normally resolves BEFORE the listener sees its write.
    confirmed: PendingEdit[];
    stats?: StatsMap;
    failed?: boolean;
}
const tableViews = new Map<(code: string) => void, TableView>();
const tableView = (code: string, uid?: string) => [...tableViews.values()].find(v => v.code === code && v.uid === uid);
const matches = (p: PendingEdit, code: string, uid?: string) => p.code === code && p.uid === uid;
const refreshViews = (code: string) => tableViews.forEach((_, refresh) => refresh(code));
// Preserve the original rejection for callers (including private stats recovery),
// but don't display a second, generic error for a failure already shown here.
const reportedEdits = new WeakSet<object>();
export function isReportedMonsterEdit(error: unknown) {
    return !!error && typeof error === 'object' && reportedEdits.has(error);
}
export function dismissMonsterEditFailure(code: string) {
    const uid = activeSession()?.uid;
    for (const view of tableViews.values()) if (view.code === code && view.uid === uid) view.failed = false;
    refreshViews(code);
}
function confirmLeaving(event: BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue = '';
}

function restoredEncounter(code: string, initiativeClearedAt?: number) {
    return afterRejectedClear(code, { initiativeClearedAt }).initiativeClearedAt ?? 0;
}

function appliesToTable(session: Session, pending: PendingEdit, encounter = session.initiativeClearedAt) {
    const { reveal, statsId } = pending.options;
    if (pending.options.publishingRoll) return true;
    if (reveal) return rollTimeAfterClear(reveal, session.initiativeClearedAt, session.initiativeClearedAtServer) !== undefined;
    return restoredEncounter(pending.code, pending.encounter) === (encounter ?? 0)
        && (!statsId || session.monsters?.some(m => m.id === statsId));
}

function projectEdit(session: Session, pending: PendingEdit, encounter: number): Session {
    if (!appliesToTable(session, pending, encounter)) return session;
    const { remove, showMonsterHealth, statsId } = pending.options;
    const rows = session.monsters ?? [];
    const monsters = statsId && pending.appliedStats
        ? rows.map(m => m.id === statsId ? { ...splitMonsterStats([m]).monsters[0], ...pending.appliedStats } : m)
        : pending.edit(rows, session);
    const turn = remove && monsters !== rows
        ? turnAfterRemoval(remove.order, session.pendingTurn ?? session.currentTurn, remove.id, remove.manual).currentTurn : undefined;
    return {
        ...session, monsters,
        ...(turn !== undefined ? { currentTurn: '', pendingTurn: typeof turn === 'object' ? turn : undefined } : {}),
        ...(showMonsterHealth !== undefined ? { showMonsterHealth } : {}),
    };
}

export function watchSession(code: string, next: (s: Session) => void, error: (e: Error) => void) {
    const uid = activeSession()?.uid;
    let latest: Session | undefined;
    const refresh = (changed: string) => {
        if (!latest || changed !== code) return;
        const view = tableViews.get(refresh);
        const edits = [...pendingEdits].filter(p => matches(p, code, uid));
        const encounter = restoredEncounter(code, rollClears(code)?.initiativeClearedAt);
        const projected = [...(view?.confirmed ?? []), ...edits].reduce((s, p) => projectEdit(s, p, encounter), latest);
        next({
            ...projected,
            ...(edits.length ? { monsterEditPending: true, monsterEditSlow: edits.some(p => p.slow) } : {}),
            ...(view?.failed ? { monsterEditFailed: true } : {}),
        });
    };
    const stop = watchStoredSession(code, (session, stats) => {
        latest = session;
        const view = tableViews.get(refresh);
        if (view && stats) {
            view.stats = stats;
            view.confirmed = view.confirmed.filter(p => {
                const id = p.options.statsId;
                // A listener can coalesce our write and a later change by another GM.
                // Keep the projection only while it is still showing the old value.
                return !id || (restoredEncounter(code, p.encounter) === (session.initiativeClearedAt ?? 0) && statsKey(stats[id]) === statsKey(p.previousStats));
            });
        }
        refresh(code);
        if (session.secretRollIds?.length && uid && session.gmUid === uid && !session.deleting) {
            void migrateSecretRollIds(code, uid);
        }
    }, error, snapshot => {
        const view = tableViews.get(refresh);
        if (!view) tableViews.set(refresh, { code, uid, snapshot, confirmed: [] });
        else {
            const before = view.snapshot.data();
            const after = snapshot.data();
            if (view.submittedConditions && (samePlayerConditions(view.submittedConditions, after?.playerConditions) ||
                before?.initiativeClearedAt !== after?.initiativeClearedAt)) delete view.submittedConditions;
            if (!snapshot.metadata?.fromCache && (before?.initiativeClearedAt !== after?.initiativeClearedAt ||
                before?.showMonsterHealth !== after?.showMonsterHealth || statsKey(before?.monsters) !== statsKey(after?.monsters))) {
                view.confirmed = view.confirmed.filter(p => p.options.statsId);
            }
            view.snapshot = snapshot;
        }
    });
    return () => { tableViews.delete(refresh); stop(); };
}

/** A denied listener can outlive the session. Check before reporting its failure. */
export function unlessSessionRemoved(code: string, error: unknown, handle: () => void) {
    if ((error as { code?: string } | null)?.code !== 'permission-denied') { handle(); return; }
    void isRemovalFailure(code, error).then(removed => { if (!removed) handle(); });
}

function watchStoredSession(code: string, next: (s: Session, stats?: StatsMap) => void, error: (e: Error) => void, observe: (snapshot: TableSnapshot) => void) {
    if (!activeSession()?.gm) return onSnapshot(sessionRef(code), WITH_SERVER_ANSWER, s => { observe(s); const data = sessionData(code, s, false); if (data) next(data); }, error);
    // GM: the table comes back with its skills and stats (emits once the three documents arrived; sessions older than BF5b carry the skills in the entries).
    let session: Session | null = null, skills: Record<string, string> | null = null, stats: Record<string, CombatantStats> | null = null;
    const emit = () => { if (session && skills && stats) next({ ...session, monsters: mergeMonsterStats(mergeMonsterSkills(session.monsters || [], skills), stats) }, stats); };
    const stopSession = onSnapshot(sessionRef(code), WITH_SERVER_ANSWER, s => { observe(s); const data = sessionData(code, s, true); if (data) { session = data; healthVisibility.set(code, data.showMonsterHealth === true); emit(); } }, error);
    const stopSkills = onSnapshot(monsterSkillsRef(code), s => { skills = s.exists() ? (s.data() as MonsterSkillsDoc).skills || {} : {}; emit(); },
        e => {
            unlessSessionRemoved(code, e, () => console.warn('Monster skills unavailable', e));
            skills = {};
            emit();
        });
    const stopStats = onSnapshot(monsterStatsRef(code), s => { if (statsMemory(code).cloud) { stats = s.exists() ? (s.data() as MonsterStatsDoc).stats || {} : {}; emit(); } },
        e => {
            // The local view must be available immediately, even while the server check is pending.
            unlessSessionRemoved(code, e, () => console.warn('Monster stats unavailable', e));
            statsMemory(code).snapshotLost = true;
            if (isRefused(e)) fallBackToLocalStats(code, false);
            else { stats = statsMemory(code).stats; emit(); }
        });
    const syncLocal = () => { const memory = statsMemory(code); if (!memory.cloud || memory.snapshotLost) { stats = memory.stats; emit(); } };
    statsListeners.add(syncLocal);
    syncLocal();
    return () => { stopSession(); stopSkills(); stopStats(); statsListeners.delete(syncLocal); };
}
/** Only «has the GM closed the table?», for the indicators that stay mounted (session link, menu): ONE listener on the session document and
 *  none of the GM-side work of `watchSession` (no GM-only documents, no side effects on the stats memory). */
export function watchSessionClosed(code: string, next: (closed: boolean) => void, error: (e: Error) => void) {
    return onSnapshot(sessionRef(code), WITH_SERVER_ANSWER, s => { const data = sessionData(code, s, activeSession()?.gm === true); if (data) next(data.closed === true); },
        e => unlessSessionRemoved(code, e, () => error(e)));
}
/** Manual initiative order: a list of entry IDs in table order. An empty list means automatic order. Members may write it; see firestore.rules `order/manual`. */
const manualOrderRef = (code: string) => doc(db, 'gmSessions', code, 'order', 'manual');
export function watchManualOrder(code: string, next: (ids: string[]) => void, error: (e: Error) => void) {
    return onSnapshot(manualOrderRef(code), s => {
        const ids = s.data()?.ids;
        next(Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && !id.startsWith('turn/')) : []);
    }, error);
}
export function saveManualOrder(code: string, ids: string[]) {
    return setDoc(manualOrderRef(code), { ids: sessionFields(ids), updatedAt: serverTimestamp() });
}
export function watchMembers(code: string, next: (m: Member[]) => void, error: (e: Error) => void) {
    return onSnapshot(query(collection(db, 'gmSessions', code, 'members'), orderBy('createdAt')), s => next(s.docs.map(d => {
        const data = d.data();
        return { ...data, ...memberNames(data.uid, data.characterName, data.rollerName), lastSeen: data.updatedAt?.toMillis?.() ?? Date.now() } as Member;
    }).filter(inRoster)), error);
}
/**
 * `giftId` (Tesoro del GM): id deterministico del dono. Un rinvio dopo un timeout riusa lo stesso id: se il documento c'e' gia' non si
 * riscrive (le regole non lasciano aggiornare un dono di oggetti), e se il giocatore l'ha gia' applicato e cancellato lo riconosce
 * dalla ricevuta con quell'id (`receivedSessionGiftIds`), quindi non lo riapplica. Senza `giftId` l'id e' automatico, come prima.
 */
export async function sendSessionGift(code: string, memberUid: string, item: EquippedItem, giftId?: string): Promise<void> {
    if (isInactiveGrantedItem(item)) throw new Error('inactive-item');
    const user = auth.currentUser;
    if (!user) throw new Error('auth');
    const ref = giftId
        ? doc(db, 'gmSessions', code, 'members', memberUid, 'gifts', giftId)
        : doc(collection(db, 'gmSessions', code, 'members', memberUid, 'gifts'));
    if (giftId && (await getDoc(ref)).exists()) return;
    await setDoc(ref, {
        id: ref.id,
        item: sessionFields(item),
        // UX-07: one sender for every gift of the GM (coins already say «GM»), never the account name or e-mail
        fromName: 'GM',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}
/**
 * L-E5b-2: the GM applies an effect the player suffers (curse, snare, enemy aura) to a player character. Only the library id, the rank and
 * the picks travel in the gift (`effect`, mirrored by the `gifts` rule); the receiver resolves the rules from its own catalog and switches
 * the effect on once (`gm:<giftId>`), see `applyGiftToCharacter`.
 */
export async function sendSessionEffectGift(code: string, memberUid: string, effect: SessionEffectPayload): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('auth');
    const ref = doc(collection(db, 'gmSessions', code, 'members', memberUid, 'gifts'));
    const payload: SessionEffectPayload = {
        effectId: effect.effectId,
        ...(effect.rank !== undefined ? { rank: effect.rank } : {}),
        ...(effect.choices && Object.keys(effect.choices).length > 0 ? { choices: { ...effect.choices } } : {}),
    };
    await setDoc(ref, {
        id: ref.id,
        effect: sessionFields(payload),
        // UX-07: one sender for every gift of the GM (coins already say «GM»), never the account name or e-mail
        fromName: 'GM',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}
export interface CoinShare { uid: string; copper: number }
const COIN_GIFT_TIMEOUT_MS = 20000;
/** More recipients than this could exceed the per-request document-access limit of the rules (one exists() each). */
export const MAX_COIN_GIFT_RECIPIENTS = 15;
/**
 * Common fund: send each recipient his share of a sale as a coin gift (`coin_<saleId>` in his gifts queue; see the
 * `gifts` rule in firestore.rules). One atomic transaction: either every recipient gets his document or none does, and
 * re-sending the same sale (same saleId) never creates a second delivery: an existing document only gets new timestamps,
 * and a recipient who already applied it recognises the id in his receipts. Never queue a sale offline. Only write:
 * the sender cannot read the recipients' gifts. sessionSale tracks the real promise even after the UI timeout.
 */
export async function sendSessionCoinGifts(code: string, saleId: string, fromName: string, shares: CoinShare[]): Promise<void> {
    return sendSessionCoinGiftsWithIds(code, fromName, shares.map(share => ({ ...share, saleId })));
}
/** A share with the id of its own delivery (`coin_<saleId>`): Tesoro del GM gives each recipient a stable id, so a retry never pays twice. */
export interface CoinShareWithId extends CoinShare { saleId: string }
export async function sendSessionCoinGiftsWithIds(code: string, fromName: string, shares: CoinShareWithId[], onSlow?: () => void): Promise<void> {
    const gifts = coinGiftWrites(code, fromName, shares);
    if (!gifts.length) return;
    // The timer changes the notice only. The ledger needs the real outcome even after 20 seconds.
    const timer = onSlow && setTimeout(onSlow, COIN_GIFT_TIMEOUT_MS);
    try {
        await runTransaction(db, async tx => {
            for (const { ref, data } of gifts) tx.set(ref, data);
        }, { maxAttempts: 1 }); // A lost response must stay unknown even if a subsequent attempt would be refused.
    } finally { clearTimeout(timer); }
}

function coinGiftWrites(code: string, fromName: string, shares: CoinShareWithId[]) {
    const user = auth.currentUser;
    if (!user) throw new Error('auth');
    if (shares.length > MAX_COIN_GIFT_RECIPIENTS) throw new Error('too-many-recipients');
    if (new Set(shares.map(share => share.uid)).size !== shares.length) throw new Error('duplicate-recipient');
    return shares.map(share => {
        const id = `${COIN_GIFT_ID_PREFIX}${share.saleId}`;
        if (share.uid === user.uid || !Number.isInteger(share.copper) || share.copper < 1 || share.copper > COIN_GIFT_MAX_CP) throw new Error('invalid-coin-share');
        const ref = doc(db, 'gmSessions', code, 'members', share.uid, 'gifts', id);
        const data = {
            id,
            copper: share.copper,
            fromUid: user.uid,
            // A retry of an existing share may change only the timestamps.
            fromName: fromName.trim().slice(0, 80),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };
        return { ref, data };
    });
}

export async function withCoinGiftTimeout<T>(operation: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            operation,
            new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), COIN_GIFT_TIMEOUT_MS); }),
        ]);
    } finally { clearTimeout(timer); }
}
export function watchSessionGifts(code: string, uid: string, next: (gifts: SessionGift[], confirmed: boolean) => void, error: (e: Error) => void) {
    return onSnapshot(query(collection(db, 'gmSessions', code, 'members', uid, 'gifts'), orderBy('createdAt')), WITH_SERVER_ANSWER,
        snapshot => next(snapshot.docs.map(d => ({ ...d.data(), id: d.id }) as SessionGift),
            !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites), error);
}
export function deleteSessionGift(code: string, uid: string, id: string): Promise<void> {
    return deleteDoc(doc(db, 'gmSessions', code, 'members', uid, 'gifts', id));
}
export function watchRolls(code: string, secret: boolean, next: (r: SessionRoll[]) => void, error: (e: Error) => void) {
    const rollsQuery = query(collection(db, 'gmSessions', code, secret ? 'gmRolls' : 'rolls'), orderBy('createdAt'));
    if (secret || !activeSession()?.gm) return onSnapshot(rollsQuery, s => next(s.docs.map(d => d.data() as SessionRoll)), error);
    // GM view of the public log: players' initiative skills live in rollSecrets (B296) and are merged back in (emits once both arrived).
    let rolls: SessionRoll[] | null = null, secrets: RollSecret[] | null = null;
    const emit = () => { if (rolls && secrets) next(mergeRollSecrets(rolls, secrets)); };
    const stopRolls = onSnapshot(rollsQuery, s => { rolls = s.docs.map(d => d.data() as SessionRoll); emit(); }, error);
    const stopSecrets = onSnapshot(collection(db, 'gmSessions', code, 'rollSecrets'), s => { secrets = s.docs.map(d => d.data() as RollSecret); emit(); },
        e => {
            unlessSessionRemoved(code, e, () => console.warn('Roll secrets unavailable', e));
            secrets = [];
            emit();
        });
    return () => { stopRolls(); stopSecrets(); };
}
/** BF5b. Every write of `monsters` by the GM splits the initiative skills off into the GM-only document, in the same batch. A gmless
 *  session has no GM and no monster rolls: its members write the table as it is. */
export async function changeSession(code: string, fields: Partial<Omit<StoredSession, 'initiativeClearedAtServer'>> & { initiativeClearedAtServer?: ReturnType<typeof serverTimestamp> }) {
    fields = sessionFields(fields);
    if (!fields.monsters || !activeSession()?.gm) return updateDoc(sessionRef(code), { ...fields, updatedAt: serverTimestamp() });
    // F6 L3: the band players may see is worked out here, while the entries still carry their hit points; `splitMonsterStats` then takes the hit points away
    if (fields.showMonsterHealth !== undefined) healthVisibility.set(code, fields.showMonsterHealth === true);
    const banded = withHealthBands(fields.monsters, fields.showMonsterHealth ?? healthVisibility.get(code)) as InitiativeEntry[];
    const withoutSkills = splitMonsterSkills(banded);
    const split = splitMonsterStats(withoutSkills.monsters);
    const batch = writeBatch(db);
    batch.update(sessionRef(code), { ...fields, monsters: split.monsters, updatedAt: serverTimestamp() });
    batch.set(monsterSkillsRef(code), { skills: withoutSkills.skills, updatedAt: serverTimestamp() });
    reconcileMonsterStats(code, split.stats, fields.monsters.map(m => m.id));
    return batch.commit();
}
/** Wait for the server without ever enqueueing a stale array in the SDK. */
async function waitForTable(code: string, uid: string) {
    let stop: (() => void) | undefined;
    let cancel: (() => void) | undefined;
    try {
        await new Promise<void>((resolve, reject) => {
            cancel = () => {
                const active = activeSession();
                if (active?.uid !== uid || active.code !== code) reject(new Error('session-changed'));
            };
            window.addEventListener('pf2e-session', cancel);
            cancel();
            stop = onSnapshot(sessionRef(code), WITH_SERVER_ANSWER, snap => {
                if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) resolve();
            }, reject);
        });
    } finally {
        stop?.();
        if (cancel) window.removeEventListener('pf2e-session', cancel);
    }
}

const temporaryErrors = new Set(['unavailable', 'deadline-exceeded', 'aborted', 'cancelled', 'resource-exhausted', 'internal', 'unknown']);
function temporaryFailure(error: unknown) {
    const code = (error as { code?: string } | null)?.code?.replace(/^firestore\//, '');
    return code ? temporaryErrors.has(code) : error instanceof TypeError && /network|fetch/i.test(error.message);
}

function editMonsters(code: string, edit: MonsterEdit, options: EditOptions = {}): Promise<void> {
    const receipt = options.statsId ? crypto.randomUUID() : undefined;
    if (receipt) statsWriter ??= crypto.randomUUID();
    return queueMonsterEdit(code, edit, options, async (pending, gm) => {
        const memory = statsMemory(code);
        const result = await runTransaction(db, async tx => {
            pending.written = undefined;
            if (pending.uid && auth.currentUser?.uid !== pending.uid) throw new Error('session-changed');
            const snap = await tx.get(sessionRef(code));
            if (!snap.exists() || snap.data().deleting) throw new Error(SESSION_MISSING);
            const session = readSession(snap.data() as Session);
            if (!appliesToTable(session, pending)) return;
            let current = session.monsters ?? [];
            let stored: StatsMap = {};
            let receipts: Record<string, string> = {};
            if (gm) {
                const skills = await tx.get(monsterSkillsRef(code));
                receipts = skills.data()?.statsEdits ?? {};
                if (receipt && statsWriter && receipts[statsWriter] === receipt) return;
                stored = memory.cloud ? (await tx.get(monsterStatsRef(code))).data()?.stats ?? {} : memory.stats;
                current = mergeMonsterStats(mergeMonsterSkills(current, skills.data()?.skills), stored);
            }
            const { reveal, showMonsterHealth, statsId } = options;
            if (pending.uid && auth.currentUser?.uid !== pending.uid) throw new Error('session-changed');
            let monsters = edit(current, session);
            if (monsters === current && showMonsterHealth === undefined && !reveal) return;
            if (gm) {
                const split = splitMonsterSkills(withHealthBands(monsters, showMonsterHealth ?? session.showMonsterHealth));
                const clean = splitMonsterStats(split.monsters);
                monsters = clean.monsters;
                if (receipt && statsWriter) receipts = { ...receipts, [statsWriter]: receipt };
                tx.set(monsterSkillsRef(code), { skills: sessionFields(split.skills), statsEdits: receipts, updatedAt: serverTimestamp() });
                const stats = reconcileStats(stored, clean.stats, monsters.map(m => m.id));
                if (statsId) {
                    pending.previousStats = stored[statsId];
                    pending.appliedStats = clean.stats[statsId] ?? {};
                    stats.stats[statsId] = pending.appliedStats;
                }
                if (stats.changed || statsId) {
                    if (memory.cloud) tx.set(monsterStatsRef(code), { stats: sessionFields(stats.stats), updatedAt: serverTimestamp() });
                    stored = stats.stats;
                }
                if (reveal?.keptSecret) tx.update(privateRollRef(code, reveal.id), { keptSecret: false, updatedAt: serverTimestamp() });
            }
            const removed = options.remove;
            const latestOrder = removed?.order.map(e => e.id === removed.id ? { ...e, ...current.find(m => m.id === e.id) } : e);
            pending.written = sessionFields(monsters);
            if (statsId && statsKey(session.monsters) === statsKey(pending.written)) return stored;
            tx.update(sessionRef(code), {
                monsters: pending.written, updatedAt: serverTimestamp(),
                ...(removed && latestOrder ? turnAfterRemoval(latestOrder, session.currentTurn, removed.id, removed.manual) : {}),
                ...(showMonsterHealth !== undefined ? { showMonsterHealth } : {}),
                ...(reveal && session.secretRollIds?.includes(reveal.id) ? { secretRollIds: arrayRemove(reveal.id) } : {}),
            });
            return stored;
        });
        if (gm && result && !memory.cloud) {
            memory.stats = result;
            statsListeners.forEach(listener => listener());
        }
    });
}

async function waitForInitiativeClears(code: string) {
    // A second reset may have followed the first while the server was answering.
    for (;;) {
        const clears = pendingRollClears(code, { initiativeClearedAt: rollClears(code)?.initiativeClearedAt });
        if (!clears.length) return;
        await Promise.allSettled(clears.map(c => c.done));
    }
}

/** Separate from serializedTableWrite: a reset must still reach the SDK while we wait for connectivity. */
async function queueMonsterEdit(code: string, edit: MonsterEdit, options: EditOptions, commit: (pending: PendingEdit, gm: boolean) => Promise<void>): Promise<void> {
    const actor = activeSession();
    const uid = actor?.uid;
    const initial = tableView(code, uid)?.snapshot;
    // Capture the GM's click before joining the queue. Rolls already carry
    // their own encounter and wait for their own clears in writeSessionRoll.
    const gmEdit = actor?.gm && !options.publishingRoll;
    const encounter = gmEdit ? rollClears(code)?.initiativeClearedAt : clearTime(initial?.data()?.initiativeClearedAt);
    const pending: PendingEdit = { code, uid, edit, options, encounter };
    const chain = JSON.stringify([uid, code]);
    if (!pendingEdits.size) globalThis.window?.addEventListener?.('beforeunload', confirmLeaving);
    pendingEdits.add(pending);
    const timer = setTimeout(() => { pending.slow = true; refreshViews(code); }, 1000);
    refreshViews(code);
    let snapshot = initial;
    const checkEditor = () => {
        const active = activeSession();
        if (actor?.uid !== active?.uid || actor?.code !== active?.code || actor?.gm !== active?.gm) throw new Error('session-changed');
    };
    const attempt = async () => {
        checkEditor();
        if (!snapshot) {
            snapshot = await getDoc(sessionRef(code));
            if (!snapshot.exists() && !snapshot.metadata?.fromCache) throw new Error(SESSION_MISSING);
            if (encounter === undefined) pending.encounter = clearTime(snapshot.data()?.initiativeClearedAt);
        }
        const last = tableView(code, uid)?.snapshot ?? snapshot;
        if (uid && (last.metadata?.fromCache || last.metadata?.hasPendingWrites)) await waitForTable(code, uid);
        if (options.remove && (await getDoc(sessionRef(code))).metadata?.hasPendingWrites) await waitForPendingWrites(db);
        checkEditor();
        await commit(pending, !!actor?.gm);
    };
    const run = (monsterChains.get(chain) ?? Promise.resolve()).then(async () => {
        if (gmEdit) await waitForInitiativeClears(code);
        for (let delay = 250; ; delay = Math.min(delay * 2, 8000)) {
            try { return await attempt(); } catch (e) {
                if (actor && auth.currentUser?.uid !== actor.uid) {
                    // Keep the encounter at the click, even when it predates the first clear.
                    await waitForEditor(actor);
                    continue;
                }
                if (!temporaryFailure(e)) throw e;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    });
    const tail = run.catch(() => undefined);
    monsterChains.set(chain, tail);
    try {
        await run;
        for (const view of tableViews.values()) {
            if (!matches(pending, view.code, view.uid) || !pending.written) continue;
            view.failed = false;
            const id = options.statsId;
            if (id) view.confirmed = view.confirmed.filter(p => p.options.statsId !== id);
            const seen = view.snapshot.data();
            const waiting = id
                ? statsKey(view.stats?.[id]) === statsKey(pending.previousStats) && statsKey(view.stats?.[id]) !== statsKey(pending.appliedStats)
                : statsKey(seen?.monsters) !== statsKey(pending.written) ||
                    (options.showMonsterHealth !== undefined && options.showMonsterHealth !== seen?.showMonsterHealth);
            if (waiting) view.confirmed.push(pending);
        }
    } catch (error) {
        for (const view of tableViews.values()) {
            if (!matches(pending, view.code, view.uid)) continue;
            view.failed = true;
            if (error && typeof error === 'object') reportedEdits.add(error);
        }
        throw error;
    } finally {
        if (monsterChains.get(chain) === tail) monsterChains.delete(chain);
        clearTimeout(timer);
        pendingEdits.delete(pending);
        if (pending.slow) for (const p of pendingEdits) if (matches(p, code, uid)) p.slow = true;
        if (!pendingEdits.size) globalThis.window?.removeEventListener?.('beforeunload', confirmLeaving);
        refreshViews(code);
    }
}

export function updateSessionMonsterInitiative(code: string, monster: { id: string; name: string; dex: number }, total: number): Promise<void> {
    // A late edit must never bring back a removed row or restore its old name.
    return editMonsters(code, rows => rows.some(m => m.id === monster.id)
        ? rows.map(m => m.id === monster.id ? { ...m, total } : m)
        : rows);
}
/** Placeholder monster typed in by hand: the name is a tag and the initiative is entered directly, no dice. */
export function addSessionMonster(code: string, name: string, total: number, isNpc?: boolean): Promise<void> {
    const entry = { id: crypto.randomUUID(), name, total, isMonster: true, dex: 0, order: Date.now(), ...npcField(isNpc) };
    return editMonsters(code, rows => rows.some(m => m.id === entry.id) ? rows : appendCombatant(rows, entry));
}
/** The GM switch «PNG» of a table combatant (`isNpc` is public: the players' table draws it too). Nothing is written when the entry is unknown or already as asked. */
export function setSessionCombatantNpc(code: string, id: string, isNpc: boolean): Promise<void> {
    return editMonsters(code, rows => setCombatantNpc(rows, id, isNpc));
}
/** F6 L1: "add N copies" of a bestiary monster: N numbered combatants (initiative 0 until rolled), after the ones already in the table. */
export function addSessionMonsterCopies(code: string, monster: { name: string; monsterId?: string; dex: number; stats?: CombatantStats; isNpc?: boolean }, count: number): Promise<void> {
    return addSessionMonsterBatch(code, [{ monster, count }]);
}
/** F6 L11: a prepared encounter's creatures in ONE write (all or nothing). Rejects with `SESSION_MISSING` when the session document does not exist. */
export function addSessionMonsterBatch(code: string, items: readonly MonsterBatchItem[]): Promise<void> {
    const ids: string[] = Array.from({ length: batchCopyCount(items) }, () => crypto.randomUUID());
    const now = Date.now();
    return editMonsters(code, rows => {
        if (rows.some(m => ids.includes(m.id))) return rows;
        let i = 0;
        return addMonsterBatch(rows, items, () => ids[i++], now);
    });
}
/** F6 L1: GM rename of a table combatant (an empty name changes nothing). */
export function renameSessionMonster(code: string, id: string, name: string): Promise<void> {
    return editMonsters(code, rows => renameCombatant(rows, id, name));
}
/**
 * F6 L3: with the health switch on, a bestiary monster that has no stored hit points yet (it joined through its initiative roll, or the switch was
 * just turned on) gets its band from the statblock: `defaultsFor` gives the statblock values of an entry. They become its stored values too, the
 * ones the GM's row already shows. Writes nothing when no entry needs it, so it is safe to call after every change of the table.
 */
export function seedStatblockHealthBands(code: string, defaultsFor: (entry: InitiativeEntry) => CombatantStats | undefined): Promise<void> {
    return editMonsters(code, (monsters, session) => {
        if (!session.showMonsterHealth) return monsters;
        let changed = false;
        const seeded = monsters.map(entry => {
            if (!entry.isMonster || entry.hp || entry.healthHidden) return entry;
            const base = defaultsFor(entry);
            if (!base?.hp || !publishedHealthBand({ hp: base.hp }, true)) return entry;
            changed = true;
            return { ...entry, hp: base.hp, ...(entry.ac === undefined && base.ac !== undefined ? { ac: base.ac } : {}) };
        });
        return changed ? seeded : monsters;
    });
}
const privateRollRef = (code: string, id: string) => doc(db, 'gmSessions', code, 'gmRolls', id);
const migratingSecrets = new Set<string>();

/** Move old decisions once, including sessions whose old log entries are gone. */
async function migrateSecretRollIds(code: string, uid: string) {
    if (migratingSecrets.has(code)) return;
    migratingSecrets.add(code);
    try {
        let more = true;
        while (more) {
            more = await runTransaction(db, async tx => {
                const session = (await tx.get(sessionRef(code))).data();
                if (!session || session.gmUid !== uid || !session.secretRollIds?.length) return false;
                const ids: string[] = session.secretRollIds.slice(0, 100);
                const rolls = await Promise.all(ids.filter(id => id && !id.includes('/')).map(id => tx.get(privateRollRef(code, id))));
                for (const roll of rolls) {
                    if (roll.data()?.uid === uid) tx.update(roll.ref, { keptSecret: true, updatedAt: serverTimestamp() });
                }
                tx.update(sessionRef(code), { secretRollIds: arrayRemove(...ids), updatedAt: serverTimestamp() });
                return session.secretRollIds.length > ids.length;
            });
        }
    } catch (e) {
        console.warn('Legacy secret rolls not migrated', e);
    } finally { migratingSecrets.delete(code); }
}

export function keepSessionMonsterRollSecret(code: string, id: string) {
    return updateDoc(privateRollRef(code, id), { keptSecret: true, updatedAt: serverTimestamp() });
}
/** F6 L3 follow-up: the GM shows a monster's initiative roll in the table (and takes it off the secret list), read again and written in turn. */
export function showSessionMonsterRoll(code: string, roll: SessionRoll): Promise<void> {
    return editMonsters(code, monsters => showMonsterRoll({ monsters, secretRollIds: [] }, roll).monsters, { reveal: roll });
}
/**
 * F6 L2: one operation of the GM on the hit points, AC or comment of a table combatant (damage 4, heal 4, set, temp, max, AC, comment).
 * It is applied to the values read NOW, after the operations queued before it: `-4` then `-3` on 12 hit points leave 5. `defaults` (the
 * statblock) fill what the combatant has no stored value for. A combatant no longer in the table writes nothing.
 */
export function updateSessionMonsterStats(code: string, id: string, op: StatsOp, defaults?: CombatantStats): Promise<void> {
    // At a live table every edit follows the row, including its creation.
    // Keep the private document path for standalone updates and local-only mode.
    const actor = activeSession();
    const view = tableView(code, actor?.uid);
    if (actor?.gm && view && statsMemory(code).cloud) {
        return editMonsters(code, rows => {
            const target = rows.find(m => m.id === id);
            if (!target) return rows;
            const { monsters: [base], stats } = splitMonsterStats([target]);
            const next = applyStatsOp(stats[id] ?? {}, op, defaults);
            return next ? rows.map(m => m === target ? { ...base, ...next } : m) : rows;
        }, { statsId: id }).catch(error => {
            // Older rules may refuse the GM-only document. Keep the existing
            // explicit local-only warning and recovery path in that case.
            if (!isRefused(error)) throw error;
            return updatePrivateStats(code, id, op, defaults);
        });
    }
    return updatePrivateStats(code, id, op, defaults);
}

function updatePrivateStats(code: string, id: string, op: StatsOp, defaults?: CombatantStats): Promise<void> {
    return enqueueStats(code, async () => {
        const session = await getDoc(sessionRef(code));
        if (!session.exists() || !((session.data() as Session).monsters || []).some(m => m.id === id)) return;
        await recoverCloudStats(code, ((session.data() as Session).monsters || []).map(m => m.id));
        if (isCooldownOp(op)) return applyCooldownOp(code, id, op, defaults);
        const stats = await readMonsterStats(code);
        const next = applyStatsOp(stats[id] ?? {}, op, defaults);
        if (!next) return;
        const memory = statsMemory(code);
        const after = { ...stats, [id]: next };
        if (memory.cloud) {
            try {
                const write = writeMonsterStatsEntry(code, id, next);
                let confirmed = false;
                await acknowledgedWithin(write.then(() => { confirmed = true; }), 5000);
                memory.stats = after;
                if (!confirmed) {
                    // The SDK still owns the write. A transaction started now would
                    // read the old HP and leave the public band stale indefinitely.
                    void write.then(() => republishHealthBand(code, id), e => reportSessionWriteError(code, e));
                    return;
                }
            } catch (e) {
                console.warn('Monster stats write failed', e);
                // Not saved for any reason but the rules: the error reaches the editor and this device's copy stays where it was
                if (!isRefused(e)) throw e;
                memory.stats = after;
                markLocalChange(memory, id, stats[id]);
                fallBackToLocalStats(code);
            }
            if (memory.snapshotLost) statsListeners.forEach(listener => listener());
        } else {
            memory.stats = after;
            markLocalChange(memory, id, stats[id]);
            statsListeners.forEach(listener => listener());
        }
        await republishHealthBand(code, id);
    });
}
/**
 * F6 L17-6a. Call it after the turn has been written (`currentTurn` = `turnId`, round `round`): when that row is a monster with a recharge counter
 * running, sends it the idempotent `cooldown-tick` (so going back and forward again never counts a round twice). `session` must be the GM view
 * (monsters merged with `gmState/monsterStats`, as `watchSession` gives to the GM). No write for a player's row, in a gmless session or on a
 * device that is not the GM's. A failed tick (offline, refused) never blocks the turn change: it is only logged.
 */
export async function tickCooldownsOnTurn(code: string, session: { gmless?: boolean; monsters?: readonly InitiativeEntry[] }, turnId: string, round: number): Promise<void> {
    if (!activeSession()?.gm || session.gmless === true) return;
    const id = cooldownTickTarget(session.monsters || [], turnId, round);
    if (!id) return;
    try { await updateSessionMonsterStats(code, id, { kind: 'cooldown-tick', round }); } catch (e) { console.warn('Recharge counter not updated at the turn change', e); }
}
const isCooldownOp = (op: StatsOp) => op.kind.startsWith('cooldown-');
/**
 * F6 L17-5: a recharge counter operation («Use», turn tick, ready, reset) in ONE transaction: the document is read, the operation applied to what was
 * read and written back atomically, so a second GM device (a «Use» here, a tick there) never overwrites the other (the SDK re-runs the work when the
 * document changed in between). Unlike hit points and AC, which keep the queued write that survives being offline, this one needs the connection:
 * offline the error reaches the caller (the button shows the warning). Rules refusal falls back to this device only, as for the other stats.
 * Runs inside `enqueueStats` (the caller has already checked that the combatant is in the table).
 */
async function applyCooldownOp(code: string, id: string, op: StatsOp, defaults?: CombatantStats): Promise<void> {
    const memory = statsMemory(code);
    if (memory.cloud) {
        try {
            const out: { stats?: StatsMap } = {};
            await runTransaction(db, async tx => {
                const snap = await tx.get(monsterStatsRef(code));
                const stored = snap.exists() ? (snap.data() as MonsterStatsDoc).stats || {} : {};
                memory.stats = stored;
                const next = applyStatsOp(stored[id] ?? {}, op, defaults);
                out.stats = next ? { ...stored, [id]: next } : undefined;
                if (out.stats) tx.set(monsterStatsRef(code), { stats: sessionFields(out.stats), updatedAt: serverTimestamp() });
            });
            if (out.stats) memory.stats = out.stats;
            return;
        } catch (e) {
            console.warn('Monster stats write failed', e);
            if (!isRefused(e)) throw e;
            fallBackToLocalStats(code);
        }
    }
    const applied = applyStatsOp(memory.stats[id] ?? {}, op, defaults);
    if (applied) { markLocalChange(memory, id, memory.stats[id]); memory.stats = { ...memory.stats, [id]: applied }; statsListeners.forEach(listener => listener()); }
}
/**
 * F6 L3: the hit points just changed; when the table shows health to the players, the band on the public entry follows. The table is written
 * only if the band really changed (12 → 11 hit points of 12 does not, 6 → 5 of 12 does). Never fails the stats operation: a failed refresh is
 * only logged, and the next write of the table recomputes the band anyway.
 */
async function republishHealthBand(code: string, id: string) {
    try {
        await editMonsters(code, (monsters, session) => {
            if (!session.showMonsterHealth) return monsters;
            const target = monsters.find(m => m.id === id);
            if (!target || publishedHealthBand({ hp: target.hp, healthHidden: target.healthHidden }, true) === target.healthBand) return monsters;
            return [...monsters];
        });
    } catch (e) {
        console.warn('Health band not refreshed', e);
    }
}
/** F6 L3: the global switch "show the monsters' state of health to the players" (default off). The bands of the whole table are written with it. */
export function setSessionMonsterHealthVisibility(code: string, enabled: boolean): Promise<void> {
    return editMonsters(code, rows => rows, { showMonsterHealth: enabled });
}
/** F6 L3: one combatant hidden from (or shown again to) the players' health view. Only matters while the global switch is on. */
export function setSessionCombatantHealthHidden(code: string, id: string, hidden: boolean): Promise<void> {
    return editMonsters(code, monsters => monsters.map(m => {
        if (m.id !== id) return m;
        const { healthHidden: _old, ...rest } = m;
        return hidden ? { ...rest, healthHidden: true } : rest;
    }));
}
interface TableWrites {
    tail: Promise<void>;
    // An undo already in the queue must still see the preceding drop, even
    // when the reset has stripped its marker from the public document.
    conditions?: { encounter?: number; values: PlayerConditions };
}
const conditionChains = new Map<string, TableWrites>();
/**
 * F6 L4: adds or removes a condition of a table combatant. Conditions are PUBLIC (they stay on the entry in `session.monsters`, so the
 * players read them); the list is read now, changed with `applyConditionOp` (validated value, no duplicates) and the table is written
 * only when it really changed. A combatant no longer in the table writes nothing. Resolves false when there was no such combatant (nothing
 * written), true otherwise (also when the list already was as asked: the answer is «it is there», not «it was written»).
 */
export function updateSessionMonsterConditions(code: string, id: string, op: ConditionOp): Promise<boolean> {
    let found = false;
    return editMonsters(code, rows => {
        const target = rows.find(m => m.id === id);
        found = !!target;
        return target ? setCombatantConditions(rows, id, applyConditionOp(target.conditions, op)) : rows;
    }).then(() => found);
}
/**
 * F6 L17-10: adds or removes an informative condition on a PLAYER row of the tracker. GM only; the list lives in the public session document
 * (`playerConditions`, member uid -> conditions), never in `gmState` and never in the player's sheet. Nothing is written in a gmless session
 * (no GM, and the rules would refuse the field), for a uid that is not a current member, or when the list does not change. Resolves false in
 * the cases where the player cannot carry the condition (no GM, no session, gmless, not a member), true otherwise.
 */
export function updateSessionPlayerConditions(code: string, uid: string, op: ConditionOp): Promise<boolean> {
    const encounter = rollClears(code)?.initiativeClearedAt;
    return serializedTableWrite(code, async queue => {
        await waitForInitiativeClears(code);
        const actor = activeSession();
        if (!actor?.gm) return false;
        const snap = await getDoc(sessionRef(code));
        if (!snap.exists()) return false;
        const data = snap.data() as Session;
        if (data.gmless === true) return false;
        const members = await getDocs(collection(db, 'gmSessions', code, 'members'));
        const memberUids = members.docs.filter(d => inRoster(d.data())).map(d => d.id);
        if (!memberUids.includes(uid)) return false;
        // A reset may have overtaken either read, or even the start of this operation.
        // Keep the change (including a drop), but never write an old turn mark into a new fight.
        await waitForInitiativeClears(code);
        const ended = restoredEncounter(code, encounter) !== restoredEncounter(code, rollClears(code)?.initiativeClearedAt);
        const previous = queue.conditions;
        const source = ended && previous && previous.encounter === encounter ? previous.values : data.playerConditions;
        const values = sanitizePlayerConditions(applyPlayerConditionOp(source, uid, op), memberUids);
        const next = ended ? withoutTurnEndMarks(values) ?? values : values;
        if (!samePlayerConditions(next, data.playerConditions)) {
            const views = [...tableViews.values()].filter(v => v.code === code && v.uid === actor.uid);
            for (const view of views) view.submittedConditions = next;
            try { await changeSession(code, { playerConditions: next }); }
            catch (e) {
                for (const view of views) delete view.submittedConditions;
                throw e;
            }
        }
        queue.conditions = { encounter, values };
        return true;
    });
}
/** One at a time per session: two quick clicks (remove Frightened, add Prone) each read the table after the previous one was written. */
function serializedTableWrite<T>(code: string, work: (queue: TableWrites) => Promise<T>): Promise<T> {
    const queue: TableWrites = conditionChains.get(code) ?? { tail: Promise.resolve() };
    const run = queue.tail.then(() => work(queue));
    // The queue goes on whatever happens to this operation; the caller still gets the rejection
    const finish = () => { if (queue.tail === tail) conditionChains.delete(code); };
    const tail = run.then(finish, finish);
    queue.tail = tail;
    conditionChains.set(code, queue);
    return run;
}
/** Removes a monster from the table, e.g. once it is dead. */
export async function removeSessionMonster(code: string, id: string, order: InitiativeEntry[] = [], manual = false): Promise<void> {
    return editMonsters(code, rows => rows.some(m => m.id === id) ? rows.filter(m => m.id !== id) : rows, { remove: { id, order, manual } });
}
export async function updateSessionPlayerInitiative(code: string, playerUid: string, total: number) {
    // Uids can contain dots. Each device changes just its target, even on an offline replay.
    await updateDoc(sessionRef(code), new FieldPath('manualPlayerInitiatives', playerUid), total, 'updatedAt', serverTimestamp());
}
/**
 * B475: the stored player conditions without the turn-end markers (`droppedAt`), or `null` when none carries one (nothing to write). A new fight
 * starts again from round 1, and a player's id (the uid) is the same across fights: a marker left by the previous one («1:uid») would stop the
 * first turn end of the next fight from lowering Frightened. The monsters need nothing: clearing the initiative removes them from the table.
 */
export function withoutTurnEndMarks(stored: unknown): PlayerConditions | null {
    const map = sanitizePlayerConditions(stored);
    let marked = false;
    const result: PlayerConditions = {};
    for (const [uid, list] of Object.entries(map)) {
        result[uid] = list.map(c => {
            if (c.droppedAt === undefined) return c;
            marked = true;
            const { droppedAt, ...rest } = c;
            void droppedAt;
            return rest;
        });
    }
    return marked ? result : null;
}
/** Measure only on the clearing device, including time queued behind other writes and transaction retries. */
function clearTable(code: string, field: 'initiativeClearedAt' | 'rollsClearedAt', write: (value: number, elapsed: () => ClearDelay) => Promise<void>) {
    const start = performance.now();
    const value = Date.now();
    const elapsed = () => ({ forClear: value, ms: Math.max(0, Math.floor(performance.now() - start)) });
    markQueuedRolls(code, { [field]: value });
    const done = field === 'initiativeClearedAt' ? write(value, elapsed) : serializedTableWrite(code, () => write(value, elapsed));
    return activeSession()?.gm ? trackClear(code, field, value, done) : done;
}
/** Submit both documents before the next click. Firestore orders the following
 * edits and rolls back just this batch on rejection, including the private data. */
export function clearSessionInitiative(code: string): Promise<void> {
    return clearTable(code, 'initiativeClearedAt', async (initiativeClearedAt, elapsed) => {
        const actor = activeSession();
        const view = actor?.code === code ? tableView(code, actor.uid) : undefined;
        let snapshot = view?.snapshot;
        let data = snapshot?.data() as Session | undefined;
        if (!data) {
            try {
                snapshot = await getDoc(sessionRef(code));
                data = snapshot.data() as Session | undefined;
            } catch (e) {
                console.warn('Could not read the player conditions to reset the turn markers:', e);
            }
        }
        const gm = actor?.gm && !data?.gmless;
        // A cached view can stay in the SDK queue indefinitely. Preserve the
        // last server clock until we can measure that wait, including a clear
        // made in the meantime by a second device.
        const offline = gm && (snapshot?.metadata?.fromCache || (typeof navigator !== 'undefined' && navigator.onLine === false));
        const playerConditions = gm && withoutTurnEndMarks(view?.submittedConditions ?? data?.playerConditions);
        const batch = writeBatch(db);
        batch.update(sessionRef(code), {
            monsters: [], currentTurn: '', round: 1, secretRollIds: [], manualPlayerInitiatives: {},
            initiativeClearedAt, updatedAt: serverTimestamp(),
            ...(gm ? {
                hiddenMinions: [],
                ...(!offline && {
                    rolledPlayerInitiatives: {}, initiativeClearedAtServer: serverTimestamp(),
                    initiativeClearedAtServerFor: initiativeClearedAt, initiativeClearDelay: elapsed(),
                }),
            } : {}),
            ...(playerConditions ? { playerConditions } : {}),
        });
        batch.set(manualOrderRef(code), { ids: [], updatedAt: serverTimestamp() });
        if (gm) {
            batch.set(monsterSkillsRef(code), { skills: {}, updatedAt: serverTimestamp() });
            if (statsMemory(code).cloud) batch.set(monsterStatsRef(code), { stats: {}, updatedAt: serverTimestamp() });
        }
        await batch.commit();
        if (!offline || auth.currentUser?.uid !== actor.uid) return;
        // Only repair the clock. Never replay the reset or roll it back if
        // this second write fails. A later clear owns its own clock.
        const ref = sessionRef(code);
        await runTransaction(db, async tx => {
            const current = (await tx.get(ref)).data() as Session | undefined;
            if (current?.initiativeClearedAt !== initiativeClearedAt || current.deleting || current.gmUid !== actor.uid) return;
            const previousCutoff = serverTime(current.initiativeClearedAtServer, current.initiativeClearedAtServerFor, current.initiativeClearDelay);
            tx.update(ref, {
                initiativeClearedAtServer: serverTimestamp(), initiativeClearedAtServerFor: initiativeClearedAt,
                initiativeClearDelay: { ...elapsed(), ...(previousCutoff != null && { previousCutoff }) },
                updatedAt: serverTimestamp(),
            });
        }).catch(error => console.warn('Could not adjust the offline initiative clear time:', error));
    });
}
/** GM only: hides (or shows again) servant rows already played as monsters. One atomic write, the GM views of every device follow it. */
export function setSessionMinionsHidden(code: string, keys: string[], hidden: boolean): Promise<void> {
    return updateDoc(sessionRef(code), { hiddenMinions: hidden ? arrayUnion(...keys) : arrayRemove(...keys), updatedAt: serverTimestamp() });
}
export function clearSessionRolls(code: string, atClick: SessionRoll[]) {
    return clearTable(code, 'rollsClearedAt', async (rollsClearedAt, elapsed) => {
        const ids = new Set(atClick.map(r => r.id));
        const [publicSnap, gmSnap, secretSnap] = await Promise.all([
            getDocsFromServer(query(collection(db, 'gmSessions', code, 'rolls'), orderBy('createdAt'))),
            getDocsFromServer(collection(db, 'gmSessions', code, 'gmRolls')),
            getDocsFromServer(collection(db, 'gmSessions', code, 'rollSecrets'))
        ]);
        // The server reads can already include later throws. Delete only the
        // rolls seen at the click, together with their private skill documents.
        const rolls = publicSnap.docs.filter(d => ids.has(d.id)).map(d => d.data() as SessionRoll);
        await runTransaction(db, async tx => {
            const snap = await tx.get(sessionRef(code));
            if (!snap.exists()) throw new Error(SESSION_MISSING);
            const session = readSession(snap.data() as Session);
            const uids = new Set([...Object.keys(session.rolledPlayerInitiatives ?? {}), ...rolls.filter(r => r.kind === 'initiative' && !r.monsterId && !r.groupResult).map(r => r.uid)]);
            // Read membership in this transaction too: a concurrent removal invalidates the snapshot.
            const snapshots = await Promise.all([...uids].map(uid => tx.get(doc(db, 'gmSessions', code, 'members', uid))));
            const members = snapshots.filter(m => m.exists() && inRoster(m.data())).map(m => m.data() as Member);
            const latest = latestInitiatives(rolls, session.initiativeClearedAt, session.rolledPlayerInitiatives, session.initiativeClearedAtServer, members);
            const rolledPlayerInitiatives = Object.fromEntries(members.filter(m => latest.has(m.uid)).map(m => {
                const { total, timestamp, initiativeClearedAt } = latest.get(m.uid)!;
                return [m.uid, { total, timestamp, initiativeClearedAt, characterId: m.characterId }];
            }));
            tx.update(sessionRef(code), {
                rollsClearedAt, rollsClearedAtServer: serverTimestamp(), rollsClearedAtServerFor: rollsClearedAt, rollsClearDelay: elapsed(),
                rolledPlayerInitiatives: sessionFields(rolledPlayerInitiatives), secretRollIds: [], updatedAt: serverTimestamp(),
            });
            for (const log of [publicSnap, gmSnap, secretSnap]) log.docs.forEach(d => { if (ids.has(d.id)) tx.delete(d.ref); });
        });
    });
}
/** The only exit button ("Disconnect"; /join, mobile menu, session panel): this device only. The player stops being in the session here
 *  (it can rejoin without duplicating itself) but STAYS in the roster and the initiative, like after a sudden drop or a logout:
 *  resuming a fight later. Only the GM removes a player (`removeSessionMember`). The legacy `left` flag of older versions is still hidden by watchMembers. */
export async function leaveSession() {
    const s = activeSession();
    const rollerName = s && !s.gm ? presenceName(s.uid) : '';
    activateSession(null);
    if (s && !s.gm) await updateDoc(doc(db, 'gmSessions', s.code, 'members', s.uid), { rollerName, connected: false, updatedAt: serverTimestamp() });
}
/** GM only (firestore.rules: members delete): the player disappears from roster and initiative, and its client notices (see watchOwnMembership).
 *  It can rejoin by hand with the code. */
export async function removeSessionMember(code: string, memberUid: string, order: InitiativeEntry[] = [], manual = false): Promise<void> {
    // «Elimina sessione» cannot list a removed member: its uid stays on the table, so its pending gifts are still found.
    // One batch: a player is never gone from the roster without that trace.
    const removal = writeBatch(db);
    removal.update(sessionRef(code), { removedUids: arrayUnion(memberUid), updatedAt: serverTimestamp() });
    removal.delete(doc(db, 'gmSessions', code, 'members', memberUid));
    await removal.commit();
    // In the table queue: it must not interleave with a condition write of the same session (F6 L17-10 keeps `playerConditions` in this document)
    await serializedTableWrite(code, async () => {
        const snap = await getDoc(sessionRef(code));
        if (!snap.exists()) return;
        const data = snap.data() as StoredSession;
        const turn = turnAfterRemoval(order, data.currentTurn, memberUid, manual);
        const patch = sessionAfterMemberRemoval({ ...data, currentTurn: undefined }, memberUid);
        const fields: unknown[] = [];
        if (patch?.manualPlayerInitiatives) fields.push(new FieldPath('manualPlayerInitiatives', memberUid), deleteField());
        if (data.rolledPlayerInitiatives?.[memberUid]) fields.push(new FieldPath('rolledPlayerInitiatives', memberUid), deleteField());
        if (patch?.playerConditions) fields.push(new FieldPath('playerConditions', memberUid), deleteField());
        if (patch?.hiddenPlayers) fields.push('hiddenPlayers', arrayRemove(memberUid));
        if (turn.currentTurn !== undefined) fields.push('currentTurn', turn.currentTurn);
        if (fields.length) await updateDoc(sessionRef(code), 'updatedAt', serverTimestamp(), ...fields);
    });
}
// A player removed by the GM: its member document is gone. The local session is dropped for good (no automatic rejoin on reload).
let membershipStop: (() => void) | null = null;
let membershipKey = '';
function syncMembershipWatch() {
    const s = activeSession();
    // Loading the queue itself announces pf2e-session. A failed join has
    // no active session and must survive that first announcement.
    if (pendingJoinNotice?.failed
        ? s || auth.currentUser?.uid !== pendingJoinNotice.uid
        : s?.gm || s?.uid !== pendingJoinNotice?.uid || s?.code !== pendingJoinNotice?.code) pendingJoinNotice = null;
    if (s) {
        lastActive = s;
        announced.delete(s.code);
    }
    const key = s && !s.gm ? `${s.code}/${s.uid}` : '';
    if (key === membershipKey) return;
    membershipStop?.(); membershipStop = null; membershipKey = key;
    if (!s || s.gm) return;
    membershipStop = onSnapshot(doc(db, 'gmSessions', s.code, 'members', s.uid), WITH_SERVER_ANSWER, snap => {
        // A cache-only miss (offline, still loading) proves nothing: only the server saying "gone" does.
        if (snap.exists() || snap.metadata.fromCache) return;
        void dropLostMembership(s.code);
    }, () => { /* rules/network: the heartbeat and roll errors already report it */ });
}
/** The player's member document is gone: removed by the GM, or the whole session was deleted. The session is dropped at once, the notice says which. */
async function dropLostMembership(code: string) {
    const s = activeSession();
    // Another table is active by now (another tab of this browser): leave it alone
    if (announced.has(code) || s?.code !== code) return;
    const audience = lastActive;
    activateSession(null);
    const state = await serverState(code);
    if (lastActive !== audience || activeSession()) return;
    if (state === 'gone' || state === 'deleting') dropDeletedSession(code);
    else announceEnd(code, state === 'here' ? 'removed' : 'left');
}
/** True when a failure is only the consequence of the GM removing this player (permission-denied while its member document is gone) or of
 *  the session being deleted: the player is then dropped and the notice already says why (the GM of a table being deleted reads it on the
 *  panel), so no error must be shown. Resolves false for anything else. */
export async function isRemovalFailure(code: string, e: unknown): Promise<boolean> {
    const s = activeSession();
    if (!s || s.code !== code) return true; // session already dropped (removal, disconnect): nothing left to warn about
    const reason = (e as { code?: string } | null)?.code;
    // While this device is deleting, losing access (or the document) is expected; anything else is still an error
    if (deletingHere.has(code)) return reason === 'permission-denied' || reason === 'not-found';
    if (reason !== 'permission-denied') return false;
    const left = () => {
        const current = activeSession();
        return current?.code !== code || current.uid !== s.uid;
    };
    try {
        const state = await serverState(code);
        if (left()) return true;
        if (state === 'deleting' && s.gm) return true;
        if (state === 'gone' || state === 'deleting') { dropDeletedSession(code); return true; }
        if (s.gm) return false;
        // Even a server-source getDoc can reuse the view of a live listener
        // which has not seen the removal yet. A transaction reads independently.
        const ref = doc(db, 'gmSessions', code, 'members', s.uid);
        const snap = await confirmedWithin(runTransaction(db, tx => tx.get(ref)), SERVER_STATE_TIMEOUT_MS);
        if (left()) return true;
        if (!saysGone(snap)) return false;
        activateSession(null);
        announceEnd(code, state === 'here' ? 'removed' : 'left');
        return true;
    } catch { return left(); }
}
function reportSessionWriteError(code: string, e: unknown, label?: string) {
    void isRemovalFailure(code, e).then(removed => {
        if (label && (!removed || (e as { code?: string } | null)?.code !== 'permission-denied')) console.error(label, e);
        if (!removed) window.dispatchEvent(new Event('pf2e-session-error'));
    });
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pf2e-session', syncMembershipWatch);
    // Other tabs change the shared slot without calling activateSession on this page.
    window.addEventListener('storage', (event: StorageEvent) => {
        if (event.key === SESSION_END_KEY && event.newValue) {
            let signal;
            try { signal = JSON.parse(event.newValue); } catch { return; }
            if (signal?.uid === lastActive?.uid && ['removed', 'deleted', 'left'].includes(signal?.reason) && !deletingHere.has(signal.code)) {
                announceEnd(signal.code, signal.reason, false);
            }
            return;
        }
        if (event.key !== null && event.key !== ACTIVE_SESSION_KEY) return;
        entryVersion++;
        refreshSessionSlotsFromStorage(event.key);
        window.dispatchEvent(new Event('pf2e-session'));
    });
    syncMembershipWatch();
}
// IndexedDB persists pending Firestore mutations across reloads and tab closure. The SDK
// resumes sending them when the app is open and online; no code runs in a closed tab.
// A synchronous durable outbox also covers closing before Firestore finishes its IDB write.
export const OUTBOX = 'pf2e-session-roll-outbox';
type Queued = { code: string; roll: SessionRoll; clearedBySender?: SessionRoll['clearedBySender'] };
// A retry can belong to a different table or character. Only the original PG or GM may sign the roll.
function rollSenderName(gm: boolean, characterName: unknown): string | undefined {
    if (gm) return 'GM';
    return typeof characterName === 'string' && characterName.trim() ? characterName : undefined;
}
// B606: when the outbox cannot be written (storage full or blocked) the queue lives in memory, so the roll is still sent while the page stays
// open; `safeSetItem` raises the common save-error notice and the notice's retry rewrites the current queue. A write that works clears it.
let outboxInMemory: Queued[] | null = null;
function queue(): Queued[] {
    // The notice's retry (retryCustomSaves) writes the queue through safeSetItem without telling us: once the key is no longer failed the storage
    // holds the queue again, so drop the memory copy and read the storage (rolls queued by another tab included, none overwritten by the next save).
    if (outboxInMemory && !getFailedCustomKeys().includes(OUTBOX)) outboxInMemory = null;
    if (outboxInMemory) return outboxInMemory;
    try {
        const items = JSON.parse(localStorage.getItem(OUTBOX) || '[]') as Queued[];
        for (const { roll } of items) {
            const name = rollSenderName(roll.rollerName === 'GM', roll.characterName);
            if (name) roll.rollerName = name;
            else delete roll.rollerName;
        }
        return items;
    } catch { return []; }
}
/** Never throws. False when the queue could not be written to storage (it stays in memory and the notice is raised). */
function saveQueue(items: Queued[]): boolean {
    const written = safeSetItem(OUTBOX, JSON.stringify(items), () => JSON.stringify(outboxInMemory ?? items));
    outboxInMemory = written ? null : items;
    return written;
}
const sending = new Map<string, Queued>();
// Only this outbox proves the order. Bind the proof to the exact clear so a
// rejected write cannot hide a roll. Keep it across retries and page reloads.
function markQueuedRolls(code: string, clear: NonNullable<Queued['clearedBySender']>) {
    const actor = activeSession();
    if (!actor || actor.code !== code) return;
    const items = queue();
    let changed = false;
    for (const item of items) {
        if (item.code !== code || item.roll.uid !== actor.uid) continue;
        if (clear.initiativeClearedAt !== undefined && item.roll.kind !== 'initiative') continue;
        item.clearedBySender = { ...item.clearedBySender, ...clear };
        const pending = sending.get(item.roll.id);
        if (pending) {
            pending.clearedBySender = item.clearedBySender;
            // At a GM-less table the player's write is already in the SDK queue.
            // Follow it with the proof before resetting, keeping createdAt intact.
            if (!actor.gm) {
                const ref = doc(db, 'gmSessions', code, 'rolls', item.roll.id);
                void updateDoc(ref, {
                    clearedBySender: item.clearedBySender, updatedAt: serverTimestamp(),
                }).catch(async e => {
                    // A refused roll already reports its own error. Rules may
                    // return permission-denied for an update of a missing roll.
                    if (e?.code === 'not-found' || activeSession()?.uid !== actor.uid) return;
                    if (e?.code === 'permission-denied') {
                        try {
                            if (!(await confirmedWithin(getDocFromServer(ref), SERVER_STATE_TIMEOUT_MS)).exists()) return;
                        } catch { /* No proof of absence: keep the error. */ }
                    }
                    reportSessionWriteError(code, e);
                });
            }
        }
        changed = true;
    }
    if (changed) saveQueue(items);
}
async function writeSessionRoll(item: Queued) {
    const groupRoll = !!item.roll.groupResult && item.roll.kind === 'initiative' && item.roll.visibility === 'public';
    const monsterRoll = !!item.roll.monsterId && item.roll.kind === 'initiative';
    const clears = pendingRollClears(item.code, item.roll);
    // Project the public row immediately, but never commit it into the array
    // the pending reset is about to replace. A rejected reset still lets it through.
    const send = async (pending?: PendingEdit) => {
        if (clears.length) await Promise.allSettled(clears.map(c => c.done));
        return publishSessionRoll(item, groupRoll, monsterRoll, pending);
    };
    if ((groupRoll || monsterRoll) && item.roll.visibility === 'public' && [...tableViews.values()].some(v => v.code === item.code && v.uid === item.roll.uid)) {
        return queueMonsterEdit(item.code, (rows, state) => {
            const roll = afterRejectedClear(item.code, item.roll);
            const current = rollClears(item.code)?.initiativeClearedAt;
            const view = current !== undefined && roll.initiativeClearedAt === current
                ? { ...state, initiativeClearedAt: current } : state;
            return applyMonsterRoll(rows, view, { ...roll, clearedBySender: item.clearedBySender, createdAt: null }, groupRoll);
        }, { publishingRoll: true }, send);
    }
    return send();
}

function applyMonsterRoll(current: InitiativeEntry[], state: Session, roll: SessionRoll, groupRoll: boolean) {
    return groupRoll
        ? syncGroupInitiative(current, roll, state.initiativeClearedAt, state.initiativeClearedAtServer)
        : keepTableNames(current, syncMonsterInitiative(current, roll, state.initiativeClearedAt, state.initiativeClearedAtServer), roll.id);
}

async function publishSessionRoll(item: Queued, groupRoll: boolean, monsterRoll: boolean, pending?: PendingEdit) {
    const throwRoll = afterRejectedClear(item.code, item.roll);
    const ref = doc(db, 'gmSessions', item.code, item.roll.visibility === 'gm' ? 'gmRolls' : 'rolls', item.roll.id);
    // B296/BF5b: an initiative skill never goes in the documents every member reads (`rolls`, `session.monsters`).
    const { publicRoll, secret } = splitRollSecret(throwRoll);
    // A monster transaction can wait offline while this device clears the table.
    const metadata = () => item.clearedBySender ? { clearedBySender: item.clearedBySender } : {};
    const payload = { ...sessionFields(publicRoll), ...metadata(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    const secretRef = doc(db, 'gmSessions', item.code, 'rollSecrets', item.roll.id);
    const secretPayload = secret ? { ...sessionFields(secret), createdAt: serverTimestamp(), updatedAt: serverTimestamp() } : undefined;
    if (!groupRoll && !monsterRoll) {
        // A private group roll also gets corrected after the 3D throw. Keep keptSecret on the same document.
        if (item.roll.visibility === 'gm' && item.roll.kind === 'initiative') return setDoc(ref, payload, { merge: true });
        if (!secretPayload) return setDoc(ref, payload);
        const batch = writeBatch(db);
        batch.set(ref, payload);
        batch.set(secretRef, secretPayload);
        return batch.commit();
    }
    // Missing or stale snapshot: createdAt is only available AFTER committing the log.
    // Re-read both documents together then, so a concurrent clear wins. Keep
    // the outbox entry until both commits succeed.
    const publish = (readReceipt: boolean) => runTransaction(db, async tx => {
        if (pending) pending.written = undefined;
        const session = await tx.get(sessionRef(item.code));
        if (!session.exists()) return;
        const skillsSnap = await tx.get(monsterSkillsRef(item.code));
        const state = readSession(session.data() as Session);
        const deferred = throwRoll.initiativeClearedAt !== state.initiativeClearedAt && state.initiativeClearedAtServer != null;
        const receipt = readReceipt || deferred ? await tx.get(ref) : undefined;
        if (readReceipt && !receipt?.exists()) return;
        const roll = { ...throwRoll, ...metadata(), ...(receipt?.exists() ? { createdAt: receipt.data().createdAt } : {}) };
        if (!readReceipt) {
            const data = { ...payload, ...metadata(), createdAt: roll.createdAt ?? payload.createdAt };
            if (item.roll.visibility === 'gm') tx.set(ref, data, { merge: true });
            else tx.set(ref, data);
            if (secretPayload) tx.set(secretRef, secretPayload);
        }
        if (deferred && !roll.createdAt) return true;
        const current = mergeMonsterSkills(state.monsters || [], skillsSnap.exists() ? (skillsSnap.data() as MonsterSkillsDoc).skills : undefined);
        const monsters = applyMonsterRoll(current, state, roll, groupRoll);
        if (monsters !== current) {
            const split = splitMonsterSkills(monsters);
            const written = sessionFields(split.monsters);
            if (pending) pending.written = written;
            tx.update(sessionRef(item.code), { monsters: written, updatedAt: serverTimestamp() });
            tx.set(monsterSkillsRef(item.code), { skills: sessionFields(split.skills), statsEdits: skillsSnap.data()?.statsEdits ?? {}, updatedAt: serverTimestamp() });
        }
    });
    if (await publish(false)) await publish(true);
}
export function flushSessionRolls() {
    for (const queued of queue()) {
        if (queued.roll.uid !== auth.currentUser?.uid || sending.has(queued.roll.id)) continue;
        // A `gm` roll stuck in the outbox of someone who is not the GM (a session with no GM) would be refused forever: it goes out as public
        const item = queued.code === activeSession()?.code ? { ...queued, roll: sessionRollForSender(queued.roll, activeSession()!.gm) } : queued;
        sending.set(item.roll.id, item);
        // Deterministic document ID means retries replace the same roll, never append duplicates.
        let saved = false;
        void writeSessionRoll(item)
            .then(() => {
                // A correction queued during this request must survive its completion.
                // (compared with the entry as it sits in the queue: a roll sent as public from a stuck `gm` one is still queued as `gm`)
                saveQueue(queue().filter(q => q.code !== queued.code || JSON.stringify(q.roll) !== JSON.stringify(queued.roll)));
                saved = true;
            })
            .catch(e => reportSessionWriteError(item.code, e, 'Session roll pending'))
            .finally(() => {
                sending.delete(item.roll.id);
                if (saved && queue().some(q => q.roll.id === item.roll.id)) flushSessionRolls();
            });
    }
}
export function shareSessionRoll(roll: DiceRoll & Partial<MonsterRollMetadata>, visibilityOverride?: 'public' | 'gm', source?: 'tracked') {
    const s = activeSession(); if (!s) return;
    if (roll.monsterId && !s.gm) return;
    // FL-F1: the GM closed the table. A player's roll stays on this device (never queued, so it does not go out if the GM reopens) and the dice
    // window says so. Rolls queued while the table was open (offline) still go out: they belong to the game. Server side: proposal in fix-fuori-lista-o3.md
    if (!s.gm && knownClosed.get(s.code) === true) {
        window.dispatchEvent(new CustomEvent(SESSION_ROLL_NOT_SENT, { detail: { rollId: roll.id } }));
        return;
    }
    // Direct throws bypass addRoll. Tracked throws (including old saved dice)
    // must never pick up a newer clear at publication time.
    if (!source) roll = { ...rollClears(s.code), ...roll };
    // One 3D throw of the GM for several groups: one log roll per group, with the physical value of its die
    if (roll.groupInitiative) {
        if (s.gm && roll.id) expandGroupInitiativeRoll({ ...roll, id: roll.id }).forEach(part => shareSessionRoll(part, visibilityOverride, 'tracked'));
        return;
    }
    const stored = s.gm ? null : readSessionMember();
    const member = stored?.uid === s.uid ? stored : null;
    const characterName = s.gm ? roll.monsterName || roll.label || 'GM' : member?.characterName || '';
    const visibility = resolveRollVisibility({ isGm: s.gm, requested: roll.visibility, override: visibilityOverride });
    const item: Queued = { code: s.code, roll: sessionRollPayload(roll, {
        uid: s.uid, rollerName: rollSenderName(s.gm, characterName), characterName,
        characterId: !s.gm && roll.kind === 'initiative' ? member?.characterId : undefined,
        perception: member?.perception || 0, visibility,
    }) };
    const waiting = queue().map(q => ({ ...q, id: q.roll.id }));
    // A correction of a queued roll is still the same throw.
    const previous = waiting.find(q => q.code === s.code && q.roll.uid === s.uid && q.id === item.roll.id);
    if (previous?.clearedBySender) item.clearedBySender = previous.clearedBySender;
    saveQueue(deduplicateRolls([...waiting, { ...item, id: item.roll.id }]));
    flushSessionRolls();
}

/** Generate without publishing first: addRoll then shares exactly once, using the
 * selected visibility instead of the provider's default GM visibility.
 */
export function rollSessionMonster(
    dice: { rollDiceWithResults: (formula: string, label?: string) => DiceRoll; addRoll: (roll: DiceRoll) => void },
    monster: GMMonster,
    name: string,
    formula: string,
    label: string,
    isSecret: boolean,
    initiative?: MonsterInitiativeCheck,
    labelParts?: DiceRoll['labelParts']
) {
    const rolled = dice.rollDiceWithResults(formula, label);
    const prepared = prepareMonsterRoll(labelParts ? { ...rolled, labelParts } : rolled, monster, name, isSecret ? 'gm' : 'public', initiative);
    // UX-02: initiative from the GM panel goes straight to the tracker and the log: no full-screen dice window to close for every monster
    // (only with a GM table to show it: without a session the window is the only place where the result appears)
    const result = initiative && activeSession()?.gm ? { ...prepared, manual: true, quiet: true } : prepared;
    dice.addRoll(result);
    return result;
}

/** Another client may have restored an email on the server even when our
 * local copy is clean. Always send the name, never the rest of this sheet. */
function presenceName(uid: string) {
    const stored = readSessionMember();
    const member = stored?.uid === uid ? stored : null;
    const { rollerName } = memberNames(uid, member?.characterName, auth.currentUser?.displayName);
    if (member && member.rollerName !== rollerName) sessionMemberSlot().write(JSON.stringify({ ...member, rollerName }));
    return rollerName;
}

/** Presence is a heartbeat lease: closed/offline tabs expire after 90 seconds. */
export function heartbeatSession() {
    const s = activeSession(); if (!s || s.gm) return;
    void updateDoc(doc(db, 'gmSessions', s.code, 'members', s.uid), { rollerName: presenceName(s.uid), connected: true, updatedAt: serverTimestamp() })
        .catch(e => reportSessionWriteError(s.code, e, 'Session presence unavailable'));
}

/**
 * The Commander signals a tactic that gives allies a reaction (utils/tacticSignal.ts): written on the player's OWN member document, which the
 * other members read. `n` changes at every send so the same tactic signaled twice is two notices.
 */
export function sendTacticSignal(tacticId: string) {
    const s = activeSession(); if (!s || s.gm) return;
    // Il turno che la scheda sta seguendo: chi riceve chiude l'avviso quando la sessione lo lascia
    const now = getSessionTurn();
    const turn = now?.code === s.code && now.running ? { turn: `${now.round}|${now.currentTurn}` } : {};
    void updateDoc(doc(db, 'gmSessions', s.code, 'members', s.uid), { rollerName: presenceName(s.uid), tacticSignal: { tactic: tacticId, n: crypto.randomUUID().slice(0, 13), ...turn }, updatedAt: serverTimestamp() })
        .catch(e => reportSessionWriteError(s.code, e, 'Tactic signal failed'));
}

/** Publish the selected sheet's current values without replacing presence or creation time. */
export function publishSessionCharacter(stats: SessionCharacterStats) {
    const s = activeSession(); if (!s || s.gm) return;
    const member = readSessionMember();
    if (!member || member.uid !== s.uid) return;
    updateSessionCharacter(s, { ...stats, ...memberNames(s.uid, stats.characterName, auth.currentUser?.displayName), characterId: member.characterId }, member);
}
function missingDefenseFields(stats: SessionCharacterStats, previous?: Member) {
    const removed = (['perceptionDC', 'skillDCs', 'skillDCsNoArmor', 'dcNotes'] as const).filter(k => (!previous || k in previous) && !(k in stats));
    return { removed, deletions: Object.fromEntries(removed.map(k => [k, deleteField()])) };
}
function updateSessionCharacter(s: ActiveSession, stats: SessionCharacterStats & Pick<Member, 'characterId' | 'rollerName'>, previous?: Member) {
    // F7 L2: `offers` sempre presente (anche `[]`), cosi' un'offerta ritirata sparisce dal documento del membro; lo stesso per `minions`
    const previousNames = namesForSheet(stats, previous);
    const payload = { ...stats, previousNames, offers: stats.offers ?? [], minions: stats.minions ?? [] };
    // CD difensive opzionali (perceptionDC, skillDCs, dcNotes): presenti solo se una regola `*-dc` le tocca; se non servono piu' si cancellano dal documento
    // Al cambio di PG cancellare anche le CD assenti dalla copia locale. Per le modifiche allo stesso PG bastano quelle pubblicate prima.
    const { removed, deletions } = missingDefenseFields(stats, previous);
    const local = { ...previous, ...payload };
    for (const key of removed) delete local[key];
    void updateDoc(doc(db, 'gmSessions', s.code, 'members', s.uid), { ...sessionFields(payload), ...deletions, updatedAt: serverTimestamp() })
        .catch(e => reportSessionWriteError(s.code, e, 'Session character update failed'));
    sessionMemberSlot().write(JSON.stringify(local));
}
