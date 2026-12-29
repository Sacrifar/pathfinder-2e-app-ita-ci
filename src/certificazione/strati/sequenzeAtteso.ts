/**
 * L'atteso delle sequenze: uno stato tenuto a mano come lo terrebbe chi gioca con il manuale aperto. Nessuna regola viene dall'app.
 * Fonti (Player Core, «PC», con le righe del .txt per Codex):
 * - bonus e penalità dello stesso tipo: vale il migliore e il peggiore, quelli senza tipo si sommano (PC p. 10 e 400-401, r. 612-618);
 * - condizioni e ciò che portano: PC p. 442-447, in oracolo/condizioni.ts, già controllate a parte;
 * - PF temporanei: si perdono per primi, una sola fonte per volta, la cura non li tocca (PC p. 410, r. 31530-31546);
 * - Morente, Ferito, Condannato, Privo di Sensi (PC p. 411-412, r. 31620-31720, e conditions/dying|wounded|doomed|unconscious.json);
 * - Risucchiato: si perdono livello × valore PF, attuali e massimi, e quando scende i PF persi non tornano (PC p. 443, r. 33996-34012);
 * - resistenze dello stesso tipo: vale la più alta (PC p. 408, r. 31415);
 * - inizio del turno: le durate in round calano di 1 e a 0 l'effetto finisce; fine del turno: Spaventato cala di 1 (PC p. 435-436,
 *   r. 33452-33512); lo scudo resta alzato fino all'inizio del turno dopo (PC p. 419, r. 32248-32253);
 * - riposo: PF pari a Cos (minimo 1) × livello, Risucchiato e Condannato calano di 1, Affaticato finisce, tornano slot, punti
 *   focalizzazione e usi al giorno (PC p. 439, r. 33745-33775, e p. 442-447);
 * - oggetto rotto: PF pari o sotto la soglia di rottura, niente bonus (PC p. 269-270, r. 20721-20728 e 20760-20766).
 */
import { CONDIZIONI, espandi } from '../oracolo/condizioni';
import { totale, type Modificatore } from '../oracolo/modificatori';
import { profilo, type Contesto, type Profilo } from '../oracolo/profili';
import type { Arma, Armatura, Caratteristica } from '../oracolo/tipi';

export type TipoBonus = Modificatore['tipo'];
export type Bersaglio = 'ac' | 'fortitude' | 'reflex' | 'will' | 'all-saves' | 'perception' | 'attack' | 'strike-attack' | 'dex-attack' | 'damage' | 'skill-*' | `skill:${string}`;
/** `durata`: i round che restano; `intera`: quelli di partenza, se ne è già passato qualcuno. */
export interface Bonus { nome: string; tipo: TipoBonus; valore: number; su: Bersaglio; durata?: number; intera?: number }

/** Armatura indossata e armi in mano, per nome inglese, coi dati grezzi degli oggetti. */
export interface Addosso { armatura?: Armatura; armi?: Record<string, Arma> }
/** Un personaggio come lo ricalcola l'oracolo a un livello e con un equipaggiamento: le basi su cui poggiano bonus e condizioni. */
export interface Calcolata {
    contesto: Contesto;
    assoluti: Record<string, number>;
    sapienze: number[];
    /** Quanto di ogni numero viene da ciò che si ha addosso, come bonus di oggetto: armatura, rune di potenziamento e di resilienza. */
    diOggetto: Record<string, number>;
    /** Numeri che la scheda mostra e l'oracolo non sa ricalcolare per questo personaggio (un talento che tocca ogni Colpo): si dichiarano. */
    ignote: string[];
    /** È la configurazione di partenza: stesso livello, niente addosso. */
    casa: boolean;
}

/** Un minuto: ciò che dura di meno non arriva alla fine dell'incontro (docs/DECISIONI-UTENTE.md, «Fine incontro»). */
const MINUTO = 10;

