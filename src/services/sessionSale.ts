import type { Character, PendingSale } from '../types/character';
import { CHARACTERS_STORAGE_KEY, getCharacter, getLatestCharacter, hasStorageSaveError } from '../utils/characterStorage';
import { refreshCustomLibraries } from '../utils/customPack';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { itemKey } from '../utils/equipmentInstance';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { completePendingSale, getStackQuantity, hasSuspendedSaleItem } from '../utils/sellItems';
import { COIN_GIFT_ID_PREFIX } from '../utils/sessionGift';
import { activeSession, sendSessionCoinGifts, withCoinGiftTimeout } from './gmSession';
import { saveSessionCharacter } from './sessionGiftDelivery';
import { archiveGuard } from '../utils/archiveSession';

export function saleCharacter(id: string): Character | undefined {
    refreshCustomLibraries();
    const stored = getLatestCharacter(id);
    return stored && prepareStoredCharacter(stored);
}

function canRemoveLines(current: Character, sale: PendingSale, source?: Character): boolean {
    const seen = new Set<string>();
    for (const { key, quantity } of sale.lines) {
        const item = current.equipment.find(entry => itemKey(entry) === key);
        if (!item || seen.has(key) || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > getStackQuantity(item)) return false;
        const quoted = source?.equipment.find(entry => itemKey(entry) === key);
        if (source && (!quoted || getStackQuantity(quoted) !== getStackQuantity(item))) return false;
        seen.add(key);
    }
    return seen.size > 0;
}

// Per tab, independent of the lifetime of the panel. Several retries can overlap.
const attempts = new Map<string, { count: number; slow: boolean }>();
const listeners = new Set<() => void>();
export function watchSaleAttempts(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
export const saleInFlight = (saleId: string) => attempts.has(saleId);
export const localSaleAttempt = (saleId: string) => attempts.get(saleId);
function trackAttempt(saleId: string, delta: 1 | -1) {
    const previous = attempts.get(saleId);
    const count = (previous?.count ?? 0) + delta;
    if (count) attempts.set(saleId, { count, slow: previous?.slow ?? false });
    else attempts.delete(saleId);
    listeners.forEach(listener => listener());
}

const lockName = (saleId: string) => `pf2e-sale:${saleId}`;
const characterLockName = (id: string) => `pf2e-sale-character:${id}`;
const saleLocks = (): LockManager | undefined => typeof navigator === 'undefined' ? undefined : navigator.locks;

// Web Locks have no change event. Observe only while the pending sale is visible.
// Queuing an exclusive waiter here would also queue subsequent shared retries behind it.
export function watchSaleLock(saleId: string, update: (held: boolean) => void) {
    return watchLock(lockName(saleId), update);
}

export function watchCharacterSaleLock(characterId: string, update: (held: boolean) => void) {
    return watchLock(characterLockName(characterId), update);
}

function watchLock(name: string, update: (held: boolean) => void) {
    const locks = saleLocks();
    if (!locks) {
        update(false);
        return;
    }
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
        const snapshot = await locks.query().catch(() => undefined);
        if (stopped) return;
        update(!!snapshot?.held?.some(lock => lock.name === name));
        timer = setTimeout(check, 500);
    };
    void check();
    return () => { stopped = true; clearTimeout(timer); };
}

// Only explicit rules/validation errors prove that this transaction did not go through.
function definitelyRefused(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code ?? (error instanceof Error ? error.message : '');
    return ['permission-denied', 'invalid-argument', 'unauthenticated', 'auth', 'too-many-recipients',
        'duplicate-recipient', 'invalid-coin-share'].includes(code);
}

export async function resolveSale(characterId: string, sale: PendingSale, delivered: boolean): Promise<boolean> {
    const current = archiveGuard();
    const resolve = () => {
        if (!current()) return false;
        if (saleInFlight(sale.saleId) || saleCharacter(characterId)?.pendingSale?.saleId !== sale.saleId) return false;
        return closeSale(characterId, sale, delivered);
    };
    const locks = saleLocks();
    if (!locks) return resolve();
    // Never queue a decision made while another tab could still deliver the coins.
    return locks.request(lockName(sale.saleId), { mode: 'exclusive', ifAvailable: true }, lock => !!lock && resolve());
}

// Another tab can have saved the receipt before the storage event has invalidated our cache.
function hasReceipt(character: Character, receipt: string): boolean {
    if (character.receivedSessionGiftIds?.includes(receipt)) return true;
    try {
        const stored = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) || '[]') as Character[];
        return stored.some(c => c.id === character.id && c.receivedSessionGiftIds?.includes(receipt));
    } catch {
        return false; // Storage unavailable: keep using the live sheet, as characterStorage does.
    }
}

