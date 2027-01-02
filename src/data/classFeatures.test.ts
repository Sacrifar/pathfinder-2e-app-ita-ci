import { describe, it, expect } from 'vitest';
import { getInventorModificationOptions } from './classFeatures';
import { getClassFeatureNameIt } from './classFeatureNamesIt';

describe('getInventorModificationOptions', () => {
    it('filtra per tipo e livello massimo', () => {
        const l1 = getInventorModificationOptions('weapon', 1);
        expect(l1.length).toBeGreaterThan(0);
        expect(l1.every(o => o.level <= 1)).toBe(true);
        const l15 = getInventorModificationOptions('weapon', 15);
        expect(l15.length).toBeGreaterThan(l1.length);
    });
    it('armor include modifiche con restrizione tuta', () => {
        const armor = getInventorModificationOptions('armor', 15);
        expect(armor.some(o => o.suit !== null)).toBe(true);
    });
    // Le modifiche del costrutto stanno solo nel testo di Construct Innovation / Breakthrough Innovation: nessun file di privilegio
    it('construct: le sette iniziali al 1°, le sei Breakthrough dal 7°, le cinque Revolutionary dal 15°, con i prerequisiti', () => {
        const names = (maxLevel: number) => getInventorModificationOptions('construct', maxLevel).map(o => o.name);
        const initial = ['Accelerated Mobility', 'Amphibious Construction', 'Increased Size', 'Manual Dexterity', 'Projectile Launcher', 'Sensory Array', 'Wonder Gears'];
        const breakthrough = ['Advanced Weaponry', 'Antimagic Construction', 'Climbing Limbs', 'Durable Construction', 'Marvelous Gears', 'Turret Configuration'];
        const revolutionary = ['Flight Chassis', 'Miracle Gears', 'Resistant Coating', 'Runic Keystone', 'Wall Configuration'];
        expect(names(1)).toEqual(initial);
        expect(names(7)).toEqual([...initial, ...breakthrough]);
        expect(names(15)).toEqual([...initial, ...breakthrough, ...revolutionary]);
        const all = getInventorModificationOptions('construct', 15);
        expect(Object.fromEntries(all.filter(o => o.requires).map(o => [o.name, o.requires]))).toEqual({
            'Marvelous Gears': ['wonder-gears'], 'Turret Configuration': ['projectile-launcher'], 'Miracle Gears': ['marvelous-gears'],
        });
        for (const o of all) expect(getClassFeatureNameIt(o.name), o.name).toBeTruthy();
    });
});
