/** Use the same comparison for free text, list queries and the names of before.
 * ASCII strings (most English catalog names and traits) need no Unicode normalization. */
export function foldName(text: string): string {
    if (!/[\u0080-\uFFFF]/.test(text)) return text.toLowerCase();
    return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘ʼ]/g, "'").toLowerCase();
}

let lastQuery = { text: '', folded: '' };
export function foldQuery(text: string): string {
    if (lastQuery.text !== text) lastQuery = { text, folded: foldName(text.trim()) };
    return lastQuery.folded;
}

export const matchesText = (text: string | undefined, query: string): boolean =>
    text !== undefined && foldName(text).includes(foldQuery(query));