// A cloud download can replace pendingSale before the server answers. Only a receipt proves closure.
function closeSale(characterId: string, sale: PendingSale, delivered: boolean): boolean {
    const receipt = COIN_GIFT_ID_PREFIX + sale.saleId;
    // An already settled operation must not even replace the cache before the other tab's event.
    const cached = getCharacter(characterId);
    if (!cached || hasReceipt(cached, receipt)) return false;
    const current = saleCharacter(characterId);
    if (!current || current.receivedSessionGiftIds?.includes(receipt)) return false;
    if (delivered && hasSuspendedSaleItem(current, sale.lines)) return false;
    const updated = delivered ? prepareCharacterUpdate(completePendingSale({ ...current, pendingSale: sale })) : current;
    saveSessionCharacter({
        ...updated,
        pendingSale: current.pendingSale?.saleId === sale.saleId ? undefined : current.pendingSale,
        receivedSessionGiftIds: [...(current.receivedSessionGiftIds ?? []), receipt],
    });
    return true;
}

export async function deliverSale(characterId: string, sale: PendingSale, source = getCharacter(characterId)) {
    const locks = saleLocks();
    const current = archiveGuard();
    const send = async () => current() ? startDelivery(characterId, sale, source) : 'pending' as const;
    // Two fresh clicks have different sale IDs. Never queue the second one behind
    // the first: even after settlement a stack may still contain enough to sell.
    // Explicit retries of a saved quote share its original ID and can overlap.
    const start = () => locks && source?.pendingSale?.saleId !== sale.saleId
        ? locks.request(characterLockName(characterId), { mode: 'exclusive', ifAvailable: true },
            lock => lock ? send() : Promise.resolve('busy' as const))
        : send();
    // Recheck the receipt and persist pendingSale inside the lock. Only the UI times out.
    const operation = locks
        ? locks.request(lockName(sale.saleId), { mode: 'shared' }, start)
        : start();
    try {
        return await withCoinGiftTimeout(operation);
    } catch (error) {
        if (error instanceof Error && error.message === 'timeout') {
            const attempt = attempts.get(sale.saleId);
            if (attempt) {
                attempts.set(sale.saleId, { ...attempt, slow: true });
                listeners.forEach(listener => listener());
            }
            return 'pending';
        }
        throw error;
    }
}

async function startDelivery(characterId: string, sale: PendingSale, source?: Character) {
    const current = saleCharacter(characterId);
    const session = activeSession();
    if (!current || hasReceipt(current, COIN_GIFT_ID_PREFIX + sale.saleId)
        || (current.pendingSale && current.pendingSale.saleId !== sale.saleId)
        || session?.code !== sale.code || session.uid !== sale.fromUid || session.gm) return 'pending';

    // Validate before paying anyone. A retry already has a durable quote and may have paid the party.
    if (hasSuspendedSaleItem(current, (current.pendingSale ?? sale).lines)) return 'refused';
    if (!current.pendingSale && !canRemoveLines(current, sale, source)) return 'refused';
    // A retry can start in a reopened panel before the first promise settles.
    const pendingSale: PendingSale = current.pendingSale
        ? { ...current.pendingSale, retry: current.pendingSale.retry ?? 'attempted' } : sale;
    saveSessionCharacter({ ...current, pendingSale });
    if (hasStorageSaveError()) {
        if (!current.pendingSale) saveSessionCharacter(current);
        return 'unsaved';
    }
    trackAttempt(sale.saleId, 1);
    return attemptDelivery(characterId, pendingSale).finally(() => trackAttempt(sale.saleId, -1));
}

async function attemptDelivery(characterId: string, pendingSale: PendingSale) {
    const current = archiveGuard();
    const { saleId } = pendingSale;
    try {
        await sendSessionCoinGifts(pendingSale.code, pendingSale.saleId, pendingSale.fromName, pendingSale.shares);
    } catch (error) {
        if (!current()) return 'pending';
        const latest = saleCharacter(characterId);
        if (definitelyRefused(error) && latest?.pendingSale?.saleId === saleId) {
            if (!latest.pendingSale.retry) {
                return closeSale(characterId, pendingSale, false) ? 'refused' : 'pending';
            }
            if (!hasReceipt(latest, COIN_GIFT_ID_PREFIX + saleId)) {
                saveSessionCharacter({ ...latest, pendingSale: { ...latest.pendingSale, retry: 'refused' } });
            }
        }
        return 'pending';
    }
    return current() && closeSale(characterId, pendingSale, true) ? 'complete' : 'pending';
}
