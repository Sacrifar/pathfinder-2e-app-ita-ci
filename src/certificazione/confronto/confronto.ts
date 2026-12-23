/** Confronto fra i numeri dell'app e gli esiti dell'oracolo (docs/certificazione/oracolo.md §1 e §6). Funzioni pure. */
import { esitoDi, type Calcolo } from '../oracolo/calcola';
import type { Esito } from '../oracolo/tipi';

export type Valori = Record<string, number>;

export interface Differenza {
    pg: string;
    dove: string;
    chiave: string;
    app: number;
    oracolo: number;
    regola: string;
}

export interface Quote { giudicate: number; mascherate: number; fuori: number; assenti: number }

/** Chiave che l'oracolo giudica e l'app non produce: né uguale né differenza, si conta a parte (correttivo 1 della #819, B5) */
export interface Assenza { pg: string; dove: string; chiave: string; oracolo: number }

export class Conteggio {
    giudicate = 0;
    uguali = 0;
    mascherate = 0;
    fuori = 0;
    differenze: Differenza[] = [];
    assenti: Assenza[] = [];
    /** limiti dichiarati: non fanno fallire */
    avvisi: string[] = [];
    /** copione e PG (o app e dati) non coincidono: con CERT_ORACOLO_SEVERO fanno fallire */
    discordanze: string[] = [];
    /** «base|famiglia» o «condizioni|famiglia» → quote: dice quali misure sono davvero giudicate */
    famiglie: Record<string, Quote> = {};
    /** talento → chiavi che ha mascherato */
    mascheranti: Record<string, number> = {};
}

/** Famiglia di una chiave della misura: `skill:arcana` → `skill`, i tre TS insieme */
export function famiglia(chiave: string) {
    const f = chiave.split(':')[0];
    return ['fortitude', 'reflex', 'will'].includes(f) ? 'save' : f;
}

/** Una chiave: il valore dell'app contro l'esito dell'oracolo */
function una(pg: string, dove: string, chiave: string, app: number | undefined, esito: Esito, n: Conteggio) {
    const q = n.famiglie[(dove.startsWith('condizione/') ? 'condizioni|' : 'base|') + famiglia(chiave)] ??= { giudicate: 0, mascherate: 0, fuori: 0, assenti: 0 };
    if (esito.tipo === 'mascherata') {
        n.mascherate++;
        q.mascherate++;
        for (const t of esito.motivo.split(', ')) n.mascheranti[t] = (n.mascheranti[t] ?? 0) + 1;
        return;
    }
    if (esito.tipo === 'fuori dominio') { n.fuori++; q.fuori++; return; }
    if (app === undefined) {
        n.assenti.push({ pg, dove, chiave, oracolo: esito.valore });
        q.assenti++;
        return;
    }
    n.giudicate++;
    q.giudicate++;
    if (esito.valore === app) n.uguali++;
    else n.differenze.push({ pg, dove, chiave, app, oracolo: esito.valore, regola: esito.regola });
}

/**
 * Numeri di base di un livello. Una chiave assente dall'app NON vale 0 (il banco usa quella convenzione, il confronto con
 * l'oracolo no): un'app che perde una misura non passa per uguale a un oracolo che dà 0.
 */
export function confrontaBase(pg: string, dove: string, app: Valori, calc: Calcolo, n: Conteggio) {
    for (const k of new Set([...Object.keys(app), ...Object.keys(calc.esiti)])) una(pg, dove, k, app[k], esitoDi(calc, k), n);
}

/**
 * Variazioni di una condizione: (dopo − base) dell'app contro il delta dell'oracolo.
 * Le chiavi che la condizione fissa (Petrified: CA 9) si confrontano in valore assoluto, senza passare dalla base.
 */
export function confrontaVariazioni(pg: string, dove: string, base: Valori, dopo: Valori, attesi: Record<string, Esito>, n: Conteggio,
    fisse: Record<string, { valore: number; regola: string }> = {}) {
    for (const [k, e] of Object.entries(attesi)) {
        const f = fisse[k];
        if (f) una(pg, dove + '/valore', k, dopo[k], { tipo: 'giudicata', valore: f.valore, regola: f.regola }, n);
        else una(pg, dove, k, dopo[k] === undefined || base[k] === undefined ? undefined : dopo[k] - base[k], e, n);
    }
}

const CARATTERISTICHE = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;

/**
 * I sei modificatori dell'app (dai punteggi salvati) contro quelli dell'oracolo, chiave `mod:<car>`: un aumento perso o in
 * più si vede qui, non solo attraverso le misure che lo usano (revisione Codex della #819, R13).
 */
