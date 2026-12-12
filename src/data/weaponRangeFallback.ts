/**
 * Range increment (ft) of weapons whose loaded data has no `range` (null/0) and no `thrown-N` trait.
 * Keyed by Foundry slug (lowercase name, apostrophes dropped, other symbols -> "-"). Source in a comment per entry.
 * Never invent values: a weapon without a certain value stays out and the sheet shows "—".
 *
 * Audit of pf2e 8.6.1 + custom-items: every ranged weapon has `range`, every `thrown-N` carries N.
 * Every weapon with a range or thrown trait is now resolved.
 */
export const WEAPON_RANGE_FALLBACK: Record<string, number> = {
    // Pathfinder #160 pg. 66 (Archives of Nethys): cards are hurled as +2 greater striking darts; Dart range increment 20 ft
    'hardened-harrow-deck': 20,
};
