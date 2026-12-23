import { describe, expect, it } from 'vitest';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { getItemUnitPriceGp } from './sellItems';
import { effectiveMaterialGrade } from './customMaterials';
import { getMaterialItemPrice, getMaterialUpgradeCost } from './materialCost';
import type { EquippedItem } from '../types';

// Numbers written from GM Core (precious material weapons p. 240, armor p. 228, shields p. 233)
const price = (kind: 'weapon' | 'armor' | 'shield', material: string, grade: 'low' | 'standard' | 'high', bulk: number, itemName?: string) =>
    getMaterialItemPrice(material, grade, { kind, bulk, itemName, basePrice: 1 });

describe('prezzo dei materiali preziosi (GM Core)', () => {
    it('armi: prezzo di grado + un decimo per Ingombro, sotto 1 conta 1', () => {
        expect(price('weapon', 'coldIron', 'low', 1)).toBe(44);
        expect(price('weapon', 'coldIron', 'low', 0.1)).toBe(44);
        expect(price('weapon', 'coldIron', 'standard', 2)).toBe(1056);
        expect(price('weapon', 'silver', 'high', 1)).toBe(9900);
        expect(price('weapon', 'adamantine', 'standard', 1)).toBe(1540);
        expect(price('weapon', 'orichalcum', 'high', 1)).toBe(24750);
    });

    it('armature: Ingombro trasportato (uno più di quello indossato)', () => {
        expect(price('armor', 'coldIron', 'low', 2)).toBe(182);
        expect(price('armor', 'adamantine', 'standard', 4)).toBe(2400);
        expect(price('armor', 'silver', 'low', 0.1)).toBe(154);
    });

    it('scudi: prezzo fisso per tipo', () => {
        expect(price('shield', 'coldIron', 'low', 0.1, 'Buckler')).toBe(30);
        expect(price('shield', 'coldIron', 'low', 1, 'Steel Shield')).toBe(34);
        expect(price('shield', 'duskwood', 'high', 4, 'Tower Shield')).toBe(11200);
        expect(price('shield', 'orichalcum', 'high', 1, 'Steel Shield')).toBe(13200);
    });

    it('salire di grado costa la differenza', () => {
        expect(getMaterialUpgradeCost(undefined, 'coldIron', { newGrade: 'low', bulk: 1, basePrice: 1 })).toBe(43);
        expect(getMaterialUpgradeCost('coldIron', 'coldIron', { oldGrade: 'low', newGrade: 'standard', bulk: 1, basePrice: 1 })).toBe(924);
    });

    it('vendita: Spada Lunga di ferro freddo di grado basso vale 44 mo, di grado alto +2 Colpo Potente 10900', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const item = (grade: string, runes?: object) => ({ id: sword.id, name: sword.name, bulk: sword.bulk, runes, customization: { material: 'coldIron', materialGrade: grade } }) as unknown as EquippedItem;
        expect(getItemUnitPriceGp(item('low'))).toBe(44);
        expect(getItemUnitPriceGp(item('high', { potencyRune: 2, strikingRune: 'striking' }))).toBe(9900 + 1000);
    });

    it('arma già Grande: il materiale si paga ×2, come poi si vende', () => {
        expect(getMaterialUpgradeCost(undefined, 'coldIron', { newGrade: 'low', bulk: 1, basePrice: 1, multiplier: 2 })).toBe(86);
    });

    it('salvato senza grado: vale il grado più basso', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const item = (material: string) => ({ id: sword.id, name: sword.name, customization: { material } }) as unknown as EquippedItem;
        expect(getItemUnitPriceGp(item('coldIron'))).toBe(44);
        expect(getItemUnitPriceGp(item('adamantine'))).toBe(1540);
        expect(effectiveMaterialGrade('coldIron', undefined, 'coldIron', undefined, 'weapon', undefined, 20)).toBe('low');
    });

    it('scelta nuova: il grado più alto entro il livello del personaggio, altrimenti il più basso', () => {
        const pick = (level: number, material = 'coldIron') => effectiveMaterialGrade(material, undefined, undefined, undefined, 'weapon', undefined, level);
        expect([pick(1), pick(3), pick(10), pick(16), pick(3, 'adamantine')]).toEqual(['low', 'low', 'standard', 'high', 'standard']);
    });

    it('vendita: scudo di ferro freddo di grado basso', () => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        expect(getItemUnitPriceGp({ id: shield.id, name: shield.name, customization: { material: 'coldIron', materialGrade: 'low' } } as unknown as EquippedItem)).toBe(34);
    });
});
