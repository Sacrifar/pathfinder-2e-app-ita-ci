import type { AbilityName } from '../types';

const ABILITY_KEYS: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/**
 * Boosts and flaws an ancestry really gives the character. With the optional Alternate Ancestry Boosts rule
 * (Player Core) the listed boosts and flaws are replaced entirely by two free boosts.
 */
export function getEffectiveAncestryBoosts(
    ancestry: { abilityBoosts?: ReadonlyArray<string>; abilityFlaws?: ReadonlyArray<string> } | undefined,
    alternate: boolean | undefined,
): { boosts: string[]; flaws: AbilityName[] } {
    if (alternate) return { boosts: ['free', 'free'], flaws: [] };
    return {
        boosts: [...(ancestry?.abilityBoosts ?? [])],
        flaws: (ancestry?.abilityFlaws ?? []).filter((a): a is AbilityName => ABILITY_KEYS.includes(a as AbilityName)),
    };
}

/** True when the alternate rule changes nothing for this ancestry (already two free boosts and no flaw, e.g. Human) */
export function isAlternateBoostsRedundant(
    ancestry: { abilityBoosts?: ReadonlyArray<string>; abilityFlaws?: ReadonlyArray<string> } | undefined,
): boolean {
    const boosts = ancestry?.abilityBoosts ?? [];
    return boosts.length === 2 && boosts.every(b => b === 'free') && (ancestry?.abilityFlaws ?? []).length === 0;
}

/**
 * Voluntary flaws (Player Core): extra flaws, never more than one per attribute and never on an attribute the
 * ancestry already gives a flaw (an attribute modifier can't take two flaws).
 */
export function sanitizeVoluntaryFlaws(
    saved: ReadonlyArray<string | undefined | null> | undefined,
    ancestryFlaws: ReadonlyArray<string>,
): AbilityName[] {
    const result: AbilityName[] = [];
    for (const a of saved ?? []) {
        if (!a || !ABILITY_KEYS.includes(a as AbilityName)) continue;
        if (ancestryFlaws.includes(a) || result.includes(a as AbilityName)) continue;
        result.push(a as AbilityName);
    }
    return result;
}

/**
 * Background boost that is not a choice: a background listing a single attribute (e.g. Magical Experiment: Con only)
 * always gives it. Returns it, or undefined when the player has to pick (several options) or nothing is listed.
 */
export function getForcedBackgroundBoost(
    background: { abilityBoosts?: ReadonlyArray<string> } | undefined,
): AbilityName | undefined {
    const options = (background?.abilityBoosts ?? []).filter(b => b !== 'free');
    return options.length === 1 && ABILITY_KEYS.includes(options[0] as AbilityName) ? options[0] as AbilityName : undefined;
}

/**
 * Ancestry ability boosts: the ancestry data lists fixed boosts ('str', 'wis') and free slots ('free').
 *
 * `character.abilityBoosts.ancestry` is stored in two historical formats:
 * - free picks only (Pathbuilder import, Human: ['con', 'int']);
 * - fixed boosts + free picks (the "Ability Boosts" modal: ['str', 'wis', 'dex']).
 * The fixed boosts always come from the ancestry data, so they must not be applied a second time from the saved list.
 */
export function getAncestryFreePicks(
    saved: ReadonlyArray<string | undefined | null> | undefined,
    ancestryBoosts: ReadonlyArray<string> | undefined,
): string[] {
    const picks = (saved ?? []).filter((b): b is string => !!b);
    if (!ancestryBoosts) return picks;

    const fixed = ancestryBoosts.filter(b => b !== 'free');
    const freeCount = ancestryBoosts.length - fixed.length;

    // More entries than free slots: the saved list also holds the fixed boosts, drop one occurrence of each
    let result = picks;
    if (fixed.length > 0 && picks.length > freeCount) {
        result = [...picks];
        for (const f of fixed) {
            const i = result.indexOf(f);
            if (i >= 0) result.splice(i, 1);
        }
    }
    // Stale picks beyond the ancestry's free slots (e.g. left over from a previous ancestry) do not count
    return result.slice(0, freeCount);
}
