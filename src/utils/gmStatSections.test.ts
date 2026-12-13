import { describe, expect, it, vi } from 'vitest';
import { CLOSED_STAT_SECTIONS, parseStatSections, readStatSections, STAT_SECTIONS_KEY, writeStatSections } from './gmStatSections';

describe('gmStatSections', () => {
    it('senza valore salvato o con valore rotto: tutte chiuse', () => {
        expect(parseStatSections(null)).toEqual(CLOSED_STAT_SECTIONS);
        expect(parseStatSections('{rotto')).toEqual(CLOSED_STAT_SECTIONS);
        expect(parseStatSections('[1,2]')).toEqual(CLOSED_STAT_SECTIONS);
        expect(parseStatSections('{"tools":"si","skills":1}')).toEqual(CLOSED_STAT_SECTIONS);
    });

    it('riapre solo le sezioni salvate a true, ignora chiavi sconosciute', () => {
        expect(parseStatSections('{"skills":true,"altro":true}')).toEqual({ tools: false, skills: true, description: false });
    });

    it('scrittura e lettura passano dalla stessa chiave', () => {
        const store: Record<string, string> = {};
        const storage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
        writeStatSections({ tools: true, skills: false, description: true }, storage);
        expect(Object.keys(store)).toEqual([STAT_SECTIONS_KEY]);
        expect(readStatSections(storage)).toEqual({ tools: true, skills: false, description: true });
    });

    it('storage bloccato (eccezioni) o assente: non lancia, tutto chiuso', () => {
        const blocked = { getItem: vi.fn(() => { throw new Error('x'); }), setItem: vi.fn(() => { throw new Error('x'); }) };
        expect(readStatSections(blocked)).toEqual(CLOSED_STAT_SECTIONS);
        expect(() => writeStatSections({ tools: true, skills: true, description: true }, blocked)).not.toThrow();
        expect(readStatSections(null)).toEqual(CLOSED_STAT_SECTIONS);
        expect(() => writeStatSections(CLOSED_STAT_SECTIONS, null)).not.toThrow();
    });
});
