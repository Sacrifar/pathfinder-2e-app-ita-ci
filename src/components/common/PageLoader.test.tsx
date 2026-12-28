import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { PageLoader } from './PageLoader';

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

function render(saved: string | undefined, browserLanguage: string): string {
    vi.stubGlobal('localStorage', fakeStorage(saved === undefined ? {} : { 'pf2e-language': saved }));
    vi.stubGlobal('navigator', { language: browserLanguage });
    return renderToStaticMarkup(createElement(LanguageProvider, null, createElement(PageLoader)));
}

describe('PageLoader (S24: «Caricamento…» localizzato)', () => {
    beforeEach(() => { vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('le due lingue hanno la chiave', () => {
        expect(en['ui.loading']).toBe('Loading...');
        expect(italian['ui.loading']).toBe('Caricamento...');
    });

    it('segue la lingua salvata (pf2e-language)', () => {
        expect(render('en', 'it-IT')).toContain('Loading...');
        expect(render('it', 'en-US')).toContain('Caricamento...');
    });

    it('al primo avvio segue il browser: it-IT -> italiano, en-US -> inglese', () => {
        expect(render(undefined, 'it-IT')).toContain('Caricamento...');
        expect(render(undefined, 'en-US')).toContain('Loading...');
    });
});
