import { describe, expect, it } from 'vitest';
import { getGear } from '../data';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import { getBulkStatus } from './encumbrance';
import { itemKey } from './equipmentInstance';
import { quoteSale } from './sellItems';
import { addGearToCharacter, buyGearForCharacter, completeCraftingProject } from './sheetCharacterActions';
import { applyGiftToCharacter } from './sessionGift';
import { catalogEntryToEquipped, treasureCatalog } from './treasureItems';
import { coinsToCp } from './treasure';

// [pieces, price in copper, Bulk for the entire purchase]
const lots: Record<string, [number, number, number]> = {
    Arrows: [10, 10, 0.1], Bolts: [10, 10, 0.1], 'Blowgun Darts': [10, 5, 0.1], 'Sling Bullets': [10, 1, 0.1],
    Candle: [10, 1, 0], Chalk: [10, 1, 0], Sack: [5, 1, 0.5],
    'Backpack Ballista Bolts': [10, 10, 0.1], 'Backpack Catapult Stones': [10, 10, 1], Cutlery: [10, 10, 0.1],
    'Light Writer Plates': [10, 300, 0], 'Practice Target': [10, 20, 1], 'Sling Darts': [10, 10, 0],
    'Spray Pellets': [10, 10, 0.1], 'Wooden Taws': [10, 10, 0.1], 'Sun Shot': [10, 10, 0.1],
};
const five = ['Dwarven Scattergun', 'Explosive Dogslicer', 'Flingflenser', 'Harmona Gun'];
const catalog = getGear();
for (const g of catalog.filter(g => g.name.startsWith('Rounds ('))) {
    lots[g.name] = [five.includes(g.name.slice(8, -1)) ? 5 : 10, 10, 0.1];
}
const treasure = treasureCatalog();
const owner = () => ({ ...createEmptyCharacter(), currency: { gp: 10, pp: 0, sp: 0, cp: 0 } });

describe('lotti di catalogo', () => {
    it('il listino comprende anche Candela e Spray Pellets', () => {
        expect(catalog.filter(g => (g.qty ?? 1) > 1).map(g => g.name).sort()).toEqual(Object.keys(lots).sort());
    });

    it.each(Object.keys(lots))('%s acquisto, vendita, gratis, progetto e dono di due lotti', name => {
        const [pieces, price, bulk] = lots[name];
        const gear = catalog.find(g => g.name === name)!;
        const pg = owner();
        const bought = buyGearForCharacter(pg, gear)!;
        expect(coinsToCp(bought.currency)).toBe(1000 - price);
        const crafted = completeCraftingProject({ ...pg, crafting: { dailyItems: [], projects: [
            { id: 'p', name, isFinished: true, daysSpent: 1, targetValue: price / 10, progress: price / 10 },
        ] } }, 'p', [gear])!;
        for (const result of [bought, addGearToCharacter(pg, gear), crafted, migrateCharacter(bought)]) {
            expect(result.equipment.map(e => e.quantity)).toEqual(name === 'Sack' ? Array(5).fill(1) : [pieces]);
            expect(getBulkStatus(result).currentBulk).toBe(bulk);
            const lines = result.equipment.map(e => ({ key: itemKey(e), quantity: pieces }));
            expect(quoteSale(result, lines)).toMatchObject({ totalMills: price * 500, totalCp: Math.floor(price / 2) });
            expect(quoteSale(result, lines.map(l => ({ ...l, mode: 'full' }))).totalCp).toBe(price);
        }
        const item = catalogEntryToEquipped(treasure.find(e => e.id === gear.id)!, 2);
        const gift = { id: 'g', fromName: 'GM', item };
        const received = applyGiftToCharacter(pg, gift, 'i', 'oggi');
        expect(received.equipment.map(e => e.quantity)).toEqual(name === 'Sack' ? Array(10).fill(1) : [pieces * 2]);
        expect(getBulkStatus(received).currentBulk).toBe(bulk * 2);
        expect(applyGiftToCharacter(received, gift, 'ii', 'domani')).toBe(received);
    });

    it.each(["Adventurer's Pack", "Cartographer's Kit"])('%s resta un kit, volume 1 anche su scheda vecchia', name => {
        const gear = catalog.find(g => g.name === name)!;
        const bought = buyGearForCharacter({ ...owner(), currency: { pp: 5, gp: 0, sp: 0, cp: 0 } }, gear)!;
        expect(bought.equipment).toHaveLength(1);
        expect(getBulkStatus(bought).currentBulk).toBe(1);
        const old = { ...bought, equipment: [{ ...bought.equipment[0], bulk: 0, quantity: 2 }] };
        expect(getBulkStatus(migrateCharacter(old)).currentBulk).toBe(2);
    });
});
