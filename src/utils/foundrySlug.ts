/**
 * Foundry slug convention, in a leaf module (no imports) so that modules which only need the slug (weaponPredicateFilter.ts) do not depend on activeRules.ts and
 * its import cycle. activeRules.ts re-exports it.
 */
export function foundrySlug(name: string): string {
    return name
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * Key under which two spellings of a feat name in a Custom Pack requirement are the same: capitals, hyphens, apostrophes and spaces do not count.
 * On a-z names it is the slug. It also keeps the other letters, which the slug drops: «Дар Dedication» is not «Меч Dedication».
 */
export function featNameKey(name: string): string {
    const text = name.normalize('NFC').trim().toLowerCase();
    return text.replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || text;
}
