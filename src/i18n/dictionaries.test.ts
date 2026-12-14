import { describe, expect, it } from 'vitest';
import { loadDictionary, peekDictionary, registerDictionary } from './dictionaries';
import { en } from './en';
import { it as itDictionary } from './it';

describe('dizionari UI su richiesta', () => {
    it('i test li trovano gia\' registrati (primo render sincrono)', () => {
        expect(peekDictionary('en')).toBe(en);
        expect(peekDictionary('it')).toBe(itDictionary);
    });

    it('loadDictionary restituisce il dizionario in cache', async () => {
        await expect(loadDictionary('it')).resolves.toBe(itDictionary);
        await expect(loadDictionary('en')).resolves.toBe(en);
    });

    it('registerDictionary sostituisce la voce di cache', async () => {
        const fake = { 'x.y': 'z' };
        registerDictionary('en', fake);
        try {
            expect(peekDictionary('en')).toBe(fake);
            await expect(loadDictionary('en')).resolves.toBe(fake);
        } finally {
            registerDictionary('en', en);
        }
    });
});
