/**
 * Search by the Italian names of before (batches 1-5 of the official names, docs/report/nomi-lotto1.md … nomi-lotto5.md).
 * Items: the table that saved sheets already use (`formerItalianItemNames.ts`). Spells, feats, actions and conditions: a table generated from
 * the git history (`scripts/generate-former-names.mjs`), loaded only when an Italian search opens (`useFormerNames`), never at startup.
 */
import { formerItalianNamesOfItem } from '../utils/formerItalianItemNames';

export type FormerNameCategory = 'equipment' | 'spells' | 'feats' | 'actions' | 'conditions';
const CATEGORIES: readonly string[] = ['equipment', 'spells', 'feats', 'actions', 'conditions'] satisfies FormerNameCategory[];
/** A category of /browse when it has former names (deities and heritages have none) */
export const formerNameCategory = (category: string): FormerNameCategory | undefined =>
    CATEGORIES.includes(category) ? category as FormerNameCategory : undefined;

interface Named { name: string; nameIt?: string }
/** The former Italian name of `item` that contains `query`, also when a name of today does (`formerNameNote` decides whether to show it) */
export type FormerNameFinder = (category: FormerNameCategory, item: Named, query: string) => string | undefined;

/** Under three letters almost every former name matches: the note would only be noise */
const MIN_QUERY = 3;
/** Lower case, without accents and with the straight apostrophe */
export const foldName = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();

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
const known = new WeakMap<Named, { nameIt: string | undefined; names: readonly Former[] }>();
function formerNamesOf(category: FormerNameCategory, item: Named): readonly Former[] {
    const cached = known.get(item);
    if (cached && cached.nameIt === item.nameIt) return cached.names;
    if (category !== 'equipment' && !tables) return NONE;
    const list = (category === 'equipment' ? formerItalianNamesOfItem(item) : tables?.[category]?.get(item.name)) ?? [];
    const names = list.length ? list.map(name => ({ name, folded: foldName(name) })) : NONE;
    known.set(item, { nameIt: item.nameIt, names });
    return names;
}

/** Only for the Italian interface: `useFormerNames` hands it to the lists. */
export const findFormerName: FormerNameFinder = (category, item, query) => {
    const names = formerNamesOf(category, item);
    if (names.length === 0) return undefined;
    const q = foldName(query.trim());
    return q.length < MIN_QUERY ? undefined : names.find(({ folded }) => folded.includes(q))?.name;
};

/** Accents and apostrophes apart: «bastone bo» is in «Bastone Bō», a name that a list comparing letter by letter does not find */
export function isInNameOfToday(item: Named, query: string): boolean {
    const q = foldName(query.trim());
    return foldName(item.name).includes(q) || foldName(item.nameIt ?? '').includes(q);
}

/** The former name to show next to an entry: none when the name of today already contains the text */
export function formerNameNote(find: FormerNameFinder | undefined, category: FormerNameCategory, item: Named, query: string): string | undefined {
    const former = find?.(category, item, query);
    return former && !isInNameOfToday(item, query) ? former : undefined;
}

/**
 * The items that pass `matches`, each in its place whether or not it has a former name, then those that answer only to a former name. A name of
 * before may be today's name of another item («Falcione»): then the item called exactly like that today comes first. Without `find` it is a plain filter.
 */
export function searchWithFormerNames<T extends Named>(
    items: readonly T[], query: string, matches: (item: T) => boolean, category: FormerNameCategory, find?: FormerNameFinder,
): T[] {
    const q = foldName(query.trim());
    if (!find || q.length < MIN_QUERY) return items.filter(matches);
    const today: T[] = [];
    const sameName: T[] = [];
    const former: T[] = [];
    for (const item of items) {
        if (matches(item)) today.push(item);
        else if (find(category, item, query)) (isInNameOfToday(item, query) ? sameName : former).push(item);
    }
    if (sameName.length + former.length === 0) return today;
    // The length first: folding every name costs more than the search itself
    const isExact = (item: T) => [item.nameIt, item.name].some(name => name?.length === q.length && foldName(name) === q);
    const found = [...today, ...sameName];
    return [...found.filter(isExact), ...found.filter(item => !isExact(item)), ...former];
}
