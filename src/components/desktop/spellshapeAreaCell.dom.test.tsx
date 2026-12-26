// @vitest-environment happy-dom
/**
 * Colonna Area: l'area intera sta anche nel title (la cella della riga va a capo: desktop.css, layoutAlte2r.css.test.ts).
 * Sorgente del suggerimento della Posizione nella riga: regola CSS che lo toglie alla vista senza toglierlo ai lettori di schermo.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter } from '../../types/character';
import { renderShapedArea } from './spellshapeAreaCell';

const t = (k: string) => k;

describe('renderShapedArea: title con l\'area intera', () => {
    it('area semplice: il testo intero sta nel title; vuota: «—» senza title', () => {
        const c = createEmptyCharacter();
        const html = renderToStaticMarkup(<span>{renderShapedArea(c, { name: 'Fireball', area: '20-foot burst' }, 'en', t)}</span>);
        expect(html).toContain('title="20-foot burst"');
        expect(html).toContain('>20-foot burst<');
        expect(renderToStaticMarkup(<span>{renderShapedArea(c, { name: 'X', area: '' }, 'en', t)}</span>)).toBe('<span>—</span>');
    });
    it('in italiano il title ha l\'area localizzata in metri', () => {
        const c = createEmptyCharacter();
        const html = renderToStaticMarkup(<span>{renderShapedArea(c, { name: 'Fireball', area: '20-foot burst' }, 'it', t)}</span>);
        expect(html).toMatch(/title="[^"]*6 m[^"]*"/);
    });
});

describe('desktop.css: suggerimento del selettore Posizione nella riga', () => {
    const css = readFileSync('src/styles/desktop.css', 'utf8');
    it('.gear-actions .carry-position-hint è tolto alla vista con clip (non display:none, che lo toglierebbe ai lettori di schermo)', () => {
        const m = css.match(/\.gear-actions \.carry-position-hint\s*\{([^}]*)\}/);
        expect(m).toBeTruthy();
        expect(m![1]).toMatch(/clip:\s*rect\(0 0 0 0\)/);
        expect(m![1]).not.toMatch(/display:\s*none/);
    });
    it('su mobile il suggerimento torna visibile (mobile-character-sheet.css, dentro @media max-width 767.98px)', () => {
        const mobile = readFileSync('src/styles/mobile-character-sheet.css', 'utf8');
        const at = mobile.indexOf('.gear-actions .carry-position-hint {');
        expect(at).toBeGreaterThan(0);
        expect(mobile.slice(at, mobile.indexOf('}', at))).toMatch(/clip:\s*auto/);
        expect(mobile.lastIndexOf('@media (max-width: 767.98px)', at)).toBeGreaterThan(mobile.lastIndexOf('\n}\n', at));
    });
    it('le soglie dei container query sono la somma reale delle colonne minime + gap + padding (710 e 580), con il Nome a 128 e 122', () => {
        expect(css).toContain('@container spell-rows (max-width: 710px)');
        expect(css).toContain('@container spell-rows (max-width: 580px)');
        expect(css).not.toContain('@container spell-rows (max-width: 700px)');
        expect(css).not.toContain('@container spell-rows (max-width: 560px)');
    });
    it('le larghezze minime del Nome nelle fasce ≤1040 e ≤700 sono 128 e 122', () => {
        expect(css).toContain('grid-template-columns: minmax(128px, 1fr) 52px minmax(56px, 100px)');
        expect(css).toContain('grid-template-columns: minmax(122px, 1fr) 52px minmax(56px, 70px)');
    });
});
