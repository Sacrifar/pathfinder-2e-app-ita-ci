/**
 * Reads from an item's description the rank and the frequency of a spell it casts, and compares them with the registration.
 * Used by the census guard only. It answers what the text says in a known phrasing: what it cannot read is written by hand
 * in the category file (`noRankInText`, `checkedByHand`).
 */
import type { ItemFrequency } from '../spellGrantingItems';
import type { CastItemDef, ItemSpellCategory } from './define';

export interface ReadCast {
    rank?: number;
    /** «half your level (minimum Nth)»: `rank` is the minimum */
    halfLevel: boolean;
    /** Undefined: a period the sheet has no word for («once per month»), or two different limits */
    frequency?: ItemFrequency;
    /** Casts per period, when not one */
    uses?: number;
    /** «If you're also wearing X, … twice per day»: the casts with the other item */
    usesWith?: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The text without tags, each link written as its label or its name (shared with innateText.ts, which the sheet reads) */
export const plain = (html: string) => html
    .replace(/@UUID\[[^\]]*?\.([^.\]]+)\](?:\{([^}]*)\})?/g, (_m, name: string, label?: string) => label ?? name)
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/**
 * The text about this spell: the «Activate» blocks that name it, or else the paragraphs that do; first among those that cast
 * something (Ring of Sigils: «Track Sigil» names the sigil but does not cast it).
 */
function blockOf(description: string, spellName: string): string {
    const names = new RegExp(escape(spellName), 'i');
    const naming = (parts: string[]) => parts.map(plain).filter(part => names.test(part));
    const activations = naming(description.split(/<strong>\s*Activate/).slice(1));
    const paragraphs = naming(description.split(/<\/p>|<hr \/>/));
    const casting = (parts: string[]) => parts.filter(part => /\bcast(s|ing)?\b/i.test(part));
    const found = [casting(activations), casting(paragraphs), activations, paragraphs].find(parts => parts.length > 0);
    return (found ?? []).join(' ');
}

const PERIODS: Record<string, ItemFrequency> = { day: 'daily', week: 'week', hour: 'hour', '30 minutes': '30min', '10 minutes': '10min', minute: 'minute', round: 'round' };
const TIMES: Record<string, number> = { once: 1, twice: 2, 'two times': 2, 'three times': 3 };

