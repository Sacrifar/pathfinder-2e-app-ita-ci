import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { HPManageModal } from './HPManageModal';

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

function render(language: 'en' | 'it'): string {
    vi.stubGlobal('localStorage', fakeStorage({ 'pf2e-language': language }));
    return renderToStaticMarkup(createElement(
        LanguageProvider, null,
        createElement(HPManageModal, { hp: { current: 10, max: 20 }, temporaryHP: 0, onHPChange: () => {}, onClose: () => {} }),
    ));
}

describe('HPManageModal: convenzione danno/cura sotto il campo personalizzato (S20)', () => {
    beforeEach(() => { vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('il segnaposto e\' corto e il testo fisso con la convenzione sta sotto il campo (it)', () => {
        const html = render('it');
        expect(italian['hp.customValue'].length).toBeLessThanOrEqual(20); // non si tronca a 375 px
        expect(html).toContain(`placeholder="${italian['hp.customValue']}"`);
        expect(html).toContain('− danno, + cura');
        // il testo sta dopo il campo personalizzato e prima di quello dei PF temporanei
        expect(html.indexOf('placeholder="Inserisci valore"')).toBeLessThan(html.indexOf('− danno, + cura'));
        expect(html.indexOf('− danno, + cura')).toBeLessThan(html.indexOf(italian['hp.tempHP']));
    });

    it('stessa cosa in inglese', () => {
        const html = render('en');
        expect(en['hp.customValue'].length).toBeLessThanOrEqual(20);
        expect(html).toContain('− damage, + healing');
    });
});
