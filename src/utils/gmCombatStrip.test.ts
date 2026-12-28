import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import {
    STRIP_STORAGE_KEY,
    difficultySummary,
    isMemberOnline,
    nextOpenStrip,
    playersSummary,
    readOpenStrip,
    writeOpenStrip,
} from './gmCombatStrip';

const itT = (key: string) => (itDict as Record<string, string>)[key] ?? key;
const enT = (key: string) => (en as Record<string, string>)[key] ?? key;

const memoryStorage = (initial: Record<string, string> = {}) => {
    const data = { ...initial };
    return { data, getItem: (key: string) => data[key] ?? null, setItem: (key: string, value: string) => { data[key] = value; } };
};
const throwingStorage = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
};

describe('playersSummary', () => {
    it('nessun giocatore: solo il conteggio', () => {
        expect(playersSummary(itT, 0, 0)).toBe('Giocatori 0');
        expect(playersSummary(enT, 0, 0)).toBe('Players 0');
    });
    it('3 giocatori, nessuno online', () => {
        expect(playersSummary(itT, 3, 0)).toBe('Giocatori 3 (nessuno online)');
        expect(playersSummary(enT, 3, 0)).toBe('Players 3 (none online)');
    });
    it('3 giocatori, 1 online', () => {
        expect(playersSummary(itT, 3, 1)).toBe('Giocatori 3 (1 online)');
    });
    it('3 giocatori, 2 online', () => {
        expect(playersSummary(itT, 3, 2)).toBe('Giocatori 3 (2 online)');
    });
    it('gli online non superano il totale', () => {
        expect(playersSummary(itT, 2, 5)).toBe('Giocatori 2 (2 online)');
    });
});

describe('difficultySummary', () => {
    it('fascia e XP separati da un punto mediano («PE» in italiano, decisione D8)', () => {
        expect(difficultySummary(itT, 'Banale', 20)).toBe('Banale · 20 PE');
        expect(difficultySummary(enT, 'Trivial', 0)).toBe('Trivial · 0 XP');
    });
});

describe('isMemberOnline', () => {
    const now = 1_000_000;
    it('connesso e visto da meno di 90 s', () => {
        expect(isMemberOnline({ connected: true, lastSeen: now - 89_000 }, now)).toBe(true);
    });
    it('connesso ma silenzioso da 90 s o piu', () => {
        expect(isMemberOnline({ connected: true, lastSeen: now - 90_000 }, now)).toBe(false);
    });
    it('non connesso o senza lastSeen', () => {
        expect(isMemberOnline({ connected: false, lastSeen: now }, now)).toBe(false);
        expect(isMemberOnline({ connected: true }, now)).toBe(false);
    });
});

describe('nextOpenStrip', () => {
    it('apre la fisarmonica cliccata', () => {
        expect(nextOpenStrip(null, 'notes')).toBe('notes');
    });
    it('un secondo clic sulla stessa la chiude', () => {
        expect(nextOpenStrip('notes', 'notes')).toBeNull();
    });
    it('un clic su un\'altra sostituisce la prima', () => {
        expect(nextOpenStrip('notes', 'players')).toBe('players');
    });
});

describe('stato ricordato', () => {
    it('scrive e rilegge la fisarmonica aperta', () => {
        const storage = memoryStorage();
        writeOpenStrip('difficulty', storage);
        expect(storage.data[STRIP_STORAGE_KEY]).toBe('difficulty');
        expect(readOpenStrip(storage)).toBe('difficulty');
    });
    it('tutte chiuse = stringa vuota = null', () => {
        const storage = memoryStorage();
        writeOpenStrip('players', storage);
        writeOpenStrip(null, storage);
        expect(readOpenStrip(storage)).toBeNull();
    });
    it('un valore sconosciuto o assente non apre nulla', () => {
        expect(readOpenStrip(memoryStorage({ [STRIP_STORAGE_KEY]: 'qualcosa' }))).toBeNull();
        expect(readOpenStrip(memoryStorage())).toBeNull();
    });
    it('con localStorage che lancia: lettura null, scrittura senza errori', () => {
        expect(readOpenStrip(throwingStorage)).toBeNull();
        expect(() => writeOpenStrip('notes', throwingStorage)).not.toThrow();
    });
    it('senza memoria disponibile (null) non lancia', () => {
        expect(readOpenStrip(null)).toBeNull();
        expect(() => writeOpenStrip('notes', null)).not.toThrow();
    });
});
