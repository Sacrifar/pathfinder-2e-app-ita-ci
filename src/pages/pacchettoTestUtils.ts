/**
 * Aiuto per le prove sul «Pacchetto personalizzato»: apre la finestra dalla pagina iniziale o dalla scheda, compila i campi degli editor per
 * etichetta e li rilegge tutti, cosi' il confronto dopo la ricarica e' campo per campo. I `vi.mock` della rete e di `utils/pwaUpdates`
 * restano nel file di prova, come per schedaVeraTestUtils.
 */
import { act } from 'react';
import { vi } from 'vitest';

import { clearArmedModifiers } from '../utils/optionalRollStore';
import { resetCustomGearCache } from '../utils/customGear';
import { resetCustomPackCache } from '../utils/customPack';
import { resetCustomPetsCache } from '../utils/customPets';
import { _resetSafeStorageForTests } from '../utils/safeStorage';
import { numeri, type Numeri } from './numeriSchedaTestUtils';
import { apriApp, assesta, conTesto, premi, preparaPagina, pulsante, riapri, salvato, scheda, tutti, uno } from './schedaVeraTestUtils';

type Campo = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
/** Le voci di un modulo, per etichetta: il testo scritto o la voce scelta come si legge, `true`/`false` per le spunte. */
export type Voci = Record<string, string | boolean>;

/** La memoria delle tre librerie, che una pagina ricaricata non ha. */
export function dimenticaLibrerie() {
    resetCustomPackCache();
    resetCustomGearCache();
    resetCustomPetsCache();
}

