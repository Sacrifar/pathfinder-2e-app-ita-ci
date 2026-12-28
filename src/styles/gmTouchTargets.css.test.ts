/**
 * L01: bersagli di tocco del GM a 44 px sul telefono. Il layout non si misura in happy-dom (le misure sono di
 * `qa:lingua-layout`): qui l'accordo fra CSS e TSX della lista virtualizzata dell'archivio, che si romperebbe in silenzio,
 * e le regole dei comandi che le schermate della QA non mostrano (compaiono solo se un combattente ha condizioni).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/gm-creatures.css', 'utf8');
const tsx = readFileSync('src/components/desktop/GMCreatureBrowser.tsx', 'utf8');
const costante = (nome: string) => new RegExp(`const ${nome} = (\\d+);`).exec(tsx)?.[1];

const sessione = readFileSync('src/styles/gm-session.css', 'utf8');
const bloccoL01 = sessione.slice(sessione.indexOf('/* L01')).replace(/\/\*[\s\S]*?\*\//g, '');
/** Le dichiarazioni che il blocco L01 (solo telefono) dà a quel selettore */
const regolaL01 = (selettore: string) => [...bloccoL01.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(m => m[1].split(',').some(s => s.trim() === selettore)).map(m => m[2]).join(' ');

describe('L01: comandi delle condizioni nel tracker', () => {
    it.each([
        '.gm-session-tracker-panel .gm-conditions-row .gm-condition-remove',
        '.gm-session-tracker-panel .gm-persistent-form .btn',
        '.gm-session-tracker-panel .gm-persistent-reminder .btn',
    ])('%s è di 44×44 sul telefono', selettore => {
        const regola = regolaL01(selettore);
        expect(regola).toContain('min-width: 44px');
        expect(regola).toContain('min-height: 44px');
    });

    it.each([
        '.gm-session-tracker-panel .gm-persistent-form .gm-persistent-field input',
        '.gm-session-tracker-panel .gm-persistent-form .gm-persistent-field select',
        '.gm-session-tracker-panel .gm-persistent-reminder .gm-persistent-assist',
    ])('%s è alto 44 px sul telefono', selettore => {
        expect(regolaL01(selettore)).toContain('min-height: 44px');
    });

    it('nel browser delle condizioni «Aggiungi condizione» è alto 44 px sul telefono', () => {
        const browser = readFileSync('src/styles/condition-browser.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(browser).toMatch(/\.condition-browser-modal \.detail-actions \.add-btn\s*\{\s*min-height: 44px;/);
    });

    it('B1298: le righe di condizioni e talenti hanno almeno 44 px anche senza la scheda mobile', () => {
        const comune = readFileSync('src/styles/desktop.css', 'utf8');
        expect(sulTelefono('.feat-list-item', comune)).toContain('min-height: 44px');
    });
});

/** Le dichiarazioni che i blocchi del telefono (max-width: 767.98px) danno a quel selettore */
const sulTelefono = (selettore: string, foglio = sessione) => {
    const senzaCommenti = foglio.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocchi = [...senzaCommenti.matchAll(/@media \(max-width: 767\.98px\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map(m => m[1]).join('\n');
    return [...blocchi.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(m => m[1].split(',').some(s => s.trim() === selettore)).map(m => m[2]).join(' ');
};

describe('QA n264: conferma di «Svuota iniziativa» sul telefono', () => {
    it.each([
        // Il menu «⋯» del GM: la conferma era alta 32 px
        '.gm-tools-panel .gm-confirm-btn',
        // Sessione senza GM: pulsante e conferma di ClearInitiativeControl (anche sulla scheda, fuori da .gm-session)
        '.session-clear-initiative .btn',
        // Revisione PR #744: il cestino «Svuota iniziativa» del menu «⋯» (36 px) e la conferma «svuota tiri» di SessionPanel
        '.gm-tools-panel .gm-clear-init-btn',
        '.gm-session-tracker-panel .gm-confirm-btn',
    ])('%s è alto almeno 44 px', selettore => {
        expect(sulTelefono(selettore)).toContain('min-height: 44px');
    });
});

describe('L01: altezza della riga dell\'archivio creature', () => {
    it('desktop: --gm-creature-row coincide con ROW_HEIGHT', () => {
        const base = /\.gm-creatures\s*\{\s*--gm-creature-row:\s*(\d+)px/.exec(css)?.[1];
        expect(base).toBe(costante('ROW_HEIGHT'));
    });
    it('telefono: la media query del CSS e quella del TSX danno 44 px alle stesse larghezze', () => {
        const query = /const PHONE_QUERY = '\(max-width: ([\d.]+)px\)';/.exec(tsx)?.[1];
        expect(query).toBe('767.98');
        const phone = new RegExp(`@media \\(max-width: ${query}px\\)\\s*\\{[\\s\\S]*?\\.gm-creatures\\s*\\{\\s*--gm-creature-row:\\s*(\\d+)px`).exec(css)?.[1];
        expect(phone).toBe(costante('ROW_HEIGHT_PHONE'));
        expect(phone).toBe('44');
    });
});
