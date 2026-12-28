/**
 * `getContentNameItByBase` (QA I-4 2c): il nome base di un'entità che i dati hanno solo con un qualificatore tra parentesi.
 * Revisione di #221: l'indice non si ricostruisce a ogni chiamata (contatore di versione, niente `Object.keys` sui nomi), un nome IT senza qualificatore
 * («Cantaspiriti Portatile») non fa da nome base, e «Everair Mask» ha UNA sola traduzione base.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentTranslationFiles } from './i18n';
import { getContentNameIt, getContentNameItByBase } from './translations';

const names = contentTranslationFiles.equipment.names;
const SAVED = { ...names };
afterEach(() => { for (const k of Object.keys(names)) delete names[k]; Object.assign(names, SAVED); });

describe('getContentNameItByBase', () => {
    it('Sulfur Bomb → «Bomba di Zolfo» (senza il grado)', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        expect(getContentNameItByBase('equipment', 'Sulfur Bomb')).toBe('Bomba di Zolfo');
    });

    it('non copia le chiavi a ogni chiamata: l\'indice si costruisce una volta e dura finché le traduzioni non cambiano', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        getContentNameItByBase('equipment', 'Sulfur Bomb'); // costruisce l'indice
        const spy = vi.spyOn(Object, 'keys');
        for (let i = 0; i < 50; i++) getContentNameItByBase('equipment', 'Sulfur Bomb');
        const sulleTraduzioni = spy.mock.calls.filter(([o]) => o === names).length;
        spy.mockRestore();
        expect(sulleTraduzioni).toBe(0);
    });

    it('dopo un caricamento nuovo (versione cambiata) l\'indice si aggiorna', async () => {
        const { loadContentTranslations, bumpContentTranslationsVersion } = await import('./i18n');
        await loadContentTranslations();
        names['Zzz Test Item (Lesser)'] = 'Oggetto di Prova (Inferiore)';
        bumpContentTranslationsVersion();
        expect(getContentNameItByBase('equipment', 'Zzz Test Item')).toBe('Oggetto di Prova');
    });

    it('un nome IT senza qualificatore tra parentesi non fa da nome base («Spirit-Singer (Handheld)» → «Cantaspiriti Portatile»)', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        // la variante senza qualificatore («Spirit-Singer») si trova per nome esatto; dall'indice dei nomi base non deve uscire «Cantaspiriti Portatile»
        expect(getContentNameIt('equipment', 'Spirit-Singer')).toBe('Cantaspiriti');
        expect(getContentNameItByBase('equipment', 'Spirit-Singer')).not.toBe('Cantaspiriti Portatile');
    });

    it('Everair Mask: una sola traduzione base per tutti i gradi', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        const gradi = ['Lesser', 'Moderate', 'Greater', 'Major'].map(g => getContentNameIt('equipment', `Everair Mask (${g})`)?.replace(/\s*\([^)]*\)$/, ''));
        expect(new Set(gradi).size).toBe(1);
        expect(getContentNameItByBase('equipment', 'Everair Mask')).toBe(gradi[0]);
    });
});
