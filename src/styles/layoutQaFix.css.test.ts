/**
 * Difetti di forma del QA di ricontrollo 49c708b65 (m, FL-A6, FL-A8, FL-A13, l). jsdom non impagina: le regole si leggono dai fogli di stile.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const foglio = (nome: string) => readFileSync(new URL(nome, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Il testo dei blocchi `@media (max-width: 767.98px)` di un foglio */
function telefono(nome: string): string {
    const css = foglio(nome);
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

describe('Cultore dell\'Esoterismo, «Aggiungi» sul telefono', () => {
    const MODALE = 'html body:has(.mobile-sheet-host) .modal-overlay .spell-browser-panel';

    it('la zona dei filtri è alta quanto il contenuto: niente striscia di 55 px con «Filtri» e la spunta nascosti', () => {
        const filtri = regola(telefono('./esoteric-polymath.css'), `${MODALE} > .browser-filters`);
        expect(filtri).toContain('flex: 0 0 auto;');
        expect(filtri).toContain('max-height: none;');
    });

    it('se lo schermo è basso scorre tutta la finestra, e l\'elenco tiene un\'altezza utile', () => {
        const css = telefono('./esoteric-polymath.css');
        expect(regola(css, MODALE)).toContain('overflow-y: auto;');
        expect(regola(css, `${MODALE} > .browser-spell-list`)).toContain('min-height: 200px;');
    });
});

describe('runa di proprietà scelta', () => {
    it.each(['./components.css', './desktop.css'])('%s: il passaggio del mouse non copre la tinta e il bordo della scelta', (nome) => {
        const selettori = [...foglio(nome).matchAll(/[^{}\n]*\.property-rune-card:hover[^{]*(?=\{)/g)].map(m => m[0].trim());
        expect(selettori.length).toBeGreaterThan(0);
        for (const s of selettori) expect(s).toContain(':not(.disabled, .selected)');
    });
});

describe('tasti spenti sotto il mouse', () => {
    it('nessuno si muove: la regola generale batte `button:hover` e i `:hover` di una sola classe (`.btn-primary`, `.attack-btn`…)', () => {
        const css = foglio('./index.css');
        const generale = 'button:is(:disabled, [aria-disabled="true"]):hover';
        expect(regola(css, generale)).toContain('transform: none;');
        // Specificità (0,2,1): le serve stare dopo `button:hover`
        expect(css.indexOf(generale)).toBeGreaterThan(css.indexOf('button:hover {'));
    });

    it.each(['.modal-actions-gear .restore-btn', '.modal-actions-gear .swap-btn', '.weapon-options-modal .give-btn'])(
        '%s ha un `:hover` più forte della regola generale: esclude da sé gli spenti', (tasto) => {
            const selettori = [...foglio('./desktop.css').matchAll(/[^{}\n]+(?=\{)/g)].map(m => m[0].trim())
                .filter(s => s.startsWith(`${tasto}:hover`));
            expect(selettori.length).toBeGreaterThan(0);
            for (const s of selettori) expect(s).toContain(':where(:not(:disabled, [aria-disabled="true"]))');
        });
});

describe('carta dell\'arma stretta (tablet e telefono)', () => {
    const stretta = () => {
        const css = foglio('./desktop.css');
        const m = /@media \(max-width: 1023\.98px\)\s*\{\s*\.weapon-attack-section \{/.exec(css);
        if (!m) return '';
        let aperte = 1;
        let i = css.indexOf('{', m.index) + 1;
        const inizio = i;
        for (; i < css.length && aperte; i++) aperte += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
        return css.slice(inizio, i - 1);
    };

    it('la riga dell\'attacco va a capo e il tasto dei dadi resta dentro, a destra', () => {
        expect(regola(stretta(), '.weapon-attack-section')).toContain('flex-wrap: wrap;');
        expect(regola(stretta(), '.weapon-attack-section > .weapon-controls')).toContain('margin-left: auto;');
    });

    it('gittata, portata e note stanno sotto, a tutta larghezza: non spingono fuori il tasto', () => {
        const sotto = regola(stretta(), '.weapon-attack-section > .weapon-reach-row > span');
        expect(sotto).toContain('order: 1;');
        expect(sotto).toContain('flex: 0 0 100%;');
        expect(stretta()).toContain('.weapon-attack-section > :not(.attack-info-row, .weapon-controls),');
    });
});

describe('finestra del Magus nel tema scuro', () => {
    it('nessun riquadro o carta con il fondo chiaro (restano solo i pulsanti sul riquadro magenta)', () => {
        const css = foglio('./magus-modal.css');
        const chiare: string[] = [];
        for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
            const [, selettore, corpo] = m;
            if (/\.spellstrike-section \.btn-/.test(selettore)) continue;
            const fondo = corpo.match(/(?:^|;)\s*background(?:-color)?:\s*([^;]+)/)?.[1] ?? '';
            if (/\bwhite\b|#fff\b|#ffffff|#f5f5f5|#F3E5F5/i.test(fondo)) chiare.push(selettore.trim());
        }
        expect(chiare).toEqual([]);
    });

    it('il testo delle carte non è più il grigio scuro dei vecchi fondi chiari', () => {
        expect(foglio('./magus-modal.css')).not.toMatch(/(?:^|[;{])\s*color:\s*#(333|2b2b2b|444|555|666)\b/im);
    });
});

it('QA28 G: sulla home del telefono la conferma libera il pulsante del pacchetto e la lingua', () => {
    const mobile = telefono('./components.css');
    expect(regola(mobile, 'body:has(.session-join-notice) .home-page-minimal')).toContain('var(--gift-notice-height');
});

describe('QA 28 F, spazi per testo e comandi', () => {
    it('lascia il titolo del formulario intero e conserva i margini del pannello', () => {
        const mobile = telefono('./mobile-character-sheet.css');
        expect(regola(mobile, '.mobile-crafting-section .crafting-panel')).toContain('padding: 0 12px 12px');
        expect(regola(mobile, '.mobile-crafting-section h3:has(+ .crafting-add-btn)')).toContain('flex-shrink: 0');
    });

    it('riserva nel riquadro scorrevole anche i 4 px del contorno esterno', () => {
        const focus = regola(foglio('./index.css'), ':focus-visible');
        expect(focus).toContain('outline-offset: 2px');
        expect(focus).toMatch(/scroll-margin: [45]px/);
    });

    it('il risultato non ridimensiona la tela 3D e la cronologia conserva la sua altezza', () => {
        const css = foglio('./components.css');
        const area = regola(css, '.dice-display-area');
        expect.soft(area).toContain('flex: none');
        expect.soft(area).toMatch(/height: clamp\(350px, [^;]*vh[^;]*, 450px\)/);
        expect.soft(regola(css, '.dice-box-panel:has(.dice-history)')).toContain('grid-auto-rows: max-content');
        expect.soft(css).toMatch(/\.dice-box-panel\s*\{[^}]*scrollbar-gutter: stable/);
        expect.soft(regola(telefono('./components.css'), '.dice-box-panel .dice-display-area')).toContain('height: min(280px, 40dvh)');
        expect(regola(css, '.dice-history')).toContain('flex: none');
    });

    it('stacca entrambi i pulsanti di consegna nel Tesoro', () => {
        expect(regola(foglio('./gm-item-library.css'), '.gm-treasure > fieldset > .btn-primary')).toContain('margin-top: var(--space-2)');
    });

    it('tiene la chiusura del dono sulla riga e sopra il Menu', () => {
        const css = foglio('./components.css');
        expect.soft(regola(css, '.gift-notice')).toContain('display: flex');
        expect(regola(css, 'body:has(.main-menu-sidebar) .gift-notice')).toContain('z-index: 10001');
    });

    it('allarga anche le descrizioni delle capacità dei compagni', () => {
        expect(regola(foglio('./custom-pet-editor.css'), '.cpe-block > .cpm-field')).toContain('align-self: stretch');
    });

    it('lascia spazio fra Attacco e il valore anche a larghezza naturale', () => {
        expect(regola(foglio('./desktop.css'), '.attack-info-row')).toContain('gap: var(--space-2)');
    });
});

describe('distintivo del rango intensificato sul telefono', () => {
    it('il numero si legge: carattere grande quanto il testo, non 10 px in una pastiglia alta 48', () => {
        const distintivo = regola(telefono('./mobile-character-sheet.css'), '.mobile-sheet-content .heightened-badge');
        expect(distintivo).toContain('font-size: var(--font-size-base);');
    });
});
