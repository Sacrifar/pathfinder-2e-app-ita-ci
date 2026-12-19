import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { DistanceInput } from './DistanceInput';
import { normalizeDistanceOnBlur } from '../../utils/formatDistance';

// SR4c punto 3 (decisione utente 2026-11-15): gli input di distanza mostrano metri in italiano, il valore salvato resta in piedi.
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const html = (feet: number | undefined, extra: Partial<React.ComponentProps<typeof DistanceInput>> = {}) =>
    renderToStaticMarkup(<LanguageProvider><DistanceInput feet={feet} onFeetChange={() => undefined} ariaLabel="d" {...extra} /></LanguageProvider>);
const valueOf = (markup: string) => /value="([^"]*)"/.exec(markup)?.[1];

describe('DistanceInput', () => {
    it('italiano: 30 ft salvati si mostrano «9», 5 ft «1,5», campo testuale decimale', () => {
        ui.language = 'it';
        expect(valueOf(html(30))).toBe('9');
        expect(valueOf(html(5))).toBe('1,5');
        expect(html(30)).toContain('inputMode="decimal"');
    });
    it('inglese: 30 ft salvati si mostrano «30», input numerico (invariato)', () => {
        expect(valueOf(html(30))).toBe('30');
        expect(html(30)).toContain('type="number"');
    });
    it('parola ammessa (land) mostrata com\'è in entrambe le lingue', () => {
        expect(valueOf(html(undefined, { wordValue: 'land', onWord: () => false }))).toBe('land');
        ui.language = 'it';
        expect(valueOf(html(undefined, { wordValue: 'land', onWord: () => false }))).toBe('land');
    });
});

describe('normalizeDistanceOnBlur (SR22: «-» isolato nel campo Portata)', () => {
    it('«-» con valore salvato 0 e minimo 5 ft → 5 ft, mostrato «1,5»', () => {
        expect(normalizeDistanceOnBlur('-', 0, { min: 5, max: 1000 })).toEqual({ draft: '1,5', feet: 5 });
    });
    it('«-» con valore salvato valido → torna al valore salvato', () => {
        expect(normalizeDistanceOnBlur('-', 30, { min: 5, max: 1000 })).toEqual({ draft: '9', feet: 30 });
        expect(normalizeDistanceOnBlur('abc', 30, {})).toEqual({ draft: '9', feet: 30 });
    });
    it('valore sopra il tetto → tetto; valore valido invariato; campo vuoto senza valore resta vuoto', () => {
        expect(normalizeDistanceOnBlur('600', 1000, { max: 1000 })).toEqual({ draft: '300', feet: 1000 });
        expect(normalizeDistanceOnBlur('9', 30, { min: 5, max: 1000 })).toEqual({ draft: '9', feet: 30 });
        expect(normalizeDistanceOnBlur('', undefined, { min: 5 })).toEqual({ draft: '', feet: undefined });
    });
    it('parola ammessa (land) resta; «-» senza valore salvato → vuoto', () => {
        expect(normalizeDistanceOnBlur('land', undefined, { isWord: s => s === 'land' })).toEqual({ draft: 'land', feet: undefined });
        expect(normalizeDistanceOnBlur('-', undefined, {})).toEqual({ draft: '', feet: undefined });
    });
});

describe('etichette degli editor in italiano', () => {
    it('chiedono metri, non ft/piedi; l\'inglese resta in piedi', () => {
        const d = itDict as Record<string, string>;
        for (const k of ['customItem.range', 'customItem.speedFeet', 'customPackUi.range', 'customEffect.speedValue', 'customOriginUi.speed']) {
            expect(d[k], k).toMatch(/\(m( o land)?\)/);
            expect(d[k], k).not.toMatch(/ft|piedi/i);
        }
        expect((enDict as Record<string, string>)['customItem.range']).toBe('Range (ft)');
    });
});
