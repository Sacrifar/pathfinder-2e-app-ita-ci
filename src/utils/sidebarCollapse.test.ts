import { describe, expect, it, vi } from 'vitest';
import {
    SIDEBAR_COLLAPSED_KEY,
    parseSidebarPreferences,
    readSidebarPreferences,
    resolveSidebarCollapsed,
    sidebarSectionOf,
    withSidebarChoice,
    writeSidebarPreferences,
} from './sidebarCollapse';

describe('resolveSidebarCollapsed', () => {
    it('senza preferenza: chiusa sotto /gm, aperta altrove', () => {
        expect(resolveSidebarCollapsed('/gm', {})).toBe(true);
        expect(resolveSidebarCollapsed('/gm/monsters', {})).toBe(true);
        expect(resolveSidebarCollapsed('/characters', {})).toBe(false);
        expect(resolveSidebarCollapsed('/browse/feats', {})).toBe(false);
        expect(resolveSidebarCollapsed('/gmx', {})).toBe(false);
    });

    it('la preferenza salvata vince sul default, per sezione', () => {
        expect(resolveSidebarCollapsed('/gm/monsters', { gm: false })).toBe(false);
        expect(resolveSidebarCollapsed('/browse', { other: true })).toBe(true);
        // la scelta fuori da /gm non cambia /gm e viceversa
        expect(resolveSidebarCollapsed('/gm/monsters', { other: false })).toBe(true);
        expect(resolveSidebarCollapsed('/browse', { gm: false })).toBe(false);
    });

    it('withSidebarChoice registra la scelta sulla sezione della rotta', () => {
        const prefs = withSidebarChoice('/gm/monsters', {}, false);
        expect(prefs).toEqual({ gm: false });
        expect(withSidebarChoice('/browse', prefs, true)).toEqual({ gm: false, other: true });
        expect(sidebarSectionOf('/gm/monsters')).toBe('gm');
    });
});

describe('parseSidebarPreferences', () => {
    it('legge l\'oggetto per sezione e ignora i valori sbagliati', () => {
        expect(parseSidebarPreferences('{"gm":false,"other":true}')).toEqual({ gm: false, other: true });
        expect(parseSidebarPreferences('{"gm":"si","other":1}')).toEqual({});
        expect(parseSidebarPreferences('non json')).toEqual({});
        expect(parseSidebarPreferences('[true]')).toEqual({});
        expect(parseSidebarPreferences(null)).toEqual({});
    });

    it('un booleano semplice vale per entrambe le sezioni', () => {
        expect(parseSidebarPreferences('true')).toEqual({ gm: true, other: true });
        expect(parseSidebarPreferences('false')).toEqual({ gm: false, other: false });
    });
});

describe('lettura e scrittura con localStorage', () => {
    it('scrive e rilegge la scelta con la chiave unica', () => {
        const store = new Map<string, string>();
        const storage = {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => { store.set(k, v); },
        };
        writeSidebarPreferences({ gm: false }, storage);
        expect(store.has(SIDEBAR_COLLAPSED_KEY)).toBe(true);
        expect(readSidebarPreferences(storage)).toEqual({ gm: false });
        expect(resolveSidebarCollapsed('/gm/monsters', readSidebarPreferences(storage))).toBe(false);
    });

    it('un localStorage che lancia dà il default senza errori', () => {
        const storage = {
            getItem: vi.fn(() => { throw new Error('SecurityError'); }),
            setItem: vi.fn(() => { throw new Error('QuotaExceededError'); }),
        };
        expect(() => readSidebarPreferences(storage)).not.toThrow();
        expect(() => writeSidebarPreferences({ gm: true }, storage)).not.toThrow();
        expect(resolveSidebarCollapsed('/gm/monsters', readSidebarPreferences(storage))).toBe(true);
        expect(resolveSidebarCollapsed('/characters', readSidebarPreferences(storage))).toBe(false);
    });

    it('senza storage (null) restituisce preferenze vuote', () => {
        expect(readSidebarPreferences(null)).toEqual({});
        expect(() => writeSidebarPreferences({ gm: true }, null)).not.toThrow();
    });
});
