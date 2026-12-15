/**
 * Il piano del banco (progetto §2.3): assegna ogni voce dell'inventario a un posto di un personaggio, solo sui dati. La copertura
 * si costruisce: un personaggio alla volta, dalla sottoclasse con più voci scoperte; a ogni posto di classe la voce scoperta con
 * meno occasioni. Gli altri posti vanno ai talenti con una scelta, poi ai meno usati. Il seme scioglie solo i pareggi.
 *
 * Il piano dice ciò che rende legale ogni talento (abilità per livello, caratteristiche minime, sottoclasse) e lascia alla
 * sessione ciò che i dati non decidono (`valore: null`).
 */
import type { GiaAddestrato, Inventario, SceltaInventario, Sottoclasse, Talento } from './inventario';
import { ABILITA, LIVELLO_MINIMO, GRADI, type Grado, type Requisito } from './prerequisiti';
import { confronta, sorte } from './seme';

export type TipoPosto = 'class' | 'skill' | 'general' | 'ancestry';

export interface Posto { livello: number; tipo: TipoPosto; talento: string; origine?: 'ambizione' | 'addestramento generale' }
export interface Aumento { livello: number; abilita: string; grado: Grado }
export interface SceltaPiano { fonte: string; flag: string; valore: string | null; /** quante volte la stessa casella è già comparsa */ variante: number }

export interface Personaggio {
    id: string;
    sottoclasse: string;
    /** Caratteristica chiave scelta fra le alternative della sottoclasse (`null`: quella della classe) */
    chiave: string | null;
    caratteristicheMinime: Record<string, number>;
    /** Le abilità da addestrare al 1° con le scelte libere */
    abilitaIniziali: string[];
    aumenti: Aumento[];
    /** Talenti dati dalla sottoclasse o da un altro talento, senza posto */
    concessi: Array<{ livello: number; talento: string }>;
    posti: Posto[];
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

/**
 * Scelte libere al 1° e aumenti per livello che soddisfano le richieste entro la loro scadenza; `null` se non bastano.
 * Un aumento per livello; prima la scadenza più vicina.
 */
export function programma(
    richieste: Richiesta[], base: ReadonlySet<string>, libere: number, obbligate: string[], livelli: number[],
): { iniziali: string[]; aumenti: Aumento[] } | null {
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
    for (const livello of livelli) {
        const pronto = passi
            .filter(p => LIVELLO_MINIMO[GRADI[p.n]] <= livello && !passi.some(q => q.abilita === p.abilita && q.n < p.n))
            .sort((a, b) => a.entro - b.entro || confronta(a.abilita, b.abilita))[0];
        if (passi.some(p => p.entro < livello)) return null;
        if (!pronto) continue;
        passi.splice(passi.indexOf(pronto), 1);
        aumenti.push({ livello, abilita: pronto.abilita, grado: GRADI[pronto.n] });
    }
    return passi.length ? null : { iniziali: iniziali.sort(confronta), aumenti };
}

// ---------------------------------------------------------------------------------------------
// Varianti di sottoclasse
// ---------------------------------------------------------------------------------------------

export interface Variante {
    sottoclasse: Sottoclasse;
    chiave: string | null;
    /** Dedizione scelta dalla sottoclasse (Truffatore Mistico) */
    dedizione?: string;
    gia: (GiaAddestrato & { fonte: string }) | null;
    scelte: Array<{ fonte: string; flag: string; valore: string | null }>;
    /** Ordine, mistero, stirpe, patrono, eidolon o divinità che il piano fissa, perché ne dipende un'abilità */
    sottoscelte: Array<{ fonte: string; flag: string; valore: string; abilita: string[] }>;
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
    if (s.chiavi.length) dimensioni.push(s.chiavi.map(chiave => ({ chiave })));
    const quante = Math.max(1, ...dimensioni.map(d => d.length));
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
            const [valore, abilita] = fra[i % fra.length];
            return [{ fonte: fonte.nome, flag, valore, abilita }];
        });
        return { sottoclasse: s, chiave: voci.find(v => v.chiave)?.chiave ?? null, dedizione: nomeDedizione, gia, scelte, sottoscelte };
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
const DECISE_ALTROVE = new Set<string | null>(['tavolo', 'chiave', 'sottoclasse']);

