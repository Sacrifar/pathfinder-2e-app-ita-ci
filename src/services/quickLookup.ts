import { getDataset, type BrowseItem, type ContentCategory } from '../components/browse/browseData';
import { foldedNamesOf, foldName, formerNameCategory, isFoundInItalian, isInNameOfToday, type FormerNameFinder } from '../data/formerItalianNames';

/**
 * Ricerca rapida trasversale (pannello GM, F6 L13) su incantesimi, talenti, azioni, condizioni,
 * equipaggiamento ed eredità. Dati dagli stessi dataset di /browse (nome EN, nome IT e vecchi nomi
 * pre-remaster). Solo sottostringa: nessuna tolleranza ai refusi (decisione di D4).
 */

export type LookupCategory = Exclude<ContentCategory, 'deities'>;

/** Categorie cercate; l'ordine è anche quello di spareggio (a parità di rilevanza e di nome). */
export const LOOKUP_CATEGORIES: LookupCategory[] = ['spells', 'conditions', 'actions', 'feats', 'equipment', 'heritages'];

export const LOOKUP_LIMIT = 50;

export interface LookupResult {
    category: LookupCategory;
    id: string;
    name: string;
    nameIt?: string;
    level?: number;
    /** Voce completa, per aprire il dettaglio con il modale di /browse */
    item: BrowseItem;
}

export interface LookupResponse {
    /** Al massimo `limit` righe, già ordinate */
    results: LookupResult[];
    /** Numero totale di corrispondenze (può superare le righe restituite) */
    total: number;
}

/** 0 = nome esatto, 1 = inizio del nome, 2 = il nome lo contiene. `names` contiene EN, IT e vecchi nomi. */
function matchTier(names: string[], q: string): number {
    let best = 2;
    for (const n of names) {
        if (n === q) return 0;
        if (n.startsWith(q)) best = 1;
    }
    return best;
}

/** Trovata solo in italiano (`isFoundInItalian`): 0 = è il nome di oggi scritto senza accenti, 3 = lo contiene senza accenti, 4 = nome cambiato. */
function italianTier(item: BrowseItem, q: string): number {
    if (foldedNamesOf(item).includes(foldName(q))) return 0;
    return isInNameOfToday(item, q) ? 3 : 4;
}

/** Nome mostrato nella lingua dell'interfaccia. */
export function lookupDisplayName(r: { name: string; nameIt?: string }, language: string): string {
    return language === 'it' && r.nameIt ? r.nameIt : r.name;
}

/**
 * Ricerca con totale. Query vuota o di soli spazi → nessun risultato. Ordine: nome esatto, poi inizio
 * del nome, poi contiene; a parità, nome mostrato in ordine alfabetico e poi categoria.
 */
export function searchLookup(query: string, language: string, limit = LOOKUP_LIMIT, findFormer?: FormerNameFinder): LookupResponse {
    const q = query.trim().toLowerCase();
    if (!q) return { results: [], total: 0 };
    const collator = new Intl.Collator(language === 'it' ? 'it' : 'en');
    const matches: { r: LookupResult; tier: number; shown: string; cat: number }[] = [];
    LOOKUP_CATEGORIES.forEach((category, cat) => {
        const formerCategory = formerNameCategory(category);
        for (const item of getDataset(category).items) {
            const today = item.search.includes(q);
            if (!today && !isFoundInItalian(findFormer, formerCategory, item, q)) continue;
            matches.push({
                r: { category, id: item.id, name: item.name, nameIt: item.nameIt, level: item.level, item },
                tier: today ? matchTier(item.names, q) : italianTier(item, q),
                shown: lookupDisplayName(item, language),
                cat,
            });
        }
    });
    matches.sort((a, b) => a.tier - b.tier || collator.compare(a.shown, b.shown) || a.cat - b.cat);
    return { results: matches.slice(0, limit).map(m => m.r), total: matches.length };
}

/** Come `searchLookup`, ma restituisce solo le righe. */
export function quickLookup(query: string, language: string, limit = LOOKUP_LIMIT): LookupResult[] {
    return searchLookup(query, language, limit).results;
}

export interface LookupView {
    status: 'idle' | 'none' | 'results';
    /** Primo risultato: il pannello lo apre nel dettaglio */
    first: LookupResult | null;
    /** Gli altri risultati (lista) */
    others: LookupResult[];
    total: number;
}

/**
 * Vista del pannello derivata solo dal testo cercato: nessun «ultimo percorso» memorizzato, quindi
 * cancellare il campo e riscrivere la stessa ricerca restituisce la stessa vista.
 */
export function lookupView(query: string, language: string, findFormer?: FormerNameFinder): LookupView {
    if (!query.trim()) return { status: 'idle', first: null, others: [], total: 0 };
    const { results, total } = searchLookup(query, language, LOOKUP_LIMIT, findFormer);
    if (results.length === 0) return { status: 'none', first: null, others: [], total: 0 };
    return { status: 'results', first: results[0], others: results.slice(1), total };
}
