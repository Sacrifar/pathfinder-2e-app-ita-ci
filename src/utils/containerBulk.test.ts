import { describe, expect, it } from 'vitest';
import { ancestries, getGear } from '../data';
import { createEmptyCharacter, migrateCharacter, type EquippedItem } from '../types/character';
import { buildGearEquipmentItem } from './sheetCharacterActions';
import { getBulkReader, getBulkStatus } from './encumbrance';
import { getInventoryGroups } from './printInventory';
import { generateStatBlock } from './statBlock';
import { recalculateCharacter } from './characterRecalculator';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const entry = (name: string, extra: Partial<EquippedItem> = {}) => ({ ...buildGearEquipmentItem(gear(name)), ...extra });
const character = (...equipment: EquippedItem[]) => ({ ...createEmptyCharacter(), equipment });

describe('contenitori di catalogo', () => {
    it('lo Zaino già indossato dentro il Baule riduce il contenuto ed è assente dal Baule anche in stampa', () => {
        const chest = entry('Chest');
        const pack = entry('Backpack', { containerId: chest.instanceId, worn: true });
        const rope = entry('Rope', { quantity: 20, containerId: pack.instanceId });
        const old = character(chest, pack, rope);
        for (const saved of [old, migrateCharacter(old)]) {
            expect(getBulkStatus(saved)).toMatchObject({ currentBulk: 2, totalBulkReduction: 2 });
            const printed = getInventoryGroups(saved, 'en').groups.flatMap(g => g.items).find(i => i.name === 'Backpack')!;
            expect(printed.bulkLabel).toBe('-');
            expect(printed.container).toBeUndefined();
        }
        expect(migrateCharacter(old).equipment[1].containerId).toBeUndefined();
    });

    it.each([['Sack', 8], ['Misdirecting Haversack', 1], ["Pathfinder's Pouch", 1]] as const)(
        '%s è un contenitore anche su una vecchia scheda con più copie', (name, capacity) => {
            const old = entry(name, { isContainer: false, capacity: 0, name: 'Vecchio' });
            const other = entry(name);
            const rope = entry('Rope', { containerId: old.instanceId });
            const pg = migrateCharacter(character(old, other, rope));
            expect(other).toMatchObject({ isContainer: true, capacity });
            expect(pg.equipment[0]).toMatchObject({ isContainer: true, capacity, instanceId: old.instanceId });
            expect(pg.equipment[2].containerId).toBe(old.instanceId);
            expect(migrateCharacter(pg).equipment).toEqual(pg.equipment);
            expect(getInventoryGroups(pg, 'en').groups.flatMap(g => g.items).find(i => i.name === 'Rope')?.container).toBe(name);
        });

    it('solo una capienza positiva abilita Riposto, non una fondina limitata a certe armi', () => {
        expect(entry("Gunner's Bandolier").isContainer).toBe(false);
        expect(entry('Sack').isContainer).toBe(true);
    });

    it('i valori portati del catalogo valgono anche per le copie riposte, senza modificare il valore salvato', () => {
        const catalog = getGear().filter(g => g.heldOrStowed !== undefined);
        expect(catalog).toHaveLength(47);
        for (const g of catalog) {
            const item = buildGearEquipmentItem(g);
            const reader = getBulkReader(character(item));
            expect(reader.unit(item), g.name).toBe(g.heldOrStowed);
            expect(reader.total({ ...item, containerId: 'altro', quantity: 2 }), g.name).toBe(g.heldOrStowed! * 2);
            expect(reader.unit({ ...item, worn: true }), g.name).toBe(g.bulk);
            expect(item.bulk).toBe(g.bulk);
        }
    });

    it('lo Zaino fa scattare Ingombrato a 6, indossarlo fa tornare a 5 e 9 L', () => {
        const pack = entry('Backpack');
        const rest = entry('Rope', { quantity: 59 });
        const pg = recalculateCharacter({ ...character(pack, rest), ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        expect(getBulkStatus(pg)).toMatchObject({ currentBulk: 6, isEncumbered: true });
        expect(pg.encumberedByBulk).toBe(true);
        expect(pg.speed.land).toBe(15);
        expect(getInventoryGroups(pg, 'it').groups.flatMap(g => g.items).find(i => i.name === 'Zaino')?.bulkLabel).toBe('L');
        expect(generateStatBlock(pg)).toContain('Backpack (Bulk L)');
        const worn = recalculateCharacter({ ...pg, equipment: [{ ...pack, worn: true }, rest] });
        expect(getBulkStatus(worn)).toMatchObject({ currentBulk: 5.9, isEncumbered: false });
        expect(worn.encumberedByBulk).toBeFalsy();
        expect(worn.speed.land).toBe(25);
    });

    it('lo Zaino nello Zaino indossato occupa L e la riduzione non si conta due volte', () => {
        const outer = entry('Backpack', { worn: true });
        const inner = entry('Backpack', { containerId: outer.instanceId });
        const rope = entry('Rope', { quantity: 20, containerId: outer.instanceId });
        expect(getBulkStatus(character(outer, inner, rope))).toMatchObject({ currentBulk: 0.1, totalBulkReduction: 2 });
        expect(getBulkStatus(character(outer, inner))).toMatchObject({ currentBulk: 0, totalBulkReduction: 0.1 });
    });

    it('bisacce trasportate dal PG e tasca extradimensionale del Pathfinder', () => {
        const bags = entry('Saddlebags');
        const rope = entry('Rope', { quantity: 10, containerId: bags.instanceId });
        expect(getBulkStatus(character(bags, rope)).currentBulk).toBe(2);
        const pouch = entry("Pathfinder's Pouch");
        expect(getBulkStatus(character(pouch, { ...rope, containerId: pouch.instanceId })))
            .toMatchObject({ currentBulk: 0.1, totalBulkReduction: 1 });
    });
});
