/**
 * Leaf module (no imports), read by the rules engine (activeRules.ts) and by the choice pickers (originGrants.ts), so the two
 * cannot disagree. The ChoiceSets of a heritage or background that apply for the given picks: one whose predicate names the roll
 * option of a sibling ("background-variant:family") applies only while that pick is made. Predicates on anything else are left
 * to the rules engine. Read in rule order: a choice that does not apply opens nothing, whatever it has stored.
 */
export function activeChoiceSets<T extends { flag: string; rollOption?: unknown; predicate?: unknown }>(choices: T[], picks: Record<string, string>): T[] {
    const siblingPrefixes = choices.flatMap(c => (typeof c.rollOption === 'string' ? [`${c.rollOption}:`] : []));
    const made = new Set<string>();
    return choices.filter(c => {
        const predicate = Array.isArray(c.predicate) ? c.predicate : c.predicate ? [c.predicate] : [];
        const applies = predicate.every(p => typeof p !== 'string' || !siblingPrefixes.some(prefix => p.startsWith(prefix)) || made.has(p));
        if (applies && typeof c.rollOption === 'string' && picks[c.flag]) made.add(`${c.rollOption}:${picks[c.flag]}`);
        return applies;
    });
}
