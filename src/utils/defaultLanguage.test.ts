import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveInitialLanguage } from './defaultLanguage';

/** localStorage minimo (ambiente node, niente jsdom) */
function fakeStorage(initial: Record<string, string> = {}): Storage {
    const map = new Map<string, string>(Object.entries(initial));
    return {
        get length() { return map.size; },
        clear: () => map.clear(),
        getItem: (k: string) => map.get(k) ?? null,
        key: (i: number) => [...map.keys()][i] ?? null,
        removeItem: (k: string) => { map.delete(k); },
        setItem: (k: string, v: string) => { map.set(k, String(v)); },
    };
}

function setup(saved: string | undefined, browserLanguage: string | undefined) {
    const storage = fakeStorage(saved === undefined ? {} : { 'pf2e-language': saved });
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('navigator', browserLanguage === undefined ? {} : { language: browserLanguage });
    return storage;
}

describe('resolveInitialLanguage (D7: lingua al primo avvio)', () => {
    beforeEach(() => { vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('primo avvio con browser italiano -> it, e la scelta viene salvata (il loader dei dati legge lo stesso valore)', () => {
        const storage = setup(undefined, 'it-IT');
        expect(resolveInitialLanguage()).toBe('it');
        expect(storage.getItem('pf2e-language')).toBe('it');
    });

    it('primo avvio con «it» semplice o maiuscolo -> it', () => {
        setup(undefined, 'it');
        expect(resolveInitialLanguage()).toBe('it');
        setup(undefined, 'IT-ch');
        expect(resolveInitialLanguage()).toBe('it');
    });

    it('primo avvio con un browser non italiano -> en', () => {
        const storage = setup(undefined, 'en-US');
        expect(resolveInitialLanguage()).toBe('en');
        expect(storage.getItem('pf2e-language')).toBe('en');
        setup(undefined, 'fr-FR');
        expect(resolveInitialLanguage()).toBe('en');
    });

    it('primo avvio senza navigator.language -> en', () => {
        setup(undefined, undefined);
        expect(resolveInitialLanguage()).toBe('en');
    });

    it('la lingua salvata vince sul browser, in entrambe le direzioni', () => {
        setup('en', 'it-IT');
        expect(resolveInitialLanguage()).toBe('en');
        setup('it', 'en-US');
        expect(resolveInitialLanguage()).toBe('it');
    });

    it('un valore salvato non valido viene ignorato e si usa il browser', () => {
        const storage = setup('fr', 'it-IT');
        expect(resolveInitialLanguage()).toBe('it');
        expect(storage.getItem('pf2e-language')).toBe('it');
    });

    it('(a) preferenza «en» salvata con browser it-IT -> en, anche con personaggi presenti', () => {
        const storage = setup('en', 'it-IT');
        storage.setItem('pf2e-characters', JSON.stringify([{ id: 'a' }]));
        expect(resolveInitialLanguage()).toBe('en');
        expect(storage.getItem('pf2e-language')).toBe('en');
    });

    it('(b) nessuna preferenza ma 3 personaggi, browser it-IT -> en e niente scrittura (D7 solo per i nuovi utenti)', () => {
        const storage = setup(undefined, 'it-IT');
        storage.setItem('pf2e-characters', JSON.stringify([{ id: 'a' }, { id: 'b' }, { id: 'c' }]));
        const setItem = vi.spyOn(storage, 'setItem');
        expect(resolveInitialLanguage()).toBe('en');
        expect(setItem).not.toHaveBeenCalled();
        expect(storage.getItem('pf2e-language')).toBeNull();
    });

    it('(b2) pf2e-characters con JSON non valido = «ha dati»: en, niente scrittura', () => {
        const storage = setup(undefined, 'it-IT');
        storage.setItem('pf2e-characters', '{rotto');
        expect(resolveInitialLanguage()).toBe('en');
        expect(storage.getItem('pf2e-language')).toBeNull();
    });

    it('(c) nessuna preferenza e nessun personaggio (assente o lista vuota), browser it-IT -> it e salvato', () => {
        const storage = setup(undefined, 'it-IT');
        expect(resolveInitialLanguage()).toBe('it');
        expect(storage.getItem('pf2e-language')).toBe('it');
        const empty = setup(undefined, 'it-IT');
        empty.setItem('pf2e-characters', '[]');
        expect(resolveInitialLanguage()).toBe('it');
        expect(empty.getItem('pf2e-language')).toBe('it');
    });

    it('(d) localStorage che lancia (modalita privata, pieno) -> en, senza eccezioni', () => {
        vi.stubGlobal('localStorage', {
            getItem: () => { throw new Error('negato'); },
            setItem: () => { throw new Error('pieno'); },
        });
        vi.stubGlobal('navigator', { language: 'it-IT' });
        expect(resolveInitialLanguage()).toBe('en');
    });

    it('lettura ok ma scrittura piena: la lingua rilevata vale comunque per la sessione, senza lanciare', () => {
        const storage = setup(undefined, 'it-IT');
        storage.setItem = () => { throw new Error('pieno'); };
        expect(resolveInitialLanguage()).toBe('it');
    });

    // Valori «vuoti» di pf2e-characters: nessun personaggio => ramo «nuovo utente» (D7): lingua del browser e scelta salvata
    it('(e) pf2e-characters = «{}» (oggetto vuoto, nessun personaggio) -> nuovo utente: it e salvato', () => {
        const storage = setup(undefined, 'it-IT');
        storage.setItem('pf2e-characters', '{}');
        expect(resolveInitialLanguage()).toBe('it');
        expect(storage.getItem('pf2e-language')).toBe('it');
    });

    it('(f) pf2e-characters = solo spazi (nessun personaggio) -> nuovo utente: it e salvato', () => {
        const storage = setup(undefined, 'it-IT');
        storage.setItem('pf2e-characters', '  ');
        expect(resolveInitialLanguage()).toBe('it');
        expect(storage.getItem('pf2e-language')).toBe('it');
    });

    it('senza localStorage (ambiente senza finestra) -> en', () => {
        vi.stubGlobal('localStorage', undefined);
        vi.stubGlobal('navigator', { language: 'en-US' });
        expect(resolveInitialLanguage()).toBe('en');
    });
});
