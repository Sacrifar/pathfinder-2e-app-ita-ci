/**
 * Montaggio ed esplorazione per l'audit testo-it. React Testing Library non è tra le dipendenze: si usa `createRoot` + `act`, come nei
 * `*.dom.test.tsx` del progetto. L'inventario dei componenti montati si legge dall'albero di React (fiber), non da un elenco a mano.
 * Senza JSX (`createElement`): sono moduli di soli test, e un `.tsx` che esporta funzioni aggiunge avvisi al lint, che ha un tetto.
 */
import React, { act, createElement as h, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { AuthProvider } from '../contexts/AuthContext';
import { LanguageProvider } from '../hooks/useLanguage';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { safeSetItem } from '../utils/safeStorage';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { casoCopre, chiaveDifetto, eEtichetta, extractUnits, idCaso, paroleSconosciute, scanText, type Lessico, type Regola, type Rilievo, type Unita } from './testoItLib';
import { CASI } from './testoIt.eccezioni';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// ---------------------------------------------------------------------------------------------
// Registro dei componenti (denominatore dell'inventario)
// ---------------------------------------------------------------------------------------------

const MODULI = import.meta.glob<Record<string, unknown>>(['../components/**/*.tsx', '../pages/**/*.tsx', '../layouts/**/*.tsx', '!../**/*.test.tsx'], { eager: true });

export interface Componente { file: string; nome: string }
const REGISTRO = new Map<unknown, Componente>();
/** File che esportano almeno un componente React. */
export const FILE_COMPONENTI = new Set<string>();

for (const [percorso, modulo] of Object.entries(MODULI)) {
    const file = percorso.replace(/^\.\.\//, 'src/');
    for (const [nome, valore] of Object.entries(modulo)) {
        const nomeVero = nome === 'default' ? file.replace(/^.*\//, '').replace(/\.tsx$/, '') : nome;
        if (!/^[A-Z]/.test(nomeVero) || !/[a-z]/.test(nomeVero)) continue;
        const speciale = valore as { $$typeof?: symbol; type?: unknown; render?: unknown } | null;
        const funzione = typeof valore === 'function' ? valore
            : speciale?.$$typeof === Symbol.for('react.memo') ? speciale.type
                : speciale?.$$typeof === Symbol.for('react.forward_ref') ? speciale.render : undefined;
        if (!funzione) continue;
        if (!REGISTRO.has(funzione)) REGISTRO.set(funzione, { file, nome: nomeVero });
        FILE_COMPONENTI.add(file);
    }
}

export const esportazione = <T,>(file: string, nome: string): T => {
    const modulo = MODULI[file.replace(/^src\//, '../')];
    const valore = modulo?.[nome];
    if (!valore) throw new Error(`esportazione assente: ${file} ${nome}`);
    return valore as T;
};

interface Fiber { tag?: number; type?: unknown; child?: Fiber | null; sibling?: Fiber | null; return?: Fiber | null; stateNode?: { current?: Fiber } }
/** Vero se sotto il componente c'è almeno un elemento o un testo del DOM (tag 5 e 6 di React). */
function disegna(fiber: Fiber): boolean {
    for (let figlio = fiber.child; figlio; figlio = figlio.sibling) {
        if (figlio.tag === 5 || figlio.tag === 6 || disegna(figlio)) return true;
    }
    return false;
}
const proprieta = <T,>(el: object, prefisso: string): T | undefined => {
    const chiave = Object.keys(el).find(k => k.startsWith(prefisso));
    return chiave ? (el as Record<string, T>)[chiave] : undefined;
};

export function proprietario(el: Element | null): string {
    let nodo: Element | null = el;
    while (nodo && !proprieta<Fiber>(nodo, '__reactFiber$')) nodo = nodo.parentElement;
    for (let fiber = nodo ? proprieta<Fiber>(nodo, '__reactFiber$') : undefined; fiber; fiber = fiber.return ?? undefined) {
        const trovato = REGISTRO.get(fiber.type);
        if (trovato) return trovato.nome;
    }
    return '?';
}

// ---------------------------------------------------------------------------------------------
// Raccolta dei difetti
// ---------------------------------------------------------------------------------------------

export interface Difetto { chiave: string; regola: Regola; testo: string; dettaglio: string; componente: string; scenario: string; attributo?: string }
export interface Percorso { scenario: string; percorso: string[]; componenti: Set<string> }
/** Per ogni chiave, le occorrenze distinte viste (`idCaso`). */
export type Casi = Map<string, Set<string>>;
export interface Fase { casi: Casi; montati: Set<string> }
const aggiungi = (casi: Casi, chiave: string, caso: string) => {
    const gia = casi.get(chiave);
    if (gia) gia.add(caso); else casi.set(chiave, new Set([caso]));
};

export class Raccolta {
    readonly difetti = new Map<string, Difetto>();
    readonly montati = new Map<string, Set<string>>();
    readonly errori: string[] = [];
    private readonly cache = new Map<string, Rilievo[]>();
    readonly casiUsati = new Set<string>();
    scansioni = 0;
    click = 0;
    montaggi = 0;
    /** Scenari in cui si è raggiunto il tetto dei clic: il resto non è stato aperto. */
    readonly tagliati: string[] = [];
    /** Per ogni percorso di clic da un montaggio nuovo, i componenti disegnati in quel punto: da qui si sceglie il campione. */
    readonly percorsi = new Map<string, Percorso>();
    private fase: Fase | null = null;
    /** Tutti i casi visti, riga per riga. */
    readonly casi: Casi = new Map();

    /** Da qui in poi annota anche, a parte, casi visti e componenti disegnati (serve a sapere che cosa vede il campione). */
    iniziaFase(): Fase {
        this.fase = { casi: new Map(), montati: new Set() };
        return this.fase;
    }

    fineFase(): void { this.fase = null; }

    /** `analisi`: le regole di un giro diverso da quello italiano (quello in inglese). Senza, valgono quelle del testo italiano. */
    constructor(private readonly lessico: Lessico, private readonly analisi?: (testo: string, unita: Unita) => Rilievo[]) {}

    private readonly viti = new Set<string>();

    get testiLetti(): number { return this.analisi ? this.viti.size : this.cache.size; }

    /** Le regole sul testo italiano; sulle etichette brevi, in più, la parola sconosciuta se nient'altro ha già segnalato il testo. */
    private italiano(testo: string, unita: Unita): Rilievo[] {
        let rilievi = this.cache.get(testo);
        if (!rilievi) {
            rilievi = scanText(testo, this.lessico);
            this.cache.set(testo, rilievi);
        }
        if (rilievi.some(r => r.regola === 'inglese' || r.regola === 'grezzo' || r.regola === 'slug')) return rilievi;
        let sconosciute = this.sconosciute.get(testo);
        if (!sconosciute) this.sconosciute.set(testo, sconosciute = paroleSconosciute(testo, this.lessico));
        if (!sconosciute.length || !eEtichetta(testo, unita.element, unita.attributo, proprietario(unita.element))) return rilievi;
        return [...rilievi, { regola: 'sconosciuta', dettaglio: sconosciute.join(' · ') }];
    }

    private readonly sconosciute = new Map<string, string[]>();

    /** `ignora`: stringhe scritte dall'utente nella scheda di prova (nome del personaggio, note, voci personalizzate). */
    leggi(radice: Element, scenario: string, ignora: readonly string[] = []): void {
        this.scansioni++;
        for (const unita of extractUnits(radice)) {
            let testo = unita.text;
            // un segno al posto del testo dell'utente: con uno spazio «Rimuovi (Amiri)» diventerebbe una parentesi vuota
            for (const s of ignora) if (testo.includes(s)) testo = testo.split(s).join('·');
            if (this.analisi) this.viti.add(testo);
            const rilievi = this.analisi ? this.analisi(testo, unita) : this.italiano(testo, unita);
            if (!rilievi.length) continue;
            // un caso voluto vale solo nel suo punto: lo stesso testo altrove resta un difetto
            const componente = proprietario(unita.element);
            const coperte = new Set<Regola>();
            for (const caso of CASI) {
                if (!casoCopre(caso, testo, componente, unita.element, this.lessico)) continue;
                for (const r of rilievi) if (caso.regole.includes(r.regola)) { coperte.add(r.regola); this.casiUsati.add(caso.id); }
            }
            for (const r of rilievi) {
                if (coperte.has(r.regola)) continue;
                const chiave = chiaveDifetto(r.regola, testo);
                const caso = idCaso(componente, unita.attributo, testo);
                aggiungi(this.casi, chiave, caso);
                if (this.fase) aggiungi(this.fase.casi, chiave, caso);
                if (this.difetti.has(chiave)) continue;
                this.difetti.set(chiave, {
                    chiave, regola: r.regola, testo: testo.replace(/\s+/g, ' ').slice(0, 300), dettaglio: r.dettaglio,
                    componente, scenario, attributo: unita.attributo,
                });
            }
        }
    }

    inventario(contenitore: Element, scenario: string, percorso: readonly string[] = []): void {
        const radice = proprieta<Fiber>(contenitore, '__reactContainer$')?.stateNode?.current;
        const pila: Fiber[] = radice ? [radice] : [];
        const qui = new Set<string>();
        while (pila.length) {
            const fiber = pila.pop()!;
            const trovato = REGISTRO.get(fiber.type);
            // un componente che restituisce null non ha mostrato niente: non conta come montato
            if (trovato && disegna(fiber)) {
                const scenari = this.montati.get(trovato.file) ?? new Set<string>();
                if (scenari.size < 3) scenari.add(scenario);
                this.montati.set(trovato.file, scenari);
                this.fase?.montati.add(trovato.file);
                qui.add(trovato.file);
            }
            if (fiber.child) pila.push(fiber.child);
            if (fiber.sibling) pila.push(fiber.sibling);
        }
        const chiave = JSON.stringify([scenario, percorso]);
        if (!this.percorsi.has(chiave)) this.percorsi.set(chiave, { scenario, percorso: [...percorso], componenti: qui });
    }
}

// ---------------------------------------------------------------------------------------------
// Ambiente: ciò che happy-dom non ha o che un click di esplorazione non deve fare davvero
// ---------------------------------------------------------------------------------------------

export function preparaAmbiente(stub: (nome: string, valore: unknown) => void): void {
    // niente rete: i click di esplorazione non devono uscire dal processo
    stub('fetch', () => Promise.reject(new Error('rete assente')));
    stub('confirm', () => false);
    stub('alert', () => undefined);
    stub('prompt', () => null);
    stub('open', () => null);
    stub('print', () => undefined);
    const doc = document as unknown as Record<string, unknown>;
    doc.execCommand = () => false;
    doc.queryCommandState = () => false;
    doc.queryCommandValue = () => '';
    Element.prototype.scrollIntoView = () => undefined;
    (Element.prototype as unknown as { scrollTo: () => void }).scrollTo = () => undefined;
    URL.createObjectURL = () => 'blob:audit';
    URL.revokeObjectURL = () => undefined;
    HTMLAnchorElement.prototype.click = () => undefined;
}

// ---------------------------------------------------------------------------------------------
// Montaggio
// ---------------------------------------------------------------------------------------------

class Cattura extends React.Component<{ onError: (e: Error) => void; children?: React.ReactNode }, { rotto: boolean }> {
    state = { rotto: false };
    static getDerivedStateFromError() { return { rotto: true }; }
    componentDidCatch(errore: Error) { this.props.onError(errore); }
    render() { return this.state.rotto ? null : this.props.children; }
}

export interface Scenario {
    nome: string;
    /** Prepara lo storage; chiamata a ogni (ri)montaggio, così ogni percorso parte dallo stesso stato. */
    prepara?: () => void;
    nodo: () => React.ReactElement;
    percorso?: string;
    ignora?: readonly string[];
    appIntera?: boolean;
    /** Finestra stretta: la scheda monta il layout per telefono. */
    telefono?: boolean;
    /** Passo dopo il montaggio: fa comparire ciò che aspetta un evento (avvisi). */
    dopo?: () => void;
    /** Tetti dei clic solo di questo scenario, invece di quelli condivisi dal suo gruppo. */
    limitiPropri?: Pick<Limiti, 'perGruppo' | 'profondita' | 'maxClick'>;
}

/** Numeri casuali ripetibili: ogni montaggio riparte dallo stesso seme, così tiri e id sono gli stessi a ogni corsa. */
let seme = 1;
export const casuale = (): number => {
    seme = (seme * 48271) % 2147483647;
    return seme / 2147483647;
};

/** La lingua dell'interfaccia in cui si montano gli scenari: italiano, salvo il giro in inglese. */
let lingua: 'it' | 'en' = 'it';
export function impostaLingua(nuova: 'it' | 'en'): void { lingua = nuova; }

function impostaSchermo(telefono: boolean): void {
    const larghezza = telefono ? 375 : 1440;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: larghezza });
    window.matchMedia = ((query: string) => {
        const max = /max-width:\s*([\d.]+)px/.exec(query);
        const min = /min-width:\s*([\d.]+)px/.exec(query);
        const matches = (!!max || !!min) && (!max || larghezza <= Number(max[1])) && (!min || larghezza >= Number(min[1]));
        return { matches, media: query, onchange: null, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false };
    }) as typeof window.matchMedia;
}

export interface Montaggio { contenitore: HTMLDivElement; root: Root; rotto: () => string | null; smonta: () => Promise<void> }

const IN_CARICAMENTO = '[data-audit-loading], .page-loader, .game-data-gate, .mobile-sheet-host > .sheet-loading, .phone-sheet > .mobile-sheet-content > .sheet-loading';

/** L'archivio creature segnala il caricamento di indice e schede solo con il testo: nessuna classe che lo distingua dagli altri avvisi. */
const MESSAGGI_DI_CARICAMENTO: ReadonlySet<string> = new Set([itDict, enDict].flatMap(d => [d['gm.archive.loading'], d['gm.archive.statblockLoading']]));
const TETTO_CARICAMENTO_MS = 20_000;
/** Caricamento rimasto a schermo oltre il tetto: la prossima lettura lo scrive tra gli errori. */
let caricamentoScaduto: string | null = null;

function caricamentoInCorso(): string | null {
    if (document.querySelector(IN_CARICAMENTO)) return IN_CARICAMENTO;
    for (const el of document.querySelectorAll('[role="status"]')) {
        const testo = el.textContent ?? '';
        if (MESSAGGI_DI_CARICAMENTO.has(testo)) return testo;
    }
    return null;
}

/**
 * Aspetta che il DOM smetta di cambiare e che non ci siano caricamenti in corso. I giri contano solo a caricamenti finiti: quanto impiega
 * un import dipende dal PC, quindi un caricamento si aspetta a tempo, altrimenti ciò che si legge cambia da una corsa all'altra.
 */
export async function assesta(giri = 80): Promise<void> {
    let prima = '';
    let uguali = 0;
    let caricaDal: number | null = null;
    for (let fatti = 0; fatti < giri;) {
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 1)); });
        // elementi e testo bastano a vedere un cambiamento, e costano molto meno di innerHTML su una scheda intera
        const ora = `${document.body.getElementsByTagName('*').length}|${document.body.textContent?.length}`;
        const carica = caricamentoInCorso();
        if (carica) {
            caricaDal ??= performance.now();
            if (performance.now() - caricaDal > TETTO_CARICAMENTO_MS) { caricamentoScaduto = carica; return; }
        } else {
            caricaDal = null;
            fatti++;
        }
        uguali = ora === prima && !carica ? uguali + 1 : 0;
        if (uguali >= 2) return;
        prima = ora;
    }
}

