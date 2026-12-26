/**
 * Short share links: a snapshot of the character stored in Firestore, `shares/{shortId}`, opened as `/#s=<id>`.
 *
 * - The stored payload is the same string a long link carries (`v1.<base64url(deflate-raw(json))>`), so reading it
 *   back goes through decodeSharePayload (same validation, same migrations).
 * - Creating needs a Google login (rules: ownerUid == auth.uid); reading is public by id (get, never list) until
 *   `expiresAt`, which the rules check. Expired documents are removed by the app: creating a new link purges the
 *   owner's expired shares (purgeExpiredSharesForCurrentUser; no TTL policy, the Spark plan has none).
 * - Nothing here is needed by the long link: every failure falls back to it.
 */
import {
    Timestamp, collection, deleteDoc, doc, getDocFromServer, getDocs, limit, query, serverTimestamp, setDoc, where,
} from 'firebase/firestore';
import type { Character } from '../types';
import { auth, db } from './firebase';
import {
    MAX_SHARE_PAYLOAD_CHARS, ShareLinkError, buildShortShareUrl, decodeSharePayload, encodeSharePayload,
    generateShortShareId, isShortShareId,
} from '../utils/shareLink';

export const SHARES_COLLECTION = 'shares';
/** Lifetime of a short link. The rules accept at most 31 days from the server time (clock skew margin). */
export const SHARE_TTL_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Retries on an id collision (the rules deny an overwrite: a collision shows up as permission-denied). */
const MAX_ID_ATTEMPTS = 3;

export type ShortShareCreateErrorCode = 'not-signed-in' | 'too-large' | 'offline' | 'failed';
export type ShortShareReadErrorCode = 'not-found' | 'offline' | 'invalid' | 'too-large' | 'unsupported';

export class ShortShareCreateError extends Error {
    constructor(public readonly code: ShortShareCreateErrorCode, message?: string) {
        super(message ?? code);
        this.name = 'ShortShareCreateError';
    }
}

export class ShortShareReadError extends Error {
    constructor(public readonly code: ShortShareReadErrorCode, message?: string) {
        super(message ?? code);
        this.name = 'ShortShareReadError';
    }
}

export interface ShortShareResult {
    id: string;
    url: string;
    expiresAt: Date;
}

function errorCodeOf(error: unknown): string {
    return typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
}

function isNetworkError(error: unknown): boolean {
    const code = errorCodeOf(error);
    return code === 'unavailable' || code === 'deadline-exceeded'
        || code === 'auth/network-request-failed'
        || (typeof navigator !== 'undefined' && navigator.onLine === false);
}

/**
 * Store a snapshot of the character and return its short link. Throws ShortShareCreateError:
 * 'not-signed-in' (no Google login), 'too-large' (payload over the allowed size), 'offline', 'failed'.
 */
export async function createShortShare(character: Character): Promise<ShortShareResult> {
    const user = auth.currentUser;
    if (!user) throw new ShortShareCreateError('not-signed-in');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ShortShareCreateError('offline');

    const payload = await encodeSharePayload(character);
    if (payload.length > MAX_SHARE_PAYLOAD_CHARS) throw new ShortShareCreateError('too-large');

    const expiresAt = new Date(Date.now() + SHARE_TTL_DAYS * DAY_MS);
    let lastError: unknown;
    for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
        const id = generateShortShareId();
        try {
            await setDoc(doc(db, SHARES_COLLECTION, id), {
                id,
                ownerUid: user.uid,
                createdAt: serverTimestamp(),
                expiresAt: Timestamp.fromDate(expiresAt),
                payload,
            });
            // Fire-and-forget cleanup of the owner's expired shares (no TTL policy on the free plan)
            void purgeExpiredSharesForCurrentUser();
            return { id, url: buildShortShareUrl(id), expiresAt };
        } catch (error) {
            lastError = error;
            // permission-denied: most likely an id collision (create over an existing document): try another id
            if (errorCodeOf(error) === 'permission-denied') continue;
            break;
        }
    }
    if (isNetworkError(lastError)) throw new ShortShareCreateError('offline');
    throw new ShortShareCreateError('failed', errorCodeOf(lastError));
}

const PURGE_BATCH = 50;

/**
 * Delete the signed-in user's expired shares. Never throws (errors only go to the console).
 * The query filters on ownerUid only and checks `expiresAt` client-side: adding `expiresAt < now` would need a
 * composite index (equality + range on different fields) that has to be deployed separately.
 */
export async function purgeExpiredSharesForCurrentUser(): Promise<void> {
    try {
        const user = auth.currentUser;
        if (!user) return;
        const snap = await getDocs(query(
            collection(db, SHARES_COLLECTION), where('ownerUid', '==', user.uid), limit(PURGE_BATCH),
        ));
        const now = Date.now();
        const expired = snap.docs.filter(d => {
            const exp = d.data().expiresAt;
            return exp instanceof Timestamp && exp.toMillis() <= now;
        });
        await Promise.all(expired.map(d => deleteDoc(d.ref)));
    } catch (error) {
        console.warn('[shareCloud] purge of expired shares failed', error);
    }
}

/** Delete a snapshot created by the signed-in user (the rules deny anyone else). */
export async function deleteShortShare(id: string): Promise<void> {
    if (!isShortShareId(id)) return;
    await deleteDoc(doc(db, SHARES_COLLECTION, id));
}

/**
 * Read the character of a short link. Throws ShortShareReadError: 'not-found' (unknown id, expired or deleted: the
 * rules answer both the same way), 'offline', or the decode errors 'invalid' | 'too-large' | 'unsupported'.
 */
export async function readShortShare(id: string): Promise<Character> {
    if (!isShortShareId(id)) throw new ShortShareReadError('not-found');
    let data: Record<string, unknown> | undefined;
    try {
        // From the server: a cached copy must not outlive the expiry check of the rules
        const snap = await getDocFromServer(doc(db, SHARES_COLLECTION, id));
        data = snap.exists() ? snap.data() : undefined;
    } catch (error) {
        if (isNetworkError(error)) throw new ShortShareReadError('offline');
        // permission-denied (expired / missing document) and anything else the rules refuse
        throw new ShortShareReadError('not-found');
    }
    if (!data) throw new ShortShareReadError('not-found');
    const expiresAt = data.expiresAt;
    if (expiresAt instanceof Timestamp && expiresAt.toMillis() <= Date.now()) throw new ShortShareReadError('not-found');
    if (typeof data.payload !== 'string') throw new ShortShareReadError('invalid');
    try {
        return await decodeSharePayload(data.payload);
    } catch (error) {
        throw new ShortShareReadError(error instanceof ShareLinkError ? error.code : 'invalid');
    }
}
