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
