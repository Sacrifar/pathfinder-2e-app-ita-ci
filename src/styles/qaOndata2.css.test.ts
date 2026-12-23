import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Lotto 2U: i difetti di aspetto del QA con login dell'ondata 2 (docs/report/qa-ondata2.md, DIF-1…DIF-5).
// jsdom non fa layout: qui si leggono le regole dal CSS; le misure a schermo stanno in docs/report/fix-2u-qa.md.
const css = (file: string): string => readFileSync(join(__dirname, file), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');

/** Il corpo della regola con esattamente quel selettore (anche dentro un `@media`) */
const rule = (text: string, selector: string): string => {
    const found = [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].trim() === selector);
    expect(found.map(m => m[1].trim()), `regola ${selector}`).toEqual([selector]);
    return found[0][2];
};

/** Il testo di tutti i blocchi `@media (<query>) { … }` del file */
const mediaBlocks = (text: string, query: string): string => {
    const head = `@media (${query}) {`;
    let blocks = '';
    for (let at = text.indexOf(head); at >= 0; at = text.indexOf(head, at + 1)) {
        let depth = 1;
        let end = at + head.length;
        for (; end < text.length && depth > 0; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0;
        blocks += text.slice(at + head.length, end - 1);
    }
    return blocks;
};

describe('DIF-3: righe incantesimo col nome dell\'oggetto (e i suoi attacco e CD) a 1440', () => {
    const cell = '.spell-row .spell-row-name:has(.custom-item-hint)';
    const desktop = mediaBlocks(css('desktop.css'), 'min-width: 768px');

    it('la cella va a capo invece di finire in «…»', () => {
        const body = rule(desktop, cell);
        expect(body).toMatch(/white-space:\s*normal/);
        expect(body).toMatch(/overflow:\s*visible/);
        expect(body).toMatch(/text-overflow:\s*clip/);
    });

    it('il testo si stringe alla colonna e spezza una parola solo se da sola non entra', () => {
        const body = rule(desktop, `${cell} > .spell-name-text`);
        expect(body).toMatch(/min-width:\s*0/);
        expect(body).toMatch(/overflow-wrap:\s*break-word/);
    });
});

describe('DIF-1 e DIF-2: finestra dei dadi di un incantesimo con attacco', () => {
    const first = '.weapon-actions-grid:has(> .spell-map-group) > .attack-btn';

    it('il primo tasto cresce col testo (batte l\'altezza fissa di 28 px di `.attack-btn`)', () => {
        const body = rule(css('components.css'), first);
        expect(body).toMatch(/height:\s*auto/);
        expect(body).toMatch(/min-height:\s*28px/);
    });

    it('su telefono occupa tutta la riga: accanto non resta una cella vuota', () => {
        expect(rule(mediaBlocks(css('components.css'), 'max-width: 767.98px'), `.dice-box-panel ${first}`)).toMatch(/grid-column:\s*1 \/ -1/);
    });
});

describe('DIF-4: «Aggiungi incantesimo» del Polimata esoterico su telefono', () => {
    const mobile = mediaBlocks(css('esoteric-polymath.css'), 'max-width: 767.98px');

    it('i tratti vanno su una riga propria e il nome prende il resto della prima', () => {
        expect(rule(mobile, '.spell-browser-panel .browser-spell-item')).toMatch(/flex-wrap:\s*wrap/);
        const traits = rule(mobile, '.spell-browser-panel .browser-spell-item .spell-traits-mini');
        expect(traits).toMatch(/flex:\s*1 0 100%/);
        expect(traits).toMatch(/flex-wrap:\s*wrap/);
        expect(traits).toMatch(/order:\s*1/);
        expect(rule(mobile, '.spell-browser-panel .browser-spell-item .spell-rank')).toMatch(/flex:\s*0 0 auto/);
    });
});

describe('DIF-5: righe di Sfoglia su telefono', () => {
    const mobile = mediaBlocks(css('browse-page.css'), 'max-width: 767.98px');

    it('le etichette stanno sotto il nome, che prende tutta la larghezza', () => {
        const body = rule(mobile, '.browse-page .content-browser-row > .flex');
        expect(body).toMatch(/flex-direction:\s*column/);
        expect(body).toMatch(/align-items:\s*stretch/);
        expect(rule(mobile, '.browse-page .content-browser-row .content-browser-row-name')).toMatch(/flex:\s*0 0 auto/);
        expect(rule(mobile, '.browse-page .content-browser-row .content-browser-row-tags')).toMatch(/overflow:\s*hidden/);
    });

    it('il nome su due righe va a capo tra le parole', () => {
        const title = rule(mobile, '.browse-page .content-browser-row .card-title');
        expect(title).toMatch(/overflow-wrap:\s*break-word/);
        expect(title).toMatch(/line-clamp:\s*2/);
    });
});
