import { describe, expect, it } from 'vitest';
import { ancestries, getGear, getWeapons } from '../data';
import { getInventoryContainers, getReadyItems } from './inventoryData';
import { createEmptyCharacter, migrateCharacter, type EquippedItem } from '../types/character';
import { buildGearEquipmentItem } from './sheetCharacterActions';
import { getBulkReader, getBulkStatus, getInventoryBulk } from './encumbrance';
import { getInventoryGroups } from './printInventory';
import { generateStatBlock } from './statBlock';
import { recalculateCharacter } from './characterRecalculator';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const entry = (name: string, extra: Partial<EquippedItem> = {}) => ({ ...buildGearEquipmentItem(gear(name)), quantity: 1, ...extra });
const character = (...equipment: EquippedItem[]) => ({ ...createEmptyCharacter(), equipment });

describe('contenitori di catalogo', () => {
    it('due copie della stessa voce senza istanza contano entrambe', () => {
        const rope = { id: gear('Rope').id, name: 'Rope', bulk: 0.1 };
        expect(getBulkStatus(character(rope, rope)).currentBulk).toBe(0.2);
    });

    it('un falso contenitore nello Zaino non nasconde il peso del figlio prima della migrazione', () => {
        const pack = entry('Backpack', { worn: true });
        const bag = entry('Bag of Cats', { containerId: pack.instanceId });
        const rope = entry('Rope', { containerId: bag.instanceId });
        const pg = character(pack, bag, rope);
        expect(getInventoryBulk(pg).used(pack)).toBe(1);
        expect(getBulkStatus(pg).currentBulk).toBe(0.1);
        expect(getBulkStatus(migrateCharacter(pg))).toEqual(getBulkStatus(pg));
    });

    it('una vecchia Borsa Spaziosa oltre capienza segnala tutto il carico e pesa solo 1 all’esterno', () => {
        const pack = entry('Backpack', { worn: true });
        const pouch = entry('Spacious Pouch (Type I)', { containerId: pack.instanceId });
        const ladder = entry('Ladder (10-foot)', { quantity: 9, containerId: pouch.instanceId });
        const { used, status } = getInventoryBulk(character(pack, pouch, ladder));
        expect(used(pouch)).toBe(27);
        expect(used(pack)).toBe(1);
        expect(status.currentBulk).toBe(0);
    });

    it('somma tre livelli e sottrae solo una volta il contenuto extradimensionale', () => {
        const outer = entry('Backpack', { worn: true });
        const inner = entry('Backpack', { containerId: outer.instanceId });
        const sack = entry('Sack', { containerId: inner.instanceId });
        const pouch = entry('Spacious Pouch (Type I)', { containerId: sack.instanceId });
        const ladder = entry('Ladder (10-foot)', { containerId: sack.instanceId });
        const load = entry('Ladder (10-foot)', { containerId: pouch.instanceId, quantity: 3 });
        const pg = character(load, ladder, outer, inner, pouch, sack);
        expect(getBulkStatus(pg)).toMatchObject({ currentBulk: 2.2, totalBulkReduction: 11 });
        expect(getBulkStatus(character(outer, { ...pouch, containerId: outer.instanceId }, load)))
            .toMatchObject({ currentBulk: 0, totalBulkReduction: 10 });
    });

    it('un ciclo importato non annulla il peso della borsa stessa', () => {
        const pouch = entry('Spacious Pouch (Type I)');
        const sack = entry('Sack', { containerId: pouch.instanceId });
        expect(getBulkStatus(character({ ...pouch, containerId: pouch.instanceId })).currentBulk).toBe(1);
        expect(getBulkStatus(character({ ...pouch, containerId: sack.instanceId }, sack)).currentBulk).toBe(1.1);
    });

    it.each(['Backpack', 'Sturdy Satchel', 'Chair Storage'])('%s condivide le prime due unità, le borse magiche restano indipendenti', name => {
        const pack = entry('Backpack', { worn: true });
        const other = entry(name, { worn: true });
        const bags = [pack, other, entry('Spacious Pouch (Type I)'), entry('Spacious Pouch (Type I)')];
        const pg = character(...bags, ...bags.map((bag, i) => entry('Rope', { quantity: i ? 30 : 8, containerId: bag.instanceId })));
        expect(getInventoryContainers(pg.equipment)).toHaveLength(4);
        expect(getBulkStatus(pg)).toMatchObject({ currentBulk: 3.8, totalBulkReduction: 8 });
    });

    it('il catalogo prevale su nome e flag, anche prima della migrazione', () => {
        const names = ['Backpack Ballista', 'Backpack Catapult', 'Backpack Ballista Bolts', 'Backpack Catapult Stones',
            'Bag of Cats', 'Cloud Pouch', "Osteomancer's Pouch", 'Vortex Pouch'];
        const fake = names.map(name => {
            const data = gear(name) ?? getWeapons().find(w => w.name === name)!;
            return { id: data.id, name, bulk: data.bulk, isContainer: true };
        });
        const legacy = { name: 'Old Backpack', id: 'legacy', bulk: 0 };
        const rope = entry('Rope', { containerId: fake[0].id });
        const pg = character(...fake, legacy, rope);
        expect(getInventoryContainers(pg.equipment)).toEqual([legacy]);
        expect(getReadyItems(pg.equipment)).toContain(rope);
        const saved = migrateCharacter(pg);
        expect(saved.equipment[saved.equipment.length - 1].containerId).toBeUndefined();
        expect(getInventoryContainers(saved.equipment).map(e => e.id)).toEqual(['legacy']);
        expect(migrateCharacter(saved).equipment).toEqual(saved.equipment);
    });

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
