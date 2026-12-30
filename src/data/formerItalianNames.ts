/**
 * Search by the Italian names of before (batches 1-5 of the official names, docs/report/nomi-lotto1.md … nomi-lotto5.md).
 * Items: the table that saved sheets already use (`formerItalianItemNames.ts`). Spells, feats, actions and conditions: a table generated from
 * the git history (`scripts/generate-former-names.mjs`), loaded only when an Italian search opens (`useFormerNames`), never at startup.
 */
import { formerItalianNamesOfItem } from '../utils/formerItalianItemNames';
import { previousCatalogName } from './formerCatalogNames';
import { getRemasterOldNames, matchesRemasterAlias } from './remasterAliases';
import { foldName, foldQuery } from '../utils/searchText';
export { foldName };

export type FormerNameCategory = 'equipment' | 'spells' | 'feats' | 'actions' | 'conditions' | 'heritages';
const CATEGORIES: readonly string[] = ['equipment', 'spells', 'feats', 'actions', 'conditions', 'heritages'] satisfies FormerNameCategory[];
/** A category of /browse when it has former names (deities have none) */
export const formerNameCategory = (category: string): FormerNameCategory | undefined =>
    CATEGORIES.includes(category) ? category as FormerNameCategory : undefined;

interface Named { name: string; nameIt?: string }
/** The former Italian name of `item` that contains `query`, also when a name of today does (`formerNameNote` decides whether to show it) */
export type FormerNameFinder = (category: FormerNameCategory, item: Named, query: string) => string | undefined;

/** Under three letters almost every former name matches: the note would only be noise */
const MIN_QUERY = 3;
type Table = ReadonlyMap<string, readonly string[]>;
let tables: Partial<Record<FormerNameCategory, Table>> | undefined;
let loading: Promise<void> | undefined;

/** Idempotent; a failed download can be retried. */
export function loadFormerNames(): Promise<void> {
    return loading ??= import('./generated/formerItalianNames.generated').then(({ FORMER_NAMES }) => {
        tables = Object.fromEntries(Object.entries(FORMER_NAMES).map(([category, lines]) => {
            const byEnglish = new Map<string, string[]>();
            for (const line of lines.trim().split('\n')) {
                const [former, english] = line.split('|');
                byEnglish.set(english, [...(byEnglish.get(english) ?? []), former]);
            }
            return [category, byEnglish];
        }));
    }).catch(error => { loading = undefined; throw error; });
}

export const areFormerNamesLoaded = (): boolean => tables !== undefined;

interface Former { name: string; folded: string }
const NONE: readonly Former[] = [];
/** The former names of an entry never change while the app is open: computed once, not at every letter typed */
const known = new WeakMap<Named, { category: FormerNameCategory; name: string; nameIt?: string; names: readonly Former[] }>();
function formerNamesOf(category: FormerNameCategory, item: Named): readonly Former[] {
    const cached = known.get(item);
    if (cached && cached.category === category && cached.name === item.name && cached.nameIt === item.nameIt) return cached.names;
    if (category === 'heritages') {
        const name = previousCatalogName(category, item.name);
        return name ? [{ name, folded: foldName(name) }] : NONE;
    }
    if (category !== 'equipment' && !tables) return NONE;
    const list = (category === 'equipment' ? formerItalianNamesOfItem(item) : tables?.[category]?.get(item.name)) ?? [];
    const names = list.length ? list.map(name => ({ name, folded: foldName(name) })) : NONE;
    known.set(item, { category, name: item.name, nameIt: item.nameIt, names });
    return names;
}

/** Only for the Italian interface: `useFormerNames` hands it to the lists. */
export const findFormerName: FormerNameFinder = (category, item, query) => {
    const names = formerNamesOf(category, item);
    if (names.length === 0) return undefined;
    const q = foldQuery(query);
    return q.length < MIN_QUERY ? undefined : names.find(({ folded }) => folded.includes(q))?.name;
};

