/**
 * Variazioni attese di ogni chiave della misura quando sul PG a riposo si accende una condizione (oracolo.md §1).
 * Il PG a riposo non ha penalità tipizzate: nessuna condizione, e le penalità dell'armatura (prova, Velocità, Ponderous)
 * sono senza tipo (PC p. 271, TV p. 8), quindi si sommano a quelle della condizione senza cambiarne l'effetto. I bonus
 * d'oggetto (armatura, potenziamento, resiliente, Shadow) non incontrano bonus d'oggetto delle condizioni. La variazione è quindi
 * il totale dei modificatori della condizione, con la scelta della caratteristica migliore per gli attacchi accurati e i
 * danni del Thief. La Velocità di base del contesto ha già la penalità dell'armatura (Ingombrato, minimo 5 piedi).
 */
import { CONDIZIONI, espandi } from './condizioni';
import { totale, type Modificatore } from './modificatori';
import { profilo, type Contesto } from './profili';
import type { Caratteristica, Esito } from './tipi';

/** Valori assoluti che la condizione (con quelle che implica) impone a una chiave: Petrified porta la CA a 9 */
export function valoriFissi(slug: string, valore: number): Record<string, { valore: number; regola: string }> {
    const out: Record<string, { valore: number; regola: string }> = {};
    if (!CONDIZIONI[slug]) return out;
    for (const [s] of espandi(slug, valore)) {
        const def = CONDIZIONI[s];
        for (const [k, v] of Object.entries(def.fisse ?? {})) out[k] = { valore: v, regola: def.regola };
    }
    return out;
}

/**
 * Variazione di ogni chiave quando si accende la condizione. Se il PG può essere già Indebolito 2 (`infiacchitoRune`: runa
 * holy o unholy, GMC p. 238-239), si calcola anche nel mondo con Indebolito 2 già attivo (condizione più Indebolito 2, meno
 * il solo Indebolito 2): una variazione che cambia fra i due mondi non si giudica (correttivo 3 della #823). Delle penalità
 * dello stesso tipo vale solo la peggiore (PC p. 10, riga 615): Spaventato 2 non cambia Atletica di chi è già Indebolito 2.
 */
export function variazioni(slug: string, valore: number, chiavi: Iterable<string>, c: Contesto): Record<string, Esito> {
    const lista = [...chiavi];
    const esiti = variazioniSenzaRune(slug, valore, lista, c);
    if (!c.infiacchitoRune || !CONDIZIONI[slug]) return esiti;
    const infiacchito = espandi('enfeebled', 2);
    const insieme = new Map(espandi(slug, valore));
    for (const [s, v] of infiacchito) insieme.set(s, Math.max(insieme.get(s) ?? 0, v));
    const con = daAttive(insieme, lista, c);
    const solo = daAttive(infiacchito, lista, c);
    for (const k of lista) {
        const a = esiti[k], b = con[k], z = solo[k];
        if (a?.tipo !== 'giudicata') continue;
        if (b?.tipo === 'giudicata' && z?.tipo === 'giudicata' && b.valore - z.valore === a.valore) continue;
        esiti[k] = { tipo: 'fuori dominio', motivo: `${c.infiacchitoRune}: con Indebolito 2 già attivo la variazione cambia` };
    }
    return esiti;
}

function variazioniSenzaRune(slug: string, valore: number, lista: string[], c: Contesto): Record<string, Esito> {
    const esiti: Record<string, Esito> = {};
    if (!CONDIZIONI[slug]) {
        for (const k of lista) esiti[k] = { tipo: 'fuori dominio', motivo: 'condizione non modellata ' + slug };
        return esiti;
    }
    const talenti = new Set(c.talenti ?? []);
    const espansa = espandi(slug, valore);
    // Oracle Dedication dà la maledizione del mistero, che aggiunge effetti a Vincolato dalla Maledizione (Ancestors:
    // Maldestro pari al valore, curse-of-ancestral-meddling.json). Il mistero e la sua maledizione non sono modellati:
    // nessuna chiave si giudica, invece di dare per nulla la condizione (revisione Codex della #819, R4).
    if (espansa.has('cursebound') && talenti.has('oracle-dedication')) {
        for (const k of lista) esiti[k] = { tipo: 'mascherata', motivo: 'oracle-dedication' };
        return esiti;
    }
    // Nimble Crawl (nimble-crawl.json): con Acrobazia leggendaria non sei Impreparato mentre sei Prono. Solo l'Impreparato
    // che viene da Prono cade; quello di Afferrato o Privo di Sensi resta (R5).
    if (espansa.has('prone') && talenti.has('nimble-crawl')) {
        const senza = espandi(slug, valore, (da, a) => da === 'prone' && a === 'off-guard');
        const grado = c.base?.['training:acrobatics'];
        if (grado === 4) return daAttive(senza, lista, c);
        if (grado === undefined) {
            const con = daAttive(espansa, lista, c), via = daAttive(senza, lista, c);
            const numero = (e: Esito) => e.tipo === 'giudicata' ? e.valore : e.tipo;
            for (const k of lista) if (numero(con[k]) !== numero(via[k])) con[k] = { tipo: 'mascherata', motivo: 'nimble-crawl' };
            return con;
        }
    }
    return daAttive(espansa, lista, c);
}

function daAttive(espansa: Map<string, number>, chiavi: string[], c: Contesto): Record<string, Esito> {
    const esiti: Record<string, Esito> = {};
    const attive = [...espansa].map(([s, v]) => ({ s, v, def: CONDIZIONI[s] }));
    const regola = attive.map(a => a.def.regola).join(' + ');
    for (const k of chiavi) {
        const fissa = attive.find(a => a.def.fisse?.[k] !== undefined);
        if (fissa) {
            const base = c.base?.[k];
            esiti[k] = base === undefined
                ? { tipo: 'mascherata', motivo: `${fissa.s} fissa ${k}, ma il valore di base non è giudicato` }
                : { tipo: 'giudicata', valore: fissa.def.fisse![k] - base, regola: fissa.def.regola };
            continue;
        }
        const p = profilo(k, c);
        if (p.genere === 'invariante') esiti[k] = { tipo: 'giudicata', valore: 0, regola: p.regola };
        else if (p.genere === 'ignoto') esiti[k] = { tipo: 'fuori dominio', motivo: p.motivo };
        else if (p.genere === 'speciale') {
            const valore = p.nome === 'maxHP'
                ? attive.reduce((n, a) => n + (a.def.pfMassimi?.(a.v, c) ?? 0), 0)
                : attive.reduce((n, a) => n + (a.def.velocita?.(c) ?? 0), 0);
            esiti[k] = { tipo: 'giudicata', valore, regola };
        } else {
            const mods = (o: Caratteristica | undefined): Modificatore[] => attive.flatMap(a =>
                a.def.regole(a.v).filter(r => r.quando(p, o)).map(r => ({ tipo: r.tipo, valore: r.valore, fonte: a.s })));
            const valoreCon = (o: Caratteristica | undefined) => (o ? c.mod[o] : 0) + totale(mods(o));
            const opzioni = p.opzioni.length ? p.opzioni : [undefined];
            const prima = Math.max(...opzioni.map(o => o ? c.mod[o] : 0));
            const dopo = Math.max(...opzioni.map(valoreCon));
            esiti[k] = { tipo: 'giudicata', valore: dopo - prima, regola: p.regola + '; ' + regola };
        }
    }
    return esiti;
}