/** Ciò che la scheda mostra in un momento. `null`: il bonus non ha una durata scritta. */
export interface Vista {
    valori: Record<string, number>;
    condizioni: Record<string, number | true>;
    portate: string[];
    bonus: Record<string, number | null>;
    /** Gli effetti della libreria accesi, col nome inglese dei dati. */
    effetti: string[];
    morto: boolean;
}

/** Un effetto della libreria come lo dice la descrizione del suo oggetto o incantesimo. */
export interface Effetto {
    nome: string;
    righe: Pick<Bonus, 'tipo' | 'valore' | 'su'>[];
    temporanei?: number;
    resistenze?: Record<string, number>;
    debolezze?: Record<string, number>;
    /** Condizioni che durano quanto l'effetto. */
    porta?: Record<string, number>;
    /** Bonus di stato alla Velocità, in piedi. */
    velocita?: number;
    taglia?: string;
    /** Danno subito quando comincia, senza passare dai PF temporanei di dopo. */
    danno?: number;
}

/** Le condizioni che nel manuale hanno sempre un valore (PC p. 442-447). */
const CON_VALORE = new Set(['clumsy', 'doomed', 'drained', 'dying', 'enfeebled', 'frightened', 'sickened', 'slowed', 'stunned', 'stupefied', 'wounded']);
/** Il valore di Morente a cui si muore, senza talenti (PC p. 411). */
const MORTE = 4;

type Tiro = Extract<Profilo, { genere: 'prova' | 'cd' | 'danno' }>;

function riguarda(su: Bersaglio, p: Tiro, k: string): boolean {
    const ha = (e: Tiro['etichette'][number]) => p.etichette.includes(e);
    switch (su) {
        case 'all-saves': return ha('save');
        case 'attack': return ha('attack');
        case 'strike-attack': return p.genere === 'prova' && ha('strike');
        // Vale solo tirando con la Destrezza: `atteso` lo toglie dall'opzione con la Forza
        case 'dex-attack': return ha('attack') && p.opzioni.includes('dex');
        case 'damage': return p.genere === 'danno';
        case 'skill-*': return ha('skill');
        default: return su.startsWith('skill:') ? k === su : ha(su as Tiro['etichette'][number]);
    }
}

export class Modello {
    readonly condizioni = new Map<string, number>();
    bonus: Bonus[] = [];
    /** Tipo di danno → resistenza che conta. Si legge nella scheda Difesa solo negli scenari che la toccano. */
    resistenze: Record<string, number> = {};
    /** Quelle scritte a mano o da un bonus acceso, prima di confrontarle con gli effetti. */
    resistenzeProprie: Record<string, number> = {};
    /** Effetti accesi che non cambiano prove, CD o danni (una resistenza): si vede la carta e basta. */
    carte: string[] = [];
    effetti: Effetto[] = [];
    /** L'effetto da cui vengono i PF temporanei rimasti: quando finisce se li porta via (PC p. 410). */
    private daEffetto?: Effetto;
    pf: number;
    temporanei: number;
    /** I valori senza bonus né condizioni. `undefined`: la chiave si vede ma l'oracolo non la sa ricalcolare per questa configurazione. */
    private base: Record<string, number | undefined>;
    private pulite: ReadonlySet<string>;
    private readonly casa: Contesto;
    addosso: Addosso = {};
    private diOggetto: Record<string, number> = {};
    private ignote: string[] = [];
    /** Bonus degli oggetti investiti: valgono come effetti ma non hanno una carta. */
    fissi: Effetto[] = [];

