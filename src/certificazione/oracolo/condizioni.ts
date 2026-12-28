/**
 * Le condizioni del Player Core (Conditions Appendix, p. 442-447) come modificatori su ciò che misura una chiave.
 * Ogni voce riporta in breve la regola che applica. Solo gli effetti sul PG stesso: ciò che riguarda chi lo bersaglia
 * (occultato, nascosto, invisibile…) o le azioni che può fare (immobilizzato, rallentato, stordito…) non cambia numeri.
 */
import type { Modificatore } from './modificatori';
import type { Contesto, Profilo } from './profili';
import type { Caratteristica } from './tipi';

type Tiro = Extract<Profilo, { genere: 'prova' | 'cd' | 'danno' }>;

interface Regola {
    /** opzione = caratteristica con cui si fa il tiro, se ne ha una */
    quando: (p: Tiro, opzione: Caratteristica | undefined) => boolean;
    tipo: Modificatore['tipo'];
    valore: number;
}

export interface Condizione {
    regola: string;
    regole: (v: number) => Regola[];
    /** condizioni che questa dà a sua volta (valore fisso), PC p. 442 «Overriding Conditions» e voci singole */
    implica?: Array<{ slug: string; valore?: number }>;
    /** variazione dei PF massimi (Drained) */
    pfMassimi?: (v: number, c: Contesto) => number;
    /** variazione della Velocità (Encumbered) */
    velocita?: (c: Contesto) => number;
    /** chiavi che la condizione porta a un valore fisso (Petrified: CA 9 dell'oggetto) */
    fisse?: Record<string, number>;
}

const provaOCd = (p: Tiro) => p.genere === 'prova' || p.genere === 'cd';
const basataSu = (car: Caratteristica[], danno = false) => (p: Tiro, o: Caratteristica | undefined) =>
    (provaOCd(p) || (danno && p.genere === 'danno')) && o !== undefined && car.includes(o);
const con = (...e: Tiro['etichette']) => (p: Tiro) => p.etichette.some(x => e.includes(x));
const stato = (valore: number, quando: Regola['quando']): Regola => ({ tipo: 'status', valore, quando });

const NESSUNA = (regola: string): Condizione => ({ regola, regole: () => [] });

