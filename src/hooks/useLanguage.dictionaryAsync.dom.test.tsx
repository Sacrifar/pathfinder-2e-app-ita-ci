// @vitest-environment happy-dom
/**
 * Percorsi asincroni dei dizionari UI (avvio leggero, passo 2): primo render in attesa (niente chiavi grezze), cambio lingua che aspetta il
 * download, caricamento fallito con ripiego. Gli altri test hanno i dizionari registrati in modo sincrono (gameDataTestSetup): qui si tolgono
 * dalla cache e si rimettono alla fine.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as dictionaries from '../i18n/dictionaries';
import { en } from '../i18n/en';
import { it as itDictionary } from '../i18n/it';
import { BOOTSTRAP_RELOAD_KEY, DICTIONARY_RELOAD_KEY } from '../utils/bootstrapRetry';
import { LanguageProvider, useLanguage } from './useLanguage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const KEY = 'ui.manualRoll';
let api: ReturnType<typeof useLanguage>;
function Probe() {
    api = useLanguage();
    return <span data-testid="label">{api.t(KEY)}</span>;
}
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    dictionaries.registerDictionary('en', en);
    dictionaries.registerDictionary('it', itDictionary);
    localStorage.removeItem('pf2e-language');
    sessionStorage.removeItem(BOOTSTRAP_RELOAD_KEY);
    sessionStorage.removeItem(DICTIONARY_RELOAD_KEY);
    vi.restoreAllMocks();
});

describe('LanguageProvider con i dizionari su richiesta', () => {
    it('primo render in attesa: nessun figlio (e nessuna chiave grezza) finche\' il dizionario attivo non arriva', async () => {
        dictionaries._clearDictionaryForTests('it');
        let release!: (value: Record<string, string>) => void;
        vi.spyOn(dictionaries, 'loadDictionary').mockImplementation(() => new Promise((resolve) => { release = resolve; }));
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(container.textContent).toBe('');
        await act(async () => { dictionaries.registerDictionary('it', itDictionary); release(itDictionary); });
        expect(container.textContent).toBe(itDictionary[KEY]);
    });

    it('il cambio lingua aspetta il download: resta in italiano finche\' l\'inglese non c\'e\'', async () => {
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(container.textContent).toBe(itDictionary[KEY]);
        dictionaries._clearDictionaryForTests('en');
        let release!: (value: Record<string, string>) => void;
        vi.spyOn(dictionaries, 'loadDictionary').mockImplementation(() => new Promise((resolve) => { release = resolve; }));
        await act(async () => { api.setLanguage('en'); });
        expect(api.language).toBe('it');
        expect(container.textContent).toBe(itDictionary[KEY]);
        await act(async () => { dictionaries.registerDictionary('en', en); release(en); });
        expect(api.language).toBe('en');
        expect(container.textContent).toBe(en[KEY]);
    });

    it('caricamento fallito (dopo la ricarica protetta già fatta): i figli si rendono con le chiavi, senza restare bianchi', async () => {
        sessionStorage.setItem(DICTIONARY_RELOAD_KEY, String(Date.now()));
        dictionaries._clearDictionaryForTests('it');
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        vi.spyOn(dictionaries, 'loadDictionary').mockRejectedValue(new Error('chunk missing'));
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(container.textContent).toBe(KEY);
    });

    it('due fallimenti di fila (blocco da ad-blocker): UNA sola ricarica, poi il ripiego con le chiavi; il segno del bootstrap non c\'entra', async () => {
        // sessionStorage pulito: il primo fallimento ricarica (e scrive il segno del dizionario), il secondo mostra il ripiego
        sessionStorage.removeItem(DICTIONARY_RELOAD_KEY);
        sessionStorage.removeItem(BOOTSTRAP_RELOAD_KEY);
        dictionaries._clearDictionaryForTests('it');
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const reload = vi.fn();
        vi.stubGlobal('location', { ...window.location, reload });
        vi.spyOn(dictionaries, 'loadDictionary').mockRejectedValue(new Error('blocked by client'));
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(reload).toHaveBeenCalledTimes(1);
        expect(sessionStorage.getItem(DICTIONARY_RELOAD_KEY)).not.toBeNull();
        expect(sessionStorage.getItem(BOOTSTRAP_RELOAD_KEY)).toBeNull();
        expect(container.textContent).toBe('');
        // Dopo la ricarica: stesso fallimento, stesso sessionStorage
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(reload).toHaveBeenCalledTimes(1);
        expect(container.textContent).toBe(KEY);
        vi.unstubAllGlobals();
    });

    it('cambio lingua con download fallito: la lingua resta quella di prima', async () => {
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        dictionaries._clearDictionaryForTests('en');
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        vi.spyOn(dictionaries, 'loadDictionary').mockRejectedValue(new Error('offline'));
        await act(async () => { api.setLanguage('en'); });
        expect(api.language).toBe('it');
        expect(container.textContent).toBe(itDictionary[KEY]);
    });
});
