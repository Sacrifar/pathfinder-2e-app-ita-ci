import { describe, it, expect } from 'vitest';
import { getKnownLoreNames, getLoreLabel } from './knownLore';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { loreSubtypeTranslations } from '../data/translations';

describe('getKnownLoreNames', () => {
    const names = getKnownLoreNames();

    it('lists many Lores, all normalised as "X Lore", without duplicates and sorted A-Z', () => {
        expect(names.length).toBeGreaterThan(50);
        expect(names.every(n => /\S Lore$/.test(n) && normalizeLoreName(n) === n)).toBe(true);
        expect(new Set(names.map(n => n.toLowerCase())).size).toBe(names.length);
        expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });
    it('contains known subtypes and background Lores', () => {
        expect(names).toContain('Sailing Lore');
        expect(names).toContain('Legal Lore');
        expect(names).toContain('Warfare Lore');
    });
    it('never offers the generic, placeholder or misspelled entries', () => {
        expect(names).not.toContain('Lore');
        expect(names).not.toContain('General Lore');
        expect(names).not.toContain('One Terrain Lore');
        expect(names).not.toContain('Gladatorial Lore');
    });
});

describe('getLoreLabel', () => {
    it('shows the Italian name only in Italian', () => {
        expect(getLoreLabel('Sailing Lore', 'it')).toBe('Conoscenza (Navigazione)');
        expect(getLoreLabel('Sailing Lore', 'en')).toBe('Sailing Lore');
    });
    // FL-12: il nome salvato ha tutte le iniziali maiuscole («Scuola Di Prova Lore», normalizeLoreName); un testo libero scritto in italiano
    // («Scuola di Prova») non si legge con la «Di» maiuscola. Solo la resa: il nome salvato non cambia (il nome inglese resta «Plane Of Wood»)
    it('FL-12: a free Italian Lore keeps the lowercase particles the player wrote («Scuola di Prova»), only in the Italian label', () => {
        expect(normalizeLoreName('Scuola di Prova')).toBe('Scuola Di Prova Lore');
        expect(getLoreLabel('Scuola Di Prova Lore', 'it')).toBe('Conoscenza (Scuola di Prova)');
        expect(getLoreLabel('Scuola Di Prova Lore', 'en')).toBe('Scuola Di Prova Lore');
        expect(getLoreLabel('Storia Della Magia Dei Draghi Lore', 'it')).toBe('Conoscenza (Storia della Magia dei Draghi)');
        // the first word is never lowercased; a translated Lore and an English free one are not touched
        expect(getLoreLabel('Di Sotto Lore', 'it')).toBe('Conoscenza (Di Sotto)');
        expect(getLoreLabel('Warfare Lore', 'it')).toBe('Conoscenza (Guerra)');
        expect(getLoreLabel('Plane Of Wood Lore', 'en')).toBe('Plane Of Wood Lore');
    });
    it('FL-12: no known (English) Lore name changes its Italian label because of the particle list', () => {
        for (const name of getKnownLoreNames()) {
            const label = getLoreLabel(name, 'it');
            const subtype = name.replace(/\s*Lore$/, '');
            // a label comes from the translation table, or keeps the English words exactly as they are
            const byLowercase = new Map(Object.entries(loreSubtypeTranslations).map(([en, it]) => [en.toLowerCase(), it]));
            const translated = loreSubtypeTranslations[subtype] ?? byLowercase.get(subtype.toLowerCase());
            expect(label, name).toBe(`Conoscenza (${translated ?? subtype})`);
        }
    });
});
