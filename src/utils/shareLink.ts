/**
 * Share links: serialise a character into a URL and read it back.
 *
 * Formats of the payload (the value of `share`):
 *  - `v1.<base64url(deflate-raw(utf8(json)))>`  current format, compressed (needs CompressionStream)
 *  - `v0.<base64url(utf8(json)))>`              same, uncompressed: only produced by browsers without CompressionStream
 *  - anything else                              LEGACY: `btoa(encodeURIComponent(json))`, produced by older versions
 *
 * New links carry the payload in the URL FRAGMENT (`/#share=v1.…`): it is never sent to the server (no access
 * logs, no Firebase Hosting limits) and browsers accept much longer fragments than query strings. Old links with
 * `?share=` keep importing.
 *
 * This module is deliberately light (no game data): it is loaded at app start to detect an incoming link.
 */
import { readBundledCharacter, withUsedCustomDefinitions } from './customPack';
import { Character, createEmptyCharacter, migrateCharacter } from '../types';
import { generateId } from './uuid';

export const SHARE_PARAM = 'share';
/** Fragment parameter of a SHORT link (`/#s=<id>`): the id of a snapshot stored in the cloud (see services/shareCloud.ts). */
export const SHORT_SHARE_PARAM = 's';
export const SHORT_SHARE_ID_LENGTH = 10;
/** Same shape the Firestore rules accept for the id of a `shares/{id}` document. */
export const SHORT_SHARE_ID_PATTERN = /^[A-Za-z0-9]{8,12}$/;
/** Above this URL length many chat apps / mail clients cut or break links: the UI warns and suggests JSON export. */
export const SHARE_URL_WARN_LENGTH = 2000;
/** Largest payload accepted from a URL (characters). A real compressed sheet is a few KB. */
export const MAX_SHARE_PAYLOAD_CHARS = 400_000;
/** Legacy links were not compressed: allow a larger payload for them. */
const MAX_LEGACY_PAYLOAD_CHARS = 3_000_000;
/** Largest decoded JSON accepted (bytes): guards against decompression bombs. */
export const MAX_SHARE_JSON_BYTES = 8 * 1024 * 1024;

export type ShareLinkErrorCode = 'too-large' | 'invalid' | 'unsupported';

export class ShareLinkError extends Error {
    constructor(public readonly code: ShareLinkErrorCode, message?: string) {
        super(message ?? code);
        this.name = 'ShareLinkError';
    }
}

// ---------------------------------------------------------------------------------------------
// base64url helpers
// ---------------------------------------------------------------------------------------------

function bytesToBase64Url(bytes: Uint8Array): string {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(text: string): Uint8Array {
    if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new ShareLinkError('invalid');
    const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    let binary: string;
    try {
        binary = atob(padded);
    } catch {
        throw new ShareLinkError('invalid');
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

// ---------------------------------------------------------------------------------------------
// compression (native streams, no dependency)
// ---------------------------------------------------------------------------------------------

function canCompress(): boolean {
    try {
        return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'
            && typeof Blob === 'function' && !!new CompressionStream('deflate-raw');
    } catch {
        return false;
    }
}

async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflateRaw(bytes: Uint8Array, maxBytes: number): Promise<Uint8Array> {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const parts: Uint8Array[] = [];
    let total = 0;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.length;
            if (total > maxBytes) {
                await reader.cancel().catch(() => undefined);
                throw new ShareLinkError('too-large');
            }
            parts.push(value);
        }
    } catch (error) {
        if (error instanceof ShareLinkError) throw error;
        throw new ShareLinkError('invalid');
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}

// ---------------------------------------------------------------------------------------------
// content reduction
// ---------------------------------------------------------------------------------------------

function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
        const other = b as unknown[];
        return a.length === other.length && a.every((v, i) => deepEqual(v, other[i]));
    }
    const ra = a as Record<string, unknown>;
    const rb = b as Record<string, unknown>;
    const keys = Object.keys(ra).filter(k => ra[k] !== undefined);
    const otherKeys = Object.keys(rb).filter(k => rb[k] !== undefined);
    return keys.length === otherKeys.length && keys.every(k => deepEqual(ra[k], rb[k]));
}

/**
 * Fields never reduced: `migrateCharacter` reads them from the raw data, where a missing value is NOT the default
 * (currency: a missing coin is zero, "do not add starting gold"; dropping gp 15 would import as 0 gp).
 * A missing customBackgroundGrantMigrated makes the sheet eligible for legacy grant adoption again.
 * id / name / level always stay: they identify the payload as a character even when everything else is default.
 */
const NEVER_REDUCED: ReadonlySet<string> = new Set(['id', 'name', 'level', 'currency', 'customBackgroundGrantMigrated']);

