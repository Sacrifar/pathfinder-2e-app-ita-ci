// @vitest-environment happy-dom
/**
 * Lotto L0: tempo di montaggio della scheda (desktop e telefono, IT ed EN) a ogni livello, e memoria dopo molti montaggi nello stesso
 * processo (un giro = i 80 montaggi di un personaggio). Monta l'app intera. Non usa il montaggio di src/audit (testoItHarness):
 * src/audit è fuori da tsc e importarlo da qui romperebbe `tsc -b`. Lancio: `npm run test:cert -- misuraScheda`.
 * Il banco gira senza isolamento: tutto ciò che il file cambia (globali, moduli finti) va rimesso com'era, e i test in fondo lo provano.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { act, createElement, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { LanguageProvider } from '../hooks/useLanguage';
import { safeSetItem } from '../utils/safeStorage';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { Cronometro, costruisci, type NomeClasse } from './misura/costruzione';

// il modulo virtuale del plugin PWA esiste solo nel build di Vite; il 3D dei dadi non c'è nei test
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() { /* niente */ } roll() { /* niente */ } } }));

/** I globali che il montaggio cambia */
const TOCCATI: Array<[object, string]> = [
    [window, 'matchMedia'], [window, 'innerWidth'], [Element.prototype, 'scrollIntoView'], [Element.prototype, 'scrollTo'],
    [globalThis, 'IS_REACT_ACT_ENVIRONMENT'],
];
const valori = () => TOCCATI.map(([oggetto, chiave]) => (oggetto as Record<string, unknown>)[chiave]);
const ORIGINALI = valori();
const FETCH_ORIGINALE = globalThis.fetch;

const USCITA = process.env.CERT_OUT ?? 'audit-out';
const crono = new Cronometro();
const giri: Array<{ giro: string; montaggi: number; disegnoMs: number; orologioMs: number; heapMb: number; rssMb: number }> = [];

setFlagsFromString('--expose-gc');
const raccogli = runInNewContext('gc') as () => void;
const memoria = () => {
    raccogli();
    const { heapUsed, rss } = process.memoryUsage();
    return { heapMb: Math.round(heapUsed / 1048576), rssMb: Math.round(rss / 1048576) };
};

