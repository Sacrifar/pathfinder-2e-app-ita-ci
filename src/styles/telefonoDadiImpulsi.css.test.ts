/**
 * Tre difetti del telefono (QA finale 7ac4e79cd: KO1, FL5, FL9). jsdom non impagina: le regole si leggono dai fogli di stile.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Il testo dei blocchi `@media (max-width: 767.98px)` di un foglio, senza commenti */
function telefono(foglio: string): string {
    const css = readFileSync(new URL(foglio, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const blocchi: string[] = [];
    for (const m of css.matchAll(/@media \(max-width: 767\.98px\)\s*\{/g)) {
        let aperte = 1;
        let i = m.index + m[0].length;
        for (; i < css.length && aperte; i++) aperte += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
        blocchi.push(css.slice(m.index + m[0].length, i - 1));
    }
    return blocchi.join('\n');
}

const regola = (css: string, selettore: string) => {
    const i = css.indexOf(`${selettore} {`);
    return i < 0 ? '' : css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i));
};

describe('telefono: finestra dei dadi, impulsi e danno persistente', () => {
    it('Danno / Critico / Triplo di un tiro dal testo non spezzano le parole: icona sopra, e a capo se la parola non entra', () => {
        const css = telefono('./components.css');
        const gruppo = regola(css, '.dice-box-panel .weapon-actions-grid > .text-roll-triple');
        expect(gruppo).toContain('display: flex;');
        expect(gruppo).toContain('flex-wrap: wrap;');
        const tasto = regola(css, '.dice-box-panel .text-roll-triple > .weapon-action-btn');
        expect(tasto).toContain('flex: 1 1 0;');
        expect(tasto).toContain('flex-direction: column;');
        expect(tasto).toContain('min-width: min-content;');
        expect(tasto).toContain('overflow-wrap: normal;');
        // un tasto andato a capo non raddoppia le altre righe della finestra
        expect(regola(css, '.dice-box-panel .weapon-actions-grid:has(> .text-roll-triple)')).toContain('grid-auto-rows: auto;');
    });

    it('i tiri dal testo senza terna (Esercito Sacrilego, due colonne) non spezzano le parole: «sanguinamento» entra anche a 320', () => {
        const tasto = regola(telefono('./components.css'), '.dice-box-panel .weapon-actions-grid > .weapon-action-btn.text-roll');
        expect(tasto).toContain('overflow-wrap: normal;');
        expect(tasto).toContain('padding-inline: 2px;');
    });

    it('il pannello degli impulsi non ha uno scorrimento suo: scorre solo la pagina', () => {
        const pannello = regola(telefono('./impulse-panel.css'), '.impulse-panel');
        expect(pannello).toContain('height: auto;');
        expect(pannello).toContain('overflow: visible;');
    });

    it('i tasti «Danno persistente» dei Colpi scorrono come testo a ogni larghezza: i pezzi non diventano colonne', () => {
        // Non solo sul telefono: a 768 la carta dell'arma è stretta quanto lì (QA 49c708b65, FL-A11)
        const css = readFileSync(new URL('./desktop.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const selettore = '.optional-ticks > .weapon-action-btn.persistent-strike-btn';
        const tasto = regola(css, selettore);
        expect(tasto).toContain('display: block;');
        expect(tasto).toContain('overflow-wrap: normal;');
        expect(telefono('./desktop.css')).not.toContain(selettore);
    });

    it('la parola del tipo di un danno persistente si vede accanto all\'icona', () => {
        const parola = regola(telefono('./desktop.css'), '.damage-type-icon.is-persistent > .sidebar-sr-only');
        expect(parola).toContain('position: static;');
        expect(parola).toContain('width: auto;');
        expect(parola).toContain('height: auto;');
        expect(parola).toContain('overflow: visible;');
        expect(parola).toContain('clip: auto;');
    });
});
