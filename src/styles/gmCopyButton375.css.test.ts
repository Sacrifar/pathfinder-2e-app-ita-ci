/**
 * QA ondata 3 giro 3, ricontrollo riga 7 (FL-G3-1 / G-7): a 375, nella testata del GM, «Copia codice» e «Copia link invito» sono icone da 44 px.
 * Durante l'esito («Copia non riuscita», «Codice copiato!», «Link copiato!», `data-done`) l'etichetta tornava nel flusso: il pulsante si
 * allargava a 161×44, il link andava a capo e tutto sotto scendeva di 52 px. Ora l'etichetta è una nuvoletta fuori dal flusso, sotto il pulsante:
 * il pulsante resta 44×44 e la riga non cambia. Il layout non si misura in happy-dom: si controllano le regole del CSS
 * (misure reali nel report fix-copia-375, «Da ricontrollare nel browser»).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/gm-monsters.css', 'utf8');

/** The `@media (max-width: 767.98px)` block that holds the header copy buttons (brace matching, the block has nested rules). */
const phoneBlock = (() => {
    const start = css.search(/@media \(max-width: 767\.98px\)\s*\{[^@]*\.gm-ctl-copy/);
    expect(start).toBeGreaterThanOrEqual(0);
    const open = css.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
    }
    throw new Error('blocco @media non chiuso');
})();

/** Declarations of the rules whose selector list contains `selector` exactly (one of the comma-separated selectors). */
const rulesFor = (block: string, selector: string) => [...block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(m => m[1].split(',').map(s => s.trim()).includes(selector))
    .map(m => m[2]);

describe('copia del codice e del link a 375: il pulsante non cambia misura durante l\'esito', () => {
    it('durante l\'esito (data-done) l\'etichetta è fuori dal flusso, su una riga, e non prende i tocchi', () => {
        const rules = rulesFor(phoneBlock, '.gm-header .gm-ctl-copy[data-done] .gm-ctl-label');
        expect(rules).toHaveLength(1);
        expect(rules[0]).toMatch(/position:\s*absolute/);
        expect(rules[0]).toMatch(/white-space:\s*nowrap/);
        expect(rules[0]).toMatch(/pointer-events:\s*none/);
        // Ancorata al bordo destro del pulsante: si allarga verso sinistra, mai oltre il bordo destro della pagina
        expect(rules[0]).toMatch(/right:\s*0/);
        // Attaccata al pulsante: sta nello spazio vuoto sopra il testo di «Chiudi sessione» (misure nel report)
        expect(rules[0]).toMatch(/top:\s*100%/);
    });

    it('il pulsante è il riferimento della nuvoletta e resta un\'icona da 44 px (nessuna larghezza legata all\'esito)', () => {
        const button = rulesFor(phoneBlock, '.gm-header .gm-ctl-copy');
        expect(button).toHaveLength(1);
        expect(button[0]).toMatch(/position:\s*relative/);
        expect(button[0]).toMatch(/min-width:\s*44px/);
        const height = rulesFor(phoneBlock, '.gm-header .gm-session-ctl-btn');
        expect(height.join(';')).toMatch(/min-height:\s*44px/);
        // Sul pulsante durante l'esito solo overflow e z-index (niente larghezza, padding, bordo...) e nessuna regola che rimetta l'etichetta nel flusso
        for (const sel of ['.gm-header .gm-ctl-copy[data-done]', '.gm-header .gm-ctl-copy[data-failed]']) {
            const props = rulesFor(phoneBlock, sel).flatMap(r => r.split(';').map(d => d.split(':')[0].trim()).filter(Boolean));
            expect(props.every(p => p === 'overflow' || p === 'z-index'), `${sel}: ${props.join(', ')}`).toBe(true);
        }
        expect(phoneBlock).not.toMatch(/\.gm-ctl-copy\[data-(done|failed)\][^{]*\{[^}]*position:\s*(static|relative)/);
    });

    it('la nuvoletta non resta tagliata: `button { overflow: hidden }` globale (index.css) si scavalca durante l\'esito, e l\'onda del tocco si spegne', () => {
        expect(readFileSync('src/styles/index.css', 'utf8')).toMatch(/button\s*\{[^}]*overflow:\s*hidden/);
        const button = rulesFor(phoneBlock, '.gm-header .gm-ctl-copy[data-done]');
        expect(button.join(';')).toMatch(/overflow:\s*visible/);
        expect(button.join(';')).toMatch(/z-index:\s*1/);
        expect(rulesFor(phoneBlock, '.gm-header .gm-ctl-copy[data-done]::after').join(';')).toMatch(/display:\s*none/);
    });

    it('a riposo l\'etichetta resta nascosta alla vista e leggibile dallo screen reader', () => {
        const rules = rulesFor(phoneBlock, '.gm-header .gm-ctl-copy:not([data-done]) .gm-ctl-label');
        expect(rules).toHaveLength(1);
        expect(rules[0]).toMatch(/position:\s*absolute/);
        expect(rules[0]).toMatch(/clip:\s*rect\(0 0 0 0\)/);
    });

    it('desktop invariato: fuori dal blocco del telefono nessuna regola tocca .gm-ctl-copy', () => {
        const outside = css.replace(phoneBlock, '');
        expect(outside).not.toMatch(/\.gm-ctl-copy|\.gm-ctl-label/);
    });
});
