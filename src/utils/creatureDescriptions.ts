/**
 * Descrizioni italiane (non ufficiali) delle creature, cercate SOLO al momento della resa: mai salvate sul mostro o sul compagno.
 * Chiave = impronta del testo inglese normalizzato (`creatureTextKey`): vale per archivio, copie del bestiario ed evocati già salvati,
 * e una descrizione cambiata (dal GM o dai dati) non combacia più e resta com'è.
 * I file sono `src/data/i18n/creatures-descriptions/dNN.it.json` (`{ lotto, entries: [{ id, name, en, it }] }`), caricati a richiesta da
 * `summonTexts.ts` (`loadSummonTexts`) insieme ai testi delle capacità.
 */
import { creatureTextKey } from './creatureTextKey';

export interface CreatureDescriptionEntry {
    en: string;
    /** Vuoto = non ancora tradotta. */
    it: string;
}

let table = new Map<string, string>();

/** Sostituisce la tabella da voci sorgente (test; nei test va svuotata dopo l'uso, `isolate: false`). */
export function setCreatureDescriptions(entries: readonly CreatureDescriptionEntry[]): void {
    table = new Map(entries.filter(entry => entry.it.trim()).map(entry => [creatureTextKey(entry.en), entry.it.trim()]));
}

/** Sostituisce la tabella da coppie «impronta → italiano» (il formato spedito). */
export function setCreatureDescriptionKeys(keys: ReadonlyMap<string, string>): void {
    table = new Map(keys);
}

export function creatureDescriptionIt(description: string): string | undefined {
    return table.get(creatureTextKey(description));
}
