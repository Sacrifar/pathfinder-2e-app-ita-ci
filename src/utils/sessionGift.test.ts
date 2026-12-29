import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import { applyGiftToCharacter, COIN_GIFT_MAX_CP, validCoinGiftCopper, type SessionCoinGift, type SessionItemGift } from './sessionGift';

const gift = (): SessionItemGift => ({
    id: 'gift-1', fromName: 'GM',
    item: createCustomEquippedItem({
        ...emptyCustomItemForm(), name: 'Moonstone', quantity: 3, bulk: 'L',
        description: 'A gift.', level: 2, rarity: 'rare', traits: 'magical',
    }),
});
const receivedAt = '2026-11-03T10:00:00.000Z';

describe('applyGiftToCharacter', () => {
    it('preserves custom data and quantity, gives the entry a new identity, and records a receipt atomically', () => {
        const character = createEmptyCharacter();
        const incoming = gift();
        const original = JSON.stringify({ character, incoming });
        const result = applyGiftToCharacter(character, incoming, 'new-instance', receivedAt);
        expect(result.equipment).toEqual([{ ...incoming.item, instanceId: 'new-instance', worn: false, invested: false }]);
        expect(result.receivedSessionGiftIds).toEqual(['gift-1']);
        expect(result.updatedAt).toBe(receivedAt);
        expect(JSON.stringify({ character, incoming })).toBe(original);
    });

    it('deduplicates redelivery after serialization, migration, and removal of the item', () => {
        const incoming = gift();
        const received = applyGiftToCharacter(createEmptyCharacter(), incoming, 'copy-1', receivedAt);
        const reloaded = migrateCharacter(JSON.parse(JSON.stringify({ ...received, equipment: [] })));
        expect(applyGiftToCharacter(reloaded, incoming, 'copy-2', receivedAt)).toBe(reloaded);
        expect(reloaded.equipment).toEqual([]);
    });

    it('keeps existing inventory and independent gifts, even if their item id is identical', () => {
        const incoming = gift();
        const original = createEmptyCharacter();
        original.equipment = [{ id: 'rope', name: 'Rope', bulk: 1 }];
        const first = applyGiftToCharacter(original, incoming, 'copy-1', receivedAt);
        const second = applyGiftToCharacter(first, { ...incoming, id: 'gift-2' }, 'copy-2', receivedAt);
        expect(second.equipment.map(i => i.instanceId)).toEqual([undefined, 'copy-1', 'copy-2']);
        expect(second.equipment[0]).toBe(original.equipment[0]);
        expect(second.receivedSessionGiftIds).toEqual(['gift-1', 'gift-2']);
        expect(second.id).toBe(original.id);
    });

    it('does not inherit the sender container or equipped state', () => {
        const incoming = gift();
        incoming.item = { ...incoming.item, worn: true, invested: true, wielded: { hands: 2 }, containerId: 'gm-bag' };
        const [received] = applyGiftToCharacter(createEmptyCharacter(), incoming, 'copy-1', receivedAt).equipment;
        expect(received).toMatchObject({ worn: false, invested: false });
        expect(received.wielded).toBeUndefined();
        expect(received.containerId).toBeUndefined();
    });
});

describe('coin gifts (common fund)', () => {
    const coinGift = (copper: number, id = 'coin_sale-1'): SessionCoinGift => ({ id, copper, fromName: 'Seller', fromUid: 'u1' });

    it('adds optimally converted coins on top of the purse and records the receipt', () => {
        const character = { ...createEmptyCharacter(), currency: { pp: 0, gp: 5, sp: 9, cp: 9 } };
        const result = applyGiftToCharacter(character, coinGift(1234), 'unused', receivedAt);
        expect(result.currency).toEqual({ pp: 1, gp: 7, sp: 12, cp: 13 });
        expect(result.receivedSessionGiftIds).toEqual(['coin_sale-1']);
        expect(result.updatedAt).toBe(receivedAt);
        expect(result.equipment).toEqual(character.equipment);
    });

    it('pays only once: a redelivery with the same id changes nothing, even after the purse was spent', () => {
        const first = applyGiftToCharacter(createEmptyCharacter(), coinGift(250), 'unused', receivedAt);
        const spent = { ...first, currency: { pp: 0, gp: 0, sp: 0, cp: 0 } };
        const again = applyGiftToCharacter(migrateCharacter(JSON.parse(JSON.stringify(spent))), coinGift(250), 'unused', receivedAt);
        expect(again.currency).toEqual({ pp: 0, gp: 0, sp: 0, cp: 0 });
        expect(again.receivedSessionGiftIds).toEqual(['coin_sale-1']);
    });

    it('records the receipt but pays nothing for an amount the rules would never accept', () => {
        for (const bad of [0, -5, 1.5, COIN_GIFT_MAX_CP + 1, Number.NaN, '100' as unknown as number]) {
            const result = applyGiftToCharacter(createEmptyCharacter(), coinGift(bad), 'unused', receivedAt);
            expect(result.currency).toEqual(createEmptyCharacter().currency);
            expect(result.receivedSessionGiftIds).toEqual(['coin_sale-1']);
        }
        expect(validCoinGiftCopper(COIN_GIFT_MAX_CP)).toBe(COIN_GIFT_MAX_CP);
    });
});

