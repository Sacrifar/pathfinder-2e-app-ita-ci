/**
 * Gli avvisi fissi in basso non coprono comandi: con una finestra aperta l'avviso di 3 secondi va in alto; quelli che restano (errore di salvataggio, aggiornamento / contenuti non caricati)
 * stanno sopra le barre in basso, le finestre finiscono sopra di loro e i pannelli scorrevoli hanno spazio in fondo. jsdom non fa layout: qui si controlla solo il testo del CSS,
 * la prova vera è nel browser (`npm run qa:lingua-layout -- --solo avvisi`, che gira anche nel giro intero).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string): string => readFileSync(resolve(process.cwd(), 'src', path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** I blocchi `selettore { corpo }` (anche dentro le @media) */
const rules = (css: string) => [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(m => ({ selector: m[1].trim().replace(/\s+/g, ' '), body: m[2] }));
const PWA = 'body:has(.pwa-notice-stack > .pwa-update-notice)';
const STORAGE = 'html[data-storage-notice]';

describe('avvisi in basso', () => {
    it('avviso di azione: con una finestra aperta sta in alto, più stretto dello schermo meno gli angoli (la ×)', () => {
        const rule = rules(read('styles/action-notice.css')).find(r => r.selector === 'body:has(.modal-overlay, .hp-modal-overlay) .action-notice:not(:empty)');
        expect(rule?.body).toMatch(/top:/);
        expect(rule?.body).toMatch(/bottom:\s*auto/);
        expect(rule?.body).toMatch(/max-width:\s*calc\(100vw - 10rem\)/);
    });

    it('avvisi fissi: le finestre finiscono sopra di loro, per tutti e due', () => {
        const css = read('styles/bottom-notices.css');
        for (const condition of [STORAGE, PWA]) {
            // margine interno, non uno sfondo più corto: sotto una finestra accorciata la scheda restava cliccabile
            const dialog = rules(css).find(r => r.selector.includes(condition) && r.selector.includes('.modal-overlay, .hp-modal-overlay') && /padding-bottom:/.test(r.body));
            expect(dialog?.body, condition).toMatch(/padding-bottom:[^;]*var\(--notices-room\)/);
            expect(dialog?.body, condition).not.toMatch(/(^|;)\s*(bottom|height):/);
            expect(rules(css).some(r => r.selector.includes(condition) && r.selector.includes('> *') && /max-height:\s*100%/.test(r.body)), condition).toBe(true);
        }
    });

    it('con una finestra aperta l\'errore di salvataggio si accorcia, e il pannello scorre se non ci sta: il piede resta raggiungibile', () => {
        const css = read('styles/bottom-notices.css');
        const notice = rules(css).find(r => r.selector.includes('body:has(.modal-overlay, .hp-modal-overlay) .storage-error-notice:not(.storage-error-notice--compact)'));
        expect(notice?.body).toMatch(/max-height:[^;]*100dvh - 26rem - var\(--stacked-pwa-room\)/);
        expect(notice?.body).toMatch(/overflow-y:\s*auto/);
        const panel = rules(css).find(r => r.selector.includes('.share-qr-overlay) > *'));
        expect(panel?.body).toMatch(/max-height:\s*100%/);
        expect(panel?.body).toMatch(/overflow-y:\s*auto/);
    });

    it('avvisi fissi: stanno sopra le barre in basso del telefono', () => {
        const css = read('styles/bottom-notices.css');
        expect(css).toMatch(/body:has\(\.mobile-nav\)\s*\{\s*--bottom-bar-h:\s*var\(--mobile-nav-height\)/);
        expect(css).toMatch(/body:has\(\.gm-mobile-bar\)\s*\{\s*--bottom-bar-h:/);
        for (const notice of ['.storage-error-notice', '.pwa-notice-stack']) {
            expect(rules(css).some(r => r.selector.includes(notice) && /bottom:[^;]*var\(--bottom-bar-h\)/.test(r.body)), notice).toBe(true);
        }
    });

    it('avviso di aggiornamento / contenuti: spazio in fondo agli stessi pannelli dell\'errore di salvataggio', () => {
        const spacer = (css: string, condition: string) => rules(css).find(r => r.selector.startsWith(condition) && r.selector.endsWith('::after'))?.selector ?? '';
        const storage = spacer(read('styles/storage-error-notice.css'), STORAGE);
        const pwa = spacer(read('styles/bottom-notices.css'), PWA);
        for (const selector of [storage, pwa]) {
            expect(selector).toContain('.phone-sheet > .mobile-tab-spells');
            expect(selector).toContain('.spells-tab-content:where(:not(.phone-sheet *))');
        }
        for (const panel of ['.skills-list-box > .skills-list', '.level-sections-container', '.impulse-panel', '.spells-tab-content', ':is(.main-content-area, .mobile-sheet-content):not(:has(.impulse-panel, .spells-tab-content))']) {
            expect(storage).toContain(panel);
            expect(pwa).toContain(panel);
        }
    });

    it('il file è caricato con l\'app', () => {
        expect(read('App.tsx')).toContain("import './styles/bottom-notices.css';");
    });
});
