import type { Character } from '../types/character';
import { CHARACTERS_STORAGE_KEY, getLatestCharacter, loadCharacters, upsertCharacter } from '../utils/characterStorage';
import { itemKey, reserveKey } from '../utils/equipmentInstance';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { editedSnapshot } from '../utils/characterUpdate';
import { refreshCustomLibraries } from '../utils/customPack';
import { creatureTextKeyOfNormalized as fingerprint } from '../utils/creatureTextKey';
import { applyGiftToCharacter, sessionGiftKind, type SessionGift } from '../utils/sessionGift';

export const SESSION_GIFT_APPLIED = 'pf2e-session-gift-applied';

/** Incoming gifts and outgoing sales both update the sheet even if their original panel has gone away. */
export function saveSessionCharacter(updated: Character, receiptId?: string): Character {
    const snapshot = editedSnapshot(updated);
    const saved = upsertCharacter(snapshot, { immediate: true });
    if (receiptId !== undefined) {
        // characterStorage retains its cache on quota errors; do not acknowledge an unwritten receipt.
        const stored = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) || '[]') as Character[];
        if (!stored.some(c => c.id === saved.id && c.receivedSessionGiftIds?.includes(receiptId))) {
            throw new Error('Gift could not be persisted');
        }
    }
    const view = snapshot === updated ? saved : prepareStoredCharacter(saved);
    window.dispatchEvent(new CustomEvent<Character>(SESSION_GIFT_APPLIED, { detail: view }));
    return saved;
}

/** Synchronous persistence must succeed before the caller acknowledges the gift. */
export function receiveSessionGift(characterId: string, gift: SessionGift, recipientUid = ''): Character | null {
    // A shape or an effect id this client does not know is acknowledged (the caller deletes it) without touching any sheet
    if (sessionGiftKind(gift) === 'ignored') {
        console.warn('Session gift ignored (unknown shape or effect id)', gift.id);
        return null;
    }
    refreshCustomLibraries();
    // Another tab can have persisted the receipt before the storage event arrives.
    const recipient = getLatestCharacter(characterId);
    const storedBefore = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) || '[]') as Character[];
    // Copies omit local receipts (also used by the seller). A compact key for
    // the recipient + gift travels with the balance without sharing the UID.
    const credit = fingerprint(JSON.stringify([recipientUid, gift.id]));
    const credited = (c: Character) => Array.isArray(c.sessionGiftCredits) && c.sessionGiftCredits.includes(credit);
    const received = (c: Character) => c.receivedSessionGiftIds?.includes(gift.id) || credited(c);
    if (storedBefore.some(received)) {
        // Even a retry is a first edit after adoption (e.g. unsplit backpacks).
        // Never save a different sheet or overwrite a disk-only receipt.
        if (recipient && received(recipient) && storedBefore.some(c => c.id === characterId && received(c))) {
            saveSessionCharacter(recipient, recipient.receivedSessionGiftIds?.includes(gift.id) ? gift.id : undefined);
        }
        return null;
    }
    // Also cover a member switching characters while a previous acknowledgement retries.
    const previous = loadCharacters().find(received);
    const current = previous || recipient;
    if (!current) throw new Error('Gift recipient character unavailable');
    // The sheet may never have been opened since an older version saved it: it is opened (not the bare recalculation), then receives the gift. The second
    // opening does the same for an item that comes from an older sheet
    // The same gift can reach two offline devices. Give the item the same
    // identity on both without exposing the recipient id in an export.
    const prepared = previous ? current : prepareStoredCharacter(current);
    const updated = previous ? current : prepareStoredCharacter(applyGiftToCharacter(
        prepared, gift, reserveKey(`gift-${credit}`, new Set(prepared.equipment.map(itemKey))), new Date().toISOString(),
    ));
    return saveSessionCharacter(previous ? updated : {
        ...updated, sessionGiftCredits: [...(Array.isArray(updated.sessionGiftCredits) ? updated.sessionGiftCredits.slice(-29) : []), credit],
    }, gift.id);
}
