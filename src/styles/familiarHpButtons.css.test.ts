/**
 * QA lingua e layout (compagno-famiglio a 375 px): i pulsanti dei PF sulla carta del famiglio misuravano 36×42, sotto i 44 px dei
 * bersagli al tocco. Il layout non si misura in happy-dom: si controllano le regole del CSS.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./familiar-abilities.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('pulsanti dei PF del famiglio', () => {
    it('telefono (≤ 767 px): almeno 44×44', () => {
        const rule = /@media \(max-width: 767\.98px\)\s*\{\s*\.familiar-hp button\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(rule).toMatch(/min-width:\s*44px/);
        expect(rule).toMatch(/min-height:\s*44px/);
    });

    it('la regola di base (desktop) resta 36×28', () => {
        const rule = /(?:^|\n)\.familiar-hp button\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(rule).toMatch(/min-width:\s*36px/);
        expect(rule).toMatch(/min-height:\s*28px/);
    });
});
