import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Character } from '../types';
import * as contentI18n from '../data/i18n';
import * as storage from '../utils/characterStorage';
import { setActiveLanguage } from '../utils/defaultLanguage';
import { _resetReloadPendingForTests, isReloadPending, LanguageProvider, useLanguage, type Language } from './useLanguage';

// Moduli veri (niente vi.mock di react ne' di characterStorage: con isolate:false i mock dipendono da chi ha gia' in cache
// il modulo). Solo `areContentTranslationsLoaded` e' una spia (vi.spyOn su un export del repo, ripristinata a fine test).
// `window` viene stubbato SOLO dopo le scritture su characterStorage: finche' non esiste, registerListeners() non attacca
// nulla alla finestra finta (il flag listenersRegistered e' di modulo e resterebbe vero per i file successivi del worker).

const ch = (id: string) => ({ id, name: id }) as unknown as Character;

describe('cambio lingua con errore di salvataggio (moduli veri)', () => {
    const reload = vi.fn();
    let data: Map<string, string>;
    let failWrites: boolean;
    let setItem: ReturnType<typeof vi.fn>;
    let loaded: ReturnType<typeof vi.spyOn>;
    let setLanguage: (lang: Language) => void;

    // Tempi finti: il reload passa da un setTimeout(0) che l'app crea DOPO quello di un'attesa vera. Con 15 ms veri bastava una pausa del
    // processo (GC, runner carico) fra i due perche' l'attesa scadesse per prima: «reload chiamato 0 volte», un rosso ogni tanto in CI.
    const settle = async () => {
        await contentI18n.loadContentTranslations(); // gia' risolta dal setup: e' la promessa a cui si accoda anche il cambio lingua
        await vi.advanceTimersByTimeAsync(15);
    };
    const stubWindow = () => vi.stubGlobal('window', { location: { reload } });
    const quota = () => new DOMException('full', 'QuotaExceededError');

    function mountProvider() {
        const Capture = () => {
            setLanguage = useLanguage().setLanguage;
            return null;
        };
        // setState dopo il render server e' un no-op: le asserzioni sono su reload, localStorage e stato di modulo
        renderToStaticMarkup(createElement(LanguageProvider, null, createElement(Capture)));
    }

    function induceSaveError() {
        failWrites = true;
        storage.saveCharacters([ch('a')], { immediate: true });
        expect(storage.getStorageSaveError()?.reason).toBe('quota');
    }

    beforeEach(() => {
        vi.useFakeTimers();
        reload.mockClear();
        data = new Map();
        failWrites = false;
        setItem = vi.fn((k: string, v: string) => {
            if (failWrites) throw quota();
            data.set(k, v);
        });
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
            setItem,
            removeItem: (k: string) => { data.delete(k); },
        });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        storage._resetCharacterStorageForTests();
        _resetReloadPendingForTests();
        // Contenuti di gioco gia' costruiti senza le traduzioni italiane: il passaggio a IT richiede il reload
        loaded = vi.spyOn(contentI18n, 'areContentTranslationsLoaded').mockReturnValue(false);
        mountProvider();
    });

    afterEach(() => {
        setActiveLanguage(null); // il render server non smonta il provider: la lingua registrata non deve restare ai file seguenti
        vi.useRealTimers();
        _resetReloadPendingForTests();
        storage._resetCharacterStorageForTests();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('setItem che lancia: la lingua non lancia eccezioni (traduzioni gia\' caricate, nessun reload)', async () => {
        loaded.mockReturnValue(true);
        failWrites = true;
        expect(() => setLanguage('it')).not.toThrow();
        await settle();
        expect(reload).not.toHaveBeenCalled();
    });

    it('salvataggio riuscito: riscrive la lingua e ricarica la pagina', async () => {
        stubWindow();
        setLanguage('it');
        await settle();
        expect(reload).toHaveBeenCalledTimes(1);
        expect(data.get('pf2e-language')).toBe('it');
    });

    it('errore attivo: reload in sospeso, parte una sola volta al primo salvataggio riuscito, e non in modo sincrono', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        expect(reload).not.toHaveBeenCalled();
        expect(isReloadPending()).toBe(true);

        // altro salvataggio fallito: l'errore cambia ma non si azzera
        storage.saveCharacters([ch('a'), ch('b')], { immediate: true });
        expect(reload).not.toHaveBeenCalled();

        failWrites = false;
        storage.saveCharacters([ch('a'), ch('b')], { immediate: true });
        // dentro setSaveError(null) il reload non e' ancora partito e la riga «reload in sospeso» resta visibile
        expect(reload).not.toHaveBeenCalled();
        expect(isReloadPending()).toBe(true);
        stubWindow();
        await settle();
        expect(reload).toHaveBeenCalledTimes(1);
        expect(isReloadPending()).toBe(false);
        // la scrittura iniziale della lingua era fallita (spazio pieno): ora e' stata rifatta
        expect(data.get('pf2e-language')).toBe('it');
    });

    it('il reload aspetta le operazioni cloud in corso (deleteCharacter dopo il salvataggio riuscito)', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        failWrites = false;
        let finish: () => void = () => {};
        const cloudDelete = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
        storage.setCloudSynchronizer({ save: vi.fn(() => Promise.resolve()), delete: cloudDelete });
        storage.saveCharacters([ch('a')], { immediate: true });
        storage.deleteCharacter('a');
        expect(cloudDelete).toHaveBeenCalledTimes(1);
        stubWindow();
        await settle();
        expect(reload).not.toHaveBeenCalled();
        finish();
        await settle();
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('operazione cloud che non si risolve mai (offline): il reload parte comunque dopo il tetto di 10 s, con l\'avviso visibile fino ad allora', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        expect(isReloadPending()).toBe(true);
        failWrites = false;
        storage.setCloudSynchronizer({ save: vi.fn(() => Promise.resolve()), delete: () => new Promise<void>(() => {}) });
        storage.saveCharacters([ch('a')], { immediate: true });
        storage.deleteCharacter('a');
        stubWindow();
        await vi.advanceTimersByTimeAsync(1);
        expect(reload).not.toHaveBeenCalled();
        expect(isReloadPending()).toBe(true);
        await vi.advanceTimersByTimeAsync(9_000);
        expect(reload).not.toHaveBeenCalled();
        expect(isReloadPending()).toBe(true);
        await vi.advanceTimersByTimeAsync(2_000);
        expect(reload).toHaveBeenCalledTimes(1);
        expect(isReloadPending()).toBe(false);
        expect(data.get('pf2e-language')).toBe('it');
    });

    it('senza errore: il reload immediato aspetta le operazioni cloud in volo e parte solo dopo la loro risoluzione', async () => {
        let finish: () => void = () => {};
        storage.setCloudSynchronizer({ save: vi.fn(() => Promise.resolve()), delete: () => new Promise<void>((resolve) => { finish = resolve; }) });
        storage.saveCharacters([ch('a')], { immediate: true });
        storage.deleteCharacter('a');
        stubWindow();
        setLanguage('it');
        await settle();
        expect(reload).not.toHaveBeenCalled();
        finish();
        await settle();
        expect(reload).toHaveBeenCalledTimes(1);
        expect(data.get('pf2e-language')).toBe('it');
    });

    it('errore azzerato da clearLocalCharacters (logout) senza un salvataggio riuscito: nessun reload', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        storage.clearLocalCharacters();
        expect(storage.getStorageSaveError()).toBeNull();
        stubWindow();
        await settle();
        expect(reload).not.toHaveBeenCalled();
        // l'archivio e' stato svuotato: niente piu' da proteggere, l'avviso sparisce e la pagina non si ricarica da sola
        expect(isReloadPending()).toBe(false);
    });

    it('tornando a EN il reload in sospeso si annulla', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        expect(isReloadPending()).toBe(true);
        setLanguage('en');
        expect(isReloadPending()).toBe(false);
        failWrites = false;
        storage.saveCharacters([ch('a')], { immediate: true });
        stubWindow();
        await settle();
        expect(reload).not.toHaveBeenCalled();
    });

    it('EN durante l\'attesa delle operazioni cloud: il reload gia\' differito si annulla', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        failWrites = false;
        let finish: () => void = () => {};
        storage.setCloudSynchronizer({ save: vi.fn(() => Promise.resolve()), delete: () => new Promise<void>((resolve) => { finish = resolve; }) });
        storage.saveCharacters([ch('a')], { immediate: true });
        storage.deleteCharacter('a');
        stubWindow();
        await settle();
        setLanguage('en');
        finish();
        await settle();
        expect(reload).not.toHaveBeenCalled();
    });

    describe('errore delle sole chiavi custom (oggetti, pacchetti, compagni)', () => {
        const induceCustomError = () => {
            failWrites = true;
            // il valore scritto al momento del fallimento (a:1) e' diverso da quello ATTUALE della libreria (a:3)
            safe.safeSetItem('pf2e-custom-gear', '{"a":1}', () => '{"a":3}');
            expect(safe.hasCustomSaveError()).toBe(true);
            expect(storage.hasStorageSaveError()).toBe(false);
        };
        let safe: typeof import('../utils/safeStorage');

        beforeEach(async () => {
            safe = await import('../utils/safeStorage');
            safe._resetSafeStorageForTests();
        });
        afterEach(() => { safe._resetSafeStorageForTests(); });

        it('errore custom che resta: la lingua cambia ma nessun reload; dopo un salvataggio custom riuscito il reload parte', async () => {
            induceCustomError();
            setLanguage('it');
            await settle();
            expect(reload).not.toHaveBeenCalled();
            expect(isReloadPending()).toBe(true);

            failWrites = false;
            safe.safeSetItem('pf2e-custom-gear', '{"a":2}');
            expect(safe.hasCustomSaveError()).toBe(false);
            // il reload e' differito: non parte dentro la notifica dello store
            expect(reload).not.toHaveBeenCalled();
            stubWindow();
            await settle();
            expect(reload).toHaveBeenCalledTimes(1);
            expect(isReloadPending()).toBe(false);
        });

        it('errore custom ancora in corso e riprova riuscito al cambio lingua: ricarica subito, con il valore attuale scritto', async () => {
            induceCustomError();
            failWrites = false; // la causa e' rientrata: il retry automatico del cambio lingua riesce
            stubWindow();
            setLanguage('it');
            await settle();
            expect(safe.hasCustomSaveError()).toBe(false);
            expect(data.get('pf2e-custom-gear')).toBe('{"a":3}');
            expect(reload).toHaveBeenCalledTimes(1);
        });

        it('errore sui personaggi E custom: se si risolve il custom ma i personaggi restano in errore, nessun reload finche\' non salvano', async () => {
            induceSaveError();
            safe.safeSetItem('pf2e-custom-gear', '{"a":1}', () => '{"a":1}');
            setLanguage('it');
            await settle();
            expect(isReloadPending()).toBe(true);

            // Solo la chiave custom torna scrivibile: i personaggi continuano a fallire
            failWrites = false;
            setItem.mockImplementation((k: string, v: string) => {
                if (k === 'pf2e-characters') throw quota();
                data.set(k, v);
            });
            safe.safeSetItem('pf2e-custom-gear', '{"a":2}');
            expect(safe.hasCustomSaveError()).toBe(false);
            expect(storage.getStorageSaveError()).not.toBeNull();
            // window non e' ancora stubbato (vedi intestazione): un reload partito per errore lancerebbe e farebbe fallire il test
            await settle();
            expect(reload).not.toHaveBeenCalled();
            expect(isReloadPending()).toBe(true);

            // Ora salvano anche i personaggi: il reload parte
            setItem.mockImplementation((k: string, v: string) => { data.set(k, v); });
            storage.saveCharacters([ch('a')], { immediate: true });
            stubWindow();
            await settle();
            expect(reload).toHaveBeenCalledTimes(1);
            expect(isReloadPending()).toBe(false);
        });

        it('errore sui personaggi E custom: il reload aspetta che si risolvano entrambi', async () => {
            induceSaveError();
            safe.safeSetItem('pf2e-custom-gear', '{"a":1}', () => '{"a":1}');
            setLanguage('it');
            await settle();
            expect(isReloadPending()).toBe(true);

            failWrites = false;
            storage.saveCharacters([ch('a')], { immediate: true });
            stubWindow();
            await settle();
            // i personaggi sono salvati ma la chiave custom no: niente reload
            expect(reload).not.toHaveBeenCalled();
            expect(isReloadPending()).toBe(true);

            safe.safeSetItem('pf2e-custom-gear', '{"a":2}');
            await settle();
            expect(reload).toHaveBeenCalledTimes(1);
        });

        it('tornando a EN il reload in sospeso per l\'errore custom si annulla', async () => {
            induceCustomError();
            setLanguage('it');
            await settle();
            expect(isReloadPending()).toBe(true);
            setLanguage('en');
            expect(isReloadPending()).toBe(false);
            failWrites = false;
            safe.safeSetItem('pf2e-custom-gear', '{"a":2}');
            stubWindow();
            await settle();
            expect(reload).not.toHaveBeenCalled();
        });
    });

    it('IT -> EN -> IT durante l\'errore rimette il reload in sospeso (le cache restano senza traduzioni)', async () => {
        induceSaveError();
        setLanguage('it');
        await settle();
        expect(isReloadPending()).toBe(true);
        setLanguage('en');
        expect(isReloadPending()).toBe(false);

        // Le traduzioni ora risultano caricate, ma le cache dei contenuti sono state costruite senza
        loaded.mockReturnValue(true);
        setLanguage('it');
        await settle();
        expect(isReloadPending()).toBe(true);
        expect(reload).not.toHaveBeenCalled();

        failWrites = false;
        storage.saveCharacters([ch('a')], { immediate: true });
        stubWindow();
        await settle();
        expect(reload).toHaveBeenCalledTimes(1);
    });
});
