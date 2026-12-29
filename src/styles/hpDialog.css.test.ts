/**
 * QA di #298, dialogo «Gestisci punti ferita»: la casella «Guarigione magica» stava sopra la sua etichetta, il puntatore giallo del
 * righello attraversava «Applica» e a 375×812, con quella riga, serviva scorrere dentro il dialogo. Casella e puntatore erano sbagliati
 * a ogni larghezza: la correzione sta nelle regole di base del dialogo (desktop.css, caricato anche sul telefono); il foglio mobile
 * aggiunge solo le misure da tocco e i margini compatti.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const desktop = strip(readFileSync(new URL('./desktop.css', import.meta.url), 'utf8'));
const mobile = readFileSync(new URL('./mobile-character-sheet.css', import.meta.url), 'utf8');
const SCOPE = 'body:has(.mobile-sheet-host) .hp-modal-content';

/** Dichiarazioni della regola di base con ESATTAMENTE quel selettore a inizio riga in desktop.css ('' se manca). */
const base = (selector: string): string => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(desktop)?.[1] ?? '';
};
/** Dichiarazioni della regola con quel selettore sotto il dialogo PF mobile ('' se manca). */
const rule = (selector: string): string => {
    const head = `${SCOPE} ${selector} {`;
    const from = mobile.indexOf(head);
    return from < 0 ? '' : mobile.slice(from + head.length, mobile.indexOf('}', from));
};

/** Vero se alla fine di `source` è ancora aperto un blocco `@media (max-width: 767.98px)` (il foglio ne ha più d'uno; i commenti non contano). */
const insideMobileQuery = (source: string): boolean => {
    const bare = strip(source);
    const open: string[] = []; // preludio di ogni blocco aperto, dal più esterno
    let start = 0;
    for (let i = 0; i < bare.length; i++) {
        const ch = bare[i];
        if (ch === '{') open.push(bare.slice(start, i).trim());
        else if (ch === '}') open.pop();
        if (ch === '{' || ch === '}' || ch === ';') start = i + 1;
    }
    return open.includes('@media (max-width: 767.98px)');
};

describe('dialogo PF: casella e righello a ogni larghezza', () => {
    it('la casella «Guarigione magica» sta accanto all\'etichetta', () => {
        const label = base('.hp-controls-section.hp-magical-healing');
        expect(label).toMatch(/flex-direction:\s*row/);
        expect(label).toMatch(/align-items:\s*center/);
        expect(base('.hp-magical-healing > input')).toMatch(/flex:\s*0 0 auto/);
    });

    it('il puntatore del righello sta nella cella del righello e «Applica» in quella sotto', () => {
        expect(base('.hp-ruler-container')).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/);
        expect(base('.hp-ruler-container > .hp-ruler')).toMatch(/grid-area:\s*1 \/ 1/);
        const pointer = base('.hp-ruler-pointer');
        expect(pointer).toMatch(/grid-area:\s*1 \/ 1/);
        expect(pointer).toMatch(/position:\s*relative/);
        expect(pointer).toMatch(/justify-self:\s*center/);
        // Le vecchie ancore al contenitore (che comprende «Applica») non ci sono più
        for (const old of ['top', 'bottom', 'left', 'transform']) expect(pointer, old).not.toMatch(new RegExp(`(^|;|\\s)${old}:`));
        expect(base('.hp-ruler-container > .hp-btn')).toMatch(/grid-area:\s*2 \/ 1/);
    });
});

describe('dialogo PF a 375 px', () => {
    it('il controllo della media query sa dire di no', () => {
        expect(insideMobileQuery('@media (max-width: 767.98px) {\n .a { x: 1; }\n}\n')).toBe(false);
        expect(insideMobileQuery('@media (max-width: 767.98px) {\n .a { x: 1; }\n}\n@media (hover: hover) {\n')).toBe(false);
        expect(insideMobileQuery('@media (max-width: 767.98px) {\n}\n/* { */\n@media (max-width: 767.98px) {\n .a { x: 1; }\n')).toBe(true);
    });

    it('ogni regola mobile del dialogo toccata sta dentro la media query mobile', () => {
        for (const selector of ['.hp-modal-header', '.hp-modal-body', '.hp-magical-healing', '.hp-magical-healing > input']) {
            const from = mobile.indexOf(`${SCOPE} ${selector} {`);
            expect(from, selector).toBeGreaterThanOrEqual(0);
            expect(insideMobileQuery(mobile.slice(0, from)), selector).toBe(true);
        }
    });

    it('sul telefono la riga della casella è alta almeno 44 px e la casella 24×24', () => {
        expect(rule('.hp-magical-healing')).toMatch(/min-height:\s*44px/);
        const input = rule('.hp-magical-healing > input');
        expect(input).toMatch(/width:\s*24px/);
        expect(input).toMatch(/height:\s*24px/);
    });

    // Altre regole mobili sul righello (per esempio la misura delle tacche) restano permesse
    it('il foglio mobile non ripete la disposizione di righello, puntatore e «Applica»', () => {
        expect(strip(mobile)).not.toMatch(/\.hp-ruler-(container|pointer)/);
    });

    // I valori esatti non si fissano: contano le misure nel browser (docs/report/fix-dialogo-pf-375.md)
    it('intestazione e corpo del dialogo hanno margini propri sul mobile (dialogo compatto)', () => {
        expect(rule('.hp-modal-header')).toMatch(/padding:/);
        const body = rule('.hp-modal-body');
        expect(body).toMatch(/padding:/);
        expect(body).toMatch(/gap:/);
    });
});
