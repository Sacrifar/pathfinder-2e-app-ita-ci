/**
 * `Character.chosenLanguages`: the languages picked for the slots, plus the slots the player emptied.
 * - the languages fill, in their order, the slots never emptied (slots are in the order they open: level, Intelligence, Multilingual).
 *   The ones past the open slots stay stored and come back when there are slots enough;
 * - a language that is automatic today (ancestry, heritage, feats, Custom Pack) holds no slot and stays stored for when it is not;
 * - '∅3': the third slot was emptied and stays empty, whatever happens to the others, until the player picks a language for it;
 * - '∅3:Elven|Goblin': the same, and Elven and Goblin were automatic since then (the recalculation notes them). The first of them
 *   that is not automatic any more uses the slot up, one slot each, instead of pushing out a language that is active.
 * A plain list (every sheet saved before the emptied slots existed, or imported) has no '∅' and reads as it always did: blanks,
 * repeated languages and spaces around a name count for nothing. This file is the only one that reads or writes the entries:
 * everyone else uses `getLanguageChoices` (recalcMovementSenses.ts).
 */
import { canonicalLanguageName, languageSlug } from '../data/languages';

const EMPTIED = '∅';
const SEPARATOR = '|';

/** Languages are compared by slug; slots count from 0 */
interface Saved {
    /** Slug and name, in order */
    languages: Array<{ slug: string; name: string }>;
    /** Emptied slot -> the languages that may come back to it */
    emptied: Map<number, string[]>;
}

const slugSet = (languages: string[]) => new Set(languages.map(languageSlug));

function parse(stored: string[] | undefined): Saved {
    const saved: Saved = { languages: [], emptied: new Map() };
    const seen = new Set<string>();
    for (const raw of stored ?? []) {
        if (typeof raw !== 'string' || !raw.trim()) continue;
        if (raw.startsWith(EMPTIED)) {
            const [, slot, waiting] = /^(\d+)(?::(.*))?$/.exec(raw.slice(EMPTIED.length)) ?? [];
            if (Number(slot) > 0) saved.emptied.set(Number(slot) - 1, waiting ? waiting.split(SEPARATOR) : []);
            continue;
        }
        const slug = languageSlug(raw);
        if (seen.has(slug)) continue;
        seen.add(slug);
        saved.languages.push({ slug, name: canonicalLanguageName(raw) });
    }
    return saved;
}

const emptiedEntry = (slot: number, waiting: string[]) => EMPTIED + (slot + 1) + (waiting.length ? ':' + waiting.join(SEPARATOR) : '');

/** The slot of each language when they fill, in order, the slots that are not `held` */
function fill(slugs: string[], held: ReadonlySet<number>): Map<string, number> {
    const slotOf = new Map<string, number>();
    let slot = 0;
    for (const slug of slugs) {
        while (held.has(slot)) slot++;
        slotOf.set(slug, slot++);
    }
    return slotOf;
}

/**
 * Where every language stands. One that is back for an emptied slot uses it up: if its own place comes later it goes there; if
 * its place comes first it keeps it, and the slot fills like the ones never emptied. Either way the other languages that were
 * active stay so, and those kept for later do not take the slot in its stead.
 */
function layout({ languages, emptied }: Saved, automatic: ReadonlySet<string>) {
    const active = languages.map(l => l.slug).filter(slug => !automatic.has(slug));
    /** Language back -> the emptied slot it uses up */
    const uses = new Map<string, number>();
    const slots = [...emptied.keys()].sort((a, b) => a - b);
    // As many languages as possible find a slot: one already placed gives its slot up when it can use another
    const place = (slot: number, tried: Set<string>): boolean => {
        const back = emptied.get(slot)!.map(languageSlug).filter(slug => active.includes(slug));
        const found = back.find(slug => !uses.has(slug)) ?? back.find(slug => {
            if (tried.has(slug)) return false;
            tried.add(slug);
            return place(uses.get(slug)!, tried);
        });
        if (found) uses.set(found, slot);
        return found !== undefined;
    };
    for (const slot of slots) place(slot, new Set());
    /** The languages back that stand in the emptied slot itself */
    const moved = new Set<string>();
    const held = new Set(slots);
    let slotOf = fill(active, held);
    for (const [slug, slot] of [...uses].sort(([, a], [, b]) => a - b)) {
        if (slotOf.get(slug)! > slot) moved.add(slug);
        else held.delete(slot);
        slotOf = fill(active.filter(l => !moved.has(l)), held);
    }
    for (const slug of moved) slotOf.set(slug, uses.get(slug)!);
    return { slotOf, languageAt: new Map([...slotOf].map(([slug, slot]) => [slot, slug])), uses, moved };
}

