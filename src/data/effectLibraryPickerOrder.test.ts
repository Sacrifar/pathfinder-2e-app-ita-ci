import { describe, it, expect } from 'vitest';
import { compareEffectsForPicker, getEffectLibrary } from './effectLibrary';

describe('effect picker order and levels (ritocchi QA k16-3b)', () => {
    const sorted = [...getEffectLibrary()].sort(compareEffectsForPicker);

    it('Ablative Armor Plating variants are listed from the lowest to the highest grade', () => {
        const plating = sorted.filter(d => d.name.startsWith('Ablative Armor Plating')).map(d => d.name);
        expect(plating).toEqual([
            'Ablative Armor Plating (Lesser)',
            'Ablative Armor Plating (Moderate)',
            'Ablative Armor Plating (Greater)',
            'Ablative Armor Plating (Major)',
            'Ablative Armor Plating (True)',
        ]);
    });

    it('the variants of one item are contiguous and ordered by level; unrelated names stay alphabetical', () => {
        const base = (name: string) => name.replace(/\s*\([^()]*\)\s*$/, '');
        for (let i = 1; i < sorted.length; i++) {
            const prev = sorted[i - 1], cur = sorted[i];
            if (base(prev.name) === base(cur.name)) expect(prev.level).toBeLessThanOrEqual(cur.level);
            else expect(base(prev.name).localeCompare(base(cur.name))).toBeLessThan(0);
        }
    });

    it('Juvenile Flight (Strix feat, level 5) shows level 5, not the 9 of the Foundry effect item', () => {
        expect(getEffectLibrary().find(d => d.name === 'Juvenile Flight')?.level).toBe(5);
    });
});
