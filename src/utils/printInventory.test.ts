import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getBulkStatus } from './encumbrance';
import { getInventoryGroups } from './printInventory';
import { getTotalWealthGp } from './inventoryData';

// Ids from the game data: Longsword LJdbVTOZog39EEbi, Backpack 3lgwjrFEsQVKzhh7 (container, bulkReduction 2),
// Rope fyYnQf1NAx9fWFaS, Healing Potion (Minor) 2RuepCemJhrpKKao (consumable), Agate 7SPJO9xr89N8E23s (treasure).
const item = (over: Partial<EquippedItem> & Pick<EquippedItem, 'id' | 'name' | 'bulk'>): EquippedItem => ({ instanceId: `i-${over.id}`, ...over });

const character = (): Character => ({
    ...createEmptyCharacter(), level: 3,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    currency: { pp: 1, gp: 15, sp: 25, cp: 130 },
    equipment: [
        item({ id: 'LJdbVTOZog39EEbi', name: 'Longsword', bulk: 1, wielded: { hands: 1 } }),
        item({ id: '3lgwjrFEsQVKzhh7', name: 'Backpack', bulk: 0, isContainer: true, worn: true }),
        item({ id: 'fyYnQf1NAx9fWFaS', name: 'Rope', bulk: 0.1, containerId: 'i-3lgwjrFEsQVKzhh7' }),
        item({ id: '2RuepCemJhrpKKao', name: 'Healing Potion (Minor)', bulk: 0.1, quantity: 2 }),
        item({ id: '7SPJO9xr89N8E23s', name: 'Agate', bulk: 0 }),
    ],
});

