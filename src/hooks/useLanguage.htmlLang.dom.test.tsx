// @vitest-environment happy-dom
/** QA n250 (fuori lista 3): con l'interfaccia in inglese `<html lang>` resta «it»; deve seguire la lingua scelta. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider, useLanguage } from './useLanguage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let api: ReturnType<typeof useLanguage>;
function Probe() {
    api = useLanguage();
    return null;
}
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    document.documentElement.lang = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.removeItem('pf2e-language');
    document.documentElement.lang = 'it';
});

describe('<html lang> segue la lingua dell\'interfaccia', () => {
    it('inglese salvato: lang = en dal primo render; poi it quando si cambia', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
        expect(api.language).toBe('en');
        expect(document.documentElement.lang).toBe('en');
        await act(async () => { api.setLanguage('it'); });
        expect(api.language).toBe('it');
        expect(document.documentElement.lang).toBe('it');
    });
});