export async function monta(scenario: Scenario, raccolta: Raccolta): Promise<Montaggio> {
    document.body.innerHTML = '';
    localStorage.clear();
    sessionStorage.clear();
    safeSetItem('pf2e-language', lingua);
    impostaSchermo(!!scenario.telefono);
    seme = 1;
    scenario.prepara?.();
    raccolta.montaggi++;
    const contenitore = document.createElement('div');
    document.body.appendChild(contenitore);
    let errore: string | null = null;
    const root = createRoot(contenitore, { onRecoverableError: () => undefined });
    const contenuto = h(Cattura, { onError: (e: Error) => { errore = String(e).slice(0, 300); } },
        h(Suspense, { fallback: h('span', { 'data-audit-loading': '' }) }, scenario.nodo()));
    // l'app intera porta i suoi provider; un componente da solo riceve quelli che porta l'app
    const conProvider = scenario.appIntera ? contenuto
        : h(AuthProvider, null, h(DiceRollerProvider, null, contenuto, h(GlobalDiceDisplay)));
    await act(async () => {
        root.render(h(MemoryRouter, { initialEntries: [scenario.percorso ?? '/'] }, h(LanguageProvider, null, conProvider)));
    });
    await assesta();
    if (scenario.dopo) {
        await act(async () => { scenario.dopo!(); });
        await assesta();
    }
    return {
        contenitore, root, rotto: () => errore,
        smonta: async () => { await act(async () => { root.unmount(); }); contenitore.remove(); document.body.innerHTML = ''; },
    };
}

