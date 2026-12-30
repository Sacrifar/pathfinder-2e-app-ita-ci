import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { createCustomEquippedItem, emptyCustomItemForm } from '../utils/customItems';
import type { SessionGift, SessionItemGift } from '../utils/sessionGift';
import { getReceivedEffects } from '../data/effectLibrary';
import {
    _resetCharacterStorageForTests, deleteCharacter, getCharacter, setCloudSynchronizer, upsertCharacter, waitForCloudOps,
} from '../utils/characterStorage';

vi.mock('../utils/prepareStoredCharacter', () => ({ prepareStoredCharacter: (c: Character) => c }));
import { receiveSessionGift, SESSION_GIFT_APPLIED } from './sessionGiftDelivery';
import { prepareImportedCharacter } from '../utils/characterExport';
import { decodeSharePayload, encodeSharePayload } from '../utils/shareLink';

describe('session gift delivery persistence', () => {
    let data: Map<string, string>;
    let character: Character;
    let gift: SessionItemGift;
    let save: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        _resetCharacterStorageForTests();
        data = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => data.get(key) ?? null,
            setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
            removeItem: (key: string) => { data.delete(key); },
        });
        vi.stubGlobal('window', { addEventListener: vi.fn(), dispatchEvent: vi.fn() });
        vi.stubGlobal('document', { addEventListener: vi.fn() });
        vi.stubGlobal('CustomEvent', class<T> extends Event {
            detail: T;
            constructor(name: string, options: { detail: T }) { super(name); this.detail = options.detail; }
        });
        character = { ...createEmptyCharacter(), id: 'recipient', name: 'Recipient' };
        gift = { id: 'gift-1', fromName: 'GM', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Moonstone' }) };
        upsertCharacter(character, { immediate: true });
        save = vi.fn().mockResolvedValue(undefined);
        setCloudSynchronizer({ save, delete: vi.fn().mockResolvedValue(undefined) });
    });
    afterEach(async () => {
        await waitForCloudOps();
        _resetCharacterStorageForTests();
        vi.unstubAllGlobals();
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it('uses current debounced sheet edits, persists immediately, syncs cloud, and refreshes React through an event', () => {
        upsertCharacter({ ...character, name: 'Latest edit', notes: 'Unsaved notes' });
        const result = receiveSessionGift(character.id, gift)!;
        expect(result).toMatchObject({ name: 'Latest edit', notes: 'Unsaved notes', receivedSessionGiftIds: ['gift-1'] });
        expect(result.equipment[0].instanceId).not.toBe(gift.item.instanceId);
        const stored = JSON.parse(data.get('pf2e-characters')!);
        expect(stored[0]).toEqual(JSON.parse(JSON.stringify(result)));
        expect(save).toHaveBeenLastCalledWith(result);
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: SESSION_GIFT_APPLIED, detail: result }));
    });

    it('retries an acknowledgement without duplicating an item or moving it to a newly selected character', () => {
        receiveSessionGift(character.id, gift);
        upsertCharacter({ ...createEmptyCharacter(), id: 'other' }, { immediate: true });
        vi.mocked(window.dispatchEvent).mockClear();
        expect(receiveSessionGift('other', gift)).toBeNull();
        expect(window.dispatchEvent).not.toHaveBeenCalled();
        expect(getCharacter(character.id)?.equipment).toHaveLength(1);
        expect(getCharacter('other')?.equipment).toHaveLength(0);
    });

    it('throws while local storage is full, then persists on retry without duplicating the cached item', () => {
        const warn = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.mocked(localStorage.setItem).mockImplementationOnce(() => { throw new Error('Quota exceeded'); });
        expect(() => receiveSessionGift(character.id, gift)).toThrow('Gift could not be persisted');
        expect(JSON.parse(data.get('pf2e-characters')!)[0].equipment).toEqual([]);
        const retried = receiveSessionGift(character.id, gift);
        expect(retried?.receivedSessionGiftIds).toContain(gift.id);
        expect(JSON.parse(data.get('pf2e-characters')!)[0].equipment).toHaveLength(1);
        expect(getCharacter(character.id)?.equipment).toHaveLength(1);
        warn.mockRestore();
    });

    it('leaves a gift pending when the member character has not downloaded yet', () => {
        expect(() => receiveSessionGift('missing', gift)).toThrow('Gift recipient character unavailable');
        expect(save).not.toHaveBeenCalled();
        expect(getCharacter(character.id)?.equipment).toHaveLength(0);
    });

    it('does not touch other characters while receiving several queued gifts', () => {
        const other = { ...createEmptyCharacter(), id: 'other', name: 'Unchanged' };
        upsertCharacter(other, { immediate: true });
        receiveSessionGift(character.id, gift);
        receiveSessionGift(character.id, { ...gift, id: 'gift-2' });
        expect(getCharacter('other')).toBe(other);
        expect(getCharacter(character.id)?.equipment).toHaveLength(2);
        expect(getCharacter(character.id)?.receivedSessionGiftIds).toEqual(['gift-1', 'gift-2']);
    });

    it('delivers a coin gift to the purse once, syncs the saved sheet and refreshes React through the same event', () => {
        const coins: SessionGift = { id: 'coin_sale-1', fromName: 'Seller', fromUid: 'u1', copper: 1234 };
        upsertCharacter({ ...character, currency: { pp: 0, gp: 1, sp: 0, cp: 0 } });
        const result = receiveSessionGift(character.id, coins)!;
        expect(result.currency).toEqual({ pp: 1, gp: 3, sp: 3, cp: 4 });
        expect(result.receivedSessionGiftIds).toEqual(['coin_sale-1']);
        expect(JSON.parse(data.get('pf2e-characters')!)[0]).toEqual(JSON.parse(JSON.stringify(result)));
        expect(save).toHaveBeenLastCalledWith(result);
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: SESSION_GIFT_APPLIED, detail: result }));
        // acknowledgement retry (the remote copy was not deleted yet): no second payment
        expect(receiveSessionGift(character.id, coins)).toBeNull();
        expect(getCharacter(character.id)?.currency).toEqual({ pp: 1, gp: 3, sp: 3, cp: 4 });
    });

    it('L-E5b-2: an effect gift switches the effect on once, even when received twice, and refreshes React through the same event', () => {
        const def = getReceivedEffects()[0];
        const effectGift: SessionGift = { id: 'eg-1', fromName: 'GM', effect: { effectId: def.id } };
        const result = receiveSessionGift(character.id, effectGift)!;
        expect(result.activeEffects).toHaveLength(1);
        expect(result.activeEffects![0]).toMatchObject({ id: 'gm:eg-1', effectId: def.id });
        expect(result.receivedSessionGiftIds).toEqual(['eg-1']);
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: SESSION_GIFT_APPLIED, detail: result }));
        // acknowledgement retry: nothing new, no second effect
        expect(receiveSessionGift(character.id, effectGift)).toBeNull();
        expect(getCharacter(character.id)?.activeEffects).toHaveLength(1);
    });

    it('L-E5b-2: an unknown effect id or an unknown gift shape touches no sheet and is acknowledged without an error', () => {
        const before = JSON.stringify(getCharacter(character.id));
        // the set-up saved the sheet: only what the gift itself does is counted
        save.mockClear();
        vi.mocked(window.dispatchEvent).mockClear();
        const unknownEffect: SessionGift = { id: 'eg-2', fromName: 'GM', effect: { effectId: 'nope' } };
        const unknownShape = { id: 'eg-3', fromName: 'GM' } as unknown as SessionGift;
        expect(receiveSessionGift(character.id, unknownEffect)).toBeNull();
        expect(receiveSessionGift(character.id, unknownShape)).toBeNull();
        expect(JSON.stringify(getCharacter(character.id))).toBe(before);
        expect(save).not.toHaveBeenCalled();
        expect(window.dispatchEvent).not.toHaveBeenCalled();
        // also for a sheet that is not there yet: nothing to wait for, no throw
        expect(receiveSessionGift('missing', unknownEffect)).toBeNull();
    });

    it('la copia del venditore non assorbe la quota e la copia del destinatario non la incassa di nuovo', () => {
        const quota = { id: 'coin_123', fromName: 'Valeros', copper: 41 };
        upsertCharacter(prepareImportedCharacter({ ...character, name: 'Valeros', receivedSessionGiftIds: [quota.id] }), { immediate: true });
        const paid = receiveSessionGift(character.id, quota);
        expect(paid?.currency).toEqual({ ...character.currency, sp: character.currency.sp + 4, cp: character.currency.cp + 1 });
        const copy = upsertCharacter(prepareImportedCharacter(paid!), { immediate: true });
        expect(receiveSessionGift(copy.id, quota)).toBeNull();
        expect(getCharacter(copy.id)?.currency).toEqual(paid!.currency);
        expect(receiveSessionGift(copy.id, { ...quota, id: 'coin_456' })?.currency.cp).toBe(copy.currency.cp + 1);
    });

    it.each(['file', 'link copia', 'link sostituisci'])('L7 correttivo: %s senza originale, 541 mr anche dopo il nuovo invio', async modo => {
        const quota = { id: 'coin_123', fromName: 'Valeros', copper: 41 };
        upsertCharacter({ ...character, currency: { pp: 0, gp: 5, sp: 0, cp: 0 } }, { immediate: true });
        const paid = receiveSessionGift(character.id, quota, 'kyra')!;
        const imported = modo === 'file' ? prepareImportedCharacter(JSON.parse(JSON.stringify(paid)))
            : await decodeSharePayload(await encodeSharePayload(paid));
        if (modo === 'link copia') imported.id = 'copy';
        upsertCharacter(imported, { immediate: true });
        if (imported.id !== character.id) deleteCharacter(character.id);
        receiveSessionGift(imported.id, quota, 'kyra');
        expect(getCharacter(imported.id)?.currency).toEqual({ pp: 0, gp: 5, sp: 4, cp: 1 });
        // Il medesimo documento sotto un altro membro è una quota diversa.
        expect(receiveSessionGift(imported.id, quota, 'merisiel')?.currency).toEqual({ pp: 0, gp: 5, sp: 8, cp: 2 });
    });

    it('conserva solo le ultime trenta impronte e tutte le ricevute locali', () => {
        const credits = Array.from({ length: 32 }, (_, i) =>
            receiveSessionGift(character.id, { id: 'coin_' + i, fromName: 'GM', copper: 1 })!.sessionGiftCredits!.slice(-1)[0]);
        const saved = JSON.parse(data.get('pf2e-characters')!)[0];
        expect(saved.sessionGiftCredits).toEqual(credits.slice(-30));
        expect(saved.receivedSessionGiftIds).toHaveLength(32);
        expect(receiveSessionGift(character.id, { id: 'coin_0', fromName: 'GM', copper: 1 })).toBeNull();
        expect(getCharacter(character.id)?.currency).toEqual(saved.currency);
    });

    it('does not move a coin gift to another character after the member switched sheets', () => {
        const coins: SessionGift = { id: 'coin_sale-2', fromName: 'Seller', copper: 500 };
        receiveSessionGift(character.id, coins);
        upsertCharacter({ ...createEmptyCharacter(), id: 'other' }, { immediate: true });
        expect(receiveSessionGift('other', coins)).toBeNull();
        expect(getCharacter('other')?.currency).toEqual(createEmptyCharacter().currency);
        expect(getCharacter(character.id)?.currency).toEqual({ ...character.currency, gp: character.currency.gp + 5 });
    });
});
