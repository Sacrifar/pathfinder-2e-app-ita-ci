import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// SF2 B06: la colonna Danni delle righe incantesimo non deve finire in «…» (la formula intera va a capo).
// jsdom non fa layout: si legge la regola dal CSS; la misura a 1440/375 sta nel report («Misure CSS»).
const css = readFileSync(join(__dirname, 'desktop.css'), 'utf8');
const rule = (selector: string): string => {
    const start = css.indexOf(`\n${selector} {`);
    expect(start, `regola ${selector}`).toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('}', start));
};

describe('colonna Danni delle righe incantesimo', () => {
    it('la riga manda a capo e non tronca con i puntini', () => {
        const damage = rule('.spell-row .spell-row-damage');
        expect(damage).toMatch(/white-space:\s*normal/);
        expect(damage).toMatch(/text-overflow:\s*clip/);
        expect(damage).toMatch(/overflow:\s*visible/);
        expect(damage).toMatch(/overflow-wrap:\s*anywhere/);
    });

    it('il nome resta su una riga (la regola non tocca le altre colonne)', () => {
        expect(rule('.spell-row-name')).toMatch(/white-space:\s*nowrap/);
    });
});
