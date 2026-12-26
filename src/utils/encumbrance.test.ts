import { describe, it, expect } from 'vitest';
import { applyEncumberedSpeedPenalty, getBulkStatus, getEquipmentItemBulk } from './encumbrance';
import { getGear, getArmor, getFeats } from '../data/pf2e-loader';
import type { Character } from '../types';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';

describe('Encumbered', () => {
    it('takes 10 ft off a Speed but never below 5 ft', () => {
        expect(applyEncumberedSpeedPenalty(25)).toBe(15);
        expect(applyEncumberedSpeedPenalty(10)).toBe(5);
        expect(applyEncumberedSpeedPenalty(5)).toBe(5);
        expect(applyEncumberedSpeedPenalty(0)).toBe(0);
    });
    it('is clumsy 1 and added once', () => {
        expect(calculateConditionPenalties([{ id: 'encumbered' }]).dexBased).toBe(-1);
        const byBulk = getEffectiveConditions({ conditions: [], encumberedByBulk: true });
        expect(byBulk).toHaveLength(1);
        expect(getEffectiveConditions({ conditions: [{ id: 'encumbered' }], encumberedByBulk: true })).toHaveLength(1);
        expect(getEffectiveConditions({ conditions: [] })).toHaveLength(0);
    });
});

describe('container bulk reduction', () => {
    const gearId = (name: string) => getGear().find(g => g.name === name)!.id;
    const make = (equipment: unknown[], str = 10) =>
        ({ abilityScores: { str }, level: 1, feats: [], equipment } as unknown as Character);

    it('counts standard ammunition per ten projectiles, including inside containers', () => {
        const arrows = getGear().find(g => g.name === 'Arrows')!;
        const item = { id: arrows.id, name: arrows.name, bulk: arrows.bulk, quantity: 50 };
        expect(arrows.bulkPer).toBe(10);
        expect(getEquipmentItemBulk(item)).toBe(0.5);
        expect(getEquipmentItemBulk({ ...item, quantity: 9 })).toBe(0);
        expect(getEquipmentItemBulk({ ...item, quantity: 19 })).toBe(0.1);
        expect(getBulkStatus(make([item])).currentBulk).toBe(0.5);
        const backpack = { id: gearId('Backpack'), instanceId: 'bp', name: 'Backpack', bulk: 0.1, worn: true };
        const status = getBulkStatus(make([backpack, { ...item, containerId: 'bp' }]));
        expect(status.totalBulkReduction).toBe(0.5);
        expect(status.currentBulk).toBe(0.1);
    });

    it('a worn backpack ignores the first 2 Bulk inside', () => {
        const id = gearId('Backpack');
        const c = make([
            { id, instanceId: 'bp', name: 'Backpack', bulk: 0.1, worn: true },
            { id: 'x', name: 'Rope', bulk: 2, containerId: 'bp' },
        ]);
        const st = getBulkStatus(c);
        expect(st.totalBulkReduction).toBe(2);
        expect(st.currentBulk).toBe(0.1);
        expect(st.isEncumbered).toBe(false);
    });

    it.each(['Bolts', 'Sling Bullets', 'Blowgun Darts', 'Backpack Ballista Bolts', 'Wooden Taws', 'Cutlery', 'Rounds (Flintlock Pistol)', 'Rounds (Arquebus)', 'Rounds (Axe Musket)'])('%s has Light Bulk per ten, rounding down', name => {
        const ammo = getGear().find(g => g.name === name)!;
        expect(ammo).toMatchObject({ bulk: 0.1, bulkPer: 10 });
        for (const [quantity, bulk] of [[1, 0], [9, 0], [10, 0.1], [19, 0.1], [20, 0.2]]) {
            const item = { id: ammo.id, name: ammo.name, bulk: ammo.bulk, quantity };
            expect(getEquipmentItemBulk(item)).toBe(bulk);
            expect(getBulkStatus(make([item])).currentBulk).toBe(bulk);
        }
    });

    it('covers every standard firearm round bundle, including five-round exceptions', () => {
        const rounds = getGear().filter(g => g.name.startsWith('Rounds ('));
        expect(rounds.length).toBeGreaterThan(30);
        const fiveRoundNames = ['Rounds (Dwarven Scattergun)', 'Rounds (Explosive Dogslicer)', 'Rounds (Flingflenser)', 'Rounds (Harmona Gun)'];
        for (const ammo of rounds) {
            const per = fiveRoundNames.includes(ammo.name) ? 5 : 10;
            expect(ammo.bulkPer, ammo.name).toBe(per);
            expect(getEquipmentItemBulk({ ...ammo, quantity: per - 1 })).toBe(0);
            expect(getEquipmentItemBulk({ ...ammo, quantity: per })).toBe(0.1);
        }
    });

    it('counts magazines individually, and special ammunition keeps its own Bulk', () => {
        const magazines = getGear().filter(g => /magazine/i.test(g.name));
        expect(magazines.length).toBeGreaterThanOrEqual(6);
        for (const magazine of magazines) {
            expect(magazine.bulkPer, magazine.name).toBeUndefined();
            expect(getEquipmentItemBulk({ ...magazine, quantity: 2 })).toBe(magazine.bulk * 2);
        }
        for (const name of ['Battering Ammunition', 'Grappling Arrow', 'Grappling Bolt']) {
            const special = getGear().find(g => g.name === name)!;
            expect(special.bulkPer, name).toBeUndefined();
            expect(getEquipmentItemBulk({ ...special, quantity: 2 })).toBe(0.2);
        }
    });

    it('uses the G&G ten-stone bundle for backpack catapult ammunition (1 Bulk)', () => {
        const stones = getGear().find(g => g.name === 'Backpack Catapult Stones')!;
        expect(stones).toMatchObject({ bulk: 1, bulkPer: 10 });
        expect(getEquipmentItemBulk({ ...stones, quantity: 9 })).toBe(0);
        expect(getEquipmentItemBulk({ ...stones, quantity: 19 })).toBe(1);
    });
    it('a Spacious Pouch (Bag of Holding in older books) ignores up to its reduction even when not worn', () => {
        const id = gearId('Spacious Pouch (Type I)');
        const c = make([
            { id, instanceId: 'boh', name: 'Spacious Pouch (Type I)', bulk: 1 },
            { id: 'x', name: 'Heap', bulk: 8, containerId: 'boh' },
        ]);
        const st = getBulkStatus(c);
        expect(st.totalBulkReduction).toBe(8);
        expect(st.currentBulk).toBe(1);
        expect(st.isEncumbered).toBe(false);
    });
});

describe("Warpriest's Armor bulk", () => {
    const armor = getArmor().find(a => a.name === 'Half Plate')!;
    const warfeat = getFeats().find(f => f.name === "Warpriest's Armor")!;
    const make = (feats: unknown[]) => ({
        abilityScores: { str: 10 }, level: 4, feats, equippedArmor: armor.id,
        equipment: [{ id: armor.id, name: armor.name, bulk: armor.bulk, quantity: 1 }],
    } as unknown as Character);
    it('conta l\'armatura indossata di 2+ Ingombro come 1 più leggera, minimo 1', () => {
        expect(armor.bulk).toBeGreaterThanOrEqual(2);
        const base = getBulkStatus(make([])).currentBulk;
        const withFeat = getBulkStatus(make([{ featId: warfeat.rawId || warfeat.id, level: 2, source: 'class' }])).currentBulk;
        expect(withFeat).toBe(Math.max(1, armor.bulk - 1));
        expect(base).toBe(armor.bulk);
    });
});
