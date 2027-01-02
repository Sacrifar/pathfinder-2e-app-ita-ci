/**
 * Il piano del banco (progetto §2.3): assegna ogni voce dell'inventario a un posto di un personaggio, solo sui dati. La copertura
 * si costruisce: un personaggio alla volta, dalla sottoclasse con più voci scoperte; a ogni posto di classe la voce scoperta con
 * meno occasioni. Gli altri posti vanno ai talenti con una scelta, poi ai meno usati. Il seme scioglie solo i pareggi.
 *
 * Il piano dice ciò che rende legale ogni talento (abilità per livello, caratteristiche minime, sottoclasse) e lascia alla
 * sessione ciò che i dati non decidono (`valore: null`).
 */
import { evoluzione, mutazione } from './dettagli';
import { foundrySlug } from '../../utils/foundrySlug';
import { aumentiDellOrigine, dioSoddisfa, type Origine as OrigineAsse, type Profilo } from './assi';
import type { GiaAddestrato, Inventario, SceltaInventario, Sottoclasse, Talento } from './inventario';
import { ABILITA, LIVELLO_MINIMO, GRADI, viaCompletata, vieArchetipo, type Grado, type Requisito } from './prerequisiti';
import { confronta, sorte } from './seme';
import type { AbilityName } from '../../types';

export type TipoPosto = 'class' | 'skill' | 'general' | 'ancestry';

export interface Posto { livello: number; tipo: TipoPosto; talento: string; origine?: 'ambizione' | 'addestramento generale' }
export interface Aumento { livello: number; abilita: string; grado: Grado }
export interface SceltaPiano {
    fonte: string;
    flag: string;
    valore: string | null;
    /** quante volte la stessa casella è già comparsa */
    variante: number;
    /** «fonte|casella» di un'altra scelta che dà lo stesso valore: l'abilità di Quah Bond è anche quella di Assurance */
    stessaDi?: string;
}

/** Stirpe, retaggio e background dei PG vari (vari.ts). Senza, il PG è l'Umano versatile Tomb Born del pilota. */
export interface Origine {
    stirpe: string;
    retaggio: string;
    background: string;
    /** Gli aumenti del 1°, già risolti: quelli fissi della stirpe sono in `stirpe`, i suoi difetti a parte */
    aumenti: Record<'stirpe' | 'background' | 'liberi' | 'difetti', Array<'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'>>;
    /** Quante scelte i dati di retaggio e background chiedono di sicuro */
    caselle: number;
    /** Abilità che un talento di stirpe del 1° addestra: le scelte libere le lasciano a lui */
    riservate: string[];
    /** Talenti che il background dà e che chiedono una scelta: le loro caselle si riempiono subito dopo quelle dell'origine */
    regalati: string[];
}

/** Ciò che varia fuori dai talenti nelle classi con le origini a rotazione (assi.ts) */
export interface Assi {
    dettaglio?: { casella: string; valore: string; alternative?: string[] };
    culto?: string;
    origine: OrigineAsse;
    scuola?: NonNullable<Sottoclasse['scuola']> & { tesi?: string; alternative?: Array<{ nome: string; id: string }> };
    /** La divinità del Chierico */
    profilo?: Profilo;
    /** L'abilità che la classe fa scegliere (Guerriero) */
    abilitaClasse?: string;
    /** I gruppi d'armi del Guerriero: Fighter Weapon Mastery e Weapon Legend */
    gruppi?: { maestria: string; leggenda: string };
}

export interface Personaggio {
    id: string;
    assi?: Assi;
    origine?: Origine;
    sottoclasse: string;
    /** Caratteristica chiave scelta fra le alternative della sottoclasse (`null`: quella della classe) */
    chiave: string | null;
    caratteristicheMinime: Record<string, number>;
    /** Le abilità da addestrare al 1° con le scelte libere */
    abilitaIniziali: string[];
    /** Quanti posti da Int si possono riempire senza anticipare un addestramento futuro. */
    spazioInt: number;
    aumenti: Aumento[];
    /** Gli aumenti in più, legati ad alcune abilità (Stylish Tricks): uno per livello, tutti decisi dal piano */
    aumentiExtra?: Aumento[];
    /** Talenti dati dalla sottoclasse o da un altro talento, senza posto */
    concessi: Array<{ livello: number; talento: string }>;
    posti: Posto[];
    /** Alternative provate sullo stesso stato, prima di confermare l'ultimo posto. */
    alternativeFinali?: string[];
    scelte: SceltaPiano[];
    /** Caso «già addestrata»: le abilità vanno addestrate prima della concessione che le dà di nuovo */
    giaAddestrato: (GiaAddestrato & { fonte: string }) | null;
}

export interface Piano {
    classe: string;
    personaggi: Personaggio[];
    /** Talenti di classe che nessun personaggio prende */
    scoperti: string[];
    /** Opzioni di elenchi chiusi (di sottoclassi e talenti di classe) che nessuno sceglie: «fonte: opzione» */
    opzioniScoperte: string[];
    /** Scelte aperte (di sottoclassi e talenti di classe) usate una volta sola, quindi con un solo valore: «fonte|casella» */
    aperteScoperte: string[];
}

// ---------------------------------------------------------------------------------------------
// Abilità
// ---------------------------------------------------------------------------------------------

export interface Richiesta { abilita: string; grado: Grado; entro: number }
/** Gli aumenti in più di un privilegio, ammessi solo in certe abilità (già addestrate): Stylish Tricks del Rodomonte */
export interface AumentiVincolati { livelli: readonly number[]; abilita: readonly string[] }

/**
 * Scelte libere al 1° e aumenti per livello che soddisfano le richieste entro la loro scadenza; `null` se non bastano.
 * Un aumento per livello; prima la scadenza più vicina.
 */
export function programma(
    richieste: Richiesta[], base: ReadonlySet<string>, libere: number, obbligate: string[], livelli: number[], vincolo?: AumentiVincolati,
): { iniziali: string[]; aumenti: Aumento[]; extra?: Aumento[] } | null {
    interface Passo { abilita: string; n: number; entro: number }
    const perAbilita = new Map<string, number[]>();
    for (const r of richieste) {
        const scadenze = perAbilita.get(r.abilita) ?? [];
        for (let n = 0; n <= GRADI.indexOf(r.grado); n++) scadenze[n] = Math.min(scadenze[n] ?? 99, r.entro);
        perAbilita.set(r.abilita, scadenze);
    }
    // un grado va preso prima del successivo, a un livello diverso
    for (const s of perAbilita.values()) for (let n = s.length - 2; n >= 0; n--) s[n] = Math.min(s[n], s[n + 1] - 1);

    const iniziali = [...obbligate].filter(a => !base.has(a));
    const daAddestrare = [...perAbilita].filter(([a]) => !base.has(a) && !iniziali.includes(a))
        .sort(([a, x], [b, y]) => x[0] - y[0] || confronta(a, b));
    for (const [a] of daAddestrare) if (iniziali.length < libere) iniziali.push(a);
    if (iniziali.length > libere) return null;

    const passi: Passo[] = [];
    for (const [abilita, scadenze] of perAbilita) {
        const primo = base.has(abilita) || iniziali.includes(abilita) ? 1 : 0;
        for (let n = primo; n < scadenze.length; n++) passi.push({ abilita, n, entro: scadenze[n] });
    }
    const aumenti: Aumento[] = [];
    const extra: Aumento[] = [];
    const pronti = (livello: number, ammessa: (abilita: string) => boolean) => passi
        .filter(p => ammessa(p.abilita) && LIVELLO_MINIMO[GRADI[p.n]] <= livello && !passi.some(q => q.abilita === p.abilita && q.n < p.n))
        .sort((a, b) => a.entro - b.entro || confronta(a.abilita, b.abilita))[0];
    for (const livello of livelli) {
        if (passi.some(p => p.entro < livello)) return null;
        // l'aumento vincolato va per primo: così quello ordinario resta alle abilità che solo lui può alzare
        const conVincolo = vincolo?.livelli.includes(livello) ? vincolo.abilita : undefined;
        if (conVincolo) {
            const serve = pronti(livello, a => conVincolo.includes(a));
            if (serve) passi.splice(passi.indexOf(serve), 1);
            // nessuna richiesta: si alza lo stesso, perché la scheda lo fa scegliere, e non in un'abilità che ha già i suoi passi
            const gradoDi = (a: string) => [...aumenti, ...extra].filter(x => x.abilita === a).length + 1;
            const libera = conVincolo.filter(a => !passi.some(p => p.abilita === a) && gradoDi(a) < GRADI.length
                && LIVELLO_MINIMO[GRADI[gradoDi(a)]] <= livello).sort((a, b) => gradoDi(a) - gradoDi(b))[0];
            if (!serve && !libera) return null;
            extra.push(serve ? { livello, abilita: serve.abilita, grado: GRADI[serve.n] } : { livello, abilita: libera, grado: GRADI[gradoDi(libera)] });
        }
        const pronto = pronti(livello, a => a !== extra.find(x => x.livello === livello)?.abilita);
        if (!pronto) continue;
        passi.splice(passi.indexOf(pronto), 1);
        aumenti.push({ livello, abilita: pronto.abilita, grado: GRADI[pronto.n] });
    }
    return passi.length ? null : { iniziali: iniziali.sort(confronta), aumenti, ...(vincolo ? { extra } : {}) };
}

// ---------------------------------------------------------------------------------------------
// Varianti di sottoclasse
// ---------------------------------------------------------------------------------------------

