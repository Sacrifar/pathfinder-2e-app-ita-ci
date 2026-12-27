import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (name: string) => readFileSync(`src/styles/${name}.css`, 'utf8');

describe('QA 28 — controlli della scheda', () => {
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
