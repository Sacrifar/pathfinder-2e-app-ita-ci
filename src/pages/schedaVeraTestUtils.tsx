/**
 * La scheda vera (`CharacterSheetPage`) montata come in `App.tsx`, con la coda della sessione accanto, per le prove che premono i pulsanti
 * e leggono quello che vede il giocatore. Il salvataggio passa da localStorage: `riapri()` lo rilegge da zero, come una ricarica della pagina.
 * La rete la mette il file di test (`services/firestoreFintoTestUtils.ts`).
 */
import { act, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import * as auth from '../contexts/AuthContext';
import { SessionQueueGate } from '../components/desktop/SessionQueueGate';
import { settleSheetPanels, unmountSheet } from '../components/desktop/sheetPanelTestUtils';
import { getClassIdByName } from '../data/classMetadata';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import { rete } from '../services/firestoreFintoTestUtils';
import * as moduloVendita from '../services/sessionSale';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { _resetCharacterStorageForTests, flushCharacterStorage, getCharacter, upsertCharacter } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { safeSetItem } from '../utils/safeStorage';
import { activeSessionSlot, refreshSessionSlotsFromStorage, sessionMemberSlot } from '../utils/sessionMemberStorage';
import CharacterSheetPage from './CharacterSheetPage';

export const CODICE = 'TAVOLO01';
export const IO = 'giocatore-io';

let contenitore: HTMLDivElement;
let radice: Root | null = null;
let aperto = '';
/** `apriApp`: l'app intera al posto della sola scheda. */
let App: ComponentType | null = null;

/** Un guerriero con Forza +4 (competenza da esperto nelle armi da guerra al 1° livello, da maestro nel gruppo scelto al 5°). */
export function guerriero(extra: Partial<Character> = {}): Character {
    return prepareCharacterUpdate({
        ...createEmptyCharacter(), id: 'pg-prova', name: 'Valeros', classId: getClassIdByName('Fighter')!, classKeyAbility: 'str',
        abilityBaseScores: { str: 18, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
        currency: { pp: 0, gp: 0, sp: 0, cp: 0 }, equipment: [] as EquippedItem[],
        ...extra,
    } as Character);
}

/**
 * `COIN_GIFT_TIMEOUT_MS` di gmSession.ts: le attese di 20 secondi non partono, le fa scadere `assesta()`. Con l'app intera si fermano anche
 * quelle di 10 e 15 secondi dell'uscita e della sincronizzazione (`firebaseSync.ts`, `cloudSyncEngine.ts`).
 */
let fermate = [20000];
const attese = new Map<unknown, () => void>();
function fermaLeAttese() {
    const parti = globalThis.setTimeout;
    const annulla = globalThis.clearTimeout;
    attese.clear();
    vi.stubGlobal('setTimeout', (fn: () => void, ms?: number, ...resto: unknown[]) => {
        if (!fermate.includes(ms ?? 0)) return parti(fn, ms, ...resto);
        const id = parti(() => undefined, 0);
        attese.set(id, fn);
        return id;
    });
    vi.stubGlobal('clearTimeout', (id: ReturnType<typeof setTimeout>) => { attese.delete(id); annulla(id); });
}

let pagine = 0;
/**
 * `sessionSale.ts` tiene in memoria gli invii in viaggio, e una pagina ricaricata non li ricorda. Ogni pagina ne usa quindi una copia appena
 * caricata: il parametro nell'indirizzo la fa rileggere, mentre i moduli che importa restano gli stessi. `restoreAllMocks` rimette l'originale.
 */
async function venditaDaCapo() {
    const nuova = await import(/* @vite-ignore */ `../services/sessionSale?pagina=${++pagine}`) as Record<string, unknown>;
    for (const [nome, valore] of Object.entries(nuova)) {
        if (typeof valore === 'function') vi.spyOn(moduloVendita as unknown as Record<string, () => unknown>, nome).mockImplementation(valore as () => unknown);
    }
}

/**
 * I Web Locks del browser, uguali per tutte le sue schede. `tenuti`: quelli in uso; svuotarlo e' come chiudere la scheda che li teneva.
 * Come in Chrome, il lock si concede in un task a parte e la risposta arriva subito dopo il lavoro, prima che React ridisegni: concesso
 * nello stesso giro, `act` ridisegnerebbe in mezzo e la lista della vendita sembrerebbe svuotarsi dopo «annulla».
 */
function finestraLocks() {
    const tenuti = new Set<{ name: string; mode: LockMode }>();
    const task = () => new Promise(risolvi => setTimeout(risolvi, 0));
    return {
        tenuti,
        query: async () => { await task(); return { held: [...tenuti], pending: [] }; },
        async request(name: string, options: LockOptions, run: LockGrantedCallback) {
            await task();
            const mode = options.mode ?? 'exclusive';
            if ([...tenuti].some(l => l.name === name && (l.mode === 'exclusive' || mode === 'exclusive'))) {
                if (!options.ifAvailable) throw new Error(`Il finto non mette in fila le richieste di lock: ${name}`);
                return run(null);
            }
            const lock = { name, mode };
            tenuti.add(lock);
            try { return await run(lock); } finally { tenuti.delete(lock); }
        },
    };
}
export let locks = finestraLocks();
const locksVeri = Object.getOwnPropertyDescriptor(navigator, 'locks');
const metteLocks = (value: typeof locks | undefined) => Object.defineProperty(navigator, 'locks', { configurable: true, value });
/** Un browser senza Web Locks. */
export const senzaLocks = () => metteLocks(undefined);

/** Da chiamare in `beforeEach`. */
export function preparaPagina() {
    App = null;
    fermate = [20000];
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    fermaLeAttese();
    locks = finestraLocks();
    metteLocks(locks);
    localStorage.clear();
    sessionStorage.clear();
    safeSetItem('pf2e-language', 'it');
    refreshSessionSlotsFromStorage(null);
    _resetCharacterStorageForTests();
    rete.azzera();
    Element.prototype.scrollIntoView = () => undefined;
    vi.spyOn(auth, 'useAuth').mockImplementation(() => ({ user: rete.auth.currentUser, loading: false }) as ReturnType<typeof auth.useAuth>);
    contenitore = document.createElement('div');
    document.body.appendChild(contenitore);
}

/** Da chiamare in `afterEach`. */
export async function chiudiPagina() {
    if (radice) await unmountSheet(radice);
    radice = null;
    contenitore.remove();
    document.body.innerHTML = '';
    _resetCharacterStorageForTests();
    localStorage.clear();
    sessionStorage.clear();
    refreshSessionSlotsFromStorage(null);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (locksVeri) Object.defineProperty(navigator, 'locks', locksVeri);
    else Reflect.deleteProperty(navigator, 'locks');
}

/** Questo browser e' entrato al tavolo `CODICE` con il personaggio `pg`. */
export function entraInSessione(pg: Character) {
    const membro = { uid: IO, rollerName: pg.name, characterId: pg.id, characterName: pg.name, connected: true };
    rete.entra(IO);
    rete.scrivi(`gmSessions/${CODICE}`, { gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 0, monsters: [] });
    rete.crea(`gmSessions/${CODICE}/members/${IO}`, membro);
    activeSessionSlot().write(JSON.stringify({ code: CODICE, uid: IO, gm: false }));
    sessionMemberSlot().write(JSON.stringify(membro));
}

/** Un altro giocatore seduto allo stesso tavolo. */
export function siede(uid: string, nome: string) {
    rete.crea(`gmSessions/${CODICE}/members/${uid}`, { uid, rollerName: nome, characterId: `pg-${uid}`, characterName: nome, connected: true });
}

/** La memoria dell'accesso e delle sincronizzazioni, che una pagina ricaricata non ha. */
async function accessoDaCapo() {
    const [sync, oggetti, mostri, incontri] = await Promise.all([import('../services/firebaseSync'), import('../services/gmItemLibraryCloud'), import('../services/gmMonstersCloud'), import('../services/gmEncounterLibrary')]);
    sync._resetFirebaseSyncForTests();
    sync._resetSyncThrottleForTests();
    oggetti._resetGMLibrarySyncForTests();
    mostri._resetGMMonstersSyncForTests();
    incontri._resetGMEncountersSyncForTests();
}

/**
 * L'app intera (`App.tsx`) a questo indirizzo, con l'accesso vero: entra ed esce chi preme i pulsanti, o `rete.accede` / `rete.esce` da
 * un'altra scheda. Il file di test deve sostituire `utils/pwaUpdates`, che esiste solo nel build.
 */
export async function apriApp(indirizzo: string) {
    if (vi.isMockFunction(auth.useAuth)) vi.mocked(auth.useAuth).mockRestore();
    fermate = [10000, 15000, 20000];
    aperto = indirizzo;
    App = (await import('../App')).default;
    await accessoDaCapo();
    await monta();
}

/** Un'altra persona, dal suo computer: browser vuoto, stessa rete. Poi si apre l'app con `apriApp`. */
export async function altroBrowser() {
    if (radice) await unmountSheet(radice);
    radice = null;
    document.body.innerHTML = '';
    contenitore = document.createElement('div');
    document.body.appendChild(contenitore);
    rete.ricarica();
    rete.auth.currentUser = null;
    localStorage.clear();
    sessionStorage.clear();
    safeSetItem('pf2e-language', 'it');
    refreshSessionSlotsFromStorage(null);
    window.dispatchEvent(new Event('pf2e-session'));
    _resetCharacterStorageForTests();
}

async function monta() {
    radice = createRoot(contenitore);
    const Intera = App;
    if (Intera) {
        await act(async () => { radice!.render(<MemoryRouter initialEntries={[aperto]}><LanguageProvider><Intera /></LanguageProvider></MemoryRouter>); });
        await assesta();
        return;
    }
    await act(async () => {
        radice!.render(
            <MemoryRouter initialEntries={[`/sheet/${aperto}`]}><LanguageProvider><DiceRollerProvider>
                <SessionQueueGate />
                <Routes><Route path="/sheet/:id" element={<CharacterSheetPage />} /></Routes>
            </DiceRollerProvider></LanguageProvider></MemoryRouter>,
        );
    });
    await assesta();
}

/** Salva `pg` e apre la sua scheda. */
export async function apriScheda(pg: Character) {
    upsertCharacter(pg, { immediate: true });
    aperto = pg.id;
    await monta();
}

/**
 * I tiri in invio (`sending` di `gmSession.ts`): una pagina ricaricata non li ricorda e rimanda quelli rimasti in coda, mentre qui quel tiro
 * resterebbe «in invio» per sempre, perche' `rete.ricarica()` ne ha fermato la risposta. La memoria e' privata del modulo: si raggiunge dalla
 * domanda che `flushSessionRolls` le fa prima di mandare ogni tiro. La risposta «si', lo sto gia' mandando» fa si' che qui non parta niente.
 */
async function tiriDaCapo() {
    if (!localStorage.getItem('pf2e-session-roll-outbox')) return;
    const { OUTBOX, flushSessionRolls } = await import('../services/gmSession');
    const inCoda = new Set((JSON.parse(localStorage.getItem(OUTBOX) ?? '[]') as { roll: { id: string } }[]).map(q => q.roll.id));
    const vero = Map.prototype.has;
    const spia = vi.spyOn(Map.prototype, 'has').mockImplementation(function (this: Map<unknown, unknown>, chiave: unknown) {
        if (!inCoda.has(chiave as string)) return vero.call(this, chiave);
        this.delete(chiave);
        return true;
    });
    try { flushSessionRolls(); } finally { spia.mockRestore(); }
}

/**
 * Ricarica la pagina: la scheda riparte da quello che c'e' in localStorage, chi aspettava una risposta del server non la riceve piu' e la
 * vendita non ricorda gli invii in viaggio. Il browser libera i lock della pagina (qui tutti: quelli di un'altra scheda non si distinguono).
 */
export async function riapri() {
    flushCharacterStorage();
    await unmountSheet(radice!);
    attese.clear();
    rete.ricarica();
    await tiriDaCapo();
    locks.tenuti.clear();
    await venditaDaCapo();
    if (App) await accessoDaCapo();
    _resetCharacterStorageForTests();
    refreshSessionSlotsFromStorage(null);
    await monta();
}

/** Passa alla scheda di un altro personaggio senza ricaricare: le risposte del server in arrivo si ricevono ancora. */
export async function apriAltra(id: string) {
    aperto = id;
    await unmountSheet(radice!);
    await monta();
}

/**
 * Lascia finire pannelli pigri, promesse e avvisi della rete. Un avviso arriva con un giro di timer e puo' farne partire un altro; il limite
 * serve quando il server rifiuta sempre e l'app ritenta senza fine.
 */
async function posa() {
    await settleSheetPanels();
    await act(async () => {
        let giri = 0;
        do await new Promise(risolvi => setTimeout(risolvi, 0)); while (rete.avvisiInArrivo > 0 && ++giri < 6);
    });
}
/** Come `posa`; se una risposta si e' persa passano anche i 20 secondi dopo i quali l'app smette di aspettarla. */
export async function assesta() {
    await posa();
    if (!rete.rispostaPersa || attese.size === 0) return;
    rete.rispostaPersa = false;
    await scadono();
}
/** Passano i secondi dopo i quali l'app smette di aspettare. */
export async function scadono() {
    const scadute = [...attese.values()];
    attese.clear();
    await act(async () => { scadute.forEach(fn => fn()); });
    await posa();
}

/** Il personaggio salvato in questo browser. */
export const salvato = (id = aperto) => getCharacter(id)!;

export const testoPagina = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
export const tutti = <T extends HTMLElement>(selettore: string, dentro: ParentNode = document.body) => [...dentro.querySelectorAll<T>(selettore)];
export function uno<T extends HTMLElement>(selettore: string, dentro: ParentNode = document.body): T {
    const trovato = dentro.querySelector<T>(selettore);
    if (!trovato) throw new Error(`Non c'e' ${selettore}`);
    return trovato;
}

/** Il primo elemento che contiene questo testo; se manca la prova si ferma. */
export function conTesto<T extends HTMLElement>(selettore: string, testo: string, dentro: ParentNode = document.body): T {
    const trovato = tutti<T>(selettore, dentro).find(n => n.textContent!.includes(testo));
    if (!trovato) throw new Error(`Nessun ${selettore} con «${testo}»`);
    return trovato;
}

/** Preme un pulsante come il giocatore: se e' spento la prova si ferma. */
export async function premi(bersaglio: string | HTMLElement, dentro: ParentNode = document.body) {
    const elemento = typeof bersaglio === 'string' ? uno(bersaglio, dentro) : bersaglio;
    if ((elemento as HTMLButtonElement).disabled) throw new Error(`Pulsante spento: ${elemento.textContent || elemento.getAttribute('aria-label')}`);
    await act(async () => { elemento.click(); });
    await assesta();
}

/** Il pulsante con questo testo (o questa etichetta). */
export function pulsante(testo: string | RegExp, dentro: ParentNode = document.body): HTMLButtonElement {
    const va = (s: string | null) => s !== null && (typeof testo === 'string' ? s.replace(/\s+/g, ' ').trim() === testo : testo.test(s));
    const trovato = tutti<HTMLButtonElement>('button', dentro).find(b => va(b.textContent) || va(b.getAttribute('aria-label')));
    if (!trovato) throw new Error(`Nessun pulsante «${testo}»`);
    return trovato;
}

/** Scrive in un campo o sceglie una voce: passa dal setter nativo, cosi' React se ne accorge. */
export async function scrivi(campo: HTMLInputElement | HTMLSelectElement, valore: string) {
    if (campo instanceof HTMLSelectElement && ![...campo.options].some(o => o.value === valore)) throw new Error(`Voce assente: ${valore}`);
    const prototipo = campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    await act(async () => {
        Object.getOwnPropertyDescriptor(prototipo, 'value')!.set!.call(campo, valore);
        campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    });
}

export const scheda = (tab: string) => premi(`[data-testid="tab-${tab}"]`);

/** Le monete scritte nella scheda Equipaggiamento, in rame. */
export function monete(): number {
    const [pp, gp, sp, cp] = ['pp', 'gp', 'sp', 'cp'].map(tipo => Number(uno(`.currency-type.${tipo}`).parentElement!.querySelector('.currency-amount')!.textContent));
    return pp * 1000 + gp * 100 + sp * 10 + cp;
}
