/**
 * Linguetta incantesimi della seconda classe a 375 px: il pannello annidato (height: 100%) schiacciava a 2 px la fila delle
 * sotto-linguette, che sul telefono scorre in orizzontale (overflow-x: auto, quindi min-height 0 in un contenitore flex).
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/desktop.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Corpo della regola con esattamente quel selettore */
const rule = (selector: string): string => {
    const found = css.split('}').find(block => block.split('{')[0].trim() === selector);
    return found?.split('{')[1] ?? '';
};

describe('sotto-linguette degli incantesimi e pannello annidato della seconda classe', () => {
    it('le sotto-linguette non si restringono', () => {
        expect(rule('.spell-subtabs')).toMatch(/flex-shrink:\s*0\s*;/);
    });

    it('il pannello annidato prende solo lo spazio rimasto, non il 100%', () => {
        const nested = rule(':where(.spells-panel) > .spells-panel.pathbuilder-style');
        expect(nested).toMatch(/flex:\s*1\s*;/);
        expect(nested).toMatch(/min-height:\s*0\s*;/);
        expect(nested).toMatch(/height:\s*auto\s*;/);
        // stessa specificità della regola base: vince solo se sta dopo
        expect(css.indexOf(':where(.spells-panel) > .spells-panel.pathbuilder-style'))
            .toBeGreaterThan(css.indexOf('\n.spells-panel.pathbuilder-style {'));
    });
});
