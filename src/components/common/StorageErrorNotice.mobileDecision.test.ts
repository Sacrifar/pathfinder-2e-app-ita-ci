/**
 * U-19 (QA2-09), decisione: a 375 px l'avviso di memoria piena PARTE ESPANSO (non ridotto). E' un avviso di perdita di dati e «Esporta» c'e' solo nella
 * versione piena; quello che lo rende sopportabile su mobile e' gia' in CSS: altezza massima meta' schermo con scroll interno e spazio riservato in fondo
 * ai pannelli (--storage-notice-h), cosi' il contenuto sotto resta raggiungibile. Questo test fissa la decisione: se qualcuno la cambia, deve farlo apposta.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isCustomNoticeCollapsed, isNoticeCollapsed } from './StorageErrorNotice';

const css = readFileSync(new URL('../../styles/storage-error-notice.css', import.meta.url), 'utf8');

describe('avviso di memoria piena su mobile: resta espanso, ma non copre il contenuto', () => {
    it('senza una riduzione fatta dall\'utente non parte mai ridotto (nessuna dipendenza dalla larghezza)', () => {
        expect(isNoticeCollapsed(null, { reason: 'quota' }, 0)).toBe(false);
        expect(isCustomNoticeCollapsed(null, { reason: 'quota', episode: 1 })).toBe(false);
    });

    it('sotto 56rem e\' alto al massimo mezzo schermo e scorre dentro di se\'', () => {
        const narrow = /@media \(max-width: 56rem\) \{\s*\.storage-error-notice \{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(narrow).toContain('max-height: 50vh');
        expect(narrow).toContain('overflow-y: auto');
    });

    it('i pannelli che scorrono sotto l\'avviso ricevono lo spazio riservato alto quanto l\'avviso', () => {
        expect(css).toContain('html[data-storage-notice]');
        expect(css).toMatch(/height: var\(--storage-notice-h, 0px\)/);
    });
});
