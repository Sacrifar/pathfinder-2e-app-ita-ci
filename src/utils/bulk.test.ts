import { describe, it, expect } from 'vitest';
import { formatBulk, sumBulk, totalBulkValue } from './bulk';

describe('bulk', () => {
    it('formats light, whole and mixed bulk', () => {
        expect(formatBulk(0.1)).toBe('L');
        expect(formatBulk(0)).toBe('-');
        expect(formatBulk(1)).toBe('1');
        expect(formatBulk(2.3)).toBe('2; 3 L');
    });
    it('sums without float noise', () => {
        const total = sumBulk([1, 1, 0.1, 0.1, 0.1]);
        expect(total).toBe(2.3);
        expect(formatBulk(total)).toBe('2; 3 L');
        expect(formatBulk(sumBulk(Array(10).fill(0.1)))).toBe('1');
    });
    it('ignores leftover light for limits', () => {
        expect(totalBulkValue(2.3)).toBe(2);
    });
});