const foldedToday = new WeakMap<Named, { name: string; nameIt: string | undefined; names: readonly string[] }>();
/** The names of today (English, Italian) through `foldName`, computed once for each entry and not at every letter typed */
export function foldedNamesOf(item: Named): readonly string[] {
    const cached = foldedToday.get(item);
    if (cached && cached.name === item.name && cached.nameIt === item.nameIt) return cached.names;
    const names = [foldName(item.name), ...(item.nameIt ? [foldName(item.nameIt)] : [])];
    foldedToday.set(item, { name: item.name, nameIt: item.nameIt, names });
    return names;
}

/** `folded`: the text already through `foldName` */
const isInFoldedNames = (item: Named, folded: string) => foldedNamesOf(item).some(name => name.includes(folded));

function shownNameMatches(item: Named, q: string, italian: boolean): boolean {
    const names = foldedNamesOf(item);
    return names[italian ? names.length - 1 : 0].includes(q);
}

/** Accents and apostrophes apart: «familiarita» is in «Familiarità con le Armi», a name that a list comparing letter by letter does not find */
export const isInNameOfToday = (item: Named, query: string): boolean => isInFoldedNames(item, foldQuery(query));

/**
 * What the Italian search takes beyond the filter of the list: a name of today written without accents or with the curly apostrophe, or a former
 * name. For the lists that filter before `searchWithFormerNames`; always false in English (no `find`) and under three letters.
 */
export function isFoundInItalian(find: FormerNameFinder | undefined, category: FormerNameCategory | undefined, item: Named, query: string): boolean {
    if (!find) return false;
    const q = foldQuery(query);
    return q.length >= MIN_QUERY && (shownNameMatches(item, q, true) || (!!category && !!find(category, item, query)));
}

/** The former name to show next to an entry: none when the name of today already contains the text */
export function formerNameNote(find: FormerNameFinder | undefined, category: FormerNameCategory, item: Named, query: string): string | undefined {
    const former = find?.(category, item, query);
    return former && !isInNameOfToday(item, query) ? former : undefined;
}

/**
 * The items that pass `matches`, each in its place whether or not it has a former name, then those whose name of today contains the text but for the
 * accents, then those that answer only to a former name. A name of before may be today's name of another item («Falcione»): then the item called
 * exactly like that today comes first. Without `find`, only the current names are folded. Some lists intentionally search only the displayed name.
 */
export function searchWithFormerNames<T extends Named>(
    items: readonly T[], query: string, matches: (item: T) => boolean, category: FormerNameCategory | undefined, find?: FormerNameFinder,
    scope: 'both' | 'shown' = 'both',
): T[] {
    const q = foldQuery(query);
    if (!q) return items.filter(matches);
    const today: T[] = [];
    const sameName: T[] = [];
    const former: T[] = [];
    for (const item of items) {
        if (matches(item)) today.push(item);
        else if (scope === 'both' ? isInFoldedNames(item, q) : shownNameMatches(item, q, !!find)) sameName.push(item);
        else if (category && find?.(category, item, query)) former.push(item);
    }
    if (sameName.length + former.length === 0) return today;
    const isExact = (item: T) => foldedNamesOf(item).includes(q);
    const found = [...today, ...sameName];
    return [...found.filter(isExact), ...found.filter(item => !isExact(item)), ...former];
}

/** Rank current names before a catalog truncates its results. Keep the original order within each group. */
export function searchCatalog<T extends Named>(
    items: readonly T[], query: string, matches: (item: T) => boolean, category: FormerNameCategory, find?: FormerNameFinder,
): T[] {
    const found = searchWithFormerNames(items, query, matches, category, find);
    const q = foldQuery(query);
    if (!q) return found;
    const exact: T[] = [], oldPrefix: T[] = [], prefix: T[] = [], aliases: T[] = [], other: T[] = [];
    for (const item of found) {
        const names = foldedNamesOf(item);
        if (names.includes(q)) exact.push(item);
        else if (names.some(name => name.startsWith(q))) prefix.push(item);
        // Keep a prefix found only in an old name (Staff of Transmutation) ahead of long lists of current prefixes.
        else if (category === 'equipment' && matchesRemasterAlias(category, item.name, q)) {
            if (!isInFoldedNames(item, q) && getRemasterOldNames(category, item.name).some(old => foldName(old).startsWith(q))) oldPrefix.push(item);
            else aliases.push(item);
        }
        else other.push(item);
    }
    return [...exact, ...oldPrefix, ...prefix, ...aliases, ...other];
}
