// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (name: string) => readFileSync(`src/styles/${name}.css`, 'utf8');

describe('QA 28 — controlli della scheda', () => {
    it('sul telefono si può raggiungere anche l’ultima linguetta del browser dei talenti', () => {
        expect(css('mobile-character-sheet')).toMatch(/\.feat-browser-modal > \.feat-kind-tabs\s*\{[^}]*overflow-x: auto/);
    });

    it('B1250: il contorno comune resta fuori dal riempimento della barra PF', () => {
        expect(css('index')).toMatch(/:focus-visible\s*\{[^}]*outline: 2px solid var\(--color-secondary-100\);[^}]*outline-offset: 2px/);
        expect(css('desktop')).not.toMatch(/\.hp-bar-container:focus-visible\s*\{[^}]*outline-offset: -/);
    });

    it('B1251: il colore segue la superficie intorno al pulsante', () => {
        expect(css('commander-modal')).toMatch(/\.banner-benefits button:focus-visible[^{]*\{[^}]*outline-color: var\(--color-secondary-700\)/);
        const phone = readFileSync('src/components/mobile-nuova/phone-sheet.css', 'utf8');
        for (const sheet of [phone, ...['desktop', 'gm-session', 'gm-cheat-sheet', 'sheet-initiative'].map(css)]) {
            expect(sheet).not.toMatch(/:focus-visible\s*\{[^}]*outline-color:\s*(?:var\(--desktop-bg\)|currentColor)/);
        }
    });

    it('B1252: la selezione della formula resta visibile anche con il contorno da tastiera', () => {
        expect(css('crafting-formula-modal')).toMatch(/\.crafting-formula-option:is\(\[aria-pressed="true"\], :hover:not\(:focus-visible\)\)\s*\{[^}]*box-shadow: inset /);
    });

    it('B1253: il contorno entra nei riquadri scorrevoli anche senza classe o tabindex, ma resta fuori dai comandi', () => {
        const panels = document.createElement('div');
        panels.innerHTML = `
            <div class="selection-list"></div><div class="browser-detail"></div><ul></ul>
            <section tabindex="0"></section><div role="log" tabindex="0"></div>
            <div role="region" tabindex="0"></div><div role="tabpanel" tabindex="0"></div>`;
        const controls = document.createElement('div');
        controls.innerHTML = `
            <button></button><input type="checkbox"><a href="/">Link</a><summary></summary>
            <select></select><textarea></textarea><div contenteditable="true"></div>
            <div class="hp-bar-container" role="button" tabindex="0"></div>
            <div role="slider" tabindex="0"></div><div role="group" aria-disabled="true" tabindex="0"></div>`;
        // Simulate :focus-visible on each target. Only Chromium can check the actual Tab stops and clipping.
        const sheet = css('index').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
        const inset = [...sheet.matchAll(/([^{}]+):focus-visible\s*\{[^}]*outline-offset:\s*-2px/g)]
            .map(match => match[1].trim());
        expect(inset.some(selector => panels.querySelectorAll(selector).length === panels.childElementCount)).toBe(true);
        for (const selector of inset) expect(controls.querySelector(selector)).toBeNull();
    });

    it('B1253: il dettaglio fisso sul telefono lascia visibili i bordi del contenitore a fuoco', () => {
        expect(css('mobile-character-sheet')).toMatch(/\.browser-content:focus-visible > \.browser-detail\s*\{[^}]*clip-path: inset\(0 2px 2px\)/);
    });

    it('B1246: il fuoco non dipende dal bordo del campo, nemmeno se in linea', () => {
        expect(css('index')).toMatch(/input:focus,\s*textarea:focus,\s*select:focus[^{]*\{[^}]*outline: 2px solid var\(--desktop-accent-gold\);[^}]*outline-offset: -2px/);
        expect(css('index')).toMatch(/input:is\(\[type="checkbox"\], \[type="radio"\]\):focus\s*\{[^}]*outline-offset: 2px/);
    });

    it('B1246: nessuna regola locale spegne il contorno o aggiunge un secondo anello', () => {
        for (const file of ['index', 'desktop', 'components', 'mobile-character-sheet', 'mobile-item-browsers',
            'esoteric-polymath', 'guardian-modal', 'gm-quick-lookup', 'commander-modal']) {
            const sheet = css(file).replace(/\/\*[\s\S]*?\*\//g, '');
            for (const [, selector, body] of sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
                if (!/input|select|textarea|editor/.test(selector)) continue;
                expect(body, file + selector).not.toMatch(/outline:\s*(none|0\b)/);
                if (/:focus\b/.test(selector)) expect(body, file + selector).not.toMatch(/box-shadow:|border-color:|outline:.*accent-red/);
            }
        }
    });

    it('sui campi bianchi dello stendardo il contorno è scuro', () => {
        expect(css('commander-modal')).toMatch(/\.commander-modal-content \.banner-management :is\(input, select\):focus\s*\{[^}]*outline-color: var\(--color-secondary-700\)/);
    });

    it('le linguette GM e Promemoria tengono il contorno dentro la colonna', () => {
        const rules = css('gm-monsters').split('}').filter(rule => rule.includes('outline-offset: -2px'));
        for (const selector of ['.gm-mode-tab', '.gm-tab-btn', '.gm-cheat-open']) {
            expect(rules.some(rule => rule.includes(selector) && rule.includes(':focus-visible')), selector).toBe(true);
        }
    });

    it('il limite dei Sensi condizionali cresce con la larghezza della finestra', () => {
        const rule = css('desktop').match(/\.physical-stat-senses:has\(small\)\s*\{[^}]+/)?.[0];
        expect(rule).toMatch(/max-width:[^;]+vw/);
    });

    it('il browser dei riti ha un fondo e dispone i gradi in riga', () => {
        expect(css('components')).toMatch(/\.ritual-browser-modal\s*\{[^}]*background:/);
        expect(css('components')).toMatch(/\.ritual-browser-modal \.level-filters\s*\{[^}]*display: flex/);
    });

    it('il pulsante di cancellazione non si comprime nella colonna dei dadi', () => {
        expect(css('components')).toMatch(/\.clear-all-btn\s*\{[^}]*flex-shrink: 0/);
    });

    it('sul telefono tiri rapidi, gittata e soglia del tiro hanno 44 px', () => {
        const mobile = css('components').split('@media (max-width: 767.98px)').slice(1).join('');
        for (const selector of ['.manual-dice-btn', '.save-outcome-dc input', '.optional-ticks select']) {
            expect(mobile.split(selector).slice(1).some(part => part.split('}')[0].includes('min-height: 44px')), selector).toBe(true);
        }
    });
});
