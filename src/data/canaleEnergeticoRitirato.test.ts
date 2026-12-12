/**
 * «Canale Energetico» (Channel Energy) è pre-Remaster: nel Remaster il Chierico ha la Fonte Divina (Divine Font) e i talenti
 * parlano di «Guarigione»/«Danno». Le righe brevi di translations.ts per i sei talenti del Chierico lo usavano ancora, ed erano
 * righe morte (le descrizioni complete per id in feats.it.json vincono sempre). Il termine non deve tornare in nessun testo italiano.
 */
import { describe, expect, it } from 'vitest';
import translationsSource from './translations.ts?raw';
import itSource from '../i18n/it.ts?raw';
import { featTranslations } from './translations';

const jsonFiles = import.meta.glob('./i18n/*.json', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const TERMINE = /Canale Energetico|Canalizzare Energia/i;

describe('Canale Energetico pre-Remaster', () => {
    it('non compare in translations.ts, nel dizionario italiano né nei JSON delle traduzioni', () => {
        expect(Object.keys(jsonFiles).length).toBeGreaterThan(5);
        const found = [
            ['translations.ts', translationsSource], ['it.ts', itSource],
            ...Object.entries(jsonFiles),
        ].filter(([, text]) => TERMINE.test(text)).map(([file]) => file);
        expect(found).toEqual([]);
    });

    it.each(['Channel Smite', 'Selective Energy', 'Divine Rebuttal', 'Restorative Channel', 'Fast Channel', 'Ebb and Flow'])(
        '%s: il nome italiano resta, senza riga di descrizione morta in translations.ts', (name) => {
            expect(featTranslations[name].nameIt).toBeTruthy();
            expect(featTranslations[name].descriptionIt).toBeUndefined();
        });
});