export interface Variante {
    indice?: number;
    sottoclasse: Sottoclasse;
    chiave: string | null;
    /** Dedizione scelta dalla sottoclasse (Truffatore Mistico) */
    dedizione?: string;
    gia: (GiaAddestrato & { fonte: string }) | null;
    scelte: Array<{ fonte: string; flag: string; valore: string | null }>;
    /** Ordine, mistero, stirpe, patrono, eidolon o divinità che il piano fissa, perché ne dipende un'abilità */
    sottoscelte: Array<{ fonte: string; flag: string; valore: string; abilita: string[] }>;
    /** Decisi quando si costruisce il personaggio: dipendono da ciò che resta da coprire */
    assi?: Assi;
    /** Le abilità dei posti vincolati, nell'ordine in cui questo personaggio le preferisce */
    vincolate?: string[];
}

/** Le varianti obbligatorie di una sottoclasse: ogni opzione di ogni elenco almeno una volta, i due casi «già addestrata» */
export function varianti(inv: Inventario, s: Sottoclasse): Variante[] {
    const dedizione = new Map(inv.dedizioni.map(d => [d.nome, d]));
    interface Voce { dedizione?: string; gia?: Variante['gia']; scelta?: Variante['scelte'][number]; chiave?: string }
    const dimensioni: Voce[][] = [];
    for (const c of s.scelte) {
        if (!c.opzioni) {
            dimensioni.push([0, 1].map(() => ({ scelta: { fonte: c.fonte, flag: c.flag, valore: null } })));
            continue;
        }
        dimensioni.push(c.opzioni.flatMap(valore => {
            const d = dedizione.get(valore);
            const voce: Voce = { scelta: { fonte: c.fonte, flag: c.flag, valore }, ...(d ? { dedizione: valore } : {}) };
            if (!d) return [voce];
            const casi: Voce[] = d.giaAddestrato ? [voce, { ...voce, gia: { ...d.giaAddestrato, fonte: d.nome } }] : [voce];
            // la caratteristica da incantesimo è l'ultimo requisito di caratteristica della dedizione
            const magiche = s.chiaveDaDedizione
                ? d.requisiti.flatMap(r => (r.tipo === 'caratteristica' ? [r.alternative.map(a => a.car)] : [])).pop() ?? []
                : [];
            // ogni caso «già addestrata» e ogni chiave almeno una volta: quella della classe o una da incantesimo
            const chiavi = [undefined, ...magiche];
            return Array.from({ length: Math.max(casi.length, chiavi.length) }, (_, i): Voce => {
                const chiave = chiavi[i % chiavi.length];
                return { ...casi[i % casi.length], ...(chiave ? { chiave } : {}) };
            });
        }));
    }
    if (s.giaAddestrato) dimensioni.push([{}, { gia: { ...s.giaAddestrato, fonte: s.nome } }]);
    // la Dedizione imposta che fa scegliere un'abilità (Battle Harbinger): col posto libero, e con entrambe le abilità già addestrate
    if (inv.origini.length) {
        for (const t of s.talentiDati) {
            const gia = t.posto === undefined ? null : dedizione.get(t.nome)?.giaAddestrato;
            if (gia) dimensioni.push([{}, { gia: { ...gia, fonte: t.nome } }]);
        }
    }
    if (s.chiavi.length) dimensioni.push(s.chiavi.map(chiave => ({ chiave })));
    const quante = Math.max(s.dettaglio?.percorsi ?? 1, s.percorsiImposti?.length ?? 0, ...dimensioni.map(d => d.length));
    const dedizioneDi = (j: number) => dimensioni.map(d => d[j % d.length]).find(v => v.dedizione)?.dedizione;
    /** Quante varianti prima della i-esima hanno la stessa Dedizione */
    const occorrenza = (i: number, nome: string | undefined) => Array.from({ length: i }, (_, j) => dedizioneDi(j)).filter(n => n === nome).length;
    return Array.from({ length: quante }, (_, i) => {
        const voci = dimensioni.map(d => d[i % d.length]);
        const scelte = voci.flatMap(v => (v.scelta ? [v.scelta] : []));
        const nomeDedizione = voci.find(v => v.dedizione)?.dedizione;
        const gia = voci.find(v => v.gia)?.gia ?? null;
        const date = new Set([...inv.abilitaClasse, ...s.abilita, ...abilitaScelte(scelte)]);
        const sottoscelte = [s, dedizione.get(nomeDedizione ?? '')].flatMap(fonte => {
            if (!fonte?.daScelta) return [];
            const { flag, opzioni } = fonte.daScelta;
            const tutte = Object.entries(opzioni);
            // «non addestrata»: nessuna abilità dell'opzione è già data; «già addestrata»: meglio un'opzione che non costa scelte libere
            const adatte = gia?.fonte === fonte.nome
                ? tutte.filter(([, a]) => a.every(x => date.has(x)))
                : tutte.filter(([, a]) => !a.some(x => date.has(x)));
            const fra = adatte.length ? adatte : tutte;
            if (!fra.length) return [];
            // la sottoclasse ruota sul numero della variante; una Dedizione sul numero delle sue varianti (la prima, la seconda…): così i
            // due casi «non addestrata» e «già addestrata» scelgono valori diversi invece di cadere sullo stesso per il resto della divisione
            const posto = fonte === s ? i : occorrenza(i, nomeDedizione);
            const [valore, abilita] = fra[posto % fra.length];
            return [{ fonte: fonte.nome, flag, valore, abilita }];
        });
        return { sottoclasse: s, ...(s.dettaglio || s.percorsiImposti ? { indice: i } : {}), chiave: voci.find(v => v.chiave)?.chiave ?? null, dedizione: nomeDedizione, gia, scelte, sottoscelte };
    });
}

/** Le abilità che una scelta della sottoclasse dà direttamente (Mastermind) */
const abilitaScelte = (scelte: Variante['scelte']): string[] =>
    scelte.flatMap(s => (s.valore && (ABILITA as readonly string[]).includes(s.valore) ? [s.valore] : []));

/**
 * Ci sono incrementi di 1° che danno queste caratteristiche minime? Stirpe (2), background (2), quattro liberi e classe (chiave):
 * ogni gruppo dà al più un incremento per caratteristica. Condizione di Gale–Ryser sui tre gruppi, tolto quello di classe.
 */
export function realizzabile(minimi: Record<string, number>, chiave: string): boolean {
    const chieste = Object.entries(minimi).map(([car, m]) => Math.max(0, car === chiave ? m - 1 : m)).sort((a, b) => b - a);
    if (chieste.some(m => m > 3)) return false;
    let somma = 0;
    return chieste.every((m, i) => (somma += m) <= 2 * Math.min(i + 1, 2) + Math.min(i + 1, 4));
}

// ---------------------------------------------------------------------------------------------
// Piano
// ---------------------------------------------------------------------------------------------

const AMBIZIONE = 'Natural Ambition';
const ADDESTRAMENTO_GENERALE = 'General Training';
const ARMI_INSOLITE = 'Unconventional Weaponry';
/** Scelte nel testo che il piano non lascia alla sessione: si fanno giocando, o stanno già in `chiave` e `sottoclasse` */
const DECISE_ALTROVE = new Set<string | null>(['tavolo', 'chiave', 'sottoclasse', 'asse']);

/**
 * Nelle classi con le origini a rotazione un talento già coperto, ripreso solo perché un altro lo richiede, vale meno di uno scoperto:
 * misurato, toglie 6 personaggi su 31. Il Ladro e il Bardo restano com'erano, coi loro copioni.
 */
const PESO_PREREQUISITO = 20;

interface Vuoto {
    tipo: TipoPosto; livello: number; massimo: number; origine?: Posto['origine'];
    /** Il talento deve chiedere una di queste abilità (Stylish Tricks) */
    vincolate?: readonly string[];
}

interface Stato {
    vuoti: Vuoto[];
    posti: Posto[];
    /** Talento → livello a cui lo si ha */
    posseduti: Map<string, number>;
    copie: Map<string, number>;
    concessi: Personaggio['concessi'];
    /** Talento → abilità con cui ha soddisfatto il suo prerequisito, una per copia (lega la casella di Consult the Spirits) */
    legate: Map<string, Array<{ livello: number; abilita: string }>>;
    richieste: Richiesta[];
    minimi: Record<string, number>;
    /** Musa aggiunta → livello da cui si ha */
    muse: Map<string, number>;
    /** Armi non abituali rese disponibili da «Unconventional Weaponry» */
    armi: string[];
    /** Divinità che la sessione deve scegliere (per la sua arma preferita) */
    divinita?: string;
    /** Opzioni ancora mai scelte del talento che si sta prendendo: se sono abilità, le preferisce a un'altra che soddisfa lo stesso requisito */
    preferenza?: string[];
    /** Abilità già usate dalle altre copie dello stesso talento: una copia nuova ne sceglie un'altra */
    escluse?: string[];
}

const copia = (s: Stato): Stato => ({
    vuoti: [...s.vuoti], posti: [...s.posti], posseduti: new Map(s.posseduti), copie: new Map(s.copie),
    concessi: [...s.concessi], legate: new Map([...s.legate].map(([k, x]) => [k, [...x]])),
    richieste: [...s.richieste], minimi: { ...s.minimi }, muse: new Map(s.muse), armi: [...s.armi], divinita: s.divinita,
    preferenza: s.preferenza, escluse: s.escluse,
});

/** I nomi di talento che un requisito può chiedere */
const talentiChiesti = (r: Requisito): string[] =>
    r.tipo === 'talento' ? [r.nome] : r.tipo === 'oppure' ? r.alternative.flatMap(talentiChiesti) : [];

