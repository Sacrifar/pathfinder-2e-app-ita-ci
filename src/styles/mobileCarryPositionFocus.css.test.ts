/**
 * D1 (QA2-01): a 375 px il select «Posizione» del dettaglio oggetto prende il focus all'apertura e lo `scale(1.01)` globale di index.css (input/select:focus)
 * lo allargava da 343 a 346,4 px (sbordo di ~3 px dal contenitore). Nel foglio mobile il focus di quel select non scala.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const mobile = readFileSync(new URL('./mobile-character-sheet.css', import.meta.url), 'utf8');
const index = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

const desktop = readFileSync(new URL('./desktop.css', import.meta.url), 'utf8');

describe('RK-13 (375 px) e 09-02 (1440 px): righe che non sbordano e select non troncato', () => {
    it('RK-13: le azioni di una riga con il suggerimento a capo non superano la riga (max-width 100%)', () => {
        expect(mobile).toMatch(/\.gear-item \.gear-actions:has\(\.carry-position-hint\)\s*\{[^}]*max-width:\s*100%/);
    });
    it('09-02: la card del piano con un menu a tendina lo mette su una riga a tutta larghezza sotto l\'icona', () => {
        expect(desktop).toMatch(/\.choice-card:has\(> \.choice-content > \.choice-inline-select\)\s*\{[^}]*display:\s*grid/);
        expect(desktop).toMatch(/> \.choice-inline-select,[\s\S]*?\{\s*grid-column:\s*1 \/ -1;/);
    });
});

describe('select Posizione del dettaglio oggetto su mobile', () => {
    it('il focus globale scala (causa dello sbordo) e il foglio mobile lo annulla per quel select', () => {
        expect(index).toMatch(/select:focus\s*\{[^}]*transform:\s*scale\(1\.01\)/);
        expect(mobile).toMatch(/\.mobile-sheet-content \.item-carry-position select:focus\s*\{\s*transform:\s*none;\s*\}/);
    });
});
