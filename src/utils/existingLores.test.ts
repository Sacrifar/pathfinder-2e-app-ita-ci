import { describe, expect, it } from 'vitest';
import { getExistingLores } from './existingLores';
import { normalizeLoreName } from './ancestryBackgroundEffects';

describe('existing Lores', () => {
    const lores = getExistingLores();
    const names = lores.map(l => l.name);

    it('collects the Lores of backgrounds, ancestry feats and class/extra grants', () => {
        for (const n of ['Warfare Lore', 'Sailing Lore', 'Plane Of Earth Lore', 'Dwarven Lore', 'Gossip Lore', 'Undead Lore', 'Esoteric Lore']) {
            expect(names).toContain(n);
        }
    });

    it('has no duplicates (case-insensitive) and every name is already normalized', () => {
        expect(new Set(names.map(n => n.toLowerCase())).size).toBe(names.length);
        for (const n of names) expect(normalizeLoreName(n)).toBe(n);
        expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });

    it('leaves out feats that are not a named Lore skill', () => {
        for (const n of ['Additional Lore', 'Bardic Lore', 'Deep Lore', 'Clan Lore', 'Lore']) expect(names).not.toContain(n);
    });

    it('keeps the Italian name where the data has one', () => {
        expect(lores.find(l => l.name === 'Dwarven Lore')?.nameIt).toBe('Conoscenza Nanica');
    });
});
