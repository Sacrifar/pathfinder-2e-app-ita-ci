/**
 * Test di fumo del gate dei dati di gioco (fase 8, lotto 2): monta `App` con `loadGameData()` che non risolve MAI e i dati di gioco
 * tolti dallo store; la home `/` e la 404 devono rendersi comunque, senza `GameDataNotReadyError` (nessun getter del loader
 * chiamato nel render dei moduli statici della home, del layout e dei provider globali). Le rotte con dati restano sul PageLoader.
 * Se qualcuno rimette un getter (o un import che lo chiama a livello di modulo) nella home, questo test diventa rosso.
 *
 * Isolato (`npm run test:isolated`): servono le cache del loader vuote e un grafo di moduli fresco.
 * Render con react-dom/server (niente jsdom nel progetto): gli effetti non girano, ma il render dei componenti si'; gli effetti
 * dei consumatori globali (SessionQueue) sono provati a parte in SessionQueue.gameData.test.tsx.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { PassThrough } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { clearGameData, getGameData, setGameData, type GameData } from './data/gameDataStore';

vi.mock('virtual:pwa-register', () => ({ registerSW: vi.fn() })); // modulo virtuale del plugin PWA di Vite, assente nei test
vi.mock('./data/gameDataLoader', () => ({ loadGameData: () => new Promise<void>(() => { /* mai risolta */ }) }));

function renderApp(App: React.ComponentType, url: string): Promise<{ html: string; errors: unknown[] }> {
    return new Promise((resolve, reject) => {
        const errors: unknown[] = [];
        const sink = new PassThrough();
        let html = '';
        sink.on('data', chunk => { html += chunk.toString(); });
        const { pipe } = renderToPipeableStream(
            createElement(MemoryRouter, { initialEntries: [url] }, createElement(App)),
            {
                onAllReady() { pipe(sink); sink.on('end', () => resolve({ html, errors })); },
                onShellError: reject,
                onError(err) { errors.push(err); },
            },
        );
    });
}

let saved: GameData;
let LanguageProvider: typeof import('./hooks/useLanguage').LanguageProvider;
let App: typeof import('./App').default;

/** localStorage minimo (ambiente node, niente jsdom): niente `window`, cosi' i componenti restano sul ramo "server" */
function fakeStorage(): Storage {
    const map = new Map<string, string>();
    return {
        get length() { return map.size; },
        clear: () => map.clear(),
        getItem: (k: string) => map.get(k) ?? null,
        key: (i: number) => [...map.keys()][i] ?? null,
        removeItem: (k: string) => { map.delete(k); },
        setItem: (k: string, v: string) => { map.set(k, String(v)); },
    };
}

beforeEach(async () => {
    vi.stubGlobal('localStorage', fakeStorage());
    vi.stubGlobal('sessionStorage', fakeStorage());
    // Primo avvio senza lingua salvata: la lingua segue il browser (D7); fissata a en-US perche' il test non dipenda dal PC
    vi.stubGlobal('navigator', { language: 'en-US' });
    saved = getGameData('test');
    clearGameData();
    ({ LanguageProvider } = await import('./hooks/useLanguage'));
    App = (await import('./App')).default;
});
afterEach(() => { setGameData(saved); });

function Wrapped() {
    return createElement(LanguageProvider, null, createElement(App));
}

describe('App senza dati di gioco (loadGameData mai risolta)', () => {
    it('la home / si rende senza GameDataNotReadyError', async () => {
        const { html, errors } = await renderApp(Wrapped, '/');
        expect(errors).toEqual([]);
        // contenuto reale della home, non il PageLoader del gate
        expect(html.length).toBeGreaterThan(500);
        expect(html).not.toContain('Loading...');
    });

    it('una 404 si rende senza GameDataNotReadyError', async () => {
        const { html, errors } = await renderApp(Wrapped, '/pagina-che-non-esiste');
        expect(errors).toEqual([]);
        expect(html).not.toContain('Loading...');
    });

    // Il Custom Pack si apre dalla home (fuori dal gate) e i suoi editor chiamano getAncestries()/getSpells() nel render: HomePage lo
    // avvolge in <GameDataGate overlay>. Qui si monta la stessa coppia senza dati: velo di caricamento, nessun errore.
    it('il Custom Pack aperto dalla home resta sul velo del gate finche\' i dati non ci sono', async () => {
        const { GameDataGate } = await import('./components/common/GameDataGate');
        const { CustomPackModal } = await import('./components/desktop/CustomPackModal');
        const Modal = () => createElement(LanguageProvider, null, createElement(GameDataGate, { overlay: true, onClose: () => {} }, createElement(CustomPackModal, { onClose: () => {} })));
        const { html, errors } = await renderApp(Modal, '/');
        expect(errors).toEqual([]);
        expect(html).toContain('Loading...');
        expect(html).toContain('>Close<'); // l'utente puo' uscire dal velo se la rete e' lenta (lingua di default del provider: en)
        expect(html).not.toContain('modal-overlay'); // il modale vero non e' stato montato
        // B571: il velo e' un dialogo modale in attesa (il focus e Esc sono provati in GameDataGate.test.tsx)
        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toContain('aria-busy="true"');
        expect(html).toContain('tabindex="-1"');
    });

    it('con i dati pronti il Custom Pack si rende dietro lo stesso gate', async () => {
        setGameData(saved);
        const { GameDataGate } = await import('./components/common/GameDataGate');
        const { CustomPackModal } = await import('./components/desktop/CustomPackModal');
        const Modal = () => createElement(LanguageProvider, null, createElement(GameDataGate, { overlay: true }, createElement(CustomPackModal, { onClose: () => {} })));
        const { html, errors } = await renderApp(Modal, '/');
        expect(errors).toEqual([]);
        expect(html).not.toContain('Loading...');
        expect(html.length).toBeGreaterThan(500);
    });

    it.each(['/characters', '/browse/feats', '/sheet/abc', '/gm/session', '/join'])('%s resta sul fallback del gate finche\' i dati non ci sono', async (url) => {
        const { html, errors } = await renderApp(Wrapped, url);
        expect(errors).toEqual([]);
        expect(html).toContain('Loading...');
    });
});
