import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Lotto 2R (ondata 2): le 9 voci alte di `qa:lingua-layout` (cause L03 e L04 del piano dei fix).
// jsdom non fa layout: qui si leggono le regole dal CSS e le classi dal TSX; la prova a schermo è `qa:lingua-layout --solo`
// (misure nel report docs/report/fix-2r-layout.md).
const source = (...path: string[]): string => readFileSync(join(__dirname, ...path), 'utf8').replace(/\r\n/g, '\n');
const css = (file: string): string => source(file).replace(/\/\*[\s\S]*?\*\//g, '');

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

/** Il tag `<button …>` che precede il testo indicato nel TSX */
const buttonBefore = (tsx: string, marker: string): string => {
    const at = tsx.indexOf(marker);
    expect(at, marker).toBeGreaterThan(-1);
    return tsx.slice(tsx.lastIndexOf('<button', at), at);
};

describe('L04: colonna Area delle righe incantesimo (focalizzazione e innati a 1440)', () => {
    it('la cella manda a capo tra le parole invece di tagliare l\'area («emanazione di 18 m»)', () => {
        const area = rule(css('desktop.css'), '.spell-row .spell-row-area');
        expect(area).toMatch(/white-space:\s*normal/);
        expect(area).toMatch(/overflow:\s*visible/);
        expect(area).toMatch(/text-overflow:\s*clip/);
        expect(area).not.toMatch(/display:/);
    });

    it('nel pannello stretto una parola che da sola non entra si spezza invece di sporgere sul pulsante Lancia', () => {
        const area = rule(css('desktop.css'), '.spell-row .spell-row-area');
        // `break-word` spezza solo quando la parola intera non entra nella colonna; `anywhere` e `word-break` spezzerebbero anche prima
        expect(area).toMatch(/overflow-wrap:\s*break-word/);
        expect(area).not.toMatch(/anywhere|word-break/);
    });
});

describe('L04: linguette del Pacchetto personalizzato a 375', () => {
    const mobile = mediaBlocks(css('custom-pack-modal.css'), 'max-width: 767.98px');
    const strip = 'html body:has(.mobile-sheet-host) .modal-overlay .custom-pack-modal .cpm-tabs';

    it('vanno a capo, tutte visibili (battono la regola generale *-tabs su una riga)', () => {
        const body = rule(mobile, strip);
        expect(body).toMatch(/flex-wrap:\s*wrap/);
        expect(body).toMatch(/overflow:\s*visible/);
        // la striscia ha `hidden` mentre si modifica una voce: un `display` qui batterebbe `.cpm-tabs[hidden]`
        expect(body).not.toMatch(/display:/);
    });

    it('ogni linguetta tiene l\'etichetta intera e non si stringe a 44 px', () => {
        const body = rule(mobile, `${strip} > button`);
        expect(body).toMatch(/flex:\s*1 0 auto/);
        expect(body).toMatch(/white-space:\s*nowrap/);
    });
});

describe('L03: nuovo incontro del GM a 375', () => {
    it('il campo con la tendina delle creature non allarga la pagina', () => {
        const field = rule(css('gm-encounters.css'), '.gm-enclib-form > .gm-encounter-field');
        expect(field).toMatch(/min-width:\s*0/);
        expect(field).toMatch(/max-width:\s*100%/);
        expect(field).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/);
    });

    // revisione #450: la regola del campo prende il flex da `--gm-enclib-field-flex` e batte `.gm-enclib-grow` (più specifica):
    // «Nota» della creatura e «Nome» del pericolo devono crescere fino al pulsante anche sopra i 640 px, e occupare la riga sotto
    it('il campo che cresce («Nota», «Nome» del pericolo) riempie la riga a ogni larghezza', () => {
        const text = css('gm-encounters.css');
        expect(rule(text, '.gm-enclib-form > .gm-encounter-field')).toMatch(/flex:\s*var\(--gm-enclib-field-flex,\s*0 1 auto\)/);
        const grow = rule(text, '.gm-enclib-grow');
        expect(grow).toMatch(/--gm-enclib-field-flex:\s*1 1 12rem/);
        expect(grow).toMatch(/(?:^|;)\s*flex:\s*1 1 12rem/);
        const narrow = rule(mediaBlocks(text, 'max-width: 640px'), '.gm-enclib-form, .gm-enclib-form > .gm-enclib-grow');
        expect(narrow).toMatch(/--gm-enclib-field-flex:\s*1 1 100%/);
    });
});

describe('L03: pulsanti lunghi del GM a 375', () => {
    it('editor dei mostri: «Aggiungi danno secondario o effetto» va a capo', () => {
        const tag = buttonBefore(source('..', 'components', 'desktop', 'GMMonsterEditor.tsx'), "<Icon name=\"plus\" /> {t('gm.addSecondaryDamage')}");
        expect(tag).toContain('gm-add-secondary-btn');
        // uno stile in linea batterebbe la regola del CSS
        expect(tag).not.toContain('whiteSpace');
        expect(rule(mediaBlocks(css('gm-monsters.css'), 'max-width: 640px'), '.gm-workspace .gm-add-secondary-btn')).toMatch(/white-space:\s*normal/);
    });

    it('sessione da creare: «Sei un giocatore? Partecipa…» va a capo', () => {
        const tag = buttonBefore(source('..', 'pages', 'GMSessionPage.tsx'), "<Icon name=\"player\" /> {t('gm.imPlayer')}");
        expect(tag).toContain('gm-player-link');
        expect(tag).not.toContain('whiteSpace');
        const body = rule(mediaBlocks(css('gm-session.css'), 'max-width: 640px'), '.gm-session .gm-player-link');
        expect(body).toMatch(/white-space:\s*normal/);
        expect(body).toMatch(/max-width:\s*100%/);
    });
});
