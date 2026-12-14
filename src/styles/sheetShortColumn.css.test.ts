/**
 * Finestre basse da 1024 px in su: con `is-short` scorre solo la colonna destra e pannelli e liste sono alti quanto il contenuto (un solo
 * scorrimento); le abilità della colonna di sinistra non scendono sotto circa 200 px. Sotto i 1024 le regole sono altre (#647, QA n272).
 * Poi l'avviso del curriculum del Mago, che non aveva stile.
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/desktop.css', 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const start = css.indexOf('@media (min-width: 1024px) {\n    .desktop-layout .desktop-content.is-short');
const block = css.slice(start, css.indexOf('\n}', start));

describe('colonna bassa (da 1024 px)', () => {
    it('scorre la colonna; i blocchi non si schiacciano e il corpo delle linguette è alto quanto il contenuto', () => {
        expect(start).toBeGreaterThan(0);
        expect(block).toMatch(/\.desktop-content\.is-short\s*\{\s*overflow-y:\s*auto;/);
        expect(block).toMatch(/\.is-short > \*\s*\{\s*flex-shrink:\s*0;/);
        expect(block).toMatch(/\.is-short > \.tab-content\s*\{\s*flex:\s*none;/);
        // senza min-width 0 il contenuto allarga la colonna e la fa scorrere di lato
        expect(block).toMatch(/\.is-short \.main-content-area\s*\{\s*min-width:\s*0;/);
    });

    it('incantesimi e impulsi non hanno uno scorrimento verticale loro', () => {
        expect(block).toMatch(/\.is-short :is\(\.spells-panel\.pathbuilder-style, \.spells-tab-content, \.impulse-panel\)\s*\{\s*flex:\s*none;\s*height:\s*auto;/);
    });

    it('le linguette restano in cima mentre la colonna scorre', () => {
        expect(block).toMatch(/\.is-short > \.character-tabs\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;/);
    });

    it('nelle finestre basse le abilità sono alte quanto l\'elenco: scorre solo la colonna di sinistra', () => {
        expect(css).toMatch(/@media \(min-width: 1024px\) and \(max-height: 780px\) \{\n {4}:where\(\.desktop-layout \.combat-column\) \.skills-list-box \{\s*flex:\s*none;/);
        expect(css).not.toMatch(/\.skills-list-box\s*\{[^}]*min-height:/);
    });
});

describe('avviso del curriculum', () => {
    it('ha colore e corpo degli altri avvisi della scheda, senza regole di disposizione (quelle del telefono sono sue)', () => {
        const rule = css.match(/:where\(\.spell-level-header\) \.curriculum-warning\s*\{([^}]*)\}/)?.[1] ?? '';
        expect(rule).toMatch(/color:\s*var\(--desktop-accent-orange\)/);
        expect(rule).toMatch(/font-size:\s*11px/);
        expect(rule).not.toMatch(/flex|order|margin|padding|display/);
    });

    it('da 768 px (sotto c\'è la scheda del telefono) il titolo del rango resta intero', () => {
        expect(css).toMatch(/@media \(min-width: 768px\) \{\n {4}\.spell-level-header:has\(\.curriculum-warning\) \{\s*gap:[^}]*\}\n {4}\.spell-level-header:has\(\.curriculum-warning\) h5 \{\s*flex-shrink:\s*0;/);
    });

    it('fra 768 e 1023 la colonna è stretta: l\'avviso va sotto, le icone degli slot restano a destra', () => {
        const from = css.indexOf('@media (min-width: 768px) and (max-width: 1023.98px) {\n    .spell-level-header:has(.curriculum-warning)');
        const narrow = css.slice(from, css.indexOf('\n}', from));
        expect(from).toBeGreaterThan(0);
        expect(narrow).toMatch(/:has\(\.curriculum-warning\) \{\s*flex-wrap:\s*wrap;/);
        expect(narrow).toMatch(/\.slot-icons \{\s*margin-left:\s*auto;/);
        expect(narrow).toMatch(/\.spell-level-header \.curriculum-warning \{\s*order:\s*1;\s*flex:\s*1 0 100%;/);
    });
});
