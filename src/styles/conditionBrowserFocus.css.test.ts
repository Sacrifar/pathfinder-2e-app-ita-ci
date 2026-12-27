/**
 * R2 (#786): the condition list scrolls, so it cuts what is drawn outside a row.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

describe('il contorno di focus di una condizione si vede intero', () => {
    it('la lista scorre e anche il contorno globale resta dentro la riga', () => {
        expect(read('./condition-browser.css')).toMatch(/\.condition-browser-modal \.feat-list\s*\{[^}]*overflow-y:\s*auto/);
        expect(read('./index.css')).toMatch(/:focus-visible\s*\{[^}]*outline-offset:\s*-2px/);
    });
    it('sulle righe della lista il contorno sta dentro', () => {
        expect(read('./condition-browser.css')).toMatch(/\.condition-browser-modal \.feat-list-item:focus-visible\s*\{\s*outline-offset:\s*-2px;\s*\}/);
    });
});
