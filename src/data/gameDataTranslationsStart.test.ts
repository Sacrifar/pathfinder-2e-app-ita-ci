/**
 * Lotto H9: all'avvio in italiano, se il chunk delle traduzioni non si carica (build vecchia dopo un deploy) l'app non deve restare in inglese in silenzio: il fallimento passa dal
 * coordinatore del recupero (chunkRecovery.ts). `reloading` = la pagina sta per ricaricarsi, non si scarica il blob dei dati (24 MB); `notice` = l'avviso c'è, si prosegue.
 */
import { describe, expect, it, vi } from 'vitest';
import { loadTranslationsAtStart, hasSavedBackgroundFeat } from './gameDataLoader';

it('anche all’avvio EN serve il dizionario dei talenti per un vecchio background scritto in italiano', () => {
    let raw = JSON.stringify({ backgrounds: [{ featId: 'Robustezza' }] });
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'pf2e-custom-pack' ? raw : null });
    try {
        expect(hasSavedBackgroundFeat()).toBe(true);
        raw = JSON.stringify({ backgrounds: [{ name: 'Zeta' }] });
        expect(hasSavedBackgroundFeat()).toBe(false);
        raw = '{';
        expect(hasSavedBackgroundFeat()).toBe(false);
    } finally { vi.unstubAllGlobals(); }
});

describe('loadTranslationsAtStart', () => {
    it('le traduzioni si caricano: ok, nessuna segnalazione', async () => {
        const report = vi.fn();
        expect(await loadTranslationsAtStart(() => Promise.resolve(), report)).toBe('ok');
        expect(report).not.toHaveBeenCalled();
    });
    it('fallimento con ricaricamento in arrivo: «reloading» (i dati non vanno scaricati)', async () => {
        const report = vi.fn(() => 'reloading' as const);
        expect(await loadTranslationsAtStart(() => Promise.reject(new Error('Failed to fetch dynamically imported module')), report)).toBe('reloading');
        expect(report).toHaveBeenCalledTimes(1);
    });
    it('l\'errore passa alla segnalazione (che sa se è di un chunk o no)', async () => {
        const error = new Error('Failed to fetch dynamically imported module');
        const report = vi.fn(() => 'reloading' as const);
        await loadTranslationsAtStart(() => Promise.reject(error), report);
        expect(report).toHaveBeenCalledWith(error);
    });
    it('fallimento senza ricaricamento (offline, scheda in uso, secondo errore): l\'avviso c\'è, si prosegue («notice»)', async () => {
        const report = vi.fn(() => 'notice' as const);
        expect(await loadTranslationsAtStart(() => Promise.reject(new Error('x')), report)).toBe('notice');
        expect(report).toHaveBeenCalledTimes(1);
    });
});
