import { describe, it, expect } from 'vitest';
import { getEffectLibrary } from '../data/effectLibrary';
import { effectMatchesFilter } from './effectPickerFilter';

describe('effect picker filter', () => {
    const lib = getEffectLibrary();
    const received = lib.filter(d => d.received);
    const ordinary = lib.filter(d => !d.received);

    it('"all" lists every entry, received ones included', () => {
        expect(lib.every(d => effectMatchesFilter(d, 'all'))).toBe(true);
    });

    it('"received" shows exactly the flagged entries and nothing else', () => {
        expect(received.length).toBeGreaterThan(0);
        expect(lib.filter(d => effectMatchesFilter(d, 'received')).map(d => d.id).sort()).toEqual(received.map(d => d.id).sort());
        expect(ordinary.some(d => effectMatchesFilter(d, 'received'))).toBe(false);
    });

    it('a category chip keeps the received entries of that category (they carry a visible badge in the list)', () => {
        const curse = lib.find(d => d.name === 'Stumbling Curse')!;
        expect(effectMatchesFilter(curse, 'spell')).toBe(true);
        expect(effectMatchesFilter(curse, 'item')).toBe(false);
    });
});
