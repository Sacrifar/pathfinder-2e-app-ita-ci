import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as contentI18n from '../data/i18n';
import { setActiveLanguage } from '../utils/defaultLanguage';
import { getStoredLanguage } from '../utils/sourceNameLabel';
import { _resetReloadPendingForTests, LanguageProvider, useLanguage, type Language } from './useLanguage';

// Lingua delle etichette dei tiri (getStoredLanguage) senza preferenza leggibile in `pf2e-language`: deve seguire il provider.
// Moduli veri; il render e' server (setState dopo il render e' un no-op): la lingua attiva si registra nel render iniziale
// e dentro setLanguage, non solo nello stato React. `window` stubbato per il reload (non deve partire: traduzioni gia' caricate).

describe('getStoredLanguage segue il LanguageProvider anche quando il salvataggio fallisce', () => {
    let data: Map<string, string>;
    let failWrites: boolean;
    let setLanguage: (lang: Language) => void;
    const reload = vi.fn();
    const quota = () => new DOMException('full', 'QuotaExceededError');

    function mountProvider() {
        const Capture = () => {
            setLanguage = useLanguage().setLanguage;
            return null;
        };
        renderToStaticMarkup(createElement(LanguageProvider, null, createElement(Capture)));
    }

    beforeEach(() => {
        reload.mockClear();
        setActiveLanguage(null);
        _resetReloadPendingForTests();
        data = new Map();
        failWrites = false;
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
            setItem: (k: string, v: string) => {
                if (failWrites) throw quota();
                data.set(k, v);
            },
            removeItem: (k: string) => { data.delete(k); },
        });
        vi.stubGlobal('navigator', { language: 'it-IT' });
        vi.stubGlobal('window', { location: { reload } });
        vi.spyOn(contentI18n, 'areContentTranslationsLoaded').mockReturnValue(true);
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        setActiveLanguage(null);
        _resetReloadPendingForTests();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('utente nuovo it-IT con scrittura in quota: interfaccia italiana, etichette italiane', () => {
        failWrites = true;
        mountProvider();
        expect(data.has('pf2e-language')).toBe(false);
        expect(getStoredLanguage()).toBe('it');
    });

    it('setLanguage(\'en\') con scrittura fallita: le etichette passano a en', () => {
        failWrites = true;
        mountProvider();
        expect(getStoredLanguage()).toBe('it');
        setLanguage('en');
        expect(getStoredLanguage()).toBe('en');
        setLanguage('it');
        expect(getStoredLanguage()).toBe('it');
    });

    it('preferenza salvata it: it (con e senza provider)', () => {
        data.set('pf2e-language', 'it');
        expect(getStoredLanguage()).toBe('it');
        mountProvider();
        expect(getStoredLanguage()).toBe('it');
    });

    it('preferenza salvata en con browser it-IT: il provider mostra en, le etichette en', () => {
        data.set('pf2e-language', 'en');
        mountProvider();
        expect(getStoredLanguage()).toBe('en');
    });

    it('nessun provider e nessuno storage: en', () => {
        vi.stubGlobal('localStorage', { getItem: () => { throw new Error('negato'); } });
        expect(getStoredLanguage()).toBe('en');
    });

    it('senza provider e senza preferenza: en, e non scrive (anche con browser it-IT)', () => {
        expect(getStoredLanguage()).toBe('en');
        expect(data.has('pf2e-language')).toBe(false);
    });
});
