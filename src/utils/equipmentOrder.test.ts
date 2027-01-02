import { describe, expect, it } from 'vitest';
import { moveInventoryItem } from './equipmentOrder';

describe('touch inventory ordering', () => {
    it('moves a particular copy without changing equipment state or the original array', () => {
        const first = { id: 'sword', instanceId: 'copy-1', wielded: { hands: 1 } };
        const second = { id: 'sword', instanceId: 'copy-2', runes: { potencyRune: 2 } };
        const pack = { id: 'pack', instanceId: 'pack' };
        const equipment = [first, pack, second];
        expect(moveInventoryItem(equipment, 2, 0)).toEqual([second, first, pack]);
        expect(equipment).toEqual([first, pack, second]);
        expect(moveInventoryItem(equipment, 2, 0)[0]).toBe(second);
    });
    it('ignores movement beyond the first or last item', () => {
        const equipment = ['sword', 'armor'];
        expect(moveInventoryItem(equipment, 0, -1)).toBe(equipment);
        expect(moveInventoryItem(equipment, 1, 2)).toBe(equipment);
        expect(moveInventoryItem(equipment, 0.5, 1)).toBe(equipment);
    });
});
