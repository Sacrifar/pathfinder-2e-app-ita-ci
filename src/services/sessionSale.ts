import type { Character, PendingSale } from '../types/character';
import { CHARACTERS_STORAGE_KEY, getCharacter, hasStorageSaveError } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { completePendingSale } from '../utils/sellItems';
import { COIN_GIFT_ID_PREFIX } from '../utils/sessionGift';
import { activeSession, sendSessionCoinGifts, withCoinGiftTimeout } from './gmSession';
import { saveSessionCharacter } from './sessionGiftDelivery';

export const saleCharacter = (id: string): Character | undefined => getCharacter(id);

// Per tab, independent of the lifetime of the panel. Several retries can overlap.
const attempts = new Map<string, number>();
const listeners = new Set<() => void>();
export function watchSaleAttempts(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
export const saleInFlight = (saleId: string) => attempts.has(saleId);
function trackAttempt(saleId: string, delta: 1 | -1) {
    const count = (attempts.get(saleId) ?? 0) + delta;
    if (count) attempts.set(saleId, count);
    else attempts.delete(saleId);
    listeners.forEach(listener => listener());
}

// Only explicit rules/validation errors prove that this transaction did not go through.
function definitelyRefused(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code ?? (error instanceof Error ? error.message : '');
    return ['permission-denied', 'invalid-argument', 'unauthenticated', 'auth', 'too-many-recipients',
        'duplicate-recipient', 'invalid-coin-share'].includes(code);
}

export function resolveSale(characterId: string, sale: PendingSale, delivered: boolean): boolean {
    if (saleInFlight(sale.saleId) || saleCharacter(characterId)?.pendingSale?.saleId !== sale.saleId) return false;
    return closeSale(characterId, sale, delivered);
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
    const current = saleCharacter(characterId);
    const receipt = COIN_GIFT_ID_PREFIX + sale.saleId;
    if (!current || hasReceipt(current, receipt)) return false;
    const updated = delivered ? prepareCharacterUpdate(completePendingSale({ ...current, pendingSale: sale })) : current;
    saveSessionCharacter({
        ...updated,
        pendingSale: current.pendingSale?.saleId === sale.saleId ? undefined : current.pendingSale,
        receivedSessionGiftIds: [...(current.receivedSessionGiftIds ?? []), receipt],
    });
    return true;
}

export async function deliverSale(characterId: string, sale: PendingSale) {
    const current = saleCharacter(characterId);
    const session = activeSession();
    if (!current || hasReceipt(current, COIN_GIFT_ID_PREFIX + sale.saleId)
        || (current.pendingSale && current.pendingSale.saleId !== sale.saleId)
        || session?.code !== sale.code || session.uid !== sale.fromUid || session.gm) return 'pending';

    // A retry can start in a reopened panel before the first promise settles.
    const pendingSale: PendingSale = current.pendingSale
        ? { ...current.pendingSale, retry: current.pendingSale.retry ?? 'attempted' } : sale;
    saveSessionCharacter({ ...current, pendingSale });
    if (hasStorageSaveError()) {
        if (!current.pendingSale) saveSessionCharacter(current);
        return 'unsaved';
    }
    trackAttempt(sale.saleId, 1);
    const operation = attemptDelivery(characterId, pendingSale).finally(() => trackAttempt(sale.saleId, -1));
    try {
        return await withCoinGiftTimeout(operation);
    } catch (error) {
        if (error instanceof Error && error.message === 'timeout') return 'pending';
        throw error;
    }
}

async function attemptDelivery(characterId: string, pendingSale: PendingSale) {
    const { saleId } = pendingSale;
    try {
        await sendSessionCoinGifts(pendingSale.code, pendingSale.saleId, pendingSale.fromName, pendingSale.shares);
    } catch (error) {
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
    return closeSale(characterId, pendingSale, true) ? 'complete' : 'pending';
}
