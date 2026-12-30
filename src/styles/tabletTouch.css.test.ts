/**
 * Tablet (da 768 px in su con puntatore a dito): la scheda usa il layout desktop, che ha comandi alti 6-20 px.
 * Il layout non si misura in happy-dom (le misure sono di `scripts/qa/layout.mjs --vp 768`): qui le dichiarazioni.
 * Con il mouse (1440) e sul telefono (375) non deve cambiare nulla, quindi le regole stanno solo in quella media query.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const TABLET = '@media screen and (pointer: coarse) and (min-width: 768px)';

/** Le dichiarazioni che i blocchi «tablet» di quel file danno al selettore. */
const rule = (file: string, selector: string): string => {
    const css = readFileSync(`src/styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks: string[] = [];
    for (let at = css.indexOf(TABLET); at >= 0; at = css.indexOf(TABLET, at + 1)) {
        const open = css.indexOf('{', at);
        let end = open + 1;
        for (let depth = 1; depth && end < css.length; end++) {
            if (css[end] === '{') depth++;
            if (css[end] === '}') depth--;
        }
        blocks.push(css.slice(open + 1, end - 1));
    }
    return blocks.flatMap(b => [...b.matchAll(/([^{}]+)\{([^{}]*)\}/g)])
        .filter(m => m[1].split(',').some(s => s.trim() === selector)).map(m => m[2]).join(';');
};
const px = (body: string, property: string): number[] => {
    const value = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body)?.[1];
    return value ? value.trim().split(/\s+/).map(v => Number.parseFloat(v)) : [];
};

describe('tablet: bersagli di tocco della scheda desktop', () => {
    it.each([
        ['desktop.css', '.invest-toggle-btn'],
        ['inventor-modal.css', ':where(.inventor-modal-content) .unstable-display label'],
    ])('%s: %s è alto almeno 24 px', (file, selector) => {
        expect(px(rule(file, selector), 'min-height')[0]).toBeGreaterThanOrEqual(24);
    });

    // Il «Chiudi» del Fabbro delle Rune era un bottone nudo di 48×20: prende la forma comune dei «Chiudi» di classe.
    it('ogni finestra di classe dà al «Chiudi» la forma comune (a tutte le larghezze)', () => {
        const dir = 'src/components/desktop';
        const bare = readdirSync(dir).filter(f => f.endsWith('Modal.tsx'))
            .filter(f => /actions=\{\s*<button className="btn-primary"/.test(readFileSync(`${dir}/${f}`, 'utf8')));
        expect(bare).toEqual([]);
    });

    it('barra dei PF: area di 24 px, barra visibile di 6 px nello stesso posto, senza coprire il testo sotto', () => {
        const body = rule('desktop.css', '.survival-hp .hp-bar-container');
        const [height] = px(body, 'height');
        const [top] = px(body, 'border-top');
        const [bottom] = px(body, 'border-bottom');
        const [marginTop, , marginBottom] = px(body, 'margin');
        expect(height).toBeGreaterThanOrEqual(24);
        expect(height - top - bottom).toBe(6);
        expect(marginTop).toBe(-top);
        expect(marginBottom).toBe(-bottom);
        // sotto c'è il testo dei PF, dopo il `gap` di .survival-hp
        const css = readFileSync('src/styles/desktop.css', 'utf8');
        const gap = Number(/\.survival-hp \{[^}]*gap:\s*(\d+)px/.exec(css)![1]);
        expect(bottom).toBeLessThanOrEqual(gap);
        // bordi trasparenti e non padding: il taglio arrotondato resta sui 6 px e i riempimenti (PF e temporanei) non si toccano
        expect(body).toMatch(/background-clip\s*:\s*padding-box/);
        expect(rule('desktop.css', '.survival-hp .hp-bar-fill')).toBe('');
        // l'ingrandimento sull'hover (che col dito resta dopo il tocco) è centrato sulla barra visibile, non sull'area
        expect(px(body, 'transform-origin')[1]).toBe(top + (height - top - bottom) / 2);
    });
});
