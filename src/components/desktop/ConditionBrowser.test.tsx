import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ConditionBrowser } from './ConditionBrowser';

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

/** Nomi delle condizioni nell'ordine in cui il modale le elenca */
function listedNames(language: 'en' | 'it'): string[] {
    vi.stubGlobal('localStorage', fakeStorage({ 'pf2e-language': language }));
    const html = renderToStaticMarkup(createElement(
        LanguageProvider, null,
        createElement(ConditionBrowser, { onClose: () => {}, onAdd: () => {} }),
    ));
    return [...html.matchAll(/<div class="feat-name">([^<]*)<\/div>/g)].map(m => m[1].replace(/&#x27;/g, "'").replace(/&amp;/g, '&'));
}

describe('ConditionBrowser: ordine della lista (S07)', () => {
    beforeEach(() => { vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it.each(['it', 'en'] as const)('con lingua %s le condizioni seguono localeCompare del nome mostrato', (language) => {
        const names = listedNames(language);
        expect(names.length).toBeGreaterThan(20);
        const expected = [...names].sort((a, b) => a.localeCompare(b, language, { sensitivity: 'base' }));
        expect(names).toEqual(expected);
    });

    it('in italiano i nomi mostrati sono davvero quelli italiani (l\'ordine inglese non basta)', () => {
        const it = listedNames('it');
        const en = listedNames('en');
        expect(it).not.toEqual(en);
        // «Accecato» (Blinded) viene prima di «Spaventato» (Frightened) in italiano, mentre in inglese Frightened < Blinded non vale
        expect(it.indexOf('Accecato')).toBeGreaterThanOrEqual(0);
        expect(it.indexOf('Accecato')).toBeLessThan(it.indexOf('Spaventato'));
    });
});