afterAll(() => {
    mkdirSync(USCITA, { recursive: true });
    writeFileSync(path.join(USCITA, 'cert-misura-scheda.json'), JSON.stringify({ voci: crono.riepilogo(), giri }, null, 1));
    for (const r of crono.riepilogo()) process.stdout.write(`  ${r.voce.padEnd(48)} n=${r.n} tot=${r.totaleMs} med=${r.medianaMs} max=${r.massimoMs}\n`);
    for (const g of giri) process.stdout.write(`  ${JSON.stringify(g)}\n`);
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

/** Prepara il worker al montaggio e restituisce la funzione che lo rimette com'era (globali, DOM, storage, moduli finti) */
function preparaScheda(): () => void {
    const prima = TOCCATI.map(([oggetto, chiave]) =>
        [oggetto, chiave, Object.getOwnPropertyDescriptor(oggetto, chiave), (oggetto as Record<string, unknown>)[chiave]] as const);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Element.prototype.scrollIntoView = () => undefined;
    (Element.prototype as unknown as { scrollTo: () => void }).scrollTo = () => undefined;
    impostaSchermo(1440);
    return () => {
        for (const [oggetto, chiave, descrittore, valore] of prima) {
            const voci = oggetto as Record<string, unknown>;
            if (descrittore) Object.defineProperty(oggetto, chiave, descrittore);
            else delete voci[chiave];
            // l'ambiente di prova tiene da parte il valore assegnato: se l'accessore rimesso dà ancora quello nuovo, si riassegna il vecchio
            if (voci[chiave] !== valore) voci[chiave] = valore;
        }
        document.body.innerHTML = '';
        localStorage.clear();
        sessionStorage.clear();
        _resetCharacterStorageForTests();
        vi.unstubAllGlobals();
        vi.doUnmock('../utils/pwaUpdates');
        vi.doUnmock('@3d-dice/dice-box');
        vi.resetModules();
    };
}

/** Sotto questa soglia a schermo non c'è ancora la scheda, solo un caricamento */
const SCHEDA_PRONTA = 1500;

/**
 * Aspetta la scheda e poi che il DOM resti fermo per 200 ms. Restituisce l'istante dell'ultimo cambiamento (così l'attesa di conferma
 * non entra nel tempo di disegno, ma entra in quello d'orologio); dopo 60 s si arrende e il controllo sui caratteri fa fallire.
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

/** Un montaggio della scheda da zero; restituisce il tempo di disegno */
async function monta(personaggio: Parameters<typeof upsertCharacter>[0], lingua: 'it' | 'en', larghezza: number): Promise<number> {
    document.body.innerHTML = '';
    localStorage.clear();
    sessionStorage.clear();
    safeSetItem('pf2e-language', lingua);
    // Mantiene confrontabili le misure di montaggio sul piano della classica.
    if (larghezza < 768) safeSetItem('pf2e-mobile-ui', 'attuale');
    impostaSchermo(larghezza);
    _resetCharacterStorageForTests();
    upsertCharacter(personaggio);
    const contenitore = document.createElement('div');
    document.body.appendChild(contenitore);
    const root = createRoot(contenitore, { onRecoverableError: () => undefined });
    const inizio = performance.now();
    await act(async () => {
        root.render(createElement(MemoryRouter, { initialEntries: [`/sheet/${personaggio.id}`] },
            createElement(LanguageProvider, null, createElement(Suspense, { fallback: null }, createElement(App)))));
    });
    const disegno = await assesta() - inizio;
    // una scheda non montata (errore, pagina vuota) non deve passare per veloce
    expect(document.body.textContent?.length ?? 0, document.body.innerHTML.slice(0, 600)).toBeGreaterThan(SCHEDA_PRONTA);
    await act(async () => { root.unmount(); });
    return disegno;
}

describe('misura L0: scheda montata', () => {
    let ripristina: () => void;
    beforeAll(() => { ripristina = preparaScheda(); });
    afterAll(() => ripristina());

    it('monta a ogni livello, desktop e telefono, IT ed EN, un personaggio dopo l\'altro', async () => {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete assente')));
        const personaggi = new Map((['Rogue', 'Bard'] as const).map(n => [n, costruisci(n, new Cronometro()).perLivello]));
        // il primo montaggio carica i pezzi differiti dell'app: si misura a parte
        crono.aggiungi('scheda montata: primo montaggio', await monta(personaggi.get('Rogue')!.get(1)!, 'it', 1440));
        giri.push({ giro: 'prima dei giri', montaggi: 1, disegnoMs: 0, orologioMs: 0, ...memoria() });
        const sequenza: NomeClasse[] = ['Rogue', 'Bard', 'Rogue', 'Rogue'];
        for (const [numero, nomeClasse] of sequenza.entries()) {
            const inizio = performance.now();
            let disegno = 0;
            let montaggi = 0;
            for (let livello = 1; livello <= 20; livello++) {
                for (const lingua of ['it', 'en'] as const) {
                    for (const larghezza of [1440, 375]) {
                        const ms = await monta(personaggi.get(nomeClasse)!.get(livello)!, lingua, larghezza);
                        crono.aggiungi(`scheda montata ${larghezza === 375 ? 'telefono' : 'desktop'}`, ms);
                        disegno += ms;
                        montaggi++;
                    }
                }
            }
            giri.push({ giro: `${numero + 1} ${nomeClasse}`, montaggi, disegnoMs: Math.round(disegno), orologioMs: Math.round(performance.now() - inizio), ...memoria() });
        }
    });

    it('i moduli finti sono in uso finché il file monta', async () => {
        const { default: Dadi } = await import('@3d-dice/dice-box');
        expect(String(Dadi)).toContain('3D assente');
    });
});

describe('dopo la misura il worker è com\'era', () => {
    it('globali rimessi', () => {
        valori().forEach((valore, i) => expect(valore, TOCCATI[i][1]).toBe(ORIGINALI[i]));
        expect(globalThis.fetch).toBe(FETCH_ORIGINALE);
        expect(document.body.innerHTML).toBe('');
    });

    it('moduli finti tolti', async () => {
        const { default: Dadi } = await import('@3d-dice/dice-box');
        expect(String(Dadi)).not.toContain('3D assente');
    });
});
