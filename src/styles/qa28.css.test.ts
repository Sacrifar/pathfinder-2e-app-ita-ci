import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (name: string) => readFileSync(`src/styles/${name}.css`, 'utf8');

describe('QA 28 — controlli della scheda', () => {
    it('sul telefono si può raggiungere anche l’ultima linguetta del browser dei talenti', () => {
        expect(css('mobile-character-sheet')).toMatch(/\.feat-browser-modal > \.feat-kind-tabs\s*\{[^}]*overflow-x: auto/);
    });

    it('usa un contorno interno chiaro anche sui pulsanti delle testate rosse', () => {
        expect(css('index')).toMatch(/:focus-visible\s*\{[^}]*outline: 2px solid var\(--color-secondary-100\);[^}]*outline-offset: -2px/);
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
