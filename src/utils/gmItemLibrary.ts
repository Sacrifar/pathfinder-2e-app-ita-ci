import { sanitizeCustomItem, type EquippedItem } from '../types/character';
import { CUSTOM_ITEM_ID_PREFIX } from './customItems';
import { generateInstanceId } from './equipmentInstance';
import { safeSetItem, setItemNoRetry } from './safeStorage';
import { generateId } from './uuid';
import { archiveIsCurrent, invalidateGMReceipt } from './archiveSession';

export const GM_ITEM_LIBRARY_KEY = 'pf2e-gm-item-library';

export interface GMItemLibraryEntry {
    id: string;
    item: EquippedItem;
    createdAt: number;
    /** Last modification (ms); drives cloud merge. Legacy entries fall back to createdAt. */
    updatedAt: number;
}

function record(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

function nonnegative(value: unknown, fallback = 0): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

/** Keep only standalone homebrew fields; inventory locations and combat state are not templates. */
function sanitizeLibraryItem(value: unknown): EquippedItem | undefined {
    if (!record(value) || typeof value.id !== 'string' || !value.id.startsWith(CUSTOM_ITEM_ID_PREFIX)
        || typeof value.name !== 'string' || !value.name.trim()) return undefined;
    const custom = sanitizeCustomItem(value.custom);
    if (!custom) return undefined;
    return {
        id: value.id,
        ...(typeof value.instanceId === 'string' && value.instanceId ? { instanceId: value.instanceId } : {}),
        name: value.name.trim(), bulk: nonnegative(value.bulk),
        quantity: Math.max(1, Math.floor(nonnegative(value.quantity, 1))),
        worn: false, invested: false, custom,
        ...(value.isContainer === true ? { isContainer: true, capacity: nonnegative(value.capacity) } : {}),
    };
}

/** Malformed entries are skipped independently, preserving valid templates in a damaged array. */
export function sanitizeGMItemLibrary(value: unknown): GMItemLibraryEntry[] {
    if (!Array.isArray(value)) return [];
    const ids = new Set<string>();
    return value.flatMap(entry => {
        if (!record(entry) || typeof entry.id !== 'string' || !entry.id.trim() || ids.has(entry.id)) return [];
        const item = sanitizeLibraryItem(entry.item);
        if (!item) return [];
        ids.add(entry.id);
        const createdAt = nonnegative(entry.createdAt);
        return [{ id: entry.id, item, createdAt, updatedAt: nonnegative(entry.updatedAt, createdAt) }];
    });
}

export function readGMItemLibrary(): { entries: GMItemLibraryEntry[]; ok: boolean } {
    try {
        const data: unknown = JSON.parse(localStorage.getItem(GM_ITEM_LIBRARY_KEY) ?? '[]');
        return { entries: sanitizeGMItemLibrary(data), ok: Array.isArray(data) };
    } catch { return { entries: [], ok: false }; }
}

export function loadGMItemLibrary(): GMItemLibraryEntry[] {
    return readGMItemLibrary().entries;
}

/**
 * False on unavailable storage or quota exhaustion: callers must keep their previous state. The write goes through `safeSetItem`
 * (B607), so the failure also reaches the common save-error notice (with retry of the last value). Callers that keep their previous
 * state on failure (the library panel, sync merges) pass `retry: false`: a retry would write the value they rejected.
 */
const canSave = () => archiveIsCurrent() && readGMItemLibrary().ok;

export function saveGMItemLibrary(entries: readonly GMItemLibraryEntry[], retry = true): boolean {
    if (!canSave()) return false;
    invalidateGMReceipt(GM_ITEM_LIBRARY_KEY);
    const json = JSON.stringify(sanitizeGMItemLibrary(entries));
    return retry ? safeSetItem(GM_ITEM_LIBRARY_KEY, json, undefined, canSave) : setItemNoRetry(GM_ITEM_LIBRARY_KEY, json);
}

/** Fresh detached inventory copy for each recipient, or for duplicating a template. */
export function copyGMItem(item: EquippedItem, quantity = item.quantity ?? 1): EquippedItem {
    const clean = sanitizeLibraryItem(item);
    if (!clean) throw new Error('Invalid custom item');
    return {
        ...clean, id: `${CUSTOM_ITEM_ID_PREFIX}${generateId()}`, instanceId: generateInstanceId(),
        quantity: Math.max(1, Math.floor(nonnegative(quantity, 1))),
    };
}

/** Immutable mutations; only load/save touch storage. */
export function addGMItemLibraryEntry(entries: readonly GMItemLibraryEntry[], item: EquippedItem, createdAt = Date.now()): GMItemLibraryEntry[] {
    const created = nonnegative(createdAt);
    return [...entries, { id: generateId(), item: copyGMItem(item), createdAt: created, updatedAt: created }];
}

export function updateGMItemLibraryEntry(entries: readonly GMItemLibraryEntry[], id: string, item: EquippedItem, now = Date.now()): GMItemLibraryEntry[] {
    const clean = sanitizeLibraryItem(item);
    if (!clean) throw new Error('Invalid custom item');
    return entries.map(entry => entry.id === id ? {
        ...entry, item: { ...clean, id: entry.item.id, instanceId: entry.item.instanceId },
        updatedAt: Math.max(nonnegative(now), entry.updatedAt),
    } : entry);
}

export function removeGMItemLibraryEntry(entries: readonly GMItemLibraryEntry[], id: string): GMItemLibraryEntry[] {
    return entries.filter(entry => entry.id !== id);
}