export function confrontaModificatori(pg: string, dove: string, app: Partial<Record<string, number>>, oracolo: Record<string, number>,
    n: Conteggio) {
    for (const c of CARATTERISTICHE) una(pg, dove, 'mod:' + c, app[c], { tipo: 'giudicata', valore: oracolo[c],
        regola: 'modificatore dagli aumenti di stirpe, background, classe, liberi e di livello (PC p. 19-20)' }, n);
}

/** Livelli da 1 a `fino` senza salvataggio: un copione che si ferma prima non giudica i livelli che mancano (Codex R1) */
export function livelliMancanti(salvati: number[], fino = 20) {
    const visti = new Set(salvati);
    return Array.from({ length: fino }, (_, i) => i + 1).filter(l => !visti.has(l));
}

/**
 * Condizioni dell'app contro i JSON grezzi: ognuna una volta sola, con lo stesso «ha un valore», e ogni condizione dei dati
 * presente nell'app (Codex R2). Il confronto delle variazioni prova poi le sole condizioni dell'app.
 */
export function corrispondenzaCondizioni(app: Array<{ slug: string; isValued: boolean }>, json: Array<{ slug: string; conValore: boolean }>) {
    const grezze = new Map(json.map(x => [x.slug, x]));
    const viste = new Set<string>();
    const out: string[] = [];
    for (const a of app) {
        if (viste.has(a.slug)) { out.push(`condizione doppia nell’app: ${a.slug}`); continue; }
        viste.add(a.slug);
        const g = grezze.get(a.slug);
        if (!g) out.push(`condizione dell’app senza JSON grezzo: ${a.slug}`);
        else if (g.conValore !== a.isValued) out.push(`${a.slug}: con valore per l’app ${a.isValued}, per il JSON ${g.conValore}`);
    }
    for (const j of json) if (!viste.has(j.slug)) out.push(`condizione dei JSON assente nell’app: ${j.slug}`);
    return out;
}

/**
 * La condizione è fra quelle effettive del PG (getEffectiveConditions, come il banco in strati/situazioni.ts), col valore
 * chiesto: una condizione rimasta nel salvataggio ma tolta dalla lista effettiva non è accesa (verifica 1 della #819, R2).
 */
export function condizioneAccesa(effettive: ReadonlyArray<{ slug: string; value?: number }>, slug: string, valore?: number) {
    return effettive.some(x => x.slug === slug && (valore === undefined || x.value === valore));
}

/**
 * Attesi di una condizione sul PG vero. Una variazione della Velocità diversa da zero (Encumbered −10 piedi) dipende dalla
 * Velocità di base: se questa è mascherata (Fleet, un'armatura…) lo è anche la variazione; una variazione nulla resta
 * giudicata (Codex R11).
 */
export function attesiCondizione(slug: string, attesi: Record<string, Esito>, calc: Calcolo): Record<string, Esito> {
    const v = attesi.speed;
    const base = calc.esiti.speed;
    if (!v || v.tipo !== 'giudicata' || v.valore === 0 || !base || base.tipo === 'giudicata') return attesi;
    return { ...attesi, speed: base.tipo === 'mascherata'
        ? { tipo: 'mascherata', motivo: base.motivo }
        : { tipo: 'fuori dominio', motivo: `${slug}: Velocità di base non giudicata (${base.motivo})` } };
}

/** PG chiesti con CERT_ORACOLO_PG che il piano non ha: un errore di battitura non deve dare una corsa vuota che passa (Codex R17) */
export function pgMancanti(chiesti: string[] | undefined, piano: string[]) {
    return (chiesti ?? []).filter(x => !piano.includes(x));
}

/** Una differenza per causa: stessa misura e stessi valori su più livelli o PG contano insieme */
export function perCausa(differenze: Differenza[]) {
    const cause = new Map<string, { esempio: Differenza; volte: number; pg: Set<string> }>();
    for (const d of differenze) {
        const chiave = `${d.dove.replace(/^L\d+$/, 'livello')} ${d.chiave} app ${d.app} oracolo ${d.oracolo}`;
        const v = cause.get(chiave) ?? { esempio: d, volte: 0, pg: new Set<string>() };
        v.volte++;
        v.pg.add(d.pg);
        cause.set(chiave, v);
    }
    return [...cause.entries()].map(([causa, v]) => ({ causa, volte: v.volte, pg: [...v.pg], esempio: v.esempio }));
}