/**
 * The character as written into a link: JSON-ready (no undefined) and without top-level fields equal to the
 * empty character's value (`migrateCharacter` restores them). Only top-level, whole-value matches: reducing
 * inside nested objects saves almost nothing once compressed and depends on how each field is migrated.
 *
 * Derived fields (skills, saves, hit points, ...) are NOT dropped: measured on 7 real characters, removing them
 * saves ~5% of the compressed link, but `skills` and `buffs` also hold user-made entries (Lore skills, manual
 * buffs) that recalculation cannot rebuild, so the risk of losing data is not worth it.
 */
export function toShareableCharacter(character: Character): Record<string, unknown> {
    const defaults = createEmptyCharacter() as unknown as Record<string, unknown>;
    const source = character as unknown as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(source)) {
        const value = source[key];
        if (value === undefined || key === 'pendingSale' || key === 'receivedSessionGiftIds') continue;
        const fallback = defaults[key];
        if (!NEVER_REDUCED.has(key) && fallback !== undefined && deepEqual(value, fallback)) continue;
        out[key] = value;
    }
    // An uploaded portrait is a data URL (base64 does not compress): it would bloat the link towards the size
    // limit, so it is not shared. A plain http(s) link stays. The original character is never modified.
    const biography = out.biography;
    if (biography && typeof biography === 'object' && !Array.isArray(biography)) {
        const avatar = (biography as { avatarUrl?: unknown }).avatarUrl;
        if (typeof avatar === 'string' && /^data:/i.test(avatar.trim())) {
            const { avatarUrl: _omitted, ...rest } = biography as Record<string, unknown>;
            void _omitted;
            out.biography = rest;
        }
    }
    return withUsedCustomDefinitions(out as unknown as Character) as unknown as Record<string, unknown>;
}

// ---------------------------------------------------------------------------------------------
// build / read
// ---------------------------------------------------------------------------------------------

/** Encode a character as a share payload (without the URL around it). */
export async function encodeSharePayload(character: Character): Promise<string> {
    const bytes = new TextEncoder().encode(JSON.stringify(toShareableCharacter(character)));
    if (canCompress()) {
        try {
            return `v1.${bytesToBase64Url(await deflateRaw(bytes))}`;
        } catch {
            // fall through to the uncompressed format
        }
    }
    return `v0.${bytesToBase64Url(bytes)}`;
}

export interface ShareLinkResult {
    url: string;
    /** URL length in characters. */
    length: number;
    /** True when the link is long enough to be cut by some messaging apps. */
    tooLong: boolean;
}

function shareBaseUrl(): string {
    const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/';
    return window.location.origin + (base.startsWith('/') ? base : `/${base}`);
}

/** Build the share link of a character: `<origin>/#share=<payload>`. */
export async function buildShareLink(character: Character): Promise<ShareLinkResult> {
    const url = `${shareBaseUrl()}#${SHARE_PARAM}=${await encodeSharePayload(character)}`;
    return { url, length: url.length, tooLong: url.length > SHARE_URL_WARN_LENGTH };
}

const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** Random id of a short link: base62 from crypto.getRandomValues, without modulo bias (values >= 248 are discarded). */
export function generateShortShareId(length: number = SHORT_SHARE_ID_LENGTH): string {
    let id = '';
    while (id.length < length) {
        const bytes = new Uint8Array(length * 2);
        crypto.getRandomValues(bytes);
        for (const b of bytes) {
            if (b >= 248) continue; // 248 = 62 * 4
            id += BASE62[b % 62];
            if (id.length === length) break;
        }
    }
    return id;
}

export function isShortShareId(value: unknown): value is string {
    return typeof value === 'string' && SHORT_SHARE_ID_PATTERN.test(value);
}

/** Build the short link of a stored snapshot: `<origin>/#s=<id>`. */
export function buildShortShareUrl(id: string): string {
    return `${shareBaseUrl()}#${SHORT_SHARE_PARAM}=${id}`;
}