/** Le abilità che danno il background, la divinità e la scelta di classe */
const abilitaDegliAssi = (a?: Assi): string[] => (a
    ? [a.origine.abilitaBackground, ...(a.profilo ? [a.profilo.abilita] : []), ...(a.abilitaClasse ? [a.abilitaClasse] : [])] : []);

export function pianifica(inv: Inventario, seme: number): Piano {
    const perNome = new Map<string, Talento>();
    for (const t of [...inv.talenti, ...inv.riempimento.ancestry, ...inv.riempimento.general, ...inv.riempimento.skill, ...inv.dedizioni, ...inv.archetipi]) {
        if (!perNome.has(t.nome)) perNome.set(t.nome, t);
    }
    const diClasse = new Set(inv.talenti.map(t => t.nome));
    const dipendenti = new Map<string, Talento[]>();
    for (const t of inv.talenti) for (const nome of t.requisiti.flatMap(talentiChiesti)) dipendenti.set(nome, [...(dipendenti.get(nome) ?? []), t]);

    const personaggi: Personaggio[] = [];
    const coperti = new Set<string>();
    const usi = new Map<string, number>(); // talento → copie nel piano
    const scelte = new Map<string, Map<string | null, number>>(); // «fonte|flag» → valore → quante volte
    const anticipati = new Set<string>(); // talenti già messi al livello ridotto dalla sottoclasse
    const comparse = (chiave: string) => [...(scelte.get(chiave)?.values() ?? [])].reduce((a, b) => a + b, 0);
    const opzioniMancanti = (c: SceltaInventario) => (c.opzioni ?? []).filter(o => !scelte.get(`${c.fonte}|${c.flag}`)?.has(o));
    const annota = (p: Personaggio, fonte: string, flag: string, valore: string | null) => {
        const chiave = `${fonte}|${flag}`;
        p.scelte.push({ fonte, flag, valore, variante: comparse(chiave) });
        const valori = scelte.get(chiave) ?? new Map<string | null, number>();
        valori.set(valore, (valori.get(valore) ?? 0) + 1);
        scelte.set(chiave, valori);
    };

    const nomiSottoclassi = inv.sottoclassi.map(s => s.nome.toLowerCase());
    /** L'arma fuori competenza ha una strada senza giudizio del GM: l'arma preferita di una divinità */
    const viaDivina = (arma: string) => !((inv.competenzeArmi[inv.armi[arma]] ?? 0) > 0)
        && !!inv.armiDivine[arma] && inv.sottoclassi.some(s => s.armaDivina);
    const livelloDi = (s: Sottoclasse, t: Talento) => s.livelliRidotti[t.nome] ?? t.livello;
    const libereDi = (v: Variante) => v.sottoclasse.abilitaLibere ?? inv.abilitaLibere;
    /** I requisiti di `t` sono compatibili con la sottoclasse; `conAltre`: contando le muse che «Multifarious Muse» può aggiungere */
    const compatibile = (conAltre: boolean, conArchetipo = false) => (s: Sottoclasse, t: Talento) => t.requisiti.every(function ok(r: Requisito): boolean {
        if (r.tipo === 'archetipo') return conArchetipo;
        if (r.tipo === 'tradizione') return r.ammesse.includes(s.dettaglio?.tradizione ?? '');
        if (r.tipo === 'sottoclasse') return r.nome === s.nome.toLowerCase() || (conAltre && diClasse.has('Multifarious Muse') && nomiSottoclassi.includes(r.nome));
        if (r.tipo === 'oppure') return r.alternative.some(ok);
        if (r.tipo === 'arma') return !viaDivina(r.arma) || s.armaDivina;
        if (r.tipo === 'divino') return !r.chiede.fonte || !s.senzaFonte;
        return r.tipo !== 'ignoto' && r.tipo !== 'nome';
    });
    const puo = compatibile(true);
    const sua = compatibile(false);
    const conVia = compatibile(false, true);
    /** Voci (sottoclassi, talenti, concessi) che almeno un personaggio finito ha */
    const presenti = new Set<string>();
    /** Una scelta aperta di una voce che il piano usa, ma con meno di due valori (anche nessuno: una casella sparita) */
    const unaSola = (c: SceltaInventario) => !c.opzioni && (coperti.has(c.fonte) || presenti.has(c.fonte))
        && (!c.inveceDi || comparse(`${c.fonte}|${c.flag}`) > 0) && comparse(`${c.fonte}|${c.flag}`) < 2;
    // le caselle scritte solo nel testo (`testo:*`) sono scelte aperte anch'esse: se il piano ne ha fatta una, ne vanno provati due valori
    const caselleDelTesto = () => [...scelte.keys()].filter(k => k.slice(k.indexOf('|') + 1).startsWith('testo:'));
    const testoUnaSola = (t: Talento) => caselleDelTesto().some(k =>
        (k.startsWith(`${t.nome}|`) || t.concede.some(n => k.startsWith(`${n}|`))) && comparse(k) < 2);
    const manca = (c: SceltaInventario) => opzioniMancanti(c).length > 0 || unaSola(c);
    const scoperta = (t: Talento) => !coperti.has(t.nome) || t.scelte.some(manca) || testoUnaSola(t);
    /** La prima armatura in cui il personaggio non è ancora addestrato */
    const armaturaDi = (v: Variante) => ['light', 'medium', 'heavy'].find(a => !inv.difeseClasse.includes(a) && !v.sottoclasse.armature.includes(a));
    /** Quante occasioni ha una voce: sottoclassi che la prendono di suo, per posti di classe del suo livello in su */
    const occasioni = (t: Talento) => Math.max(1, inv.sottoclassi.filter(s => sua(s, t)).length) * inv.posti.class.filter(l => l >= t.livello).length
        * quotaDivina(t);

    /** I requisiti sulla divinità di un talento, compresi quelli dei talenti che chiede */
    const richiesteDivine = (t: Talento, visti = new Set<string>()): Array<Extract<Requisito, { tipo: 'divino' }>> => {
        if (visti.has(t.nome)) return [];
        visti.add(t.nome);
        return t.requisiti.flatMap(r => {
            if (r.tipo === 'divino') return Object.keys(r.chiede).length ? [r] : [];
            const chiesto = r.tipo === 'talento' ? perNome.get(r.nome) : undefined;
            return chiesto ? richiesteDivine(chiesto, visti) : [];
        });
    };
    const divineDi = new Map(inv.talenti.map(t => [t.nome, richiesteDivine(t)]));
    const ammette = (profilo: Profilo, t: Talento, s?: Sottoclasse) => (divineDi.get(t.nome) ?? []).every(r => dioSoddisfa(profilo, r.chiede, !s?.senzaFonte));
    const quote = new Map<string, number>();
    /** La parte delle divinità che ammette il talento: 1 per chi non chiede nulla, così il Ladro e il Bardo non cambiano */
    function quotaDivina(t: Talento): number {
        if (!divineDi.get(t.nome)?.length) return 1;
        const nota = quote.get(t.nome) ?? inv.profili.filter(x => ammette(x, t)).length / inv.profili.length;
        quote.set(t.nome, nota);
        return nota;
    }

    const nuovi = (gia: Set<string>, voci: string[]) => voci.filter(x => !gia.has(x)).length;
    /** La divinità che apre più talenti ancora scoperti; a pari merito la più diversa da quelle già usate per abilità, arma e domini */
    const scegliProfilo = (s: Sottoclasse, origine: OrigineAsse): Profilo | undefined => {
        const usati = personaggi.flatMap(p => (p.assi?.profilo ? [p.assi.profilo] : []));
        const visti = {
            dei: new Set(usati.map(x => x.dio)), abilita: new Set(usati.map(x => x.abilita)),
            armi: new Set(usati.flatMap(x => x.armi)), domini: new Set(usati.flatMap(x => x.domini)),
        };
        const daAprire = inv.talenti.filter(t => scoperta(t) && sua(s, t) && divineDi.get(t.nome)!.length);
        return inv.profili.filter(x => x.abilita !== origine.abilitaBackground).map(x => ({
            x,
            apre: daAprire.filter(t => ammette(x, t, s)).length,
            diversa: 3 * nuovi(visti.abilita, [x.abilita]) + 2 * nuovi(visti.armi, x.armi) / x.armi.length + nuovi(visti.domini, x.domini) / x.domini.length
                - 5 * Number(visti.dei.has(x.dio)),
            sorte: sorte(seme, `${x.dio}|${x.fonte}|${x.santita}`),
        })).sort((a, b) => b.apre - a.apre || b.diversa - a.diversa || a.sorte - b.sorte)[0]?.x;
    };
    /** Il personaggio numero `numero` con la sua origine, la sua divinità e i suoi gruppi d'armi */
    const vesti = (v: Variante, numero: number): Variante => {
        if (!inv.origini.length) return v;
        const giro = numero - 1;
        const origine = inv.origini[giro % inv.origini.length];
        const profilo = inv.profili.length ? scegliProfilo(v.sottoclasse, origine) : undefined;
        // un archetipo di classe (Warrior of Legend) fissa lui abilità e gruppi
        const sceglie = !!v.sottoclasse.senzaCasella;
        const quanti = personaggi.filter(p => p.assi?.gruppi).length;
        const gruppo = (i: number) => inv.gruppiArmi[i % inv.gruppiArmi.length];
        const scuola = v.sottoclasse.scuola;
        const tesi = inv.secondarie?.length && !scuola?.senzaTesi
            ? inv.secondarie[personaggi.filter(p => p.assi?.scuola?.tesi).length % inv.secondarie.length] : undefined;
        const d = v.sottoclasse.dettaglio;
        const valore = d?.valori[(v.indice ?? 0) % d.valori.length];
        const alternative = d && !v.indice && d.casella.includes('-') ? d.valori.slice(d.percorsi ?? 1) : [];
        const assi: Assi = {
            ...(d && valore ? { dettaglio: { casella: d.casella, valore, ...(alternative.length ? { alternative } : {}) } } : {}),
            ...(scuola ? { scuola: { ...scuola, tesi } } : {}),
            origine, ...(profilo ? { profilo } : {}),
            ...(sceglie && inv.abilitaDaScegliere.length ? { abilitaClasse: inv.abilitaDaScegliere[quanti % inv.abilitaDaScegliere.length] } : {}),
            ...(sceglie && inv.gruppiArmi.length ? { gruppi: { maestria: gruppo(2 * quanti), leggenda: gruppo(2 * quanti + 1) } } : {}),
        };
        // l'abilità della Dedizione imposta: una che origine e divinità non danno; se le danno tutte è il caso «già addestrate»
        const date = new Set([...inv.abilitaClasse, ...v.sottoclasse.abilita, ...abilitaDegliAssi(assi)]);
        const sottoscelte = [...v.sottoscelte];
        let gia = v.gia;
        for (const t of v.sottoclasse.talentiDati) {
            // Una tradizione decide anche l'abilità. Va scelta persino con l'abilità già addestrata.
            // Vale per il solo Bloodrager: Spellshot e Palatine Detective hanno percorsi imposti, ma una tradizione fissa.
            const tradizione = t.nome === 'Bloodrager Dedication';
            const c = t.posto === undefined || (!tradizione && v.gia?.fonte === t.nome) ? undefined : abilitaDellImposta(t.nome);
            if (!c) continue;
            const libere = c.opzioni!.filter(a => !date.has(a));
            const offerte = tradizione && v.gia ? c.opzioni! : libere;
            const valore = tradizione ? offerte.find(a => opzioniMancanti(c).includes(a)) ?? offerte[0] : libere[giro % libere.length];
            if (valore) sottoscelte.push({ fonte: t.nome, flag: c.flag, valore, abilita: [valore] });
            else gia = { ...inv.dedizioni.find(d => d.nome === t.nome)!.giaAddestrato!, fonte: t.nome };
        }
        const ammesse = inv.vincoli && [...new Set([...inv.vincoli.abilita, ...v.sottoclasse.abilita])];
        return { ...v, gia, sottoscelte, assi, ...(ammesse ? { vincolate: giro % 2 ? [...ammesse].reverse() : ammesse } : {}) };
    };
    const aumentiVincolati = (v: Variante): AumentiVincolati | undefined =>
        (inv.vincoli?.aumenti && v.vincolate ? { livelli: inv.vincoli.livelli, abilita: v.vincolate } : undefined);
    /** La scelta di un'abilità fatta da una Dedizione che la sottoclasse impone */
    const abilitaDellImposta = (nome: string) => inv.dedizioni.find(d => d.nome === nome && d.giaAddestrato)?.scelte
        .find(c => c.opzioni?.length && c.opzioni.every(o => (ABILITA as readonly string[]).includes(o)));
    const fattibili = new Map<string, boolean>();
    const fattibile = (v: Variante, minimi: Record<string, number>, chiave: string): boolean => {
        if (!v.assi) return realizzabile(minimi, chiave);
        const nome = JSON.stringify([v.assi.origine.stirpe, v.assi.origine.background, chiave, Object.entries(minimi).sort()]);
        const nota = fattibili.get(nome) ?? aumentiDellOrigine(v.assi.origine, chiave as AbilityName, minimi) !== null;
        fattibili.set(nome, nota);
        return nota;
    };
    const diQuestaStirpe = (v: Variante, t: Talento) => !t.stirpi || t.stirpi.includes(v.assi!.origine.tratto);

    const soddisfa = (stato: Stato, v: Variante, r: Requisito, livello: number, profondita = 0): Stato | null => {
        switch (r.tipo) {
            case 'archetipo':
                return viaCompletata(r.talenti, stato.posseduti, livello) ? stato : null;
            case 'tradizione': return r.ammesse.includes(v.sottoclasse.dettaglio?.tradizione ?? '') ? stato : null;
            case 'culto': return v.assi ? stato : null;
            case 'sottoclasse':
                return r.nome === v.sottoclasse.nome.toLowerCase() || (stato.muse.get(r.nome) ?? 99) <= livello ? stato : null;
            case 'privilegio':
                return r.livello <= livello && !v.sottoclasse.privilegiTolti.includes(r.nome) ? stato : null;
            case 'percezione': {
                const gradoBase = inv.percezione.base;
                const sale = r.grado === 'master' ? inv.percezione.master : r.grado === 'legendary' ? inv.percezione.legendary : undefined;
                return GRADI.indexOf(r.grado) < gradoBase || (sale !== undefined && sale <= livello) ? stato : null;
            }
            case 'abilita': {
                const base = baseDi(v);
                const associata = r.dellaTradizione && v.sottoscelte.find(x => x.flag === 'skill')?.valore;
                const consentite = r.abilita.filter(a => !stato.escluse?.includes(a) && (!r.dellaTradizione || a === associata));
                if (r.grado === 'trained' && consentite.some(a => base.has(a))) return stato;
                // l'abilità che è anche una scelta ancora mai fatta del talento (Consult the Spirits) va per prima
                const voluta = (a: string) => Number(!stato.preferenza?.includes(a));
                const preferite = [...consentite].sort((a, b) =>
                    voluta(a) - voluta(b) || Number(!base.has(a)) - Number(!base.has(b)) || Number(!stato.richieste.some(x => x.abilita === a)) - Number(!stato.richieste.some(x => x.abilita === b)) || confronta(a, b));
                for (const abilita of preferite) {
                    const richieste = [...stato.richieste, { abilita, grado: r.grado, entro: livello }];
                    if (programma(richieste, base, libereDi(v), obbligate(v), inv.posti.aumenti, aumentiVincolati(v))) return { ...stato, richieste };
                }
                return null;
            }
            case 'caratteristica': {
                const gia = r.alternative.some(a => (stato.minimi[a.car] ?? 0) >= a.minimo);
                if (gia) return stato;
                const chiave = v.chiave ?? inv.chiaveClasse[0];
                const alternative = [...r.alternative].sort((a, b) => Number(b.car === chiave) - Number(a.car === chiave) || confronta(a.car, b.car));
                for (const scelta of alternative) {
                    const minimi = { ...stato.minimi, [scelta.car]: Math.max(scelta.minimo, stato.minimi[scelta.car] ?? 0) };
                    if (fattibile(v, minimi, chiave)) return { ...stato, minimi };
                }
                return null;
            }
            case 'divino':
                return v.assi?.profilo && dioSoddisfa(v.assi.profilo, r.chiede, !v.sottoclasse.senzaFonte) ? stato : null;
            case 'armaDivina':
                // addestrati dal 1° per la classe; esperti dal livello della dottrina
                return r.grado === 'trained' || (r.grado === 'expert' && (v.sottoclasse.armaEsperta ?? 99) <= livello) ? stato : null;
            case 'arma': {
                const categoria = inv.armi[r.arma];
                if ((inv.competenzeArmi[categoria] ?? 0) > 0) return stato;
                if (viaDivina(r.arma)) {
                    // il dio scelto decide anche il caso «già addestrata»: la sua abilità divina è già nella base oppure no
                    const giaSua = v.gia?.fonte === v.sottoclasse.nome;
                    // «non addestrata»: la base ha già l'abilità del dio fissato dalla variante, quindi un altro dio non vale
                    const fissato = v.sottoscelte.find(x => x.fonte === v.sottoclasse.nome)?.valore;
                    const date = new Set([...inv.abilitaClasse, ...v.sottoclasse.abilita]);
                    const dio = stato.divinita ?? inv.armiDivine[r.arma].find(d => (giaSua
                        ? (inv.abilitaDivine[d] ?? []).some(a => date.has(a))
                        : d === fissato));
                    return v.sottoclasse.armaDivina && dio && inv.armiDivine[r.arma].includes(dio) ? { ...stato, divinita: dio } : null;
                }
                const esito = soddisfa(stato, v, { tipo: 'talento', nome: ARMI_INSOLITE }, livello, profondita);
                return esito && { ...esito, armi: [...esito.armi, r.arma] };
            }
            case 'talento': {
                if ((stato.posseduti.get(r.nome) ?? 99) <= livello) return stato;
                const t = perNome.get(r.nome);
                // un talento di classe va preso in un posto di classe precedente: ci pensa la priorità di chi lo richiede
                if (!t || diClasse.has(r.nome) || profondita > 3) return null;
                const tipo: TipoPosto = inv.riempimento.skill.some(x => x.nome === t.nome) ? 'skill'
                    : inv.riempimento.general.some(x => x.nome === t.nome) ? 'general' : 'ancestry';
                if (tipo === 'ancestry' && !inv.riempimento.ancestry.some(x => x.nome === t.nome)) return null;
                const liberi = stato.vuoti.filter(u => u.tipo === tipo && u.livello <= livello && t.livello <= u.massimo)
                    .sort((a, b) => a.livello - b.livello);
                for (const u of liberi) {
                    const preso = prendi(stato, v, t, u, profondita + 1);
                    if (preso) return preso;
                }
                return null;
            }
            case 'oppure': {
                for (const a of r.alternative) {
                    const esito = soddisfa(stato, v, a, livello, profondita);
                    if (esito) return esito;
                }
                return null;
            }
            default:
                return null; // `ignoto`, `nome`, `dadi` non risolti: mai soddisfatti
        }
    };

    /** Il talento e ciò che le sue regole danno; `false`: uno di quelli c'è già quante volte si può */
    const concede = (stato: Stato, nome: string, livello: number): boolean => {
        const dato = perNome.get(nome);
        if (dato && (stato.copie.get(nome) ?? 0) >= dato.volte) return false;
        stato.concessi.push({ livello, talento: nome });
        stato.posseduti.set(nome, Math.min(stato.posseduti.get(nome) ?? 99, livello));
        stato.copie.set(nome, (stato.copie.get(nome) ?? 0) + 1);
        return (dato?.concede ?? []).every(x => concede(stato, x, livello));
    };

    /** Mette `t` nel posto `u` se i requisiti si possono soddisfare */
    const prendi = (stato: Stato, v: Variante, t: Talento, u: Vuoto, profondita = 0): Stato | null => {
        if ((stato.copie.get(t.nome) ?? 0) >= t.volte || livelloDi(v.sottoclasse, t) > u.massimo) return null;
        if (!diQuestaStirpe(v, t)) return null;
        if (t.scelte.some(c => c.difese) && !armaturaDi(v)) return null;
        // un talento con più copie e un'abilità per copia (Consult the Spirits): ogni copia chiede un'abilità diversa
        // (solo se la scelta del talento è un'abilità: Terrain Stalker sceglie un terreno, il suo prerequisito può restare lo stesso)
        const requisiti = !u.vincolate ? t.requisiti : t.requisiti.map((r): Requisito => {
            const adatte = r.tipo === 'abilita' ? r.abilita.filter(a => u.vincolate!.includes(a)) : [];
            return r.tipo === 'abilita' && adatte.length ? { ...r, abilita: adatte } : r;
        });
        // il posto vincolato vuole un talento di quelle abilità; con una scelta propria (Assurance) l'abilità la deciderebbe la sessione
        if (u.vincolate && (t.scelte.length || !requisiti.some(r => r.tipo === 'abilita' && r.abilita.every(a => u.vincolate!.includes(a))))) return null;
        const sceltaDiAbilita =t.scelte.some(c => c.opzioni?.some(o => t.requisiti.some(r => r.tipo === 'abilita' && r.abilita.includes(o))));
        const escluse = t.volte > 1 && sceltaDiAbilita ? stato.legate.get(t.nome)?.map(x => x.abilita) : undefined;
        let esito: Stato | null = { ...copia(stato), vuoti: stato.vuoti.filter(x => x !== u), preferenza: t.scelte.flatMap(opzioniMancanti), escluse };
        let legata: string | undefined;
        for (const r of requisiti) {
            const prima: number = esito.richieste.length;
            esito = soddisfa(esito, v, r, u.livello, profondita);
            if (!esito) return null;
            if (r.tipo === 'abilita') legata = esito.richieste[prima]?.abilita ?? r.abilita.find(a => baseDi(v).has(a) && !escluse?.includes(a));
        }
        esito = { ...copia(esito), preferenza: undefined, escluse: undefined };
        if (legata) esito.legate.set(t.nome, [...(esito.legate.get(t.nome) ?? []), { livello: u.livello, abilita: legata }]);
        esito.posti.push({ livello: u.livello, tipo: u.tipo, talento: t.nome, ...(u.origine ? { origine: u.origine } : {}) });
        esito.copie.set(t.nome, (esito.copie.get(t.nome) ?? 0) + 1);
        esito.posseduti.set(t.nome, Math.min(esito.posseduti.get(t.nome) ?? 99, u.livello));
        return t.concede.every(x => concede(esito!, x, u.livello)) ? esito : null;
    };

    // nel caso «già addestrata» le abilità della concessione non stanno nella base: si prendono prima, con le scelte libere
    const baseDi = (v: Variante) => new Set([
        ...inv.abilitaClasse, ...v.sottoclasse.abilita,
        // l'abilità che la sottoclasse fa scegliere (Mastermind) è data, non va presa di nuovo
        ...abilitaScelte(v.scelte),
        ...(v.gia && v.gia.fonte === v.dedizione ? [] : inv.dedizioni.find(d => d.nome === v.dedizione)?.giaAddestrato?.abilita ?? []),
        ...v.sottoscelte.filter(x => x.fonte !== v.gia?.fonte).flatMap(x => x.abilita),
        ...abilitaDegliAssi(v.assi),
    ]);
    const obbligate = (v: Variante) => {
        const date = new Set([...inv.abilitaClasse, ...v.sottoclasse.abilita, ...abilitaScelte(v.scelte), ...abilitaDegliAssi(v.assi)]);
        const daScelta = v.sottoscelte.filter(x => x.fonte === v.gia?.fonte).flatMap(x => x.abilita).filter(a => !date.has(a));
        return [...new Set([...(v.gia?.abilita ?? []).filter(a => !v.assi || !date.has(a)), ...daScelta])];
    };

    /** L'ordine di acquisizione: per livello, e nello stesso livello prima ciò che un altro talento chiede */
    function inOrdine(posti: Posto[], sottoclasse: string): Posto[] {
        const restanti = [...posti].sort((a, b) => a.livello - b.livello || confronta(a.tipo, b.tipo) || confronta(a.talento, b.talento));
        const dipende = (b: Posto, a: Posto): boolean => {
            const chiesto = perNome.get(b.talento)?.requisiti ?? [];
            const nomi = [a.talento, ...(perNome.get(a.talento)?.concede ?? [])];
            return chiesto.flatMap(talentiChiesti).some(n => nomi.includes(n))
                || (b.origine === 'ambizione' && a.talento === AMBIZIONE)
                || (b.origine === 'addestramento generale' && a.talento === ADDESTRAMENTO_GENERALE)
                || (a.talento === 'Multifarious Muse' && chiesto.some(r => r.tipo === 'sottoclasse' && r.nome !== sottoclasse.toLowerCase()));
        };
        const esito: Posto[] = [];
        while (restanti.length) {
            const livello = restanti[0].livello;
            const i = restanti.findIndex(b => b.livello === livello && !restanti.some(a => a !== b && a.livello === livello && dipende(b, a)));
            esito.push(...restanti.splice(Math.max(i, 0), 1));
        }
        return esito;
    }

    function costruisci(variante: Variante, numero: number, percorso: Talento[] = []): Personaggio | null {
        const v = vesti(variante, numero);
        const p: Personaggio = {
            id: `${inv.classe.toLowerCase()}-${String(numero).padStart(2, '0')}`, ...(v.assi ? { assi: v.assi } : {}), sottoclasse: v.sottoclasse.nome, chiave: v.chiave,
            caratteristicheMinime: {}, abilitaIniziali: [], spazioInt: 0, aumenti: [], concessi: [], posti: [], scelte: [],
            giaAddestrato: v.gia,
        };
        const vuoto = (tipo: TipoPosto) => (livello: number): Vuoto => ({ tipo, livello, massimo: livello });
        let stato: Stato = {
            vuoti: [
                ...inv.posti.class.map(vuoto('class')),
                ...inv.posti.skill.map(livello => ({ ...vuoto('skill')(livello),
                    ...(v.vincolate && inv.vincoli?.livelli.includes(livello) ? { vincolate: v.vincolate } : {}) })),
                ...inv.posti.general.map(vuoto('general')), ...inv.posti.ancestry.map(vuoto('ancestry')),
            ],
            posti: [], posseduti: new Map(), copie: new Map(), concessi: [], legate: new Map(), richieste: [], minimi: {},
            muse: new Map(), armi: [],
        };
        // una concessione obbligatoria che non si può dare (talento non ripetibile già dato) è un errore del piano, non si scarta
        const concedi = (nome: string, livello: number) => {
            if (!concede(stato, nome, livello)) throw new Error(`${p.id}: «${nome}» è già stato dato e non si ripete`);
        };
        for (const c of v.scelte) annota(p, c.fonte, c.flag, c.valore);
        if (v.assi) {
            // il talento del background c'è già: nessun posto lo riprende
            stato.posseduti.set(v.assi.origine.talentoBackground, 1);
            stato.copie.set(v.assi.origine.talentoBackground, 1);
        }
        const dettaglio = v.assi?.dettaglio;
        if (dettaglio?.casella === 'furyFeat') {
            const bonus = inv.talenti.find(t => foundrySlug(t.nome) === dettaglio.valore && t.livello === 1);
            if (!bonus) throw new Error('Talento di Furia assente');
            concedi(bonus.nome, 1);
        }
        for (const dato of v.sottoclasse.talentiDati) {
            if (dato.soloArmaSemplice && !v.assi?.profilo?.armaSemplice) continue;
            const u = dato.posto === undefined ? undefined : stato.vuoti.find(x => x.tipo === 'class' && x.livello === dato.posto);
            if (!u) { concedi(dato.nome, dato.livello); continue; }
            // la sottoclasse impone il talento in quel posto: i suoi prerequisiti sono la sottoclasse stessa
            stato.vuoti = stato.vuoti.filter(x => x !== u);
            stato.posti.push({ livello: u.livello, tipo: 'class', talento: dato.nome });
            stato.posseduti.set(dato.nome, u.livello);
            stato.copie.set(dato.nome, 1);
            // Il requisito di una concessione alternativa si legge PRIMA dei doni della fonte.
            const imposto = perNome.get(dato.nome);
            const sostituite = new Set<string>();
            if (v.assi) for (const c of imposto?.scelte ?? []) {
                if (c.flag === abilitaDellImposta(dato.nome)?.flag) continue;
                if (c.inveceDi) {
                    if ((stato.posseduti.get(c.inveceDi) ?? Infinity) > u.livello) continue;
                    sostituite.add(c.inveceDi);
                }
                annota(p, c.fonte, c.flag, c.opzioni ? (opzioniMancanti(c)[0] ?? c.opzioni[0]) : null);
            }
            for (const figlio of imposto?.concede ?? []) if (!sostituite.has(figlio)) concedi(figlio, u.livello);
        }
        const dedizione = inv.dedizioni.find(d => d.nome === v.dedizione);
        if (dedizione) {
            concedi(dedizione.nome, 1);
            // «anche senza il livello, ma con gli altri prerequisiti»
            for (const r of dedizione.requisiti) {
                const esito = soddisfa(stato, v, r, 1);
                if (!esito) throw new Error(`${p.id}: ${dedizione.nome} chiede ${JSON.stringify(r)}, che il piano non sa soddisfare`);
                stato = esito;
            }
        }
        for (const c of stato.concessi) if (diClasse.has(c.talento)) coperti.add(c.talento);
        for (const s of dedizione?.scelte ?? []) annota(p, s.fonte, s.flag, null);

        // Ambizione Naturale nel primo posto di stirpe: un posto di classe di 1° in più
        // (è un talento umano: con un'origine a rotazione non c'è)
        const stirpe = stato.vuoti.filter(u => u.tipo === 'ancestry').sort((a, b) => a.livello - b.livello)[0];
        if (!v.assi) {
            const ambizione = perNome.get(AMBIZIONE);
            const conAmbizione = stirpe && ambizione ? prendi(stato, v, ambizione, stirpe) : null;
            if (!conAmbizione) throw new Error(`${p.id}: «${AMBIZIONE}» non si può prendere`);
            stato = conAmbizione;
            stato.vuoti.push({ tipo: 'class', livello: stirpe.livello, massimo: 1, origine: 'ambizione' });
        }

        // un talento che la sottoclasse anticipa va provato al livello ridotto, almeno una volta
        for (const [nome, livello] of Object.entries(v.sottoclasse.livelliRidotti)) {
            const t = perNome.get(nome);
            const u = stato.vuoti.find(x => x.tipo === 'class' && x.livello === livello && !x.origine);
            if (!t || !u || anticipati.has(nome)) continue;
            const esito = prendi(stato, v, t, u);
            if (!esito) continue;
            stato = esito;
            anticipati.add(nome);
            coperti.add(nome);
            sceltaTalento(t, livello);
        }

        // posti di classe, dal più basso (a pari livello quello di Ambizione, che accetta solo talenti di 1°)
        const diClassePosti = () => stato.vuoti.filter(u => u.tipo === 'class').sort((a, b) => a.livello - b.livello || a.massimo - b.massimo);
        // Una sola Dedizione nel percorso. Se la sottoclasse ne dà già una, non apriamo un secondo archetipo
        // (Player Core p. 215). Riserviamo i primi posti ordinari validi prima di riempire il resto.
        if (percorso.length && inv.dedizioni.some(d => stato.posseduti.has(d.nome))) return null;
        const imposti = (v.sottoclasse.percorsiImposti?.[v.indice ?? 0] ?? []).map(nome => {
            const t = inv.archetipi.find(x => x.nome === nome);
            if (!t) throw new Error('Talento della Dedizione assente ' + nome);
            return t;
        });
        let ultimoLivello = 0;
        for (const t of [...imposti, ...percorso]) {
            const u = t.diAbilita ? stato.vuoti.find(x => x.tipo === 'skill' && !x.vincolate && x.livello >= t.livello)
                : diClassePosti().find(x => !x.origine && x.livello > ultimoLivello && x.massimo >= livelloDi(v.sottoclasse, t));
            if (!u) return null;
            const esito = prendi(stato, v, t, u);
            if (!esito) return null;
            stato = esito;
            if (!t.diAbilita) ultimoLivello = u.livello;
            if (diClasse.has(t.nome)) coperti.add(t.nome);
            sceltaTalento(t, u.livello);
        }
        const saltati = new Set<Vuoto>();
        for (;;) {
            const u = diClassePosti().find(x => !saltati.has(x));
            if (!u) break;
            const piuTardi = (d: Talento) => diClassePosti().some(x => x !== u && x.livello >= u.livello && x.massimo >= d.livello);
            const urgenza = (t: Talento, visti = new Set<string>()): number => {
                if (visti.has(t.nome)) return Infinity;
                visti.add(t.nome);
                const proprie = scoperta(t) ? occasioni(t) : Infinity;
                const altrui = (dipendenti.get(t.nome) ?? [])
                    .filter(d => !stato.posseduti.has(d.nome) && puo(v.sottoclasse, d) && piuTardi(d))
                    .map(d => urgenza(d, visti));
                return Math.min(proprie, ...altrui.map(x => x * (v.assi ? PESO_PREREQUISITO : 1)));
            };
            const candidati = inv.talenti
                .filter(t => livelloDi(v.sottoclasse, t) <= u.massimo && (stato.copie.get(t.nome) ?? 0) < t.volte)
                .filter(t => u.origine !== 'ambizione' || !inv.esclusiAmbizione.includes(t.nome))
                .filter(t => !stato.copie.has(t.nome) || t.scelte.some(c => opzioniMancanti(c).length > 0))
                .map(t => ({ t, urgenza: urgenza(t), sorte: sorte(seme, t.nome) }))
                .sort((a, b) => (a.urgenza === b.urgenza ? 0 : a.urgenza < b.urgenza ? -1 : 1) || b.t.livello - a.t.livello || a.sorte - b.sorte);
            let preso: { stato: Stato; t: Talento } | undefined;
            for (const { t } of candidati) {
                const esito = prendi(stato, v, t, u);
                if (esito) { preso = { stato: esito, t }; break; }
            }
            if (!preso) { saltati.add(u); continue; }
            stato = preso.stato;
            coperti.add(preso.t.nome);
            sceltaTalento(preso.t, u.livello);
        }

        /** Le scelte di un talento di classe appena preso; «Multifarious Muse» aggiunge una musa e un suo talento di 1° */
        function sceltaTalento(t: Talento, livello: number): void {
            if (t.nome === 'Bloodline Mutation') {
                for (const [flag, valore] of Object.entries(mutazione(p.sottoclasse))) annota(p, t.nome, flag, valore);
                return;
            }
            if (t.nome !== 'Multifarious Muse') {
                for (const c of t.scelte) {
                    const valore = t.nome === 'Elemental Evolution' ? evoluzione(v.indice ?? 0)
                        : c.opzioni ? opzioniMancanti(c)[0] ?? c.opzioni[0] : null;
                    annota(p, c.fonte, c.flag, valore);
                }
                return;
            }
            const esclusive = (musa: string) => inv.talenti.filter(x => !coperti.has(x.nome) && x.requisiti.some(r => r.tipo === 'sottoclasse' && r.nome === musa));
            const musa = nomiSottoclassi
                .filter(m => m !== v.sottoclasse.nome.toLowerCase() && !stato.muse.has(m))
                .map(m => {
                    const scelta = t.scelte.find(c => c.opzioni?.some(o => o.toLowerCase() === m));
                    const manca = !!scelta && opzioniMancanti(scelta).some(o => o.toLowerCase() === m);
                    return { m, manca, quanti: esclusive(m).length };
                })
                .sort((a, b) => Number(b.manca) - Number(a.manca) || b.quanti - a.quanti || confronta(a.m, b.m))[0]?.m;
            if (!musa) return;
            stato.muse.set(musa, livello);
            for (const c of t.scelte) {
                const opzione = c.opzioni?.find(o => o.toLowerCase() === musa);
                if (opzione) annota(p, c.fonte, c.flag, opzione);
            }
            const dono = esclusive(musa).concat(inv.talenti.filter(x => x.requisiti.some(r => r.tipo === 'sottoclasse' && r.nome === musa)))
                .find(x => x.livello === 1 && !stato.posseduti.has(x.nome));
            if (dono) {
                concedi(dono.nome, livello);
                coperti.add(dono.nome);
                annota(p, t.nome, t.scelte.find(c => !c.opzioni)?.flag ?? 'talento', dono.nome);
            }
        }

        // Addestramento Generale nel primo posto di stirpe libero: un talento generale di 1° in più
        const libero = stato.vuoti.filter(u => u.tipo === 'ancestry').sort((a, b) => a.livello - b.livello)[0];
        const addestramento = perNome.get(ADDESTRAMENTO_GENERALE);
        if (!v.assi && libero && addestramento && !stato.posseduti.has(addestramento.nome)) {
            const preso = prendi(stato, v, addestramento, libero);
            if (preso) {
                stato = preso;
                stato.vuoti.push({ tipo: 'general', livello: libero.livello, massimo: 1, origine: 'addestramento generale' });
            }
        }

        // gli altri posti: prima le scelte ancora viste una volta sola (servono due valori), poi quelle mai viste, poi i meno usati
        // un elenco chiuso va coperto per intero (progetto §2.4): prima i talenti con un'opzione che nessuno ha ancora scelto, e dello
        // stesso talento tante copie quante opzioni restano (una per posto, ognuna con la sua)
        const chiusa = (t: Talento) => t.scelte.filter(c => c.opzioni && !c.difese);
        const libere = (t: Talento) => Math.max(0, ...chiusa(t).map(c => opzioniMancanti(c).length)) - (stato.copie.get(t.nome) ?? 0);
        // il tipo di armatura che dà Armor Proficiency dipende dalla sottoclasse: ogni tipo possibile va provato (media per chi ha la leggera,
        // pesante per chi ha già la media)
        const armaturaNuova = (t: Talento) => t.scelte.some(c => c.difese && !scelte.get(`${c.fonte}|${c.flag}`)?.has(armaturaDi(v) ?? ''));
        const punteggio = (t: Talento) => {
            const volte = usi.get(t.nome) ?? 0;
            if (armaturaNuova(t)) return -101;
            // i talenti che si prendono una volta sola per personaggio (Specialty Crafting, 12 opzioni) prima di quelli ripetibili
            if (chiusa(t).length && libere(t) > 0) return -100 + Math.min(t.volte, 50);
            // una scelta aperta già vista una volta sola (anche data da un altro talento) chiede un secondo valore
            if (t.scelte.some(unaSola) || testoUnaSola(t)) return -50;
            if (t.scelte.length && volte === 1) return 0;
            if (t.scelte.length && volte === 0) return 1;
            return 2 + volte;
        };
        for (const u of [...stato.vuoti].filter(x => x.tipo !== 'class').sort((a, b) => a.livello - b.livello || confronta(a.tipo, b.tipo))) {
            if (!stato.vuoti.includes(u)) continue;
            const pool = inv.riempimento[u.tipo as 'skill' | 'general' | 'ancestry']
                .filter(t => t.livello <= u.massimo && diQuestaStirpe(v, t) && ![AMBIZIONE, ADDESTRAMENTO_GENERALE, ARMI_INSOLITE].includes(t.nome)
                    && (!stato.posseduti.has(t.nome) || (chiusa(t).length > 0 && libere(t) > 0)))
                // il riempimento non aggiunge richieste di caratteristica: insieme potrebbero essere impossibili
                .filter(t => t.requisiti.every(r => r.tipo !== 'caratteristica' || r.alternative.some(a => (stato.minimi[a.car] ?? 0) >= a.minimo)))
                .map(t => ({ t, punti: punteggio(t), sorte: sorte(seme, t.nome) }))
                .sort((a, b) => a.punti - b.punti || b.t.livello - a.t.livello || a.sorte - b.sorte);
            for (const { t } of pool) {
                const esito = prendi(stato, v, t, u);
                if (esito) { stato = esito; break; }
            }
        }

        p.posti = inOrdine(stato.posti, v.sottoclasse.nome);
        p.concessi = stato.concessi;
        if (p.assi && p.posti.some(x => perNome.get(x.talento)?.requisiti.some(r => r.tipo === 'culto'))) p.assi.culto = 'Sarenrae';
        for (const c of p.concessi) if (diClasse.has(c.talento)) coperti.add(c.talento);
        for (const posto of p.posti) usi.set(posto.talento, (usi.get(posto.talento) ?? 0) + 1);
        // le scelte dei talenti di riempimento e dei talenti dati da altri talenti (quelle di classe sono già annotate)
        // (anche i talenti di classe dati senza posto: una scelta che hanno non sparisce perché il posto non c'è)
        const daAltri = p.concessi.filter(c => c.talento !== dedizione?.nome)
            .map(c => ({ livello: c.livello, tipo: 'general' as TipoPosto, talento: c.talento }));
        const copieViste = new Map<string, number>();
        for (const posto of [...p.posti, ...daAltri]) {
            if (posto.tipo === 'class') continue;
            if (posto.talento === ARMI_INSOLITE) { annota(p, ARMI_INSOLITE, 'arma', stato.armi[0] ?? null); continue; }
            const copia = copieViste.get(posto.talento) ?? 0;
            copieViste.set(posto.talento, copia + 1);
            // la scelta di questi due è il talento che il piano mette nel posto che danno
            const dato = posto.talento === AMBIZIONE ? 'ambizione' : posto.talento === ADDESTRAMENTO_GENERALE ? 'addestramento generale' : undefined;
            for (const c of perNome.get(posto.talento)?.scelte ?? []) {
                const volte = comparse(`${c.fonte}|${c.flag}`);
                // la copia i-esima, nell'ordine dei livelli, ha l'abilità che soddisfa il suo prerequisito
                const legata = [...(stato.legate.get(posto.talento) ?? [])].sort((a, b) => a.livello - b.livello)[copia]?.abilita;
                const valore = dato ? p.posti.find(x => x.origine === dato)?.talento ?? null
                    : c.difese ? armaturaDi(v) ?? null
                        : c.opzioni && legata && c.opzioni.includes(legata) ? legata
                            : c.opzioni ? opzioniMancanti(c)[0] ?? c.opzioni[volte % c.opzioni.length] : null;
                annota(p, c.fonte, c.flag, valore);
            }
        }
        // abilità decise da ordine, mistero, stirpe, patrono, eidolon o divinità: il valore l'ha fissato la variante
        // (il dio dell'arma di Sawtooth Grapple vince)
        for (const x of v.sottoscelte) {
            const valore = x.fonte === p.sottoclasse && stato.divinita ? stato.divinita : x.valore;
            const casella = p.scelte.find(s => s.fonte === x.fonte && s.flag === x.flag);
            if (casella) casella.valore = valore; else annota(p, x.fonte, x.flag, valore);
        }
        if (stato.divinita && !v.sottoscelte.some(x => x.fonte === p.sottoclasse)) throw new Error(`${p.id}: manca la casella della divinità`);
        // le scelte scritte solo nel testo di ciò che il personaggio ha: il valore lo sceglie la sessione
        const suoi = inv.privilegiDiClasse.filter(n => !v.sottoclasse.privilegiTolti.includes(n.toLowerCase()));
        const tutti = [...p.concessi.map(c => c.talento), ...p.posti.map(x => x.talento)];
        const usati = new Set([...suoi, p.sottoclasse, ...tutti]);
        // i talenti che un altro dà «con qualsiasi abilità»: la scelta si fa giocando
        const liberi = new Set(tutti.flatMap(n => perNome.get(n)?.concedeLiberi ?? []));
        // la sottoclasse che dà o fa scegliere una Dedizione: «scegli un talento» è già deciso dalla concessione
        const conDedizione = inv.dedizioni.some(d => usati.has(d.nome));
        const abilita = programma(stato.richieste, baseDi(v), libereDi(v), obbligate(v), inv.posti.aumenti, aumentiVincolati(v));
        if (!abilita) throw new Error(`${p.id}: abilità non programmabili`);
        p.abilitaIniziali = abilita.iniziali;
        p.aumenti = abilita.aumenti;
        if (abilita.extra) p.aumentiExtra = abilita.extra;
        // un'abilità data due volte (la divinità del Chierico che dà Religione) lascia una scelta libera in più
        const doppie = [...inv.abilitaClasse, ...v.sottoclasse.abilita, ...abilitaDegliAssi(v.assi)];
        // L'Empirismo può scegliere Società, che la classe dà già: l'app restituisce un posto libero
        const empirismo = v.scelte.filter(s => s.fonte === 'Empiricism Methodology' && s.valore && inv.abilitaClasse.includes(s.valore)).length;
        const sostitutive = (v.gia ? (v.assi ? 1 : Math.max(1, obbligate(v).length)) : 0) + (v.assi ? doppie.length - new Set(doppie).size : 0) + empirismo;
        p.spazioInt = ABILITA.length - baseDi(v).size - libereDi(v) - sostitutive
            - p.aumenti.filter(a => a.grado === 'trained').length;
        for (const testo of inv.testiConScelta) {
            if (!usati.has(testo.fonte) || liberi.has(testo.fonte) || DECISE_ALTROVE.has(testo.oggetto)) continue;
            if (testo.maestroIn && !p.aumenti.some(a => a.abilita === testo.maestroIn && a.grado === 'master')) continue;
            // Una ChoiceSet risolve soltanto le decisioni che copre esplicitamente.
            const scelteFonte = perNome.get(testo.fonte)?.scelte ?? (testo.fonte === p.sottoclasse ? v.sottoclasse.scelte : []);
            const conRegole = scelteFonte.some(c => testo.oggetto !== null && c.copre.includes(testo.oggetto))
                // la divinità o l'eidolon che il piano ha già fissato
                || (['divinita', 'percorso'].includes(testo.oggetto ?? '') && v.sottoscelte.some(x => x.fonte === testo.fonte))
                || (testo.fonte === p.sottoclasse && testo.oggetto === 'talento' && conDedizione);
            if (conRegole) continue;
            // Una chiave per decisione e una casella per copia del talento.
            const flag = `testo:${testo.oggetto ?? 'altro'}` + (testo.decisione ? `:${testo.decisione}` : '');
            const copie = tutti.filter(n => n === testo.fonte).length || 1;
            for (let i = 0; i < copie; i++) annota(p, testo.fonte, flag, null);
        }
        // il valore scelto in una casella è lo stesso di un'altra («una abilità… e Assurance in quella abilità»)
        for (const nome of tutti) {
            for (const dato of perNome.get(nome)?.concedeStessaAbilita ?? []) {
                const origine = p.scelte.find(s => s.fonte === nome && s.flag === 'testo:abilita');
                // la casella del talento dato viene dopo quelle dei talenti presi ai posti
                const casella = [...p.scelte].reverse().find(s => s.fonte === dato && !s.stessaDi);
                if (origine && casella) casella.stessaDi = `${origine.fonte}|${origine.flag}`;
            }
        }
        p.caratteristicheMinime = stato.minimi;
        const animale = p.scelte.find(x => x.flag === 'companionType');
        if (animale && tutti.some(n => / Steed$/.test(n))) animale.valore = 'Horse';
        presenti.add(p.sottoclasse);
        for (const nome of tutti) presenti.add(nome);
        return p;
    }

    const chiuse = [...inv.sottoclassi.flatMap(s => s.scelte), ...inv.talenti.flatMap(t => t.scelte), ...inv.archetipi.flatMap(t => t.scelte)];
    /** Le scelte di una lista di voci, ognuna una volta sola (un talento può stare in più elenchi di riempimento) */
    const senzaDoppi = (scelte: SceltaInventario[]) => [...new Map(scelte.map(c => [`${c.fonte}|${c.flag}`, c] as const)).values()];
    const riempimento = [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry];
    // gli elenchi chiusi dei talenti di riempimento (un solo elenco per talento, anche se sta in più elenchi di riempimento)
    const diRiempimento = senzaDoppi(riempimento.flatMap(t => t.scelte.filter(c => c.opzioni && !c.difese)));
    const mancantiRiempimento = () => diRiempimento.reduce((n, c) => n + opzioniMancanti(c).length, 0);
    // le scelte aperte di riempimento e di Dedizioni contano come quelle di classe: due valori ciascuna
    const aperteExtra = senzaDoppi([...riempimento, ...inv.dedizioni].flatMap(t => t.scelte.filter(c => !c.opzioni)));
    const tutteAperte = [...chiuse, ...aperteExtra].filter(c => !c.opzioni);
    // una scelta aperta vale per due valori: il secondo conta come avanzamento
    const avanzamento = () => coperti.size - chiuse.reduce((n, c) => n + opzioniMancanti(c).length, 0) - mancantiRiempimento()
        + senzaDoppi(tutteAperte).reduce((n, c) => n + Math.min(comparse(`${c.fonte}|${c.flag}`), 2), 0)
        + caselleDelTesto().reduce((n, k) => n + Math.min(comparse(k), 2), 0);
    const principali = inv.sottoclassi.filter(s => !s.alternativa);
    const code = new Map(principali.map(s => [s.nome, varianti(inv, s)]));
    const tutte = new Map(inv.sottoclassi.map(s => [s.nome, varianti(inv, s)]));
    /** Ricorda la copertura, per annullare un personaggio di prova che non ne aggiunge */
    const istantanea = () => {
        const foto = {
            coperti: [...coperti], usi: [...usi], anticipati: [...anticipati], presenti: [...presenti],
            scelte: [...scelte].map(([k, v]) => [k, [...v]] as const),
        };
        return () => {
            coperti.clear(); for (const x of foto.coperti) coperti.add(x);
            presenti.clear(); for (const x of foto.presenti) presenti.add(x);
            anticipati.clear(); for (const x of foto.anticipati) anticipati.add(x);
            usi.clear(); for (const [k, v] of foto.usi) usi.set(k, v);
            scelte.clear(); for (const [k, v] of foto.scelte) scelte.set(k, new Map(v));
        };
    };
    /** Un personaggio in più: la prima variante della sottoclasse che copre qualcosa di nuovo */
    const inPiu = (s: Sottoclasse, percorso?: Talento[]): boolean => tutte.get(s.nome)!.some(variante => {
        const prima = avanzamento();
        const annulla = istantanea();
        const p = costruisci(variante, personaggi.length + 1, percorso);
        if (p && avanzamento() > prima) {
            // Stesso percorso e identici requisiti, nessuna scelta o concessione propria.
            // Conserva almeno due percorsi per le scelte aperte della Dedizione.
            const finale = percorso?.at(-1);
            if (finale?.livello === 20 && percorso && personaggi.some(pg => pg.posti.some(x => x.talento === percorso[0].nome))) {
                const alternative = inv.talenti.filter(t => t.livello === 20 && !presenti.has(t.nome) && !t.scelte.length && !t.concede.length
                    && JSON.stringify(t.requisiti) === JSON.stringify(finale.requisiti)
                    && !inv.testiConScelta.some(x => x.fonte === t.nome && x.oggetto !== 'tavolo'));
                if (alternative.length) p.alternativeFinali = alternative.map(t => t.nome);
                for (const t of alternative) { presenti.add(t.nome); coperti.add(t.nome); }
            }
            personaggi.push(p);
            return true;
        }
        annulla();
        return false;
    });
    // Solo dopo la copertura ordinaria: i prerequisiti d'archetipo non spostano i personaggi già pianificati.
    // Ripetiamo il percorso anche quando resta una scelta aperta della Dedizione con un solo valore.
    const percorsi = inv.talenti.flatMap(t => t.requisiti.flatMap(vieArchetipo).flatMap(via => {
        const passi = via.map(n => inv.archetipi.find(a => a.nome === n));
        if (!passi.every((a): a is Talento => !!a)) return [];
        return [[...passi, t]];
    }));
    const aggiungiPercorso = () => percorsi.some(percorso =>
        percorso.some(t => !presenti.has(t.nome) || t.scelte.some(manca) || testoUnaSola(t))
        && principali.some(s => percorso.every(t => conVia(s, t)) && inPiu(s, percorso)));
    while (personaggi.length < 200) {
        const inAttesa = principali.filter(s => code.get(s.nome)!.length > 0);
        // talenti scoperti più opzioni scoperte che questa sottoclasse può scegliere (la propria musa non si sceglie di nuovo)
        // (le caselle del testo contano solo quando le varianti obbligatorie sono finite: prima non cambiano l'ordine in cui si copre)
        const testoDaProvare = inAttesa.length ? 0 : caselleDelTesto().filter(k => comparse(k) < 2).length;
        const mancanti = (s: Sottoclasse) => inv.talenti.filter(t => !coperti.has(t.nome) && sua(s, t)).length
            + inv.talenti.filter(t => sua(s, t)).flatMap(t => t.scelte.flatMap(opzioniMancanti))
                .filter(o => o.toLowerCase() !== s.nome.toLowerCase()).length
            + inv.talenti.filter(t => sua(s, t)).flatMap(t => t.scelte.filter(unaSola)).length
            + mancantiRiempimento() + aperteExtra.filter(unaSola).length + testoDaProvare;
        // Con le divinità a rotazione ruotano anche le dottrine: prima quella con meno personaggi
        const gia = (s: Sottoclasse) => personaggi.filter(p => p.assi?.profilo && p.sottoclasse === s.nome).length;
        const ordine = (inAttesa.length ? inAttesa : principali)
            .map(s => ({ s, mancanti: mancanti(s) }))
            .sort((a, b) => gia(a.s) - gia(b.s) || (a.s.scuola && b.s.scuola
                ? Number(a.s.scuola.senzaTesi) - Number(b.s.scuola.senzaTesi) : 0) || b.mancanti - a.mancanti || confronta(a.s.nome, b.s.nome));
        if (inAttesa.length) {
            const variante = code.get(ordine[0].s.nome)!.shift()!;
            const p = costruisci(variante, personaggi.length + 1);
            if (!p) throw new Error(variante.sottoclasse.nome + ': percorso obbligatorio irrealizzabile');
            personaggi.push(p);
            continue;
        }
        // nessuna variante di nessuna sottoclasse aggiunge qualcosa: ciò che resta non si può prendere
        // Per ultime le scelte aperte dei talenti d'archetipo che nessun talento di classe richiede (Basic Arcana dello Spellshot)
        if (!ordine.some(o => o.mancanti > 0 && inPiu(o.s)) && !aggiungiPercorso()
            && !(inv.archetipi.some(t => t.scelte.some(unaSola)) && principali.some(s => inPiu(s)))) break;
    }

    // Sullo stesso stato iniziale si provano anche le scuole senza ulteriori scelte.
    const alternative = inv.sottoclassi.filter(s => s.alternativa);
    alternative.forEach((s, i) => {
        if (!s.scuola || s.scelte.length || s.talentiDati.length) throw new Error(s.nome + ': serve un percorso proprio');
        const scuola = personaggi[i % personaggi.length].assi!.scuola!;
        (scuola.alternative ??= []).push({ nome: s.nome, id: s.scuola.id });
    });
    // PC 198. Il posto acquistato e il dono della tesi non possono essere
    // entrambi Familiar. Scambiare due tesi mantiene tutte le prove dei posti.
    const famiglio = 'improved-familiar-attunement';
    const acquista = (p: Personaggio) => p.posti.some(x => x.talento === 'Familiar');
    for (const p of personaggi) {
        const scuola = p.assi?.scuola;
        if (scuola?.tesi !== famiglio || !acquista(p)) continue;
        const altra = personaggi.find(x => x.assi?.scuola?.tesi && x.assi.scuola.tesi !== famiglio
            && x.assi.scuola.tesi !== 'experimental-spellshaping' && !acquista(x))?.assi?.scuola;
        if (!altra) throw new Error('Nessuna tesi compatibile con il posto di Familiar');
        [scuola.tesi, altra.tesi] = [altra.tesi, scuola.tesi];
    }
    const usati = new Set(personaggi.flatMap(p => p.posti.map(x => x.talento)));
    const riempimentoUsato = riempimento.filter(t => usati.has(t.nome));

    return {
        classe: inv.classe,
        personaggi,
        scoperti: inv.talenti.filter(t => !coperti.has(t.nome)).map(t => t.nome).sort(confronta),
        // anche i talenti di riempimento che il piano usa (Armor Proficiency no: il tipo lo decidono le armature già addestrate);
        // un talento sta in più elenchi di riempimento: ogni opzione si dice una volta sola
        opzioniScoperte: [...new Set([...chiuse, ...riempimentoUsato.flatMap(t => t.scelte.filter(c => !c.difese))]
            .flatMap(c => opzioniMancanti(c).map(o => `${c.fonte}: ${o}`)))].sort(confronta),
        aperteScoperte: [...new Set([
            ...[...chiuse, ...aperteExtra].filter(unaSola).map(c => `${c.fonte}|${c.flag}`),
            ...caselleDelTesto().filter(k => comparse(k) < 2),
        ])].sort(confronta),
    };
}