interface Vuoto { tipo: TipoPosto; livello: number; massimo: number; origine?: Posto['origine'] }

interface Stato {
    vuoti: Vuoto[];
    posti: Posto[];
    /** Talento → livello a cui lo si ha */
    posseduti: Map<string, number>;
    copie: Map<string, number>;
    concessi: Personaggio['concessi'];
    /** Talento → abilità con cui ha soddisfatto il suo prerequisito (lega la casella di Consult the Spirits) */
    legate: Map<string, string>;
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
}

const copia = (s: Stato): Stato => ({
    vuoti: [...s.vuoti], posti: [...s.posti], posseduti: new Map(s.posseduti), copie: new Map(s.copie),
    concessi: [...s.concessi], legate: new Map(s.legate),
    richieste: [...s.richieste], minimi: { ...s.minimi }, muse: new Map(s.muse), armi: [...s.armi], divinita: s.divinita,
    preferenza: s.preferenza,
});

/** I nomi di talento che un requisito può chiedere */
const talentiChiesti = (r: Requisito): string[] =>
    r.tipo === 'talento' ? [r.nome] : r.tipo === 'oppure' ? r.alternative.flatMap(talentiChiesti) : [];

export function pianifica(inv: Inventario, seme: number): Piano {
    const perNome = new Map<string, Talento>();
    for (const t of [...inv.talenti, ...inv.riempimento.ancestry, ...inv.riempimento.general, ...inv.riempimento.skill, ...inv.dedizioni]) {
        if (!perNome.has(t.nome)) perNome.set(t.nome, t);
    }
    const diClasse = new Set(inv.talenti.map(t => t.nome));
    const dipendenti = new Map<string, Talento[]>();
    for (const t of inv.talenti) for (const nome of t.requisiti.flatMap(talentiChiesti)) dipendenti.set(nome, [...(dipendenti.get(nome) ?? []), t]);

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
    const compatibile = (conAltre: boolean) => (s: Sottoclasse, t: Talento) => t.requisiti.every(function ok(r: Requisito): boolean {
        if (r.tipo === 'sottoclasse') return r.nome === s.nome.toLowerCase() || (conAltre && diClasse.has('Multifarious Muse') && nomiSottoclassi.includes(r.nome));
        if (r.tipo === 'oppure') return r.alternative.some(ok);
        if (r.tipo === 'arma') return !viaDivina(r.arma) || s.armaDivina;
        return r.tipo !== 'ignoto' && r.tipo !== 'nome';
    });
    const puo = compatibile(true);
    const sua = compatibile(false);
    /** Una scelta aperta già usata, ma con un valore solo */
    const unaSola = (c: SceltaInventario) => !c.opzioni && comparse(`${c.fonte}|${c.flag}`) === 1;
    const manca = (c: SceltaInventario) => opzioniMancanti(c).length > 0 || unaSola(c);
    const scoperta = (t: Talento) => !coperti.has(t.nome) || t.scelte.some(manca);
    /** La prima armatura in cui il personaggio non è ancora addestrato */
    const armaturaDi = (v: Variante) => ['light', 'medium', 'heavy'].find(a => !inv.difeseClasse.includes(a) && !v.sottoclasse.armature.includes(a));
    /** Quante occasioni ha una voce: sottoclassi che la prendono di suo, per posti di classe del suo livello in su */
    const occasioni = (t: Talento) => Math.max(1, inv.sottoclassi.filter(s => sua(s, t)).length) * inv.posti.class.filter(l => l >= t.livello).length;

    const soddisfa = (stato: Stato, v: Variante, r: Requisito, livello: number, profondita = 0): Stato | null => {
        switch (r.tipo) {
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
                if (r.grado === 'trained' && r.abilita.some(a => base.has(a))) return stato;
                // l'abilità che è anche una scelta ancora mai fatta del talento (Consult the Spirits) va per prima
                const voluta = (a: string) => Number(!stato.preferenza?.includes(a));
                const preferite = [...r.abilita].sort((a, b) =>
                    voluta(a) - voluta(b) || Number(!base.has(a)) - Number(!base.has(b)) || Number(!stato.richieste.some(x => x.abilita === a)) - Number(!stato.richieste.some(x => x.abilita === b)) || confronta(a, b));
                for (const abilita of preferite) {
                    const richieste = [...stato.richieste, { abilita, grado: r.grado, entro: livello }];
                    if (programma(richieste, base, libereDi(v), obbligate(v), inv.posti.aumenti)) return { ...stato, richieste };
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
                    if (realizzabile(minimi, chiave)) return { ...stato, minimi };
                }
                return null;
            }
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
        if (t.scelte.some(c => c.difese) && !armaturaDi(v)) return null;
        let esito: Stato | null = { ...copia(stato), vuoti: stato.vuoti.filter(x => x !== u), preferenza: t.scelte.flatMap(opzioniMancanti) };
        let legata: string | undefined;
        for (const r of t.requisiti) {
            const prima: number = esito.richieste.length;
            esito = soddisfa(esito, v, r, u.livello, profondita);
            if (!esito) return null;
            if (r.tipo === 'abilita') legata = esito.richieste[prima]?.abilita ?? r.abilita.find(a => baseDi(v).has(a));
        }
        esito = { ...copia(esito), preferenza: undefined };
        if (legata) esito.legate.set(t.nome, legata);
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
    ]);
    const obbligate = (v: Variante) => {
        const date = new Set([...inv.abilitaClasse, ...v.sottoclasse.abilita, ...abilitaScelte(v.scelte)]);
        const daScelta = v.sottoscelte.filter(x => x.fonte === v.gia?.fonte).flatMap(x => x.abilita).filter(a => !date.has(a));
        return [...new Set([...(v.gia?.abilita ?? []), ...daScelta])];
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

    function costruisci(v: Variante, numero: number): Personaggio {
        const p: Personaggio = {
            id: `${inv.classe.toLowerCase()}-${String(numero).padStart(2, '0')}`, sottoclasse: v.sottoclasse.nome, chiave: v.chiave,
            caratteristicheMinime: {}, abilitaIniziali: [], aumenti: [], concessi: [], posti: [], scelte: [],
            giaAddestrato: v.gia,
        };
        const vuoto = (tipo: TipoPosto) => (livello: number): Vuoto => ({ tipo, livello, massimo: livello });
        let stato: Stato = {
            vuoti: [
                ...inv.posti.class.map(vuoto('class')), ...inv.posti.skill.map(vuoto('skill')),
                ...inv.posti.general.map(vuoto('general')), ...inv.posti.ancestry.map(vuoto('ancestry')),
            ],
            posti: [], posseduti: new Map(), copie: new Map(), concessi: [], legate: new Map(), richieste: [], minimi: {},
            muse: new Map(), armi: [],
        };
        const concedi = (nome: string, livello: number) => { concede(stato, nome, livello); };
        for (const c of v.scelte) annota(p, c.fonte, c.flag, c.valore);
        for (const dato of v.sottoclasse.talentiDati) {
            const u = dato.posto === undefined ? undefined : stato.vuoti.find(x => x.tipo === 'class' && x.livello === dato.posto);
            if (!u) { concedi(dato.nome, dato.livello); continue; }
            // la sottoclasse impone il talento in quel posto: i suoi prerequisiti sono la sottoclasse stessa
            stato.vuoti = stato.vuoti.filter(x => x !== u);
            stato.posti.push({ livello: u.livello, tipo: 'class', talento: dato.nome });
            stato.posseduti.set(dato.nome, u.livello);
            stato.copie.set(dato.nome, 1);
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
        const stirpe = stato.vuoti.filter(u => u.tipo === 'ancestry').sort((a, b) => a.livello - b.livello)[0];
        const ambizione = perNome.get(AMBIZIONE);
        const conAmbizione = stirpe && ambizione ? prendi(stato, v, ambizione, stirpe) : null;
        if (!conAmbizione) throw new Error(`${p.id}: «${AMBIZIONE}» non si può prendere`);
        stato = conAmbizione;
        stato.vuoti.push({ tipo: 'class', livello: stirpe.livello, massimo: 1, origine: 'ambizione' });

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
                return Math.min(proprie, ...altrui);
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
            if (t.nome !== 'Multifarious Muse') {
                for (const c of t.scelte) annota(p, c.fonte, c.flag, c.opzioni ? (opzioniMancanti(c)[0] ?? c.opzioni[0]) : null);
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
        if (libero && addestramento && !stato.posseduti.has(addestramento.nome)) {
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
        const punteggio = (t: Talento) => {
            const volte = usi.get(t.nome) ?? 0;
            // i talenti che si prendono una volta sola per personaggio (Specialty Crafting, 12 opzioni) prima di quelli ripetibili
            if (chiusa(t).length && libere(t) > 0) return -100 + Math.min(t.volte, 50);
            if (t.scelte.length && volte === 1) return 0;
            if (t.scelte.length && volte === 0) return 1;
            return 2 + volte;
        };
        for (const u of [...stato.vuoti].filter(x => x.tipo !== 'class').sort((a, b) => a.livello - b.livello || confronta(a.tipo, b.tipo))) {
            if (!stato.vuoti.includes(u)) continue;
            const pool = inv.riempimento[u.tipo as 'skill' | 'general' | 'ancestry']
                .filter(t => t.livello <= u.massimo && ![AMBIZIONE, ADDESTRAMENTO_GENERALE, ARMI_INSOLITE].includes(t.nome)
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
        for (const c of p.concessi) if (diClasse.has(c.talento)) coperti.add(c.talento);
        for (const posto of p.posti) usi.set(posto.talento, (usi.get(posto.talento) ?? 0) + 1);
        // le scelte dei talenti di riempimento e dei talenti dati da altri talenti (quelle di classe sono già annotate)
        const daAltri = p.concessi.filter(c => !diClasse.has(c.talento) && c.talento !== dedizione?.nome)
            .map(c => ({ livello: c.livello, tipo: 'general' as TipoPosto, talento: c.talento }));
        for (const posto of [...p.posti, ...daAltri]) {
            if (posto.tipo === 'class') continue;
            if (posto.talento === ARMI_INSOLITE) { annota(p, ARMI_INSOLITE, 'arma', stato.armi[0] ?? null); continue; }
            // la scelta di questi due è il talento che il piano mette nel posto che danno
            const dato = posto.talento === AMBIZIONE ? 'ambizione' : posto.talento === ADDESTRAMENTO_GENERALE ? 'addestramento generale' : undefined;
            for (const c of perNome.get(posto.talento)?.scelte ?? []) {
                const volte = comparse(`${c.fonte}|${c.flag}`);
                const legata = stato.legate.get(posto.talento);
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
        const usati = new Set([...suoi, p.sottoclasse, ...p.concessi.map(c => c.talento), ...p.posti.map(x => x.talento)]);
        for (const testo of inv.testiConScelta) {
            // una ChoiceSet copre le frasi dello stesso oggetto (o non classificate); le altre sono scelte a parte
            const scelteFonte = perNome.get(testo.fonte)?.scelte ?? (testo.fonte === p.sottoclasse ? v.sottoclasse.scelte : []);
            const conRegole = scelteFonte.some(c => testo.oggetto === null || c.copre.includes(testo.oggetto))
                // la divinità o l'eidolon che il piano ha già fissato
                || (['divinita', 'percorso'].includes(testo.oggetto ?? '') && v.sottoscelte.some(x => x.fonte === testo.fonte));
            if (usati.has(testo.fonte) && !conRegole && !DECISE_ALTROVE.has(testo.oggetto)) {
                annota(p, testo.fonte, `testo:${testo.oggetto ?? 'altro'}`, null);
            }
        }
        const abilita = programma(stato.richieste, baseDi(v), libereDi(v), obbligate(v), inv.posti.aumenti);
        if (!abilita) throw new Error(`${p.id}: abilità non programmabili`);
        p.abilitaIniziali = abilita.iniziali;
        p.aumenti = abilita.aumenti;
        p.caratteristicheMinime = stato.minimi;
        return p;
    }

    const chiuse = [...inv.sottoclassi.flatMap(s => s.scelte), ...inv.talenti.flatMap(t => t.scelte)];
    // gli elenchi chiusi dei talenti di riempimento (un solo elenco per talento, anche se sta in più elenchi di riempimento)
    const diRiempimento = [...new Map([...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry]
        .flatMap(t => t.scelte.filter(c => c.opzioni && !c.difese)).map(c => [`${c.fonte}|${c.flag}`, c] as const)).values()];
    const mancantiRiempimento = () => diRiempimento.reduce((n, c) => n + opzioniMancanti(c).length, 0);
    // una scelta aperta vale per due valori: il secondo conta come avanzamento
    const avanzamento = () => coperti.size - chiuse.reduce((n, c) => n + opzioniMancanti(c).length, 0) - mancantiRiempimento()
        + chiuse.reduce((n, c) => n + (c.opzioni ? 0 : Math.min(comparse(`${c.fonte}|${c.flag}`), 2)), 0);
    const code = new Map(inv.sottoclassi.map(s => [s.nome, varianti(inv, s)]));
    const tutte = new Map(inv.sottoclassi.map(s => [s.nome, varianti(inv, s)]));
    const personaggi: Personaggio[] = [];
    /** Ricorda la copertura, per annullare un personaggio di prova che non ne aggiunge */
    const istantanea = () => {
        const foto = {
            coperti: [...coperti], usi: [...usi], anticipati: [...anticipati],
            scelte: [...scelte].map(([k, v]) => [k, [...v]] as const),
        };
        return () => {
            coperti.clear(); for (const x of foto.coperti) coperti.add(x);
            anticipati.clear(); for (const x of foto.anticipati) anticipati.add(x);
            usi.clear(); for (const [k, v] of foto.usi) usi.set(k, v);
            scelte.clear(); for (const [k, v] of foto.scelte) scelte.set(k, new Map(v));
        };
    };
    /** Un personaggio in più: la prima variante della sottoclasse che copre qualcosa di nuovo */
    const inPiu = (s: Sottoclasse): boolean => tutte.get(s.nome)!.some(variante => {
        const prima = avanzamento();
        const annulla = istantanea();
        const p = costruisci(variante, personaggi.length + 1);
        if (avanzamento() > prima) { personaggi.push(p); return true; }
        annulla();
        return false;
    });
    while (personaggi.length < 200) {
        const inAttesa = inv.sottoclassi.filter(s => code.get(s.nome)!.length > 0);
        // talenti scoperti più opzioni scoperte che questa sottoclasse può scegliere (la propria musa non si sceglie di nuovo)
        const mancanti = (s: Sottoclasse) => inv.talenti.filter(t => !coperti.has(t.nome) && sua(s, t)).length
            + inv.talenti.filter(t => sua(s, t)).flatMap(t => t.scelte.flatMap(opzioniMancanti))
                .filter(o => o.toLowerCase() !== s.nome.toLowerCase()).length
            + inv.talenti.filter(t => sua(s, t)).flatMap(t => t.scelte.filter(unaSola)).length
            + mancantiRiempimento();
        const ordine = (inAttesa.length ? inAttesa : inv.sottoclassi)
            .map(s => ({ s, mancanti: mancanti(s) }))
            .sort((a, b) => b.mancanti - a.mancanti || confronta(a.s.nome, b.s.nome));
        if (inAttesa.length) {
            personaggi.push(costruisci(code.get(ordine[0].s.nome)!.shift()!, personaggi.length + 1));
            continue;
        }
        // nessuna variante di nessuna sottoclasse aggiunge qualcosa: ciò che resta non si può prendere
        if (!ordine.some(o => o.mancanti > 0 && inPiu(o.s))) break;
    }

    const usati = new Set(personaggi.flatMap(p => p.posti.map(x => x.talento)));
    const riempimentoUsato = [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry].filter(t => usati.has(t.nome));

    return {
        classe: inv.classe,
        personaggi,
        scoperti: inv.talenti.filter(t => !coperti.has(t.nome)).map(t => t.nome).sort(confronta),
        // anche i talenti di riempimento che il piano usa (Armor Proficiency no: il tipo lo decidono le armature già addestrate)
        opzioniScoperte: [...chiuse, ...riempimentoUsato.flatMap(t => t.scelte.filter(c => !c.difese))]
            .flatMap(c => opzioniMancanti(c).map(o => `${c.fonte}: ${o}`)).sort(confronta),
        aperteScoperte: chiuse.filter(unaSola).map(c => `${c.fonte}|${c.flag}`).sort(confronta),
    };
}