const WITH_ANOTHER_ITEM = /\bIf you(?:'re|’re| are) also wearing\b[^.]*?\b(twice|\w+ times)\s+(?:per|a) day\b/i;

function frequencyOf(block: string): Pick<ReadCast, 'frequency' | 'uses' | 'usesWith'> {
    const conditional = WITH_ANOTHER_ITEM.exec(block);
    const usesWith = conditional ? { usesWith: TIMES[conditional[1].toLowerCase()] } : {};
    const counted = block.replace(WITH_ANOTHER_ITEM, '').replace(/\bany number of times (?:per|each|a) day\b/gi, '');
    const limits = [...counted.matchAll(/\b(once|twice|\w+ times)\s+(?:per|every|a|an|each)\s+(day|week|month|year|hour|round|\d+ (?:minutes|hours|days)|minute)\b/gi)]
        .map(([, times, period]) => ({ frequency: PERIODS[period.toLowerCase()], uses: TIMES[times.toLowerCase()] }));
    if (limits.length === 0) return { frequency: 'unlimited' };
    const [{ frequency, uses }] = limits;
    if (!frequency || !uses || limits.some(l => l.frequency !== frequency || l.uses !== uses)) return { frequency: undefined };
    return { frequency, ...(uses > 1 ? { uses } : {}), ...usesWith };
}

/** «you gain the constant effect of Water Breathing», «You continuously see magic auras, as … Detect Magic»: a sentence that names the spell as always on */
const isConstant = (description: string, spellName: string): boolean => {
    const names = new RegExp(`\\b${escape(spellName)}\\b`, 'i');
    return plain(description).split(/(?<=[.!?])\s/).some(sentence => names.test(sentence) && /\b(?:constant(?:ly)?|continuous(?:ly)?)\b/i.test(sentence));
};

export function readCast(description: string, spellName: string): ReadCast {
    const block = blockOf(description, spellName);
    const name = escape(spellName);
    const ordinal = '(\\d+)(?:st|nd|rd|th)';
    const rank = `${ordinal}(?:[- ](?:rank|level))`;
    const minimum = /half your level/i.test(block) ? new RegExp(`minimum (?:of )?${rank}`, 'i').exec(block) : null;
    const stated = minimum
        ?? new RegExp(`${rank}\\s+(?:version of\\s+)?${name}`, 'i').exec(block)
        ?? new RegExp(`${name}\\s*\\((?:heightened to )?${ordinal}(?:[- ](?:rank|level))?\\)`, 'i').exec(block)
        // «cast the Ignition cantrip from the sword as a 7th-rank spell»: where it is cast from may sit in between, within the sentence
        ?? new RegExp(`${name}(?:\\s+(?:spell|cantrip))?(?:\\s+from\\s+[^.,;]{1,40}?)?,?\\s+(?:heightened to|at|as)\\s+(?:the\\s+|an?\\s+)?${rank}`, 'i').exec(block);
    // an effect always on: no frequency to count, but the rank it states still holds («as a 9th-rank Detect Magic»)
    if (isConstant(description, spellName)) return { ...(stated ? { rank: Number(stated[1]) } : {}), halfLevel: false, frequency: 'constant' };
    return { ...(stated ? { rank: Number(stated[1]) } : {}), halfLevel: !!minimum, ...frequencyOf(block) };
}

export interface CatalogSpell { name: string; rank: number; cantrip: boolean }

/** Where the registrations of a category and its description disagree; empty when they agree or the difference is written by hand */
export function rankAndFrequencyProblems(
    category: Pick<ItemSpellCategory, 'items' | 'noRankInText' | 'checkedByHand'>,
    textOf: (item: CastItemDef) => string,
    spellOf: (spellId: string) => CatalogSpell | undefined,
): string[] {
    const problems: string[] = [];
    const unstated: string[] = [];
    const checked = new Set<string>();
    const differs = new Set<string>();
    for (const item of category.items) {
        for (const cast of item.casts) {
            const spell = spellOf(cast.spellId);
            if (!spell) {
                problems.push(`${item.name}: incantesimo ${cast.spellId} non trovato`);
                continue;
            }
            const key = `${item.name} → ${spell.name}`;
            // a cast written in another item's description (Wayfinder variants: the Wayfinder's Light) is read there
            const read = readCast(textOf(cast.textFromItem ? { ...item, id: cast.textFromItem } : item), spell.name);
            const found: string[] = [];
            if (spell.cantrip) {
                // a cantrip follows the level (0), unless the item states a rank («3rd-rank Vitality Lash»): then it stays there.
                // A rank the reader does read goes straight to the problems: a checkedByHand entry (usually about the frequency) must not
                // hide it. One it cannot read («1st-rank Vitality Lash or Light», for Light) is what such an entry is for
                if (cast.rank !== (read.rank ?? 0)) (read.rank === undefined ? found : problems).push(`${key}: trucchetto a grado ${cast.rank}, vuole ${read.rank ?? 0}`);
            } else {
                if (read.rank === undefined) unstated.push(key);
                // GM Core: «If no rank is listed … at its lowest rank»
                const expected = read.rank ?? spell.rank;
                if (cast.rank !== expected) found.push(`${key}: grado ${cast.rank}, la description dice ${read.rank ?? `il minimo (${spell.rank})`}`);
            }
            // a consumable is used up: it has no frequency to read
            if (!item.consumed && cast.frequency !== read.frequency) found.push(`${key}: frequenza ${cast.frequency}, la description dice ${read.frequency ?? 'un limite che non si legge'}`);
            else if (!item.consumed && (cast.uses ?? 1) !== (read.uses ?? 1)) found.push(`${key}: ${cast.uses ?? 1} usi, la description dice ${read.uses ?? 1}`);
            if (!item.consumed && cast.usesWith?.uses !== read.usesWith) found.push(`${key}: usi con l'altro oggetto ${cast.usesWith?.uses ?? 'nessuno'}, la description dice ${read.usesWith ?? 'nessuno'}`);
            if (category.checkedByHand?.[key]) {
                checked.add(key);
                if (found.length > 0) differs.add(key);
            } else {
                problems.push(...found);
            }
        }
    }
    // one entry covers every row of that item and spell (a fan casting Heal at three ranks)
    problems.push(...[...checked].filter(key => !differs.has(key)).map(key => `${key}: il lettore concorda, togli la voce da checkedByHand`));
    // chiuse nei due sensi: un rango che smette di essere letto non passa come «il minimo», e una voce vecchia si toglie
    const listed = category.noRankInText ?? [];
    problems.push(
        ...unstated.filter(key => !listed.includes(key) && !category.checkedByHand?.[key]).map(key => `${key}: nessun grado letto, va in noRankInText`),
        ...listed.filter(key => !unstated.includes(key)).map(key => `${key}: in noRankInText ma il grado si legge (o la voce non esiste)`),
        ...Object.keys(category.checkedByHand ?? {}).filter(key => !checked.has(key)).map(key => `${key}: in checkedByHand ma la voce non esiste`),
    );
    return problems;
}
