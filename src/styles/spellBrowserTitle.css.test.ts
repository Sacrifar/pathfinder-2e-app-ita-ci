/**
 * FL-10: nel browser degli incantesimi (e dei riti) a 375 px il distintivo «Rango 1» usciva dal bordo destro: `.spell-badges` si stringeva
 * (min-width: 0 della radice) ma il distintivo è `nowrap`. Il titolo e i distintivi devono poter andare a capo uno sotto l'altro.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/mobile-item-browsers.css', 'utf8');

describe('FL-10: titolo del dettaglio del browser incantesimi su telefono', () => {
    it('la riga titolo + distintivi va a capo (flex-wrap) dentro la media query del telefono', () => {
        const media = css.slice(css.indexOf('@media (max-width: 767.98px)'));
        const rule = /\.spell-browser-modal \.spell-detail-title-section\s*\{([^}]*)\}/.exec(media);
        expect(rule, 'regola per .spell-detail-title-section nel browser incantesimi').not.toBeNull();
        expect(rule![1]).toMatch(/flex-wrap:\s*wrap/);
    });
});