    // Ciò che si legge fuori dalla testata, solo negli scenari che lo chiedono: ogni voce ha la sua lettura e il suo atteso.
    readonly osserva = new Map<string, { leggi: () => Promise<unknown>; atteso: () => unknown }>();
    /** Rango → slot spesi. */
    slotUsati: Record<string, number> = {};
    fuoco: number;
    risorse: Record<string, { resta: number; max: number; quando: 'daily' | 'per-encounter' }> = {};
    zaino: Record<string, number> = {};
    scudo?: { pf: number; max: number; soglia: number; bonus: number; alzato: boolean };
    /** Bacchette e pergamene con un incantesimo dentro. Una bacchetta lancia una volta al giorno (GM Core, «Wands», r. 17070-17085). */
    lanci: Record<string, { resta: number; max: number; ogniGiorno: boolean; sovraccarica?: boolean; rotta?: boolean }> = {};
    /** Le cariche del bastone preparato oggi, pari al rango dello slot più alto (GM Core, «Staves», r. 16698-16718). */
    bastone?: { cariche: number; max: number };

    /**
     * `iniziale` è la scheda a riposo. `pulite` sono le chiavi il cui valore di partenza l'oracolo ha ricalcolato da solo: lì non ci sono bonus
     * di tipo nascosti che un bonus acceso potrebbe non superare. Sulle altre un bonus con tipo non si giudica (`nonGiudicate`).
     */
    constructor(public c: Contesto, readonly iniziale: Vista, private readonly puliteDiCasa: ReadonlySet<string>, readonly fuocoMax = 0) {
        this.casa = c;
        this.base = iniziale.valori;
        this.pulite = puliteDiCasa;
        this.pf = iniziale.valori.pf;
        this.temporanei = iniziale.valori.temporaryHP;
        this.fuoco = fuocoMax;
    }

    /**
     * Cambiano le basi (livello, armatura, armi). Fuori dalla configurazione di partenza conta solo ciò che l'oracolo ricalcola: il resto si
     * vede ma non si giudica, e tornati a casa deve tornare com'era.
     */
    nuovaBase(s: Calcolata) {
        this.c = s.contesto;
        this.diOggetto = s.diOggetto;
        this.ignote = s.casa ? [] : s.ignote;
        if (s.casa) {
            this.base = this.iniziale.valori;
            this.pulite = this.puliteDiCasa;
            return;
        }
        const sapienza = (k: string) => /^skill:.+-lore$/.test(k);
        const base: Record<string, number | undefined> = Object.fromEntries(s.ignote.map(k => [k, undefined]));
        for (const [k, v] of Object.entries(this.iniziale.valori)) {
            // Le Sapienze (Int) non dipendono dall'equipaggiamento; a un altro livello possono essere altre
            if (sapienza(k)) { if (!this.altrove) base[k] = v; } else base[k] = undefined;
        }
        this.base = { ...base, ...s.assoluti, livello: s.contesto.livello };
        if (this.base.maxHP === undefined) throw new Error('PF massimi non ricalcolati');
        this.pulite = new Set([...Object.keys(s.assoluti), ...[...this.puliteDiCasa].filter(k => sapienza(k) && !this.altrove)]);
    }
    /** A un livello diverso da quello di partenza. */
    get altrove() { return this.c.livello !== this.casa.livello; }

    get scudoRotto() { return !!this.scudo && this.scudo.pf <= this.scudo.soglia; }

    // ---------- Condizioni ----------

    private ha = (s: string) => this.condizioni.get(s) ?? 0;
    /** Tutte le condizioni in corso, con quelle portate da altre. */
    effettive() {
        const out = new Map<string, number>();
        const tutte = [...this.condizioni, ...this.effetti.flatMap(e => Object.entries(e.porta ?? {}))];
        for (const [s, v] of tutte) for (const [k, x] of espandi(s, v)) out.set(k, Math.max(out.get(k) ?? 0, x));
        return out;
    }
    get soglia() { return MORTE - this.ha('doomed'); }
    get morto() { return this.soglia <= 0 || this.ha('dying') >= this.soglia; }
    get massimo() { return this.base.maxHP! + this.variazioneMassimo(); }
    private variazioneMassimo() {
        return [...this.effettive()].reduce((n, [s, v]) => n + (CONDIZIONI[s].pfMassimi?.(v, this.c) ?? 0), 0);
    }