describe('getInventoryGroups (print sheet: inventory and wealth)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('groups: wielded weapon in hand, backpack worn, potion consumable, agate treasure, rope stowed in the backpack', () => {
        const data = getInventoryGroups(character(), 'en');
        const byId = Object.fromEntries(data.groups.map(g => [g.id, g.items.map(i => i.name)]));
        expect(byId.held).toEqual(['Longsword']);
        expect(byId.worn).toEqual(['Backpack']);
        expect(byId.consumables).toEqual(['Healing Potion (Minor)']);
        expect(byId.treasure).toEqual(['Agate']);
        expect(byId.other).toEqual(['Rope']);
        expect(data.groups.find(g => g.id === 'other')!.items[0].container).toBe('Backpack');
    });

    it('stack bulk is quantity times the item bulk: 2 minor potions = 2 Light', () => {
        const potion = getInventoryGroups(character(), 'en').groups.find(g => g.id === 'consumables')!.items[0];
        expect(potion).toEqual({ key: 'i-2RuepCemJhrpKKao', name: 'Healing Potion (Minor)', quantity: 2, bulkLabel: '2 L', invested: false });
        // a single Light item is "L", a bulk-less item "-", a 1 Bulk item "1"
        const all = getInventoryGroups(character(), 'en').groups.flatMap(g => g.items);
        expect(all.find(i => i.name === 'Rope')).toMatchObject({ quantity: 1, bulkLabel: 'L', container: 'Backpack' });
        expect(all.find(i => i.name === 'Agate')).toMatchObject({ quantity: 1, bulkLabel: '-' });
        expect(all.find(i => i.name === 'Longsword')).toMatchObject({ quantity: 1, bulkLabel: '1' });
    });

    it('an alchemical bomb that is not wielded goes with the consumables, not "other"; a wielded one stays in hand; a plain unwielded weapon stays "other"', () => {
        const bomb = getWeapons().find(w => w.group === 'bomb' && w.name === 'Alchemist\'s Fire (Lesser)') ?? getWeapons().find(w => w.group === 'bomb')!;
        expect(bomb).toBeDefined();
        const c = character();
        c.equipment = [
            item({ id: bomb.id, name: bomb.name, bulk: bomb.bulk, quantity: 3 }),
            item({ id: 'LJdbVTOZog39EEbi', name: 'Longsword', bulk: 1 }),
        ];
        const byId = Object.fromEntries(getInventoryGroups(c, 'en').groups.map(g => [g.id, g.items.map(i => i.name)]));
        expect(byId.consumables).toEqual([bomb.name]);
        expect(byId.other).toEqual(['Longsword']);
        expect(byId.held).toEqual([]);
        // quantity of the stack is kept
        expect(getInventoryGroups(c, 'en').groups.find(g => g.id === 'consumables')!.items[0].quantity).toBe(3);
        // in hand: held, as any wielded item
        const wielded = { ...c, equipment: [item({ id: bomb.id, name: bomb.name, bulk: bomb.bulk, wielded: { hands: 1 } })] };
        const heldGroups = Object.fromEntries(getInventoryGroups(wielded, 'en').groups.map(g => [g.id, g.items.map(i => i.name)]));
        expect(heldGroups.held).toEqual([bomb.name]);
        expect(heldGroups.consumables).toEqual([]);
    });

    it('total Bulk equals getBulkStatus (the Gear panel bar): 1 sword + 0.2 potions + 0.1 rope - 0.1 backpack reduction = 1; 2 L', () => {
        const c = character();
        const data = getInventoryGroups(c, 'en');
        const status = getBulkStatus(c);
        expect(data.bulk.current).toBe(status.currentBulk);
        expect(data.bulk.max).toBe(status.maxBulk);
        expect(data.bulk.encumberedAfter).toBe(status.encumberedBulk);
        expect(status.currentBulk).toBeCloseTo(1.2, 5);
        expect(data.bulk.label).toBe('1; 2 L');
        // Str 10: encumbered after 5 Bulk, maximum 10
        expect(data.bulk.encumberedAfter).toBe(5);
        expect(data.bulk.max).toBe(10);
    });

    it('wealth: 1 pp + 15 gp + 25 sp + 130 cp = 28.8 gp (10 gp + 15 + 2.5 + 1.3)', () => {
        const data = getInventoryGroups(character(), 'en');
        expect(data.wealth).toMatchObject({ pp: 1, gp: 15, sp: 25, cp: 130 });
        expect(data.wealth.totalGp).toBeCloseTo(28.8, 5);
        expect(getTotalWealthGp({ cp: 0, sp: 0, gp: 0, pp: 0 })).toBe(0);
    });

    it('invested count as on screen: a wayfinder and the aeon stone in it count as one item (fix-investiti-2)', () => {
        const gear = (name: string) => getGear().find(g => g.name === name)!;
        const c = character();
        c.equipment = [
            ...c.equipment,
            item({ id: gear('Wayfinder').id, instanceId: 'wf', name: 'Wayfinder', bulk: 0, invested: true }),
            item({ id: gear('Aeon Stone (Crescent)').id, instanceId: 'stone', name: 'Aeon Stone (Crescent)', bulk: 0, invested: true, affixedTo: 'wf' }),
        ];
        expect(getInventoryGroups(c, 'en').invested.count).toBe(1);
    });

    it('invested count and maximum; the Italian sheet names items in Italian', () => {
        const c = character();
        c.equipment = c.equipment.map(i => i.id === '3lgwjrFEsQVKzhh7' ? { ...i, invested: true } : i);
        const data = getInventoryGroups(c, 'it');
        expect(data.invested.count).toBe(1);
        expect(data.invested.max).toBe(10);
        const names = data.groups.flatMap(g => g.items.map(i => i.name));
        // every catalog item is named with its Italian name from the data
        const longswordIt = getWeapons().find(w => w.id === 'LJdbVTOZog39EEbi')!.nameIt;
        const potionIt = getGear().find(g => g.id === '2RuepCemJhrpKKao')!.nameIt;
        expect(longswordIt).toBeTruthy();
        expect(longswordIt).not.toBe('Longsword');
        expect(potionIt).toBeTruthy();
        expect(names).toContain(longswordIt);
        expect(names).toContain(potionIt);
        expect(names).not.toContain('Longsword');
        expect(names).not.toContain('Healing Potion (Minor)');
    });

    it('an empty inventory: empty groups, 0 Bulk, wealth from the character', () => {
        const data = getInventoryGroups({ ...createEmptyCharacter(), equipment: [] }, 'en');
        expect(data.groups.every(g => g.items.length === 0)).toBe(true);
        expect(data.bulk.current).toBe(0);
        expect(data.bulk.label).toBe('0');
    });
});
