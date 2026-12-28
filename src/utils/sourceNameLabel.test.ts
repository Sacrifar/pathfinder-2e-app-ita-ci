import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getEffectLibrary, effectNameIt } from '../data/effectLibrary';
import { getStoredLanguage, localizeSourceName } from './sourceNameLabel';
import { setActiveLanguage } from './defaultLanguage';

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

describe('getStoredLanguage (stessa lingua del LanguageProvider, sola lettura)', () => {
    beforeEach(() => { vi.unstubAllGlobals(); setActiveLanguage(null); });
    afterEach(() => { vi.unstubAllGlobals(); setActiveLanguage(null); });
    it('senza preferenza salvata, anche con browser it-IT e nessun personaggio: en come il provider a meta\' sessione, e NON scrive nulla', () => {
        // Utente con personaggi cancellati a meta' sessione: il provider e' gia' in inglese; resolveInitialLanguage() qui avrebbe
        // rilevato «it» dal browser e scritto pf2e-language, cambiando la lingua delle etichette sotto i piedi.
        const storage = fakeStorage();
        const setItem = vi.spyOn(storage, 'setItem');
        vi.stubGlobal('localStorage', storage);
        vi.stubGlobal('navigator', { language: 'it-IT' });
        expect(getStoredLanguage()).toBe('en');
        expect(setItem).not.toHaveBeenCalled();
        expect(storage.getItem('pf2e-language')).toBeNull();
    });
    it('la preferenza salvata (it) si legge senza scrivere', () => {
        const storage = fakeStorage({ 'pf2e-language': 'it' });
        const setItem = vi.spyOn(storage, 'setItem');
        vi.stubGlobal('localStorage', storage);
        expect(getStoredLanguage()).toBe('it');
        expect(setItem).not.toHaveBeenCalled();
    });
    it('preferenza non valida o storage non disponibile: en, senza lanciare', () => {
        vi.stubGlobal('localStorage', fakeStorage({ 'pf2e-language': 'fr' }));
        expect(getStoredLanguage()).toBe('en');
        vi.stubGlobal('localStorage', { getItem: () => { throw new Error('negato'); } });
        expect(getStoredLanguage()).toBe('en');
    });
    it('la preferenza salvata vince sul browser', () => {
        vi.stubGlobal('localStorage', fakeStorage({ 'pf2e-language': 'en' }));
        vi.stubGlobal('navigator', { language: 'it-IT' });
        expect(getStoredLanguage()).toBe('en');
    });
    it('senza preferenza ma con personaggi salvati resta en (come il provider)', () => {
        vi.stubGlobal('localStorage', fakeStorage({ 'pf2e-characters': JSON.stringify([{ id: 'a' }]) }));
        vi.stubGlobal('navigator', { language: 'it-IT' });
        expect(getStoredLanguage()).toBe('en');
    });
});

describe('localizeSourceName', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('shows only the name of a custom-pack source (never the raw `customPack:` key)', () => {
        expect(localizeSourceName('customPack:Test-Alloy', 'en')).toBe('Test-Alloy');
        expect(localizeSourceName('customPack:Lega di Prova', 'it')).toBe('Lega di Prova');
    });
    it('names the item (weapon) of an optional modifier in Italian, and keeps English in English', () => {
        expect(localizeSourceName('Blood Red Bludgeon', 'it')).toBe('Mazza Rosso Sangue');
        expect(localizeSourceName('Fungicidal Hatchet', 'it')).toBe('Accetta Fungicida');
        expect(localizeSourceName('Fungicidal Hatchet', 'en')).toBe('Fungicidal Hatchet');
    });
    it('names the source of a library effect (Courageous Anthem) in Italian, and keeps English in English', () => {
        expect(localizeSourceName('Courageous Anthem', 'it')).toBe('Inno di Coraggio');
        expect(localizeSourceName('Courageous Anthem', 'en')).toBe('Courageous Anthem');
        const lib = getEffectLibrary().find(e => !!effectNameIt(e) && effectNameIt(e) !== e.name);
        expect(lib).toBeDefined();
        expect(localizeSourceName(lib!.name, 'it')).toBe(effectNameIt(lib!));
    });
    it('leaves other source names alone', () => {
        expect(localizeSourceName('Some Unknown Source', 'en')).toBe('Some Unknown Source');
    });
});
