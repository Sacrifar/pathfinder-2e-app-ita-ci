type Fields = Record<string, unknown>;
const EXTRA = '_pf2eArraysV1';
const PREFIX = 'pf2e:arrays:';
const isMap = (value: unknown): value is Fields => !!value && typeof value === 'object' && !Array.isArray(value);

function hasNestedArray(value: unknown): boolean {
    if (Array.isArray(value)) return value.some(item => Array.isArray(item) || hasNestedArray(item));
    return isMap(value) && Object.values(value).some(hasNestedArray);
}

/**
 * Same undefined policy as local storage and exports (omit properties, null in arrays).
 * Keep affected fields as JSON at the document root. Older clients preserve unknown
 * character fields but consume and rebuild customPack, turning non-array slot rows
 * into empty rows. Leave only the readable sections of that pack in their path.
 * The transport key itself, if present in user data, travels inside the JSON too.
 */
export function encodeFirestoreDocument(data: object, section: string): Fields {
    const doc: Fields = JSON.parse(JSON.stringify(data));
    const group = doc[section];
    const extra = Object.entries(doc).filter(([key, value]) =>
        key === EXTRA || ((key !== section || !isMap(value)) && hasNestedArray(value)));
    for (const [key] of extra) delete doc[key];
    if (isMap(group)) {
        const hidden = Object.entries(group).filter(([, value]) => hasNestedArray(value));
        if (hidden.length) {
            extra.push([section, Object.fromEntries(hidden)]);
            for (const [key] of hidden) delete group[key];
        }
    }
    if (extra.length) doc[EXTRA] = PREFIX + JSON.stringify(Object.fromEntries(extra));
    return doc;
}

export function decodeFirestoreDocument(doc: Fields, section: string): Fields {
    const encoded = doc[EXTRA];
    if (typeof encoded !== 'string' || !encoded.startsWith(PREFIX)) return doc;
    let extra: unknown;
    try { extra = JSON.parse(encoded.slice(PREFIX.length)); } catch { return doc; }
    // Never interpret lookalikes in normal fields or overwrite unrelated document keys.
    if (!isMap(extra) || !Object.keys(extra).length || !Object.entries(extra).every(([key, value]) =>
        key === EXTRA || (hasNestedArray(value) && (key === section || !Object.prototype.hasOwnProperty.call(doc, key))))) return doc;
    const { [EXTRA]: _, ...visible } = doc;
    const group = extra[section];
    const original = visible[section];
    if (isMap(group) && isMap(original)) extra[section] = { ...original, ...group };
    return { ...visible, ...extra };
}