/** Da chiamare in `beforeEach`. */
export function preparaPacchetto() {
    preparaPagina();
    dimenticaLibrerie();
    _resetSafeStorageForTests();
    clearArmedModifiers();
    vi.stubGlobal('confirm', vi.fn(() => true));
    vi.stubGlobal('alert', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
}
/**
 * Da chiamare dopo `chiudiPagina`, nello STESSO `afterEach`: Vitest esegue gli `afterEach` al contrario, quindi scritto in uno a parte girerebbe
 * prima. Col disco ancora pieno resetCustomPackCache() avvisa chi ascolta, che rilegge il pacchetto e rimette le sue classi in
 * `classProgressions`: restano ai file dopo dello stesso processo (gameRuleValidator.ratchet rosso).
 */
export function pulisciPacchetto() {
    dimenticaLibrerie();
    _resetSafeStorageForTests();
}

export const finestra = () => uno('.custom-pack-modal');
const linguetta = (nome: string) => tutti<HTMLButtonElement>('.custom-pack-modal [role=tab]').find(b => b.textContent!.replace(/\(\d+\)/, '').trim() === nome)
    ?? (() => { throw new Error(`Nessuna linguetta «${nome}»`); })();

/** Dalla pagina iniziale: «Pacchetto personalizzato» e poi le linguette indicate. */
export async function apriPacchetto(...linguette: string[]) {
    await apriApp('/');
    await dallaPaginaIniziale(...linguette);
}
async function dallaPaginaIniziale(...linguette: string[]) {
    await premi(pulsante('Pacchetto personalizzato'));
    await vaiA(...linguette);
}
export async function vaiA(...linguette: string[]) {
    for (const nome of linguette) await premi(linguetta(nome));
}
/** Dalla scheda: Menu → «Pacchetto personalizzato». */
export async function apriDallaScheda(...linguette: string[]) {
    await premi(pulsante('Menu'));
    await premi(pulsante('Pacchetto personalizzato'));
    await vaiA(...linguette);
}
export const chiudi = () => premi('.custom-pack-modal .modal-close');
/** Apre una casella del piano dei livelli e sceglie la voce con questo nome dal selettore che si apre. */
export async function scegliNelPiano(casella: string, nome: string) {
    await premi(`[data-choice-id="${casella}"]`);
    const selettore = tutti('.selection-modal').at(-1)!;
    const cerca = selettore.querySelector<HTMLInputElement>('input[type=text]');
    if (cerca) await scriviNel(cerca, nome);
    await premi(conTesto('.browser-item, .selection-list-item', nome, selettore));
    await premi('.modal-btn-primary', selettore);
}
/** I numeri della scheda Armi e le voci di resistenze, debolezze e immunita' della scheda Difesa. */
export async function leggiScheda(): Promise<Numeri & { difese: string[] }> {
    await scheda('weapons');
    const n = numeri();
    await scheda('defense');
    return { ...n, difese: tutti('.resistance-item').map(r => `${uno('.resistance-type', r).textContent!.trim()} ${r.querySelector('.resistance-value')?.textContent ?? ''}`.trim()) };
}
/** Quello che si legge nella casella del piano. */
export const nelPiano = (casella: string) => uno('.choice-value', uno(`[data-choice-id="${casella}"]`)).textContent!.trim();
/**
 * Limite delle prove lunghe della scheda: da sole durano 4-8 secondi, col PC carico piu' dei 20 comuni. Una prova scaduta continua a girare e
 * fa cadere anche quelle dopo.
 */
export const LUNGHE = { timeout: 60_000 };
/** Porta il personaggio al livello `n` coi pulsanti + e − della barra in alto. */
export async function alLivello(n: number) {
    for (let ora = salvato().level; ora !== n; ora += ora < n ? 1 : -1) await premi(tutti('.topbar-right .level-btn')[Number(ora < n)]);
}

/** Ricarica la pagina iniziale e riapre la finestra: tutto quello che si legge viene dal disco. */
export async function ricaricaPacchetto(...linguette: string[]) {
    await ricarica();
    await dallaPaginaIniziale(...linguette);
}
/** Ricarica la pagina aperta, comprese le librerie personalizzate. */
export async function ricarica() {
    dimenticaLibrerie();
    await riapri();
}

/** La riga dell'elenco con questo nome, scritto per intero. */
export function riga(nome: string): HTMLElement {
    const trovata = righe().find(r => uno('strong', r).textContent === nome);
    if (!trovata) throw new Error(`Nessuna riga «${nome}»: ${nomi().join(', ')}`);
    return trovata;
}
const righe = () => tutti('.custom-pack-modal .cpm-row');
/** I nomi negli elenchi aperti, in ordine. */
export const nomi = () => righe().map(r => uno('strong', r).textContent!);
export const modifica = (nome: string) => premi(pulsante('Modifica', riga(nome)));
export const elimina = (nome: string) => premi(pulsante('Elimina', riga(nome)));
export const copia = (nome: string) => premi(pulsante('Copia', riga(nome)));
export const nuovo = () => premi(pulsante('+ Nuovo'));
export const editor = () => uno('.cpm-editor');
export const salva = () => premi(pulsante('Salva', editor()));

/**
 * Il riquadro di un campo, quando la stessa etichetta torna piu' volte: un effetto («Bonus»), un privilegio, il materiale di un'arma.
 * Due riquadri uguali di seguito si distinguono col numero: «Bonus», «Bonus 2».
 */
const RIQUADRI = '.cpm-effect, .cmat-activation, .cpm-req-row, .custom-item-entry, .cmat-kind';
function nomeRiquadro(r: HTMLElement): string {
    if (r.matches('.cmat-kind')) return '';
    const pari = [...r.parentElement!.children].filter(f => f.className === r.className && titolo(f) === titolo(r));
    const n = pari.indexOf(r);
    return `${titolo(r)}${n ? ` ${n + 1}` : ''} > `;
}
function titolo(r: Element): string {
    if (r.matches('.cmat-activation, [data-testid=custom-activation]')) return 'Attivazione';
    if (r.matches('[data-testid=custom-modifier]')) return 'Modificatore';
    if (r.matches('.cpm-effect:not([data-kind])')) return 'Privilegio';
    return r.querySelector('strong, .cpm-req-type')?.textContent ?? '';
}
/** L'etichetta del campo, preceduta dai riquadri che lo contengono: solo quelli dentro `modulo`. */
function etichetta(campo: Campo, modulo: ParentNode): string {
    const propria = campo.getAttribute('aria-label') ?? campo.closest('label')?.textContent
        ?? (campo.id ? document.querySelector(`label[for="${campo.id}"]`)?.textContent : '') ?? '';
    let prima = '';
    for (let r = campo.closest<HTMLElement>(RIQUADRI); r && r !== modulo && modulo.contains(r); r = r.parentElement!.closest<HTMLElement>(RIQUADRI)) {
        // Le etichette dei blocchi di un materiale hanno gia' il titolo; gli effetti che contengono no
        prima = r.matches('.cmat-kind') ? (prima ? `${uno('legend', r).textContent}: ${prima}` : '') : nomeRiquadro(r) + prima;
    }
    return (prima + propria.trim()).replace(/\s+/g, ' ');
}
/** I comandi che aggiungono righe o cercano: non sono campi della voce. */
const COMANDI = '[type=search], [type=file], .cpm-add-effect select, .cpm-add-effect input, [data-testid=custom-scroll-builder] input, #custom-item-pay, #custom-item-library';
function campi(dentro: ParentNode): Map<string, Campo> {
    const trovati = new Map<string, Campo>();
    for (const campo of dentro.querySelectorAll<Campo>('input, select, textarea')) {
        if (campo.matches(COMANDI)) continue;
        const nome = etichetta(campo, dentro);
        let chiave = nome;
        for (let n = 2; trovati.has(chiave); n++) chiave = `${nome} ${n}`;
        trovati.set(chiave, campo);
    }
    return trovati;
}
const valore = (c: Campo): string | boolean => c instanceof HTMLSelectElement ? c.options[c.selectedIndex]?.textContent ?? ''
    : c.type === 'checkbox' ? (c as HTMLInputElement).checked : c.value;

/** Tutti i campi del modulo come si leggono. `escludi` toglie le griglie controllate a parte. */
export function letti(dentro: ParentNode = editor(), escludi?: RegExp): Voci {
    return Object.fromEntries([...campi(dentro)].filter(([nome]) => !escludi?.test(nome)).map(([nome, c]) => [nome, valore(c)]));
}

async function scriviNel(campo: Campo, testo: string) {
    const prototipo = campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype
        : campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    await act(async () => {
        Object.getOwnPropertyDescriptor(prototipo, 'value')!.set!.call(campo, testo);
        campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    });
}
export function campo(nome: string, dentro: ParentNode = editor()): Campo {
    const trovato = campi(dentro).get(nome);
    if (!trovato) throw new Error(`Nessun campo «${nome}»: ${[...campi(dentro).keys()].join(' | ')}`);
    return trovato;
}
/** Scrive o sceglie ogni voce, in ordine: una scelta puo' far comparire i campi che seguono. */
export async function compila(voci: Voci, dentro: ParentNode = editor()) {
    for (const [nome, v] of Object.entries(voci)) {
        const c = campo(nome, dentro);
        if (typeof v === 'boolean') {
            if ((c as HTMLInputElement).checked !== v) await act(async () => { c.click(); });
        } else if (c instanceof HTMLSelectElement) {
            const scelta = [...c.options].find(o => o.textContent === v);
            if (!scelta) throw new Error(`«${nome}» non offre «${v}»: ${[...c.options].map(o => o.textContent).join(' | ')}`);
            await scriviNel(c, scelta.value);
        } else await scriviNel(c, v);
    }
}
/** Un tasto alla volta, dal campo vuoto, rileggendo ogni volta quello che il campo mostra. */
export async function digita(nome: string, testo: string, dentro: ParentNode = editor()) {
    await scriviNel(campo(nome, dentro), '');
    for (const tasto of testo) await scriviNel(campo(nome, dentro), (campo(nome, dentro) as HTMLInputElement).value + tasto);
}

/** Aggiunge un effetto e compila i suoi campi; il riquadro prende il nome del tipo. `dentro`: un modulo, o l'elenco stesso se ce n'e' piu' d'uno. */
export async function effetto(tipo: string, voci: Voci = {}, dentro: HTMLElement = editor()) {
    const elenco = dentro.matches('.cpm-effects') ? dentro : uno('.cpm-effects', dentro);
    const scelta = uno<HTMLSelectElement>('.cpm-add-effect select', elenco);
    await scriviNel(scelta, [...scelta.options].find(o => o.textContent === tipo)!.value);
    await premi(pulsante('Aggiungi effetto', elenco));
    await compila(voci, tutti('.cpm-effect', elenco).at(-1)!);
}
/** Cerca un incantesimo nel riquadro, in italiano o in inglese, e lo sceglie: l'elenco lo mostra col nome italiano. */
export async function scegliIncantesimo(cercato: string, italiano: string, dentro: ParentNode) {
    await scriviNel(uno<HTMLInputElement>('input[type=search]', dentro), cercato);
    const voce = tutti('.cpm-spell-results button', dentro).find(b => b.textContent!.startsWith(`${italiano} (`));
    if (!voce) throw new Error(`Nessun incantesimo «${italiano}» cercando «${cercato}»`);
    await premi(voce);
}
export const ultimoEffetto = (dentro: ParentNode = editor()) => tutti('.cpm-effect[data-kind]', dentro).at(-1)!;

/** Il file scelto con «Importa pacchetto». */
export async function importa(testo: string) {
    const scelta = uno<HTMLInputElement>('[data-testid=cpm-import-input]');
    Object.defineProperty(scelta, 'files', { configurable: true, value: [new File([testo], 'pacchetto.json', { type: 'application/json' })] });
    await act(async () => { scelta.dispatchEvent(new Event('change', { bubbles: true })); });
    await assesta();
}
/** Il testo del file che `azione` fa scaricare. */
export async function scaricato(azione: () => Promise<unknown>): Promise<string> {
    let file: Blob | undefined;
    const crea = vi.spyOn(URL, 'createObjectURL').mockImplementation(b => { file = b as Blob; return 'blob:prova'; });
    const revoca = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await azione();
    if (clic.mock.calls.length !== 1) throw new Error('Il file non si scarica');
    for (const finto of [crea, revoca, clic]) finto.mockRestore();
    return file!.text();
}
export const esporta = () => scaricato(() => premi(pulsante('Esporta pacchetto')));