// ---------------------------------------------------------------------------------------------
// Esplorazione: si clicca ciò che apre qualcosa e si rilegge
// ---------------------------------------------------------------------------------------------

interface Cliccabile { el: HTMLElement; firma: string; gruppo: string; scheda: boolean }

const CHIUDI = /^(chiudi|annulla|close|cancel|indietro|✕|×)$/i;
/** Accesso con Google: fuori dal browser Firebase lancia un errore non gestito. */
const NON_PREMERE = /google|^(accedi|esci|logout|sign in|sign out)$/i;

function cliccabili(): Cliccabile[] {
    const out: Cliccabile[] = [];
    const viste = new Set<string>();
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
        const props = proprieta<{ onClick?: unknown }>(el, '__reactProps$');
        if (!(el.tagName === 'BUTTON' || el.tagName === 'SUMMARY' || el.getAttribute('role') === 'tab' || typeof props?.onClick === 'function')) continue;
        if ((el as HTMLButtonElement).disabled) continue;
        const classe = typeof el.className === 'string' ? el.className : '';
        if (/overlay|backdrop|(^|[-_ ])close($|[-_ ])/i.test(classe)) continue;
        const etichetta = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
        if (CHIUDI.test(etichetta) || NON_PREMERE.test(etichetta)) continue;
        const nome = proprietario(el);
        const gruppo = `${nome}|${el.tagName}|${classe.replace(/\b(active|selected|open|expanded|is-[a-z-]+)\b/g, '').trim()}`;
        const firma = `${gruppo}|${etichetta.slice(0, 60).replace(/\d+/g, '#')}`;
        if (viste.has(firma)) continue;
        viste.add(firma);
        out.push({ el, firma, gruppo, scheda: el.getAttribute('role') === 'tab' || /tab(-btn|-button|s__|\b)/i.test(classe) });
    }
    return out;
}

