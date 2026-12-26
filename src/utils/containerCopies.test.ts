import { describe, expect, it } from 'vitest';
import { getGear } from '../data';
import { clearGameData, getGameData, setGameData } from '../data/gameDataStore';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types/character';
import { applyGiftToCharacter } from './sessionGift';
import { addCustomItemToCharacter, buildGearEquipmentItem } from './sheetCharacterActions';
import { emptyCustomItemForm } from './customItems';
import { getContainerContents } from './inventoryData';
import { applySale, completePendingSale, quoteSale } from './sellItems';
import { catalogEntryToEquipped, treasureCatalog } from './treasureItems';
import { sameCharacterContent } from './characterStorage';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const gear = (name: string) => ({ ...buildGearEquipmentItem(getGear().find(g => g.name === name)!), quantity: 1 });
const pg = (...equipment: EquippedItem[]) => ({ ...createEmptyCharacter(), equipment });

describe('contenitori in pila', () => {
    it('prima del catalogo conserva il legame e alla riapertura separa le copie come al caricamento diretto', () => {
        const sack = { ...gear('Sack'), instanceId: undefined, isContainer: false, quantity: 2 };
        const old = pg(sack, { ...gear('Rope'), containerId: sack.id });
        const data = getGameData('test');
        let saved: Character;
        try {
            clearGameData();
            saved = migrateCharacter(structuredClone(old));
            expect(saved.equipment).toHaveLength(2);
            expect(saved.equipment[0].instanceId).toBeTruthy();
            expect(saved.equipment[1].containerId).toBe(saved.equipment[0].instanceId);
        } finally {
            setGameData(data);
        }
        const reopened = migrateCharacter(saved);
        expect(reopened.equipment).toHaveLength(3);
        expect(reopened.equipment).toEqual(migrateCharacter(old).equipment);
    });

    it('mantiene i legami sulla prima copia anche senza istanze, senza differenze tra dispositivi', () => {
        const sack = { ...gear('Sack'), isContainer: false, instanceId: undefined, quantity: 3, worn: true,
            invested: true, investedAt: 4, customization: { customName: 'Rosso' }, grantedBy: 'feat:a', grantedInactive: true };
        const old = { ...pg(sack, { ...gear('Torch'), instanceId: undefined, containerId: sack.id, affixedTo: sack.id }),
            grantedItemLedger: { 'feat:a|sack': sack.id, hand: '' } };
        const a = migrateCharacter(structuredClone(old));
        const [first, second, third, child] = a.equipment;
        expect(a.equipment).toHaveLength(4);
        expect(first).toMatchObject({ quantity: 1, invested: true, worn: true, investedAt: 4, customization: sack.customization, grantedBy: sack.grantedBy });
        expect(child).toMatchObject({ containerId: first.instanceId, affixedTo: first.instanceId });
        expect(a.grantedItemLedger).toEqual({ 'feat:a|sack': first.instanceId, hand: '' });
        for (const copy of [second, third]) {
            expect(copy).toMatchObject({ quantity: 1, worn: false, invested: false, capacity: 8 });
            expect(copy.investedAt ?? copy.grantedBy ?? copy.grantedInactive ?? copy.customization).toBeUndefined();
            expect(getContainerContents(a.equipment, copy.instanceId!)).toEqual([]);
        }
        expect(migrateCharacter(a).equipment).toEqual(a.equipment);
        expect(migrateCharacter(structuredClone(old)).equipment).toEqual(a.equipment);
        expect(a.updatedAt).toBe(old.updatedAt);
        expect(sameCharacterContent(prepareStoredCharacter(structuredClone(old)), prepareStoredCharacter(a))).toBe(true);
    });

    it('riserva gli id esistenti, divide fino a 50 e conserva anche la voce malformata', () => {
        const bag = { ...gear('Misdirecting Haversack'), instanceId: 'original', quantity: 50 };
        const other = { ...gear('Torch'), instanceId: migrateCharacter(pg(bag)).equipment[1]?.instanceId };
        const migrated = migrateCharacter(pg(bag, other));
        expect(new Set(migrated.equipment.map(e => e.instanceId)).size).toBe(51);
        expect(migrated.equipment[0].instanceId).toBe('original');
        expect(migrated.equipment[50].instanceId).toBe(other.instanceId);
        for (const quantity of [0, -1, NaN, Infinity, 51, 1000000]) {
            const result = migrateCharacter(pg({ ...bag, quantity }));
            expect(result.equipment.map(e => e.quantity)).toEqual([quantity > 50 && Number.isFinite(quantity) ? quantity : 1]);
        }
    });

    it('se finisce la concessione lascia disponibili la copia privata e il contenuto', () => {
        const sack = { ...gear('Sack'), quantity: 2, instanceId: undefined, grantedBy: 'feat:old' };
        const owner = { ...pg(sack, { ...gear('Rope'), containerId: sack.id }), grantedItemLedger: { 'feat:old|sack': sack.id } };
        const loaded = prepareStoredCharacter(owner);
        expect(loaded.equipment.map(e => e.id)).toEqual([sack.id, gear('Rope').id]);
        expect(loaded.equipment[0].grantedBy).toBeUndefined();
        expect(loaded.equipment[1].containerId).toBeUndefined();
    });

    it('un’istanza uguale all’id del catalogo non condivide il contenuto con la copia venduta', () => {
        const sack = gear('Sack');
        const owner = migrateCharacter(pg({ ...sack, instanceId: sack.id, quantity: 2 }, { ...gear('Rope'), containerId: sack.id }));
        const spare = owner.equipment[1].instanceId!;
        expect(getContainerContents(owner.equipment, spare)).toHaveLength(0);
        const sold = applySale(owner, [{ key: spare, quantity: 1, mode: 'full' }]);
        expect(sold.equipment[1].containerId).toBe(sack.id);
    });

    it('fra due voci dello stesso catalogo il registro segue quella concessa senza istanza', () => {
        const sack = gear('Sack');
        const granted = { ...sack, instanceId: undefined, quantity: 2, grantedBy: 'feat:old' };
        const owner = { ...pg(sack, granted), grantedItemLedger: { 'feat:old|sack': sack.id } };
        const loaded = prepareStoredCharacter(owner);
        expect(loaded.equipment.map(e => e.grantedBy)).toEqual([undefined, undefined]);
        expect(loaded.equipment[0].instanceId).toBe(sack.instanceId);
    });

    it('un invio dal Tesoro crea cinque Zaini, una sola ricevuta anche dopo un ritentativo', () => {
        const item = catalogEntryToEquipped(treasureCatalog().find(g => g.name === 'Backpack')!, 5);
        const gift = { id: 'dono', item, fromName: 'GM' };
        const result = applyGiftToCharacter(pg(), gift, 'ricevuto', 'oggi');
        expect(result.equipment.map(e => e.quantity)).toEqual([1, 1, 1, 1, 1]);
        expect(new Set(result.equipment.map(e => e.instanceId)).size).toBe(5);
        expect(applyGiftToCharacter(result, gift, 'altro', 'domani')).toBe(result);
        expect(result.receivedSessionGiftIds).toEqual(['dono']);
    });

    it('acquisto personalizzato a prezzo unitario, rivendita di una sola copia', () => {
        const form = { ...emptyCustomItemForm(), isContainer: true, name: 'Sacca', quantity: 3, priceGp: 2 };
        const owner = { ...pg(), currency: { gp: 6, cp: 0, sp: 0, pp: 0 } };
        const bought = addCustomItemToCharacter(owner, form, true)!;
        expect(bought.currency.gp).toBe(0);
        expect(bought.equipment.map(e => e.custom?.priceGp)).toEqual([2, 2, 2]);
        const sold = applySale(bought, [{ key: bought.equipment[1].instanceId!, quantity: 1 }]);
        expect(sold.equipment).toEqual([bought.equipment[0], bought.equipment[2]]);
        expect(sold.currency.gp).toBe(1);
        expect(addCustomItemToCharacter(owner, { ...form, quantity: 4 }, true)).toBeNull();
    });

    it('vendita parziale della pila enorme, poi totale con recupero del contenuto', () => {
        const pack = { ...gear('Backpack'), quantity: 55 };
        const owner = { ...pg(pack, { ...gear('Torch'), containerId: pack.instanceId }), currency: { gp: 0, cp: 0, sp: 0, pp: 0 } };
        const request = [{ key: pack.instanceId!, quantity: 3 }];
        expect(quoteSale(owner, request).totalCp).toBe(15);
        const sold = applySale(owner, request);
        expect(sold.equipment[0].quantity).toBe(52);
        expect(sold.equipment[1].containerId).toBe(pack.instanceId);
        const rest = applySale(sold, [{ key: pack.instanceId!, quantity: 99 }]);
        expect(rest.equipment.map(e => e.containerId)).toEqual([undefined]);
        expect(rest.currency.gp * 100 + rest.currency.sp * 10 + rest.currency.cp).toBe(275);
    });

    it('B1052 somma righe ripetute della stessa pila anche alla chiusura diretta', () => {
        const rope = { ...gear('Rope'), quantity: 5 };
        const owner = { ...pg(rope), pendingSale: {
            saleId: 'divisa', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Valeros', shares: [],
            lines: [1, 2].map(quantity => ({ key: rope.instanceId!, label: rope.name, quantity })), totalCp: 15, sellerCp: 5,
        } };
        expect.soft(completePendingSale(owner).equipment[0].quantity).toBe(2);
        const migrated = migrateCharacter(owner);
        expect(migrated.pendingSale?.lines).toEqual([{ ...owner.pendingSale.lines[0], quantity: 3 }]);
        expect(completePendingSale(migrated).equipment[0].quantity).toBe(2);
    });

    it('B1052 la prima e la seconda già scelte su una pila ancora intera non diventano la terza', () => {
        const pack = { ...gear('Backpack'), instanceId: 'pila', quantity: 3 };
        const owner = { ...pg(pack), pendingSale: {
            saleId: 'divisa', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Valeros', shares: [],
            lines: ['pila', 'copy-2-pila'].map(key => ({ key, label: pack.name, quantity: 1 })), totalCp: 10, sellerCp: 5,
        } };
        const loaded = migrateCharacter(owner);
        expect(loaded.pendingSale).toEqual(owner.pendingSale);
        expect(migrateCharacter(loaded).pendingSale).toEqual(owner.pendingSale);
        expect(completePendingSale(loaded).equipment.map(e => e.instanceId)).toEqual(['copy-3-pila']);
    });

    it('B1052 un doppione con suffisso di collisione appartiene solo alla pila da cui proviene', () => {
        const pack = { ...gear('Backpack'), instanceId: 'pila', quantity: 3 };
        const other = { ...pack, instanceId: 'copy-3-pila', quantity: 1 };
        const owner = { ...pg(other, pack), pendingSale: {
            saleId: 'divisa', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Valeros', shares: [],
            lines: [1, 1].map(quantity => ({ key: 'copy-3-pila-2', label: pack.name, quantity })), totalCp: 10, sellerCp: 5,
        } };
        const loaded = migrateCharacter(owner);
        expect(completePendingSale(loaded).equipment.map(e => e.instanceId)).toEqual(['copy-3-pila', 'copy-2-pila']);
    });

    it('riprende la vendita divisa salvata prima di separare le copie', () => {
        const pack = { ...gear('Backpack'), instanceId: undefined, quantity: 5 };
        const loaded = migrateCharacter({ ...pg(pack), currency: { gp: 0, cp: 0, sp: 0, pp: 0 }, pendingSale: {
            saleId: 'divisa', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Valeros', shares: [],
            lines: [{ key: pack.id, label: pack.name, quantity: 3 }], totalCp: 15, sellerCp: 5,
        } });
        expect(loaded.equipment).toHaveLength(5);
        const paid = completePendingSale(migrateCharacter(loaded));
        expect(paid.equipment.map(e => e.quantity)).toEqual([1, 1]);
        expect(paid.currency.cp).toBe(5);
    });
});
