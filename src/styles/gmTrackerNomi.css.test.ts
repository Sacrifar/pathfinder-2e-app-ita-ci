/**
 * QA n259 (6): tracker del GM a 1280 con la barra aperta, colonna di circa 500 px: i nomi uscivano «Arci… 1».
 * Il layout stretto (nome e pulsanti sulla prima riga, PF/CA/condizioni sotto) deve valere anche lì e a 1366 (circa 550 px),
 * ma non a 1440 (circa 590 px), dove la riga unica resta leggibile. Le misure vere le fa il QA nel browser.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./gm-session.css', import.meta.url), 'utf8');

describe('tracker del GM: nomi leggibili nelle colonne strette', () => {
    it('la riga va su due piani sotto i 560 px di tracker', () => {
        const rule = css.indexOf('flex: 1 1 calc(100% - 150px)');
        expect(rule).toBeGreaterThanOrEqual(0);
        const queries = [...css.slice(0, rule).matchAll(/@container gm-tracker \(max-width: ([\d.]+)px\)/g)];
        const threshold = Number(queries.at(-1)![1]);
        expect(threshold).toBeGreaterThanOrEqual(552);
        expect(threshold).toBeLessThan(566);
    });
});
