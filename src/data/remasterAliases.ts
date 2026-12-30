import { matchesText } from '../utils/searchText';
/**
 * Alias di ricerca Pre-Remaster -> Remaster.
 * I dati contengono solo i nomi Remaster: cercando il vecchio nome ("Breastplate of Command")
 * l'oggetto rinominato ("Warleader's Bulwark") non verrebbe trovato.
 * Tabella generata da remaster-changes.json (vedi scripts/generate-remaster-aliases.mjs).
 */
import { REMASTER_ALIASES } from './remasterAliases.generated';

export type RemasterAliasCategory = keyof typeof REMASTER_ALIASES;

const oldNamesByNew: Record<RemasterAliasCategory, Map<string, string[]>> = {
    equipment: new Map(),
    feats: new Map(),
    spells: new Map(),
};

for (const category of Object.keys(REMASTER_ALIASES) as RemasterAliasCategory[]) {
    for (const [oldName, newName] of REMASTER_ALIASES[category]) {
        const key = newName.toLowerCase();
        const list = oldNamesByNew[category].get(key) ?? [];
        list.push(oldName.toLowerCase());
        oldNamesByNew[category].set(key, list);
    }
}

/**
 * Alias di ricerca italiani: nomi con cui i giocatori cercano un oggetto ma che non sono quello mostrato.
 * Il Rapier e' «Spada da Lato» in IT dal lotto 5 dei nomi ufficiali (2026-12-23); prima era «Stocco» e, fino al
 * 2026-12-14, «Fioretto»: con quei nomi si trova ancora.
 * Chiave: parola del nome inglese; l'alias vale per ogni oggetto il cui nome la contiene come parola intera.
 */
const ITALIAN_SEARCH_ALIASES: Partial<Record<RemasterAliasCategory, ReadonlyArray<readonly [RegExp, string]>>> = {
    equipment: [[/\brapier\b/i, 'stocco'], [/\brapier\b/i, 'fioretto']],
};

/** Vecchi nomi (minuscolo) di un oggetto, dato il suo nome Remaster attuale, piu' i suoi alias di ricerca italiani. */
export function getRemasterOldNames(category: RemasterAliasCategory, name: string): readonly string[] {
    const old = oldNamesByNew[category].get(name.toLowerCase()) ?? [];
    const italian = ITALIAN_SEARCH_ALIASES[category]?.filter(([word]) => word.test(name)).map(([, alias]) => alias) ?? [];
    return italian.length ? [...old, ...italian] : old;
}

/** True se la query (già in minuscolo) è contenuta in un vecchio nome Pre-Remaster dell'oggetto. */
export function matchesRemasterAlias(category: RemasterAliasCategory, name: string, query: string): boolean {
    if (!query) return false;
    return getRemasterOldNames(category, name).some(old => matchesText(old, query));
}