    metti(s: string, valore = 1) {
        if (!CONDIZIONI[s]) throw new Error('Condizione fuori dal manuale ' + s);
        // PC p. 412: chi diventa Morente da Ferito aggiunge il valore di Ferito. Oltre la soglia si è morti: il numero non sale più.
        const v = s === 'dying' && !this.ha('dying') ? Math.min(Math.max(1, this.soglia), valore + this.ha('wounded')) : valore;
        // PC p. 442: la stessa condizione presa due volte vale una volta sola, al valore più alto.
        this.grado(s, Math.max(this.ha(s), v));
    }

    grado(s: string, v: number) {
        const prima = this.ha(s);
        this.condizioni.set(s, v);
        if (s === 'drained' && v > prima) this.pf = Math.max(0, this.pf - Math.max(1, this.c.livello) * (v - prima));
    }

    togli(s: string) {
        if (!this.condizioni.has(s)) throw new Error('Condizione assente ' + s);
        const prono = this.effettive().has('prone');
        this.condizioni.delete(s);
        if (s === 'dying') {
            this.condizioni.set('wounded', this.ha('wounded') + 1);
            if (this.pf === 0) this.condizioni.set('unconscious', 1);
        }
        // Prono è una posizione: chi si sveglia resta a terra (PC p. 412, unconscious.json)
        if ((s === 'dying' || s === 'unconscious') && prono && !this.effettive().has('prone')) this.condizioni.set('prone', 1);
    }

    private sveglia() {
        if (this.condizioni.has('dying')) this.togli('dying');
        if (this.condizioni.has('unconscious')) this.togli('unconscious');
    }

    // ---------- Effetti della libreria ----------

    /** I PF temporanei hanno una fonte sola: chi ne ha già tiene i più alti (la scelta spetta a chi gioca, PC p. 410). */
    attiva(e: Effetto) {
        this.effetti.push(e);
        if (e.danno) this.danno(e.danno);
        if ((e.temporanei ?? 0) > this.temporanei) {
            this.temporanei = e.temporanei!;
            this.daEffetto = e;
        }
        this.difese();
    }

    finisce(nome: string) {
        const e = this.effetti.find(x => x.nome === nome);
        if (!e) throw new Error('Effetto non acceso ' + nome);
        this.effetti = this.effetti.filter(x => x !== e);
        if (this.daEffetto === e) {
            this.temporanei = 0;
            this.daEffetto = undefined;
        }
        this.difese();
    }

    /** I PF temporanei scritti a mano sostituiscono quelli di prima, di qualunque fonte. */
    scriviTemporanei(n: number) {
        this.temporanei = n;
        this.daEffetto = undefined;
    }

    /** Resistenza e debolezza per tipo: vale la più alta. Un tipo già guardato resta da guardare anche quando torna a zero. */
    debolezze: Record<string, number> = {};
    difese() {
        const massimi = (gia: Record<string, number>, fonti: (Record<string, number> | undefined)[]) => {
            const out = Object.fromEntries(Object.keys(gia).map(t => [t, 0]));
            for (const f of fonti) for (const [t, v] of Object.entries(f ?? {})) out[t] = Math.max(out[t] ?? 0, v);
            return out;
        };
        this.resistenze = massimi(this.resistenze, [this.resistenzeProprie, ...this.effetti.map(e => e.resistenze)]);
        this.debolezze = massimi(this.debolezze, this.effetti.map(e => e.debolezze));
    }

    private get accesi(): Bonus[] {
        const scudo: Bonus[] = this.scudo?.alzato && !this.scudoRotto ? [{ nome: 'scudo alzato', tipo: 'circumstance', valore: this.scudo.bonus, su: 'ac' }] : [];
        return [...this.bonus, ...scudo, ...[...this.effetti, ...this.fissi].flatMap(e => e.righe.map(r => ({ nome: e.nome, ...r })))];
    }

