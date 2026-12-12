import { describe, it, expect } from 'vitest';
import { getInventorModificationOptions } from './classFeatures';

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
});
