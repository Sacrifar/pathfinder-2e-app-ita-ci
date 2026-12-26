import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadHazards, loadStoredParty, parseStoredHazards, parseStoredParty, saveHazards, saveStoredParty, storedPartyLevel } from './gmSessionCharacterParty';

describe('livello del gruppo condiviso fra tabella e archivio', () => {
    const memory = new Map<string, string>();
    beforeEach(() => {
        memory.clear();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => memory.get(key) ?? null,
            setItem: (key: string, value: string) => { memory.set(key, value); },
            removeItem: (key: string) => { memory.delete(key); },
        });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('senza nulla di salvato il livello e\' sconosciuto (null), non 0', () => {
        expect(loadStoredParty()).toEqual({ override: {} });
        expect(storedPartyLevel()).toBeNull();
    });
    it('il livello derivato salvato dalla tabella arriva all\'archivio', () => {
        saveStoredParty({ override: {}, derivedLevel: 5 });
        expect(storedPartyLevel()).toBe(5);
    });
    it('la correzione a mano vince sul derivato', () => {
        saveStoredParty({ override: { level: 8 }, derivedLevel: 5 });
        expect(storedPartyLevel()).toBe(8);
    });
    it('i pericoli si salvano per sessione e si rileggono', () => {
        saveHazards('ABC', [{ id: 'h1', level: 7, complex: true, name: 'Trappola' }, { id: 'h2', level: 3, complex: false }]);
        expect(loadHazards('ABC')).toEqual([{ id: 'h1', level: 7, complex: true, name: 'Trappola' }, { id: 'h2', level: 3, complex: false }]);
        expect(loadHazards('ALTRA')).toEqual([]);
    });
    it('senza pericoli la chiave si toglie', () => {
        saveHazards('ABC', [{ id: 'h1', level: 7, complex: true }]);
        saveHazards('ABC', []);
        expect(memory.size).toBe(0);
    });
    it('pericoli rovinati o fuori intervallo si scartano, senza errori', () => {
        expect(parseStoredHazards('not json')).toEqual([]);
        expect(parseStoredHazards('{"a":1}')).toEqual([]);
        expect(parseStoredHazards(JSON.stringify([
            { id: 'ok', level: 2, complex: false },
            { id: '', level: 2, complex: false },
            { id: 'x', level: 2.5, complex: false },
            { id: 'y', level: 99, complex: false },
            { id: 'z', level: 2, complex: 'si' },
            null,
        ]))).toEqual([{ id: 'ok', level: 2, complex: false }]);
    });
    it('dati rovinati o fuori fascia si scartano', () => {
        expect(parseStoredParty('not json')).toEqual({ override: {} });
        expect(parseStoredParty('{"override":{"level":0,"size":99},"derivedLevel":"x"}')).toEqual({ override: {} });
        expect(parseStoredParty('{"override":{"level":4,"size":5},"derivedLevel":3}')).toEqual({ override: { level: 4, size: 5 }, derivedLevel: 3 });
    });
});
