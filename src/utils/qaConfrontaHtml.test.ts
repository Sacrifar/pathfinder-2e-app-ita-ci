import { describe, it, expect } from 'vitest';
import { diffRighe, rapporto, GENERATED_ID, leggiSelettori } from '../../scripts/qa/confronta-html.mjs';

/** Parti pure di scripts/qa/confronta-html.mjs (il confronto vero gira nel browser, vedi docs/QA-PLAYBOOK.md) */
describe('confronta-html: differenze e rapporto', () => {
    it('diffRighe: uguali = nessuna differenza; righe tolte e aggiunte nell\'ordine in cui compaiono', () => {
        expect(diffRighe('a\nb\nc', 'a\nb\nc')).toEqual([]);
        expect(diffRighe('a\nb\nc', 'a\nX\nc\nd')).toEqual(['- b', '+ X', '+ d']);
        expect(diffRighe('a\nb', '')).toEqual(['- a', '- b', '+ ']);
    });
    it('GENERATED_ID: scarta id generati (react, radix, uuid, numeri lunghi) ma non id scritti a mano', () => {
        for (const v of [':r1a:', 'radix-:r3:-trigger', 'headlessui-menu-1', '123e4567-e89b-12d3-a456-426614174000', 'item-1699999999']) expect(GENERATED_ID.test(v), v).toBe(true);
        for (const v of ['defense-panel', 'main', 'tab-attacchi']) expect(GENERATED_ID.test(v), v).toBe(false);
    });
    it('rapporto: markup uguale → esito pulito; differenza → testo leggibile + markup, esito con il conteggio', () => {
        const same = { html: '<div>\n  "Ciao"', testo: 'Ciao' };
        const pulito = rapporto([{ nome: 'p', selettore: '.p', a: same, b: same }], { formato: 'md' });
        expect(pulito.differenze).toBe(0);
        expect(pulito.testo).toContain('markup e testo uguali');
        const diverso = rapporto([{ nome: 'p', selettore: '.p', a: same, b: { html: '<div>\n  "Ciao!"', testo: 'Ciao!' } }], { formato: 'md' });
        expect(diverso.differenze).toBe(1);
        expect(diverso.testo).toContain('### testo leggibile');
        expect(diverso.testo).toContain('- Ciao');
        expect(diverso.testo).toContain('+ Ciao!');
        expect(diverso.testo).toContain('1 selettori diversi');
    });
    it('rapporto: selettore presente solo in una base = differenza; assente in entrambe = non conta', () => {
        const x = { html: '<p>', testo: '' };
        expect(rapporto([{ nome: 'p', selettore: '.p', a: x, b: null }]).differenze).toBe(1);
        expect(rapporto([{ nome: 'p', selettore: '.p', a: null, b: null }]).differenze).toBe(0);
    });
    it('rapporto: taglia le righe oltre --max-righe', () => {
        const a = { html: Array.from({ length: 10 }, (_, i) => `r${i}`).join('\n'), testo: '' };
        const b = { html: Array.from({ length: 10 }, (_, i) => `s${i}`).join('\n'), testo: '' };
        expect(rapporto([{ nome: 'p', selettore: '.p', a, b }], { maxRighe: 3 }).testo).toContain('altre');
    });
    it('leggiSelettori: elenco da --sel separato da virgole', () => {
        expect(leggiSelettori({ sel: '.a, .b' })).toEqual([{ nome: '.a', selettore: '.a' }, { nome: '.b', selettore: '.b' }]);
    });
});
