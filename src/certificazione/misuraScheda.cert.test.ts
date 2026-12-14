// @vitest-environment happy-dom
/**
 * Lotto L0: tempo di montaggio della scheda (desktop e telefono, IT ed EN) del Ladro e del Bardo al 1° e al 20°.
 * Monta l'app intera. Non usa il montaggio di src/audit (testoItHarness): src/audit è fuori da tsc e importarlo da qui
 * romperebbe `tsc -b`. Lancio: `npm run test:cert -- misuraScheda`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { act, createElement, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { LanguageProvider } from '../hooks/useLanguage';
import { safeSetItem } from '../utils/safeStorage';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { Cronometro, costruisci } from './misura/costruzione';

// il modulo virtuale del plugin PWA esiste solo nel build di Vite; il 3D dei dadi non c'è nei test
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() { /* niente */ } roll() { /* niente */ } } }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const USCITA = process.env.CERT_OUT ?? 'audit-out';
const crono = new Cronometro();
const dimensioni: Record<string, number> = {};

afterAll(() => {
    mkdirSync(USCITA, { recursive: true });
    writeFileSync(path.join(USCITA, 'cert-misura-scheda.json'), JSON.stringify({ voci: crono.riepilogo(), dimensioni }, null, 1));
    for (const r of crono.riepilogo()) process.stdout.write(`  ${r.voce.padEnd(48)} n=${r.n} tot=${r.totaleMs} med=${r.medianaMs} max=${r.massimoMs}\n`);
});

function impostaSchermo(larghezza: number): void {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: larghezza });
    window.matchMedia = ((query: string) => {
        const max = /max-width:\s*([\d.]+)px/.exec(query);
        const min = /min-width:\s*([\d.]+)px/.exec(query);
        const matches = (!!max || !!min) && (!max || larghezza <= Number(max[1])) && (!min || larghezza >= Number(min[1]));
        return { matches, media: query, onchange: null, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false };
    }) as typeof window.matchMedia;
}

/** Sotto questa soglia a schermo non c'è ancora la scheda, solo un caricamento */
const SCHEDA_PRONTA = 1500;

/**
 * Aspetta la scheda e poi che il DOM resti fermo per 200 ms. Restituisce l'istante dell'ultimo cambiamento (così l'attesa di conferma
 * non entra nel tempo misurato); dopo 60 s si arrende e il controllo sui caratteri fa fallire.
 */
async function assesta(): Promise<number> {
    const inizio = performance.now();
    let prima = '';
    let cambiato = inizio;
    for (;;) {
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 2)); });
        const caratteri = document.body.textContent?.length ?? 0;
        const ora = `${document.body.getElementsByTagName('*').length}|${caratteri}`;
        const adesso = performance.now();
        if (ora !== prima) { prima = ora; cambiato = adesso; }
        if (caratteri > SCHEDA_PRONTA && adesso - cambiato > 200) return cambiato;
        if (adesso - inizio > 60_000) return adesso;
    }
}

describe.each(['Rogue', 'Bard'] as const)('misura L0: scheda montata, %s', nomeClasse => {
    it('monta al 1° e al 20°, desktop e telefono, IT ed EN', async () => {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete assente')));
        Element.prototype.scrollIntoView = () => undefined;
        (Element.prototype as unknown as { scrollTo: () => void }).scrollTo = () => undefined;
        const costruito = costruisci(nomeClasse, new Cronometro());
        // il primo giro carica i pezzi differiti dell'app: si misura a parte
        let primo = true;
        for (const livello of [1, 20]) {
            const personaggio = costruito.perLivello.get(livello)!;
            for (const lingua of ['it', 'en'] as const) {
                for (const larghezza of [1440, 375]) {
                    const forma = larghezza === 375 ? 'telefono' : 'desktop';
                    document.body.innerHTML = '';
                    localStorage.clear();
                    sessionStorage.clear();
                    safeSetItem('pf2e-language', lingua);
                    impostaSchermo(larghezza);
                    _resetCharacterStorageForTests();
                    upsertCharacter(personaggio);
                    const contenitore = document.createElement('div');
                    document.body.appendChild(contenitore);
                    const root = createRoot(contenitore, { onRecoverableError: () => undefined });
                    const voce = primo ? 'scheda montata: primo montaggio' : `scheda montata L${livello} ${forma}`;
                    primo = false;
                    const inizio = performance.now();
                    await act(async () => {
                        root.render(createElement(MemoryRouter, { initialEntries: [`/sheet/${personaggio.id}`] },
                            createElement(LanguageProvider, null, createElement(Suspense, { fallback: null }, createElement(App)))));
                    });
                    crono.aggiungi(voce, await assesta() - inizio);
                    const caratteri = document.body.textContent?.length ?? 0;
                    dimensioni[`${nomeClasse} L${livello} ${lingua} ${forma}`] = caratteri;
                    // una scheda non montata (errore, pagina vuota) non deve passare per veloce
                    expect(caratteri, document.body.innerHTML.slice(0, 600)).toBeGreaterThan(SCHEDA_PRONTA);
                    await act(async () => { root.unmount(); });
                }
            }
        }
    });
});