    // ---------- Il tempo che passa ----------

    private cala(s: string) {
        const v = this.ha(s);
        if (v > 1) this.condizioni.set(s, v - 1);
        else this.condizioni.delete(s);
    }

    inizioTurno() {
        this.bonus = this.bonus.map(b => b.durata === undefined ? b : { ...b, intera: b.intera ?? b.durata, durata: b.durata - 1 }).filter(b => b.durata !== 0);
        if (this.scudo) this.scudo.alzato = false;
    }

    fineTurno() { this.cala('frightened'); }

    fineIncontro() {
        this.bonus = this.bonus.filter(b => (b.intera ?? b.durata ?? Infinity) > MINUTO);
        for (const r of Object.values(this.risorse)) if (r.quando === 'per-encounter') r.resta = r.max;
    }

    riposa() {
        for (const s of ['drained', 'doomed', ...this.recuperoRapido ? ['drained'] : []]) if (this.condizioni.has(s)) this.cala(s);
        for (const s of ['fatigued', 'frightened']) this.condizioni.delete(s);
        this.bonus = this.bonus.filter(b => b.durata === undefined);
        for (const e of [...this.effetti]) this.finisce(e.nome);
        this.pf = Math.min(this.massimo, this.pf + this.curaDellaNotte);
        // PC p. 411: Ferito finisce quando i PF sono pieni e si riposa almeno 10 minuti
        if (this.pf === this.massimo) this.condizioni.delete('wounded');
        this.slotUsati = {};
        this.fuoco = this.fuocoMax;
        for (const r of Object.values(this.risorse)) r.resta = r.max;
        for (const l of Object.values(this.lanci)) if (l.ogniGiorno) Object.assign(l, { resta: l.max, sovraccarica: false });
        // Le cariche durano 24 ore: con la nuova giornata si perdono finché non lo si prepara di nuovo
        this.bastone = undefined;
        if (this.scudo) this.scudo.alzato = false;
    }
    /** I bonus di stato alla Velocità non si sommano. */
    get velocitaInPiu() { return Math.max(0, ...this.effetti.map(e => e.velocita ?? 0)); }
    /** feats/general/level-1/fast-recovery.json: il doppio dei PF dal riposo e Risucchiato cala di 2 invece che di 1. */
    private get recuperoRapido() { return !!this.c.talenti?.includes('fast-recovery'); }
    get curaDellaNotte() { return Math.max(1, this.c.mod.con) * this.c.livello * (this.recuperoRapido ? 2 : 1); }

    // ---------- Punti Ferita ----------

    /** Danno già al netto di resistenze e debolezze, come lo scrive chi gioca. */
    danno(n: number) {
        const assorbito = Math.min(this.temporanei, n);
        this.temporanei -= assorbito;
        this.pf = Math.max(0, this.pf - (n - assorbito));
        if (this.pf > 0) this.sveglia();
    }

    cura(n: number) {
        this.pf = Math.min(this.massimo, this.pf + n);
        if (this.pf > 0) this.sveglia();
    }

    // ---------- Numeri ----------

    /** Le chiavi che un bonus con tipo tocca senza che si sappia se la scheda ne ha già uno. */
    nonGiudicate(): Set<string> {
        const out = new Set<string>(this.ignote);
        for (const k of Object.keys(this.base)) {
            const p = profilo(k, this.c);
            if (this.pulite.has(k) || !('etichette' in p)) continue;
            if (this.accesi.some(b => b.tipo !== 'untyped' && riguarda(b.su, p, k))) out.add(k);
        }
        return out;
    }

