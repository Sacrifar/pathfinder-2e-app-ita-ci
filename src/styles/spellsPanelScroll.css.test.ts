/**
 * Pannello incantesimi dove l'altezza non basta (telefono, 768-1023 px, finestre basse): la lista non ha uno scorrimento suo
 * (finiva a 0-14 px a 768, o sporgeva sul telefono con un doppio scorrimento): scorre il contenitore, uno solo.
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(`src/styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const desktop = read('desktop.css');
const mobile = read('mobile-character-sheet.css');

describe('768-1023 px: scorre la colonna, non la sola lista', () => {
    // il primo blocco con questa media query è quello dei bersagli di tocco: serve quello che parla del pannello
    const query = '@media (min-width: 768px) and (max-width: 1023.98px) {\n    .desktop-layout .desktop-content {';
    const start = desktop.replace(/\r\n/g, '\n').indexOf(query);
    const lf = desktop.replace(/\r\n/g, '\n');
    const block = lf.slice(start, lf.indexOf('\n}', start));
    it('la colonna scorre e pannello e lista hanno l\'altezza del contenuto', () => {
        expect(start).toBeGreaterThan(0);
        // tutta la colonna, in ogni linguetta (non solo Incantesimi)
        expect(block).toMatch(/\.desktop-layout \.desktop-content\s*\{\s*overflow-y:\s*auto;/);
        expect(block).toMatch(/\.desktop-content > \.tab-content\s*\{[^}]*flex:\s*none;/);
        expect(block).not.toMatch(/:has\(/);
        expect(block).toMatch(/\.spells-panel\.pathbuilder-style[^{]*\{[^}]*flex:\s*none;[^}]*height:\s*auto;/);
        expect(block).toMatch(/\.spells-tab-content[^{]*\{[^}]*flex:\s*none;[^}]*overflow-x:\s*auto;/);
        // senza min-width 0 il contenuto allarga la colonna e la fa scorrere di lato
        expect(block).toMatch(/\.main-content-area\s*\{[^}]*min-width:\s*0;/);
    });
});

describe('telefono', () => {
    it('un solo scorrimento: quello del contenuto della scheda', () => {
        expect(mobile).toMatch(/\.mobile-sheet-content \.spells-panel\.pathbuilder-style[^{]*\{[^}]*flex:\s*none;[^}]*height:\s*auto;/);
        expect(mobile).toMatch(/\.mobile-sheet-content \.spells-tab-content\s*\{[^}]*flex:\s*none;[^}]*overflow:\s*visible;/);
    });

    it('con l\'avviso del curriculum il titolo del rango resta intero e l\'avviso va sotto', () => {
        expect(mobile).toMatch(/\.spell-level-header:has\(\.curriculum-warning\)\s*\{[^}]*flex-wrap:\s*wrap;/);
        expect(mobile).toMatch(/\.spell-level-header:has\(\.curriculum-warning\) h5\s*\{[^}]*flex:\s*0 0 auto;/);
        expect(mobile).toMatch(/\.spell-level-header \.curriculum-warning\s*\{[^}]*order:\s*1;[^}]*flex:\s*1 0 100%;/);
    });
});
