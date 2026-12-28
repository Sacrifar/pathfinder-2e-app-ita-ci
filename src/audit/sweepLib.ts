/**
 * How sweep.audit.test.ts compares a sheet before and after a level round trip (20 → 1 → 20): by content, not by order. A list is the same
 * when it holds the same entries, however they are arranged (except where the place counts: POSITIONAL, `choices`); an entry that is added, lost
 * or changed is always a difference.
 */

// Keep undefined, NaN and infinities visible in JSON; JSON.stringify alone silently loses them.
export function encode(value: unknown): string {
    return JSON.stringify(value, (_key, v) => v === undefined ? '<undefined>' :
        typeof v === 'number' && !Number.isFinite(v) ? `<${String(v)}>` : v);
}
export function plain(value: unknown): unknown { return JSON.parse(encode(value)); }

/** Lists where the index is the slot (types/character.ts), so two entries that trade places are a difference. */
const POSITIONAL = new Set(['preparedSlots', 'lastPreparedSlots']);

/** The same value with the keys of every object, and the entries of every list not under a positional field, in a fixed order (repeated entries stay repeated). */
function canonical(value: unknown, positional = false): unknown {
    if (Array.isArray(value)) {
        const entries = value.map(entry => canonical(entry, positional));
        return positional ? entries : entries.map(entry => [encode(entry), entry] as const).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, entry]) => entry);
    }
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical((value as Record<string, unknown>)[key], positional || POSITIONAL.has(key))]));
}
export const sameContent = (before: unknown, after: unknown) => encode(canonical(before)) === encode(canonical(after));

export interface FeatRow {
    featId: string;
    level?: number;
    source?: string;
    slotType?: string;
    grantedBy?: string;
    choices?: readonly string[];
    choiceMap?: Readonly<Record<string, string>>;
}

/** Everything but the map. `choices` keeps its order: each place belongs to one choice of the feat. */
const row = (f: FeatRow) => encode([f.featId, f.level, f.source, f.slotType, f.grantedBy, f.choices]);

/**
 * An entry can be born with `choices` only (the Additional Lore of a background) and get its `choiceMap` at the first change of level. That is
 * the same entry only if the map holds those very choices, each in its place. A map that disappears is a loss.
 */
const mapArrives = (before: FeatRow, after: FeatRow) => !before.choiceMap && !!after.choiceMap && !!before.choices
    && encode(Object.values(after.choiceMap)) === encode(before.choices);

/** The feats that do not match, on either side; both lists empty when the feats are the same. */
export function featDifferences(before: readonly FeatRow[], after: readonly FeatRow[]): { lost: FeatRow[]; added: FeatRow[] } {
    let lost = [...before];
    const added = [...after];
    // The exact matches first, so that an entry without a map does not take the place of another one
    for (const same of [(a: FeatRow, b: FeatRow) => sameContent(a.choiceMap, b.choiceMap), mapArrives]) {
        lost = lost.filter(a => {
            const i = added.findIndex(b => row(a) === row(b) && same(a, b));
            if (i !== -1) added.splice(i, 1);
            return i === -1;
        });
    }
    return { lost, added };
}

/** A difference at level 1 that is right (sweep.known.ts): this scenario loses exactly these entries, and gains none. */
export interface DeclaredDifference { case: string; lost: FeatRow[]; reason: string }

export function declaredDifference(known: readonly DeclaredDifference[], id: string, found: { lost: FeatRow[]; added: FeatRow[] }): DeclaredDifference | undefined {
    if (found.added.length) return undefined;
    return known.find(d => d.case === id && encode(d.lost.map(exact).sort()) === encode(found.lost.map(exact).sort()));
}
const exact = (f: FeatRow) => encode([row(f), f.choiceMap]);
