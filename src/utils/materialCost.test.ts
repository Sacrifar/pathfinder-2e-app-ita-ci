import { describe, it, expect } from 'vitest';
import { getMaterialUpgradeCost, isMaterialPriceMissing } from './materialCost';
import { ALL_MATERIALS } from '../data/weaponMaterials';

describe('isMaterialPriceMissing', () => {
    it('is true only when a material without a listed price is being added', () => {
        for (const id of ['keepStone', 'peachwood', 'siccatite', 'sisterstone', 'sovereignSteel', 'throneglass']) {
            expect([id, isMaterialPriceMissing(undefined, id), isMaterialPriceMissing('silver', id), isMaterialPriceMissing(id, id)]).toEqual([id, true, true, false]);
        }
        expect([undefined, 'none', 'silver', 'dawnsilver', 'unknown-id'].map(id => isMaterialPriceMissing(undefined, id))).toEqual([false, false, false, false, false]);
        expect(isMaterialPriceMissing('siccatite', 'none')).toBe(false);
    });
});

describe('getMaterialUpgradeCost', () => {
    it('is 0 for no/unchanged material', () => {
        expect(getMaterialUpgradeCost(undefined, undefined)).toBe(0);
        expect(getMaterialUpgradeCost(undefined, 'none')).toBe(0);
        expect(getMaterialUpgradeCost('silver', 'silver')).toBe(0);
    });
    it('charges the material price for a new material', () => {
        const id = Object.keys(ALL_MATERIALS).find(k => ALL_MATERIALS[k].price > 0)!;
        // the first priced entry is silver: no grade = low-grade weapon, 40 gp + 4 for the 1 Bulk minimum (GM Core)
        expect([id, getMaterialUpgradeCost(undefined, id)]).toEqual(['silver', 44]);
        expect(getMaterialUpgradeCost(id, 'none')).toBe(0);
    });
});
