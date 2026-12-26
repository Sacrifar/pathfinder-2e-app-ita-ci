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
 * into empty rows. If one collection must travel as JSON, keep all definitions
 * together: an old client cannot rebuild references from a class it can't see.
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
        if (hidden.length && section === 'customPack' && Object.values(group).some(isDefinitionList)) {
            extra.push([section, group]);
            delete doc[section];
        } else if (hidden.length) {
            extra.push([section, Object.fromEntries(hidden)]);
            for (const [key] of hidden) delete group[key];
        }
    }
    if (extra.length) doc[EXTRA] = PREFIX + JSON.stringify(Object.fromEntries(extra));
    return doc;
}

function isDefinitionList(value: unknown): value is { id: string }[] {
    return Array.isArray(value) && value.every(item => isMap(item) && typeof item.id === 'string');
}

// Only an older writer can have added the same collection in clear text.
// Prefer its definitions, retaining any ids it couldn't reconstruct.
function mergePack(saved: Fields, visible: Fields): Fields {
    const merged = { ...saved, ...visible };
    for (const [key, list] of Object.entries(visible)) {
        const backup = saved[key];
        if (!isDefinitionList(list) || !isDefinitionList(backup)) continue;
        const ids = new Set(list.map(item => item.id));
        merged[key] = [...list, ...backup.filter(item => !ids.has(item.id))];
    }
    return merged;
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
    if (isMap(group) && isMap(original)) {
        extra[section] = section === 'customPack' ? mergePack(group, original) : { ...original, ...group };
    }
    return { ...visible, ...extra };
}
