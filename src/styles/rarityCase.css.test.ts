/**
 * FL-15: «Sfoglia talenti» scriveva «Non Comune». Il dizionario ha già «Non comune» (maiuscola solo all'inizio): il CSS non deve
 * rimettere la maiuscola a ogni parola (`text-transform: capitalize`), al massimo solo alla prima lettera.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/desktop.css', 'utf8');

/** Corpo della regola il cui elenco di selettori contiene ESATTAMENTE `selector` (fuori dai @media: nessuna annidata nel file) */
const blocks = (selector: string): string[] => {
    const found: string[] = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    for (let m = re.exec(css); m; m = re.exec(css)) {
        const selectors = m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(s => s.trim());
        if (selectors.includes(selector)) found.push(m[2]);
    }
    return found;
};

describe('FL-15: la rarità dei talenti non prende la maiuscola a ogni parola', () => {
    it.each(['.browser-item .item-rarity', '.detail-rarity', '.feat-item-rarity'])('%s non usa capitalize', selector => {
        const rules = blocks(selector);
        expect(rules.length).toBeGreaterThan(0);
        for (const body of rules) expect(body).not.toMatch(/text-transform:\s*capitalize/);
    });
});