export interface Limiti {
    /** Firme già cliccate in qualsiasi scenario (le schede si ripetono in ogni scenario: il loro contenuto cambia). */
    viste: Set<string>;
    /** Click fatti per gruppo (stesso componente, tag e classe): una lista di 200 righe ne richiede pochi. */
    gruppi: Map<string, number>;
    perGruppo: number;
    profondita: number;
    maxClick: number;
}

export async function premi(el: HTMLElement): Promise<void> {
    await act(async () => { el.click(); });
    await assesta(40);
}

/** Vero se si può cliccare esattamente quello che si poteva cliccare prima. */
function stessoStato(prima: Set<string>): boolean {
    const ora = cliccabili();
    return ora.length === prima.size && ora.every(c => prima.has(c.firma));
}

/** Preme la «chiudi» dell'ultima finestra aperta, se c'è. */
async function chiudiUltimo(): Promise<void> {
    const bottoni = document.body.querySelectorAll<HTMLElement>('.modal-close, button[aria-label="Chiudi"], button[aria-label="Close"]');
    const ultimo = bottoni[bottoni.length - 1];
    if (ultimo) await premi(ultimo);
}

/** Monta lo scenario, legge, poi clicca in profondità. Quando un click cambia ciò che si può cliccare, rimonta e ripete il percorso. */
export async function esplora(scenario: Scenario, raccolta: Raccolta, delGruppo: Limiti): Promise<void> {
    const limiti: Limiti = scenario.limitiPropri ? { viste: new Set(), gruppi: new Map(), ...scenario.limitiPropri } : delGruppo;
    let montaggio = await monta(scenario, raccolta);
    let clickScenario = 0;
    const schedeScenario = new Set<string>();
    const leggi = (percorso: readonly string[]) => leggiTutto(montaggio, scenario, raccolta, percorso);
    const ripeti = async (percorso: string[]) => {
        await montaggio.smonta();
        montaggio = await monta(scenario, raccolta);
        for (const firma of percorso) {
            const passo = cliccabili().find(c => c.firma === firma);
            if (!passo) return false;
            await premi(passo.el);
        }
        return true;
    };
    const visita = async (percorso: string[], solo: Set<string> | null): Promise<void> => {
        const elenco = cliccabili().filter(c => !solo || solo.has(c.firma)).sort((a, b) => Number(b.scheda) - Number(a.scheda));
        for (const voce of elenco) {
            if (clickScenario >= limiti.maxClick) {
                if (!raccolta.tagliati.includes(scenario.nome)) raccolta.tagliati.push(scenario.nome);
                return;
            }
            const giaVista = voce.scheda ? schedeScenario.has(voce.firma) : limiti.viste.has(voce.firma);
            if (giaVista || (!voce.scheda && (limiti.gruppi.get(voce.gruppo) ?? 0) >= limiti.perGruppo)) continue;
            let attuale = cliccabili().find(c => c.firma === voce.firma);
            if (!attuale) {
                if (!(await ripeti(percorso))) return;
                attuale = cliccabili().find(c => c.firma === voce.firma);
                if (!attuale) continue;
            }
            if (voce.scheda) schedeScenario.add(voce.firma);
            else limiti.gruppi.set(voce.gruppo, (limiti.gruppi.get(voce.gruppo) ?? 0) + 1);
            limiti.viste.add(voce.firma);
            const prima = new Set(cliccabili().map(c => c.firma));
            await premi(attuale.el);
            clickScenario++;
            raccolta.click++;
            // il pulsante della lingua (testata, home, layout, scheda mobile): una schermata in inglese non si legge
            if (localStorage.getItem('pf2e-language') !== lingua) {
                if (!(await ripeti(percorso))) return;
                continue;
            }
            leggi([...percorso, voce.firma]);
            const dopo = cliccabili().map(c => c.firma);
            const nuove = new Set(dopo.filter(f => !prima.has(f)));
            if (percorso.length + 1 < limiti.profondita && nuove.size) await visita([...percorso, voce.firma], nuove);
            // un foglio modale rimasto aperto o voci sparite: si chiude; se non basta, si torna allo stato del livello rimontando
            if (!stessoStato(prima)) {
                await chiudiUltimo();
                if (!stessoStato(prima) && !(await ripeti(percorso))) return;
            }
        }
    };
    try {
        leggi([]);
        await visita([], null);
    } finally {
        await montaggio.smonta();
    }
}