export const CONDIZIONI: Record<string, Condizione> = {
    blinded: {
        regola: 'Blinded (p. 442): −4 di stato alle prove di Percezione se la vista è l’unico senso preciso (Umano)',
        regole: () => [stato(-4, con('perception'))],
    },
    broken: NESSUNA('Broken (p. 442): riguarda solo gli oggetti'),
    clumsy: {
        regola: 'Clumsy (p. 442, errata): penalità di stato a tiri e CD basati su Des, compresi i danni con Des del Thief',
        regole: v => [stato(-v, basataSu(['dex'], true))],
    },
    concealed: NESSUNA('Concealed (p. 442): prova semplice per chi bersaglia il PG'),
    confused: { regola: 'Confused (p. 442): sei Impreparato', regole: () => [], implica: [{ slug: 'off-guard' }] },
    controlled: NESSUNA('Controlled (p. 442): chi controlla decide le azioni'),
    cursebound: NESSUNA('Vincolato dalla Maledizione (Player Core 2): esiste per l’Oracolo e i suoi effetti li dà la maledizione del mistero (con Oracle Dedication non è giudicata: situazioni.ts)'),
    dazzled: NESSUNA('Dazzled (p. 442): tutto è occultato per il PG, nessuna penalità ai suoi tiri'),
    deafened: {
        regola: 'Deafened (p. 443): −2 di stato alle prove di Percezione per l’iniziativa (e a quelle con suoni, situazionali)',
        regole: () => [stato(-2, con('initiative'))],
    },
    doomed: NESSUNA('Doomed (p. 443): riduce solo il valore di morente a cui si muore'),
    drained: {
        regola: 'Drained (p. 443): penalità di stato alle prove basate su Cos (Tempra); PF massimi ridotti di livello × valore',
        regole: v => [stato(-v, (p, o) => p.genere === 'prova' && o === 'con')],
        pfMassimi: (v, c) => -Math.max(1, c.livello) * v,
    },
    dying: { regola: 'Dying (p. 443): sei privo di sensi', regole: () => [], implica: [{ slug: 'unconscious' }] },
    encumbered: {
        regola: 'Encumbered (p. 443): clumsy 1 e −10 piedi a tutte le Velocità, non sotto 5',
        regole: () => [],
        implica: [{ slug: 'clumsy', valore: 1 }],
        velocita: c => Math.max(5, c.velocita - 10) - c.velocita,
    },
    enfeebled: {
        regola: 'Enfeebled (p. 443): penalità di stato a tiri e CD basati su For, compresi attacchi in mischia e danni con For e Atletica',
        regole: v => [stato(-v, basataSu(['str'], true))],
    },
    fascinated: {
        regola: 'Fascinated (p. 443): −2 di stato alle prove di Percezione e di abilità',
        regole: () => [stato(-2, p => p.genere === 'prova' && con('perception', 'skill')(p))],
    },
    fatigued: {
        regola: 'Fatigued (p. 444): −1 di stato a CA e tiri salvezza',
        regole: () => [stato(-1, con('ac', 'save'))],
    },
    fleeing: NESSUNA('Fleeing (p. 444): obbliga a fuggire'),
    friendly: NESSUNA('Friendly (p. 444): atteggiamento di altri'),
    frightened: {
        regola: 'Frightened (p. 444): penalità di stato pari al valore a tutte le prove e CD',
        regole: v => [stato(-v, provaOCd)],
    },
    grabbed: {
        regola: 'Grabbed (p. 444): Impreparato e Immobilizzato',
        regole: () => [],
        implica: [{ slug: 'off-guard' }, { slug: 'immobilized' }],
    },
    helpful: NESSUNA('Helpful (p. 444): atteggiamento di altri'),
    hidden: NESSUNA('Hidden (p. 444): riguarda chi cerca il PG'),
    hostile: NESSUNA('Hostile (p. 444): atteggiamento di altri'),
    immobilized: NESSUNA('Immobilized (p. 444): vieta le azioni di movimento, la Velocità resta quella'),
    indifferent: NESSUNA('Indifferent (p. 444): atteggiamento di altri'),
    invisible: NESSUNA('Invisible (p. 444): il PG non è visto, nessuna penalità ai suoi tiri'),
    observed: NESSUNA('Observed (p. 444): stato di percezione di altri'),
    'off-guard': {
        regola: 'Off-Guard (p. 445): −2 di circostanza alla CA',
        regole: () => [{ tipo: 'circumstance', valore: -2, quando: con('ac') }],
    },
    paralyzed: { regola: 'Paralyzed (p. 445): Impreparato', regole: () => [], implica: [{ slug: 'off-guard' }] },
    'persistent-damage': NESSUNA('Persistent Damage (p. 445): danno a fine turno'),
    petrified: {
        // Correzione dopo il primo confronto: la prima versione non cambiava la CA (docs/report/atteso-calcolato.md).
        regola: 'Petrified (p. 445): il PG diventa un oggetto con CA 9 (Durezza 8); nessun altro numero cambia',
        regole: () => [],
        fisse: { ac: 9 },
    },
    prone: {
        regola: 'Prone (p. 445): Impreparato e −2 di circostanza ai tiri per colpire',
        regole: () => [{ tipo: 'circumstance', valore: -2, quando: con('attack') }],
        implica: [{ slug: 'off-guard' }],
    },
    quickened: NESSUNA('Quickened (p. 446): un’azione in più'),
    restrained: {
        regola: 'Restrained (p. 446): Impreparato e Immobilizzato',
        regole: () => [],
        implica: [{ slug: 'off-guard' }, { slug: 'immobilized' }],
    },
    sickened: {
        regola: 'Sickened (p. 446): penalità di stato pari al valore a tutte le prove e CD',
        regole: v => [stato(-v, provaOCd)],
    },
    slowed: NESSUNA('Slowed (p. 446): meno azioni'),
    stunned: NESSUNA('Stunned (p. 446): meno azioni'),
    stupefied: {
        regola: 'Stupefied (p. 446): penalità di stato a prove e CD basate su Int, Sag e Car (Volontà, Percezione, incantesimi, abilità mentali)',
        regole: v => [stato(-v, basataSu(['int', 'wis', 'cha']))],
    },
    unconscious: {
        regola: 'Unconscious (p. 446): −4 di stato a CA, Percezione e Riflessi; Accecato e Impreparato; cade Prono',
        regole: () => [stato(-4, con('ac', 'perception', 'reflex'))],
        implica: [{ slug: 'blinded' }, { slug: 'off-guard' }, { slug: 'prone' }],
    },
    undetected: NESSUNA('Undetected (p. 447): riguarda chi cerca il PG'),
    unfriendly: NESSUNA('Unfriendly (p. 447): atteggiamento di altri'),
    unnoticed: NESSUNA('Unnoticed (p. 447): riguarda chi cerca il PG'),
    wounded: NESSUNA('Wounded (p. 447): cambia solo il valore di morente'),
};

/** Condizioni attive con il loro valore, comprese quelle implicate (il valore più alto se ripetuta, PC p. 447) */
export function espandi(slug: string, valore: number, salta?: (da: string, a: string) => boolean): Map<string, number> {
    const attive = new Map<string, number>();
    const visita = (s: string, v: number) => {
        if ((attive.get(s) ?? -1) >= v) return;
        attive.set(s, v);
        for (const i of CONDIZIONI[s]?.implica ?? []) if (!salta?.(s, i.slug)) visita(i.slug, i.valore ?? v);
    };
    visita(slug, valore);
    return attive;
}
