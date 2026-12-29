import { describe, expect, it } from 'vitest';
import { sortByLocalizedName } from './localizedSort';

describe('sortByLocalizedName (S07: ordine per nome mostrato)', () => {
    const items = [
        { name: 'Zeta', nameIt: 'Zeta' },
        { name: 'Anchor', nameIt: 'Àncora' },
        { name: 'Abacus', nameIt: 'Abaco' },
        { name: 'Beta', nameIt: 'Èbete' },
    ];
    const nameIt = (i: { name: string; nameIt: string }) => i.nameIt;
    const nameEn = (i: { name: string; nameIt: string }) => i.name;

    it('in italiano segue localeCompare(it) del nome italiano: le lettere accentate stanno con la loro base', () => {
        expect(sortByLocalizedName(items, nameIt, 'it').map(i => i.nameIt)).toEqual(['Abaco', 'Àncora', 'Èbete', 'Zeta']);
    });

    it('in inglese segue il nome inglese', () => {
        expect(sortByLocalizedName(items, nameEn, 'en').map(i => i.name)).toEqual(['Abacus', 'Anchor', 'Beta', 'Zeta']);
    });

    it('non modifica l\'array di partenza e non distingue maiuscole/minuscole', () => {
        const input = [{ name: 'b' }, { name: 'A' }, { name: 'c' }];
        const sorted = sortByLocalizedName(input, i => i.name, 'en');
        expect(sorted.map(i => i.name)).toEqual(['A', 'b', 'c']);
        expect(input.map(i => i.name)).toEqual(['b', 'A', 'c']);
    });

    it('lista vuota -> lista vuota', () => {
        expect(sortByLocalizedName([], (i: { name: string }) => i.name, 'it')).toEqual([]);
    });
});