/** The short-link id carried by the fragment, if any (`null` also for a malformed id). */
export function findShortShareId(location: ShareLinkLocation = window.location): string | null {
    const id = new URLSearchParams(location.hash.replace(/^#/, '')).get(SHORT_SHARE_PARAM);
    return isShortShareId(id) ? id : null;
}

/** Decode a payload (any supported format) into the raw character JSON. */
async function decodePayloadToJson(payload: string): Promise<unknown> {
    let text: string;
    if (payload.startsWith('v1.')) {
        if (payload.length > MAX_SHARE_PAYLOAD_CHARS) throw new ShareLinkError('too-large');
        if (!canCompress()) throw new ShareLinkError('unsupported');
        const bytes = await inflateRaw(base64UrlToBytes(payload.slice(3)), MAX_SHARE_JSON_BYTES);
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } else if (payload.startsWith('v0.')) {
        if (payload.length > MAX_SHARE_PAYLOAD_CHARS) throw new ShareLinkError('too-large');
        const bytes = base64UrlToBytes(payload.slice(3));
        if (bytes.length > MAX_SHARE_JSON_BYTES) throw new ShareLinkError('too-large');
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } else {
        if (payload.length > MAX_LEGACY_PAYLOAD_CHARS) throw new ShareLinkError('too-large');
        // Legacy: standard base64 of encodeURIComponent(json). A "+" read back from a query string arrives as " ".
        text = decodeURIComponent(atob(payload.replace(/ /g, '+')));
    }
    return JSON.parse(text) as unknown;
}

/** Same minimal check as the JSON file import: rejects arrays and unrelated objects. */
function looksLikeCharacter(value: unknown): value is Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const v = value as Record<string, unknown>;
    // A reduced payload omits default fields; link payloads always carry the level (see NEVER_REDUCED)
    return typeof v.level === 'number' && (typeof v.id === 'string' || typeof v.name === 'string');
}

/**
 * Decode and normalise a share payload into a character (via migrateCharacter, like every other import).
 * Throws ShareLinkError ('too-large' | 'invalid' | 'unsupported'); never returns partially valid data.
 */
export async function decodeSharePayload(payload: string): Promise<Character> {
    let raw: unknown;
    try {
        raw = await decodePayloadToJson(payload.trim());
    } catch (error) {
        if (error instanceof ShareLinkError) throw error;
        throw new ShareLinkError('invalid');
    }
    if (!looksLikeCharacter(raw)) throw new ShareLinkError('invalid');
    try {
        // The definitions bundled in the link go into the library; the character itself never carries them
        const { pendingSale: _, receivedSessionGiftIds: _receipts, ...character } = readBundledCharacter(raw);
        const migrated = migrateCharacter(character);
        // The id ends up in storage keys and in the /sheet/:id route: accept only plain ids
        if (typeof migrated.id !== 'string' || !/^[A-Za-z0-9_.-]{1,100}$/.test(migrated.id)) migrated.id = generateId();
        return migrated;
    } catch {
        throw new ShareLinkError('invalid');
    }
}

export interface ShareLinkLocation {
    hash: string;
    search: string;
}

/** The share payload carried by the current URL (fragment first, then the legacy query string), if any. */
export function findSharePayload(location: ShareLinkLocation = window.location): string | null {
    const fromHash = new URLSearchParams(location.hash.replace(/^#/, '')).get(SHARE_PARAM);
    if (fromHash) return fromHash;
    return new URLSearchParams(location.search).get(SHARE_PARAM) || null;
}

/** Minimal window surface used by subscribeToShareLinks (a real `window` fits). */
export interface ShareLinkTarget {
    location: ShareLinkLocation;
    addEventListener(type: 'hashchange' | 'popstate', listener: () => void): void;
    removeEventListener(type: 'hashchange' | 'popstate', listener: () => void): void;
}

/**
 * Calls `onPayload` for the share payload in the URL now (app opened by the link) and every time one shows up
 * later: an already open window that is pointed to a `/#share=…` link only changes the fragment (same-document
 * navigation, no reload), which fires `hashchange` / `popstate` and nothing else. Returns the unsubscribe function.
 * The handler is responsible for calling removeSharePayloadFromUrl() once it is done with the payload.
 */
export function subscribeToShareLinks(
    onPayload: (payload: string) => void,
    target: ShareLinkTarget = window,
    onShortId?: (id: string) => void,
): () => void {
    const check = () => {
        const payload = findSharePayload(target.location);
        if (payload) { onPayload(payload); return; }
        const shortId = onShortId ? findShortShareId(target.location) : null;
        if (shortId) onShortId?.(shortId);
    };
    check();
    target.addEventListener('hashchange', check);
    target.addEventListener('popstate', check);
    return () => {
        target.removeEventListener('hashchange', check);
        target.removeEventListener('popstate', check);
    };
}

/** Remove the share parameter from the address bar (no navigation, no reload) so a refresh does not re-import. */
export function removeSharePayloadFromUrl(): void {
    try {
        const url = new URL(window.location.href);
        url.searchParams.delete(SHARE_PARAM);
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
        hashParams.delete(SHARE_PARAM);
        hashParams.delete(SHORT_SHARE_PARAM);
        const hash = hashParams.toString();
        url.hash = hash ? `#${hash}` : '';
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch {
        // address bar left as it was
    }
}

/** Convenience for the current URL: decoded character, or null when there is no share parameter. */
export async function parseCharacterFromLink(location: ShareLinkLocation = window.location): Promise<Character | null> {
    const payload = findSharePayload(location);
    return payload ? decodeSharePayload(payload) : null;
}

/** Copy text with the async Clipboard API, then the legacy textarea fallback. Resolves false when both fail. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // no clipboard permission, insecure context or lost user gesture: try the legacy way
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-999999px';
    document.body.appendChild(area);
    try {
        area.focus();
        area.select();
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        area.remove();
    }
}
