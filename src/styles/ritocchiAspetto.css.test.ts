// @vitest-environment happy-dom
/**
 * Tre ritocchi di aspetto (lotto css-1). Il layout non si misura in happy-dom (le misure sono nel report del lotto):
 * qui si controlla che le regole di quei file prendano davvero gli elementi come li scrivono i componenti.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Le dichiarazioni che il file dà all'elemento fuori dalle media query (valgono a ogni larghezza). */
const declarations = (file: string, element: Element): string => {
    let css = readFileSync(`src/styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (let at = css.indexOf('@'); at >= 0; at = css.indexOf('@', at)) {
        const open = css.indexOf('{', at);
        const semicolon = css.indexOf(';', at);
        if (open < 0 || (semicolon >= 0 && semicolon < open)) { css = css.slice(0, at) + css.slice(semicolon + 1); continue; }
        let end = open + 1;
        for (let depth = 1; depth && end < css.length; end++) {
            if (css[end] === '{') depth++;
            if (css[end] === '}') depth--;
        }
        css = css.slice(0, at) + css.slice(end);
    }
    const matches = (selector: string) => {
        if (selector.includes('::')) return false;
        try { return element.matches(selector); } catch { return false; }
    };
    return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(m => m[1].split(',').some(s => matches(s.trim()))).map(m => m[2]).join(';');
};

const dom = (html: string, selector: string): Element => {
    document.body.innerHTML = html;
    return document.querySelector(selector)!;
};

describe('Colpo Debilitante: le voci a due righe restano staccate', () => {
    // RogueModal.tsx
    const html = '<div class="rogue-modal-content"><div class="debilitations"><label><input type="checkbox"> voce</label></div></div>';

    it('la label ha imbottitura sopra e sotto e resta un bersaglio di almeno 44 px', () => {
        const body = declarations('rogue-modal.css', dom(html, 'label'));
        expect(body).toMatch(/(^|;)\s*padding-block:\s*0?\.375rem/);
        expect(body).toMatch(/(^|;)\s*min-height:\s*44px/);
    });
});

describe('Bigino del GM: il triangolino sta sulla riga del titolo', () => {
    // GMCheatSheet.tsx: il triangolino è il ::before del summary, il titolo un figlio flex che va a capo dentro di sé
    const html = '<details class="gm-cheat-card"><summary class="gm-cheat-card-summary"><span class="gm-cheat-card-name">Cambiare Formazione (Change Formation)</span></summary></details>';

    // triangolino largo 0.8em (fisso, qualunque sia il carattere) + 10 px di stacco: il titolo prende tutto il resto
    it('il titolo lascia sulla riga il posto del triangolino, e solo quello', () => {
        const css = readFileSync('src/styles/gm-cheat-sheet.css', 'utf8');
        const triangle = /\n\.gm-cheat-card-summary::before \{([^}]*)\}/.exec(css)![1];
        expect(triangle).toMatch(/(^|;)\s*width:\s*0\.8em/);
        expect(triangle).toMatch(/(^|;)\s*flex:\s*none/);
        expect(declarations('gm-cheat-sheet.css', dom(html, '.gm-cheat-card-summary'))).toMatch(/(^|;)\s*gap:\s*4px 10px/);
        expect(declarations('gm-cheat-sheet.css', dom(html, '.gm-cheat-card-name'))).toMatch(/(^|;)\s*max-width:\s*calc\(100% - 0\.8em - 10px\)/);
    });
});

describe('Carte sotto un’azione: i tasti di tiro sono alti 44 px', () => {
    // CryHavocCard.tsx e DragonetBreathCard.tsx: stessa riga di tasti
    const card = '<section class="dragonet-breath-card"><div class="dragonet-breath-buttons"><button class="btn-primary">Tira il danno</button><button class="btn-secondary">Successo</button></div></section>';

    it.each(['.btn-primary', '.btn-secondary'])('%s ha altezza e imbottitura proprie', selector => {
        const body = declarations('desktop.css', dom(card, selector));
        expect(body).toMatch(/(^|;)\s*min-height:\s*44px/);
        expect(body).toMatch(/(^|;)\s*padding:\s*8px 16px/);
    });
});
