/**
 * Lotto H9b, nota 2: su mobile (375 px) l'avviso di aggiornamento / dei contenuti mancanti (fisso in basso a destra, `pwa-update-notice.css`) copriva l'ultimo pulsante della home. I due avvisi
 * hanno la stessa classe e la stessa posizione fissa: dopo un deploy possono comparire insieme e si sovrapporrebbero. Ora stanno in UN contenitore fisso (`.pwa-notice-stack`) che li
 * impila, e la home lascia sotto di sé lo spazio per scorrere oltre (token proprio, `--pwa-notice-clearance`: `--action-notice-clearance` sta in action-notice.css, che la home non carica).
 * Le altezze vere (375 px) non sono provabili in un test: sono nel report, «Misure CSS» e «Da ricontrollare nel browser».
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./pwa-update-notice.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');

describe('Avvisi in basso: un contenitore, nessuna sovrapposizione, la home scorre oltre', () => {
    it('il contenitore è fisso in basso, impila i figli e i figli non sono più fissi (niente sovrapposizione dei due avvisi)', () => {
        expect(css).toMatch(/\.pwa-notice-stack\s*\{[^}]*position:\s*fixed/);
        expect(css).toMatch(/\.pwa-notice-stack\s*\{[^}]*flex-direction:\s*column/);
        expect(css).toMatch(/\.pwa-notice-stack\s*>\s*\.pwa-update-notice\s*\{[^}]*position:\s*static/);
    });
    it('App.tsx mette i due avvisi nel contenitore', () => {
        expect(app).toMatch(/<div className="pwa-notice-stack">\s*<PwaUpdateNotice \/>\s*<ChunkRecoveryNotice \/>\s*<\/div>/);
    });
    it('lotto H9c: App.tsx monta NoticeClearance (misura lo stack) sotto il NoticeBoundary; il pulsante lingua della home entra nel flusso mentre un avviso c\'è', () => {
        expect(app).toMatch(/<\/div>\s*<NoticeClearance \/>\s*<\/NoticeBoundary>/);
        expect(css).toMatch(/body:has\(\.pwa-notice-stack > \.pwa-update-notice\)\s+\.language-toggle-container\s*\{[^}]*position:\s*static/);
    });
    it('lotto H9c: spazio sotto la home (uno e due avvisi) e pulsante lingua nel flusso valgono solo sotto i 1024 px: a 1440 px l\'avviso (x 1008-1424) non tocca il pulsante lingua e il contenuto centrato non salta', () => {
        const start = css.indexOf('@media (max-width: 1023.98px)');
        expect(start, 'media query max-width 1023.98px').toBeGreaterThan(-1);
        let depth = 0;
        let end = start;
        for (let i = css.indexOf('{', start); i < css.length; i++) {
            if (css[i] === '{') depth++;
            if (css[i] === '}' && --depth === 0) { end = i; break; }
        }
        const inside = css.slice(start, end);
        const outside = css.slice(0, start) + css.slice(end);
        const rules = [
            /body:has\(\.pwa-notice-stack > \.pwa-update-notice\)\s+\.home-page-minimal\s*\{/,
            /body:has\(\.pwa-notice-stack > \.pwa-update-notice \+ \.pwa-update-notice\)\s+\.home-page-minimal\s*\{/,
            /body:has\(\.pwa-notice-stack > \.pwa-update-notice\)\s+\.language-toggle-container\s*\{/,
        ];
        for (const rule of rules) {
            expect(inside, `dentro la media query: ${rule}`).toMatch(rule);
            expect(outside, `non fuori dalla media query: ${rule}`).not.toMatch(rule);
        }
    });
    it('la home lascia lo spazio sotto l\'ultimo pulsante finché un avviso c\'è (uno: spazio per uno; due: per due)', () => {
        expect(css).toMatch(/--pwa-notice-clearance:/);
        expect(css).toMatch(/body:has\(\.pwa-notice-stack > \.pwa-update-notice\)\s+\.home-page-minimal\s*\{[^}]*padding-bottom:[^;]*var\(--pwa-notice-clearance/);
        expect(css).toMatch(/body:has\(\.pwa-notice-stack > \.pwa-update-notice \+ \.pwa-update-notice\)\s+\.home-page-minimal/);
    });
});
