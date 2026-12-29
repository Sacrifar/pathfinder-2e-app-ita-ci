/** The packs an action can be granted from: the actions compendium and the adventure one (Iron Lung → Exhale Poison; the generator bundles only the ones feats grant) */
const ACTION_UUID_MARKERS = ['.actionspf2e.Item.', '.adventure-specific-actions.Item.'];

/** The grant waits only for feats the character has (`feat:ostilli-host-dedication` on the actions of that dedication and of its feats) */
function asksOnlyForOwnedFeats(predicate: unknown[], ownedFeats: ReadonlySet<string>): boolean {
    return predicate.every(atom => typeof atom === 'string' && atom.startsWith('feat:') && ownedFeats.has(atom.slice('feat:'.length)));
}

/** Names (original case) of the actions granted without condition by a list of Foundry rules (a condition that only names `ownedFeats` is met). */
export function getActionNamesGrantedByRules(rules: unknown, ownedFeats: ReadonlySet<string> = new Set()): string[] {
    if (!Array.isArray(rules)) return [];
    const names: string[] = [];
    for (const rule of rules as Array<Record<string, unknown>>) {
        if (rule?.key !== 'GrantItem' || (Array.isArray(rule.predicate) && rule.predicate.length > 0 && !asksOnlyForOwnedFeats(rule.predicate, ownedFeats))) continue;
        const uuid = String(rule.uuid ?? '');
        for (const marker of ACTION_UUID_MARKERS) {
            const at = uuid.indexOf(marker);
            if (at >= 0) { names.push(uuid.slice(at + marker.length)); break; }
        }
    }
    return names;
}
