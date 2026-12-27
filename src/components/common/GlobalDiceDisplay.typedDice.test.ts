import { describe, it, expect, vi } from 'vitest';
vi.mock('../../services/gmSession', () => ({}));
import { colorTypedDiceGroups, hasPhysicalDice } from './GlobalDiceDisplay';

describe('hasPhysicalDice', () => {
    it('only formulas with dice are thrown in 3D (their provisional total is hidden until the dice land)', () => {
        expect(hasPhysicalDice('1d20+5')).toBe(true);
        expect(hasPhysicalDice('2D6 + 3 fire')).toBe(true);
        expect(hasPhysicalDice('+5')).toBe(false);
        expect(hasPhysicalDice('')).toBe(false);
    });
});

type G = { qty: number; sides: number; themeColor?: string };

describe('colorTypedDiceGroups', () => {
    it('colora per posizione: due gruppi uguali di tipi diversi restano distinti', () => {
        const groups: G[] = [{ qty: 2, sides: 6 }, { qty: 2, sides: 6 }, { qty: 2, sides: 6 }];
        colorTypedDiceGroups(groups, [undefined, 'void', 'vitality']);
        expect(groups.map(g => g.themeColor)).toEqual([undefined, '#2F4F4F', '#ff69b4']);
    });
    it('non sovrascrive i colori già assegnati e ignora tipi senza colore', () => {
        const groups: G[] = [{ qty: 1, sides: 6 }, { qty: 1, sides: 6, themeColor: '#123456' }];
        colorTypedDiceGroups(groups, ['nessun-tipo', 'void', 'void']);
        expect(groups.map(g => g.themeColor)).toEqual([undefined, '#123456']);
    });
});
