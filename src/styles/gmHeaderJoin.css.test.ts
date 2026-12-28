/**
 * B23: il link «Entra nella sessione» (`a.gm-header-join`) ha un bersaglio di almeno 24 px su desktop e 44 px sul telefono.
 * Il layout non si misura in happy-dom: si controllano le regole del CSS (misure reali nel report, «Da ricontrollare nel browser»).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/gm-monsters.css', 'utf8');

describe('B23: bersaglio del link «Entra nella sessione»', () => {
    it('desktop: inline-flex con altezza minima di 24 px', () => {
        const rule = /\.gm-header-join\s*\{([^}]*)\}/.exec(css)![1];
        expect(rule).toMatch(/display:\s*inline-flex/);
        expect(rule).toMatch(/min-height:\s*24px/);
    });
    it('telefono (≤ 767 px): altezza minima di 44 px', () => {
        const media = /@media \(max-width: 767\.98px\)\s*\{\s*\.gm-header-join\s*\{([^}]*)\}/.exec(css);
        expect(media?.[1]).toMatch(/min-height:\s*44px/);
    });
});