    /** Il valore atteso di una chiave della vista, oppure `undefined` se le regole scritte qui non la coprono. */
    atteso(k: string): number | undefined {
        const base = this.base[k];
        // A un livello più basso i PF attuali non hanno una regola: devono solo stare nel massimo, e tornare com'erano (`scarti`)
        if (k === 'pf') return this.altrove ? undefined : this.pf;
        if (k === 'temporaryHP') return this.temporanei;
        if (k === 'maxHP') return this.massimo;
        if (base === undefined || k === 'livello') return base;
        const p = profilo(k, this.c);
        if (p.genere === 'invariante') return base;
        if (!('etichette' in p) || this.nonGiudicate().has(k)) return undefined;
        const attive = [...this.effettive()];
        const fissa = attive.map(([s]) => CONDIZIONI[s].fisse?.[k]).find(x => x !== undefined);
        if (fissa !== undefined) return fissa;
        const voci = this.accesi.filter(b => riguarda(b.su, p, k));
        const accesi = (o?: Caratteristica): Modificatore[] => voci.filter(b => b.su !== 'dex-attack' || o === 'dex').map(b => ({ tipo: b.tipo, valore: b.valore, fonte: b.nome }));
        // Armatura (PC p. 271) e rune di potenziamento e resilienza (GM Core p. 224 e 236) danno bonus di oggetto: nella base ci sono già, ma
        // con un altro bonus di oggetto vale solo il più alto
        const addosso = this.diOggetto[k] ?? 0;
        const diOggetto: Modificatore[] = addosso ? [{ tipo: 'item', valore: addosso, fonte: 'addosso' }] : [];
        const opzioni: (Caratteristica | undefined)[] = p.opzioni.length ? p.opzioni : [undefined];
        const mod = (o?: Caratteristica) => o ? this.c.mod[o] : 0;
        const con = (o?: Caratteristica) => mod(o) + totale([...diOggetto, ...accesi(o), ...attive.flatMap(([s, v]) =>
            CONDIZIONI[s].regole(v).filter(r => r.quando(p, o)).map(r => ({ tipo: r.tipo, valore: r.valore, fonte: s })))]);
        return base - addosso + Math.max(...opzioni.map(con)) - Math.max(...opzioni.map(mod));
    }

    /** Gli scarti fra ciò che la scheda mostra e lo stato tenuto qui. */
    scarti(v: Vista): string[] {
        const out: string[] = [];
        const uguale = (dove: string, visto: unknown, atteso: unknown) => { if (visto !== atteso) out.push(`${dove}: ${visto} ≠ ${atteso}`); };
        for (const k of new Set([...Object.keys(this.base), ...Object.keys(v.valori)])) {
            if (this.altrove && /^skill:.+-lore$/.test(k)) continue;
            const atteso = this.atteso(k);
            if (atteso !== undefined || !(k in v.valori) || !(k in this.base)) uguale(k, v.valori[k], atteso);
        }
        if (v.valori.pf > this.massimo) out.push(`pf: ${v.valori.pf} sopra il massimo ${this.massimo}`);
        for (const s of new Set([...this.condizioni.keys(), ...Object.keys(v.condizioni)]))
            uguale('condizione ' + s, v.condizioni[s], !this.condizioni.has(s) ? undefined : CON_VALORE.has(s) ? this.condizioni.get(s) : true);
        const portate = [...this.effettive().keys()].filter(s => !this.condizioni.has(s));
        for (const s of new Set([...portate, ...v.portate])) uguale('portata ' + s, v.portate.includes(s), portate.includes(s));
        for (const n of new Set([...this.bonus.map(b => b.nome), ...this.carte, ...Object.keys(v.bonus)])) {
            const b = this.bonus.find(x => x.nome === n) ?? (this.carte.includes(n) ? { durata: undefined } : undefined);
            uguale('bonus ' + n, n in v.bonus ? v.bonus[n] ?? 'senza durata' : undefined, b ? b.durata ?? 'senza durata' : undefined);
        }
        uguale('effetti', [...v.effetti].sort().join(', '), this.effetti.map(e => e.nome).sort().join(', '));
        uguale('morto', v.morto, this.morto);
        return out;
    }
}
