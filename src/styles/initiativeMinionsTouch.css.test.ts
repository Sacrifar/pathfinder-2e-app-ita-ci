/**
 * «Nascondi (è già tra i mostri)» si tocca al telefono: 44 px. La regola ha due classi per vincere su `.sheet-initiative button` (28 px)
 * e valere anche su /gm/monsters, dove non c'è la regola generale della scheda mobile.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/initiative-minions.css', 'utf8');

describe('tasto delle righe nascoste', () => {
    it('al telefono e al tocco misura almeno 44×44', () => {
        const touch = /@media \(max-width: 767\.98px\), \(pointer: coarse\)\s*\{\s*\.initiative-minions \.initiative-minion-toggle\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(touch).toMatch(/min-height:\s*44px/);
        expect(touch).toMatch(/min-width:\s*44px/);
    });
});