function leggiTutto(montaggio: Montaggio, scenario: Scenario, raccolta: Raccolta, percorso: readonly string[]): void {
    raccolta.leggi(document.body, scenario.nome, scenario.ignora);
    raccolta.inventario(montaggio.contenitore, scenario.nome, percorso);
    const rotto = montaggio.rotto() ?? (caricamentoScaduto && `caricamento ancora a schermo dopo ${TETTO_CARICAMENTO_MS / 1000} s: ${caricamentoScaduto}`);
    caricamentoScaduto = null;
    if (rotto && !raccolta.errori.some(e => e.startsWith(`${scenario.nome}: `))) raccolta.errori.push(`${scenario.nome}: ${rotto}`);
}

/**
 * Ripete un percorso di clic registrato dal giro completo, partendo da un montaggio nuovo e leggendo a ogni passo. Un passo che non si
 * trova più interrompe il percorso: il controllo dell'inventario dice poi quale componente non si raggiunge.
 */
export async function ripercorri(scenario: Scenario, percorso: readonly string[], raccolta: Raccolta): Promise<boolean> {
    const montaggio = await monta(scenario, raccolta);
    try {
        leggiTutto(montaggio, scenario, raccolta, []);
        for (let i = 0; i < percorso.length; i++) {
            const passo = cliccabili().find(c => c.firma === percorso[i]);
            if (!passo) return false;
            await premi(passo.el);
            raccolta.click++;
            leggiTutto(montaggio, scenario, raccolta, percorso.slice(0, i + 1));
        }
        return true;
    } finally {
        await montaggio.smonta();
    }
}