/** The language of each of the `total` open slots, '' where it is still to choose */
export function readLanguageSlots(stored: string[] | undefined, automaticLanguages: string[], total: number): string[] {
    const saved = parse(stored);
    const { languageAt } = layout(saved, slugSet(automaticLanguages));
    const names = new Map(saved.languages.map(l => [l.slug, l.name]));
    return Array.from({ length: Math.max(0, total) }, (_, slot) => names.get(languageAt.get(slot) ?? '') ?? '');
}

/** A language that uses up a slot goes on using that one and no other: it comes before the others back, and no other slot waits for it */
function settle(emptied: Saved['emptied'], uses: ReadonlyMap<string, number>, automatic: ReadonlySet<string>): Saved['emptied'] {
    return new Map([...emptied].map(([slot, waiting]) => {
        const left = waiting.filter(l => (uses.get(languageSlug(l)) ?? slot) === slot);
        const user = left.findIndex(l => uses.has(languageSlug(l)));
        const firstBack = left.findIndex(l => !automatic.has(languageSlug(l)));
        if (user > firstBack) left.splice(firstBack, 0, ...left.splice(user, 1));
        return [slot, left];
    }));
}

/**
 * `chosenLanguages` with what the emptied slots have to remember of the sheet as it is: the stored languages automatic now, for the
 * day they are not automatic any more, and which slot each language back is using. Never for a level the plan looks at. The same
 * list when there is nothing to note.
 */
export function rememberAutomaticLanguages(stored: string[] | undefined, automaticLanguages: string[]): string[] | undefined {
    if (!Array.isArray(stored)) return stored;
    const saved = parse(stored);
    if (!saved.emptied.size) return stored;
    const automatic = slugSet(automaticLanguages);
    const { uses } = layout(saved, automatic);
    const now = saved.languages.filter(l => automatic.has(l.slug));
    const emptied = new Map([...saved.emptied].map(([slot, waiting]) => {
        // Who uses the slot comes first and stays there when the others come back too. One back that uses another slot is not waiting
        // for this one; one that has a place of its own still is, after the others, for when this slot is free again
        const user = waiting.filter(l => uses.get(languageSlug(l)) === slot);
        const noted = waiting.filter(l => automatic.has(languageSlug(l)));
        const placed = waiting.filter(l => !automatic.has(languageSlug(l)) && !uses.has(languageSlug(l)));
        return [slot, [...user, ...noted, ...now.filter(l => !slugSet(noted).has(l.slug)).map(l => l.name), ...placed]];
    }));
    const same = [...emptied].every(([slot, waiting]) => waiting.join(SEPARATOR) === saved.emptied.get(slot)!.join(SEPARATOR));
    return same ? stored : write({ languages: saved.languages, emptied });
}

function write({ languages, emptied }: Saved): string[] {
    return [...[...emptied].sort(([a], [b]) => a - b).map(([slot, waiting]) => emptiedEntry(slot, waiting)), ...languages.map(l => l.name)];
}

/** The slots `values` really changes: slot -> slug, '' to empty it */
function getChanges(languageAt: ReadonlyMap<number, string>, automatic: ReadonlySet<string>, total: number, values: ReadonlyArray<string | undefined>) {
    const changes = new Map<number, string>();
    values.forEach((value, slot) => {
        if (value === undefined || slot >= total) return;
        const slug = languageSlug(value);
        if (slug === (languageAt.get(slot) ?? '') || automatic.has(slug) || (slug && [...changes.values()].includes(slug))) return;
        changes.set(slot, slug);
    });
    // A language that stays in another open slot cannot be picked: dropping a change can leave one more language where it is
    for (let again = true; again;) {
        again = false;
        for (const [slot, slug] of changes) {
            if (slug && [...languageAt].some(([other, there]) => there === slug && other < total && !changes.has(other))) {
                changes.delete(slot);
                again = true;
            }
        }
    }
    return changes;
}

/**
 * The new `chosenLanguages` with `values` confirmed, one for each slot: '' empties the slot, `undefined` leaves it as it is.
 * An automatic language or one already given to another slot is not a choice: its slot stays as it is. A language kept for a later
 * slot and picked now moves here, and the ones after it move up into the slots never emptied. Everything else stays as it is, here
 * and at every other level. `today`: the automatic languages of the sheet as it is, when the choice is for a level of the plan.
 */
