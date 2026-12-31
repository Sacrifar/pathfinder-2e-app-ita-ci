import { describe, expect, it } from 'vitest';
import type { EquippedItem } from '../types';
import { removeWeaponCopy, stowWeaponCopy, toggleWeaponGrip, wieldExistingWeapon } from './weaponInventory';

const copy = (instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: 'sword', instanceId, name: 'Sword', bulk: 1, ...extra });

describe('weaponInventory: copie della stessa arma', () => {
    const a = copy('a', { wielded: { hands: 1 }, customization: { customName: 'Prima' } });
    const b = copy('b', { wielded: { hands: 1 }, customization: { customName: 'Seconda', bonusDamage: 2 } });

    it('removeWeaponCopy toglie solo la copia scelta, con la sua customization', () => {
        expect(removeWeaponCopy([a, b], 'a')).toEqual([b]);
        expect(removeWeaponCopy([a, b], 'zzz')).toEqual([a, b]);
    });
    it('removeWeaponCopy: voci legacy senza instanceId si trovano per id', () => {
        const legacy: EquippedItem = { id: 'axe', name: 'Axe', bulk: 1 };
        expect(removeWeaponCopy([legacy, a], 'axe')).toEqual([a]);
    });
    it('toggleWeaponGrip cambia solo la presa della copia scelta', () => {
        const result = toggleWeaponGrip([a, b], 'b');
        expect(result[0]).toBe(a);
        expect(result[1].wielded).toEqual({ hands: 2 });
        expect(toggleWeaponGrip(result, 'b')[1].wielded).toEqual({ hands: 1 });
    });
    it('toggleWeaponGrip ignora le copie riposte', () => {
        const stowed = copy('c');
        expect(toggleWeaponGrip([stowed], 'c')[0]).toBe(stowed);
    });
    it('B273: due spade identiche, riponendo la seconda la prima resta invariata (stessa istanza)', () => {
        const result = stowWeaponCopy([a, b], 'b', () => 'Seconda +1');
        expect(result[0]).toBe(a);
        expect(result[1].wielded).toBeUndefined();
        expect(result[1].name).toBe('Seconda +1');
        expect(result[1].customization).toEqual(b.customization);
        expect(result[1].instanceId).toBe('b');
    });
    it('stowWeaponCopy: senza nome migliorato tiene il nome attuale; chiave legacy per id', () => {
        const legacy: EquippedItem = { id: 'axe', name: 'Axe', bulk: 1, wielded: { hands: 1 } };
        const result = stowWeaponCopy([legacy, a], 'axe');
        expect(result[0]).toEqual({ id: 'axe', name: 'Axe', bulk: 1, wielded: undefined });
        expect(result[1]).toBe(a);
        expect(stowWeaponCopy([a, b], 'zzz', () => 'x')).toEqual([a, b]);
    });
    it('B273: due spade lunghe identiche (stesso id), rimuovere la seconda non tocca la prima', () => {
        const first = copy('first', { id: 'longsword', wielded: { hands: 1 } });
        const second = copy('second', { id: 'longsword', wielded: { hands: 1 } });
        expect(removeWeaponCopy([first, second], 'second')).toEqual([first]);
        expect(toggleWeaponGrip([first, second], 'second')[0]).toBe(first);
    });
    it('wieldExistingWeapon impugna UNA copia (la prima non impugnata) e lascia le altre', () => {
        const stowed1 = copy('s1', { customization: { customName: 'S1' } });
        const stowed2 = copy('s2', { customization: { customName: 'S2' } });
        const result = wieldExistingWeapon([stowed1, stowed2], 'sword', 1)!;
        expect(result[0].wielded).toEqual({ hands: 1 });
        expect(result[1]).toBe(stowed2);
        expect(result[0].customization).toEqual({ customName: 'S1' });
    });
    it('wieldExistingWeapon preferisce una copia non impugnata e restituisce undefined senza copie', () => {
        const stowed = copy('s');
        const result = wieldExistingWeapon([a, stowed], 'sword', 2)!;
        expect(result[0]).toBe(a);
        expect(result[1].wielded).toEqual({ hands: 2 });
        expect(wieldExistingWeapon([a], 'other', 1)).toBeUndefined();
    });
});
