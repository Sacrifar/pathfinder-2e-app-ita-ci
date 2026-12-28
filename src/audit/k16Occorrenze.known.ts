/**
 * Cricchetto dell'audit «K16 per occorrenza»: quante regole stanno oggi in ogni gruppo senza effetto verificato (i gruppi, con specie, gravita' e
 * motivo, in k16OccorrenzeGruppi.ts; i difetti sono quelli di specie 'difetto'). Il confronto e' `!==`: di piu' e di meno sono entrambi rossi.
 */
import { GROUPS } from './k16OccorrenzeGruppi';

export const KNOWN_CASES: Record<string, number> = {
    // difetti: concessioni dei privilegi
    'concessione:breath-control': 1,
    'concessione:energized-spark': 7,
    // eccezioni
    'concessione-condizionata-dalla-divinita': 2,
    'famiglio-della-strega': 1,
    'lanciare-un-incantesimo': 1,
    'forma:aure-e-azioni-come-testo': 17,
    'forma:regola-spenta-dalle-errata': 1,
    'testo-aggiunto-alla-descrizione': 200,
    'etichette-interne': 83,
    'solo-tavolo-virtuale': 2,
    'dati-interni-di-foundry': 186,
    // non verificato
    // B1102: 21 azioni degli ikon, 5 degli implementi, Thoughtful Reload e Consume Thrall
    // restano «atteso» con la scelta e spariscono solo nella controprova senza scelta.
    'valore-atteso-anche-senza-la-scelta': 28,
    'senza-possessore:privilegi-di-classe': 241,
    'senza-possessore:ancestry-features': 13,
    'forma:promemoria-nel-testo': 22,
    'forma:altre-regole-senza-effetto': 8,
    'scelte': 188,
    'concessioni-non-controllabili': 243,
    'opzioni-di-tiro': 192,
    'gradi-e-statistiche': 118,
    'modificatori-e-dadi': 151,
    'gradi-di-successo-e-promemoria': 132,
    'difese': 48,
    'colpi-e-armi': 212,
    'altre-regole': 23,
};

/** Le non verificate nei due secchi (unverifiedKind in k16OccorrenzeGruppi): confronto esatto */
export const KNOWN_SPLIT = { 'non-osservabile': 1047, 'niente-da-classificare': 572 };

/** I difetti trovati (una voce per difetto: gravita' proposta, che cosa manca, quante regole) */
export const KNOWN_BUGS = Object.fromEntries(GROUPS.filter(g => g.kind === 'difetto')
    .map(g => [g.id, { severity: g.severity!, note: g.reason, cases: KNOWN_CASES[g.id] }]));