export function chooseLanguages(
    stored: string[] | undefined, automaticLanguages: string[], total: number, values: ReadonlyArray<string | undefined>, today: string[] = automaticLanguages,
): string[] {
    const saved = parse(stored);
    const { slotOf, languageAt, uses, moved } = layout(saved, slugSet(automaticLanguages));
    const changes = getChanges(languageAt, slugSet(automaticLanguages), total, values);
    // A list confirmed as it is stays as it was written
    if (!changes.size) return stored ?? [];
    /** The same automatic languages as today: not a level of the plan where others are */
    const asIs = [...slugSet(automaticLanguages)].sort().join() === [...slugSet(today)].sort().join();
    // The slots to empty go one at a time, before the picks
    if (changes.size > 1 && [...changes.values()].includes('')) {
        const only = (keep: (slug: string, slot: number) => boolean) => values.map((value, slot) => (changes.has(slot) && keep(changes.get(slot)!, slot) ? value : undefined));
        const first = [...changes].find(([, slug]) => !slug)![0];
        const next = chooseLanguages(stored, automaticLanguages, total, only((_slug, slot) => slot === first), today);
        return chooseLanguages(asIs ? rememberAutomaticLanguages(next, automaticLanguages) : next, automaticLanguages, total, only((_slug, slot) => slot !== first), today);
    }

    const automatic = slugSet(automaticLanguages);
    const names = new Map(saved.languages.map(l => [l.slug, l.name]));
    values.forEach((value, slot) => { if (value && changes.get(slot)) names.set(changes.get(slot)!, canonicalLanguageName(value)); });
    const picked = new Set([...changes.values()].filter(Boolean));
    const touched = new Set([...changes].flatMap(([slot, slug]) => [slug, languageAt.get(slot) ?? '']));
    const emptied = new Map([...settle(saved.emptied, uses, automatic)].map(([slot, waiting]) => [slot, waiting.filter(l => !touched.has(languageSlug(l)))]));
    // The slot used up by a language that leaves its place is not empty any more, unless the player empties it now
    for (const [slug, slot] of uses) if (touched.has(slug)) emptied.delete(slot);

    /** What takes the place of each language in the order; the ones picked leave their old place */
    const order = saved.languages.map(({ slug }) => ({ was: slug, slug: picked.has(slug) ? '' : slug }));
    const inOrder = [...slotOf].filter(([slug]) => !moved.has(slug)).sort(([, a], [, b]) => a - b);
    const added: Array<[slot: number, slug: string]> = [];
    for (const [slot, slug] of changes) {
        const old = languageAt.get(slot);
        const place = order.find(o => o.was === old);
        // A slot used up by a language that stands before it is still that language's to use: here it is one like the others
        if (slug && !old) emptied.delete(slot);
        if (!slug) {
            // Emptied for real, it leaves that language the slot before, and so on back to the place where the language stands.
            // Not from the plan, at a level with other automatic languages: today that would move the language
            let waiting: string[] | undefined = [];
            if (!asIs) emptied.set(slot, waiting);
            else for (let at: number | undefined = slot; at !== undefined && waiting; at = inOrder.filter(([, s]) => s < at!).pop()?.[1]) {
                const before = emptied.get(at);
                emptied.set(at, waiting);
                waiting = before;
            }
        }
        if (place) place.slug = moved.has(old!) ? '' : slug;
        if (slug && (!place || moved.has(old!))) added.push([slot, slug]);
    }
    // A slot with no place in the order: right after the language of the slot before, or at the end when no language comes later
    const last = inOrder.length ? inOrder[inOrder.length - 1][1] : -1;
    const inside = added.filter(([slot]) => slot < last).sort(([a], [b]) => b - a);
    for (const [slot, slug] of inside) {
        const before = inOrder.filter(([, s]) => s < slot).pop()?.[0];
        order.splice(order.findIndex(o => o.was === before) + 1, 0, { was: '', slug });
    }
    for (const [slot, slug] of added.filter(([s]) => s > last).sort(([a], [b]) => a - b)) {
        // Before the languages back in a later emptied slot: with too few before them they would stand in their own place
        const next = order.findIndex(o => moved.has(o.was) && slotOf.get(o.was)! > slot);
        order.splice(next < 0 ? order.length : next, 0, { was: '', slug });
    }
    return write({ languages: order.filter(o => o.slug).map(({ slug }) => ({ slug, name: names.get(slug)! })), emptied });
}
