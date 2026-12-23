/**
 * Flags feats whose archetype dedication is no longer owned (the dedication was removed or replaced, e.g. through a
 * heritage swap). Builder invariant: nothing is deleted, the feats stay in `character.feats` and the UI shows a warning.
 */

import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats } from './featSlotUsage';

export interface FeatFacts {
    name: string;
    traits: string[];
    prerequisites: string[];
    /** Other ids the feat is referenced under (slug / Foundry _id), used by `grantedBy`. */
    ids?: string[];
}

export type FeatResolver = (featId: string) => FeatFacts | undefined;

export interface UnmetFeat {
    feat: CharacterFeat;
    /** Dedication feat names (Foundry names) the feat needs and the character does not own. */
    missing: string[];
}

const DEDICATION_RE = /([A-Z][A-Za-z'’\- ]*?\s+Dedication)/g;

/** Dedication names a feat's prerequisites mention ("Druid Dedication", "Wizard Dedication or Sorcerer Dedication"). */
export function getRequiredDedications(feat: FeatFacts): string[] {
    const out: string[] = [];
    for (const p of feat.prerequisites) {
        for (const m of p.matchAll(DEDICATION_RE)) {
            // "Archetype Dedication" style leading words ("the Druid Dedication feat") are trimmed to the name
            const name = m[1].replace(/^(?:the|a|an)\s+/i, '').trim();
            if (!out.some(o => o.toLowerCase() === name.toLowerCase())) out.push(name);
        }
    }
    return out;
}

/**
 * Archetype feats (not the dedication itself) whose dedication is not owned, plus bonus feats granted by such a feat
 * (Basic Wilding -> Animal Companion). Feats without any dedication prerequisite are never flagged.
 */
export function getFeatsWithMissingDedication(
    feats: readonly CharacterFeat[],
    resolve: FeatResolver
): UnmetFeat[] {
    const resolved = feats.map(f => ({ feat: f, facts: resolve(f.featId) }));
    const owned = new Set(resolved.filter(r => r.facts).map(r => r.facts!.name.toLowerCase()));

    const flagged = new Map<CharacterFeat, string[]>();
    for (const { feat, facts } of resolved) {
        if (!facts) continue;
        const traits = facts.traits.map(t => t.toLowerCase());
        if (!traits.includes('archetype') || /dedication/i.test(facts.name)) continue;
        const required = getRequiredDedications(facts);
        if (required.length === 0 || required.some(r => owned.has(r.toLowerCase()))) continue;
        flagged.set(feat, required);
    }

    // Feats granted by a flagged feat share its warning (grantedBy holds the slug or the Foundry id)
    for (const { feat } of resolved) {
        if (flagged.has(feat) || feat.source !== 'bonus' || !feat.grantedBy) continue;
        for (const [granter, missing] of [...flagged.entries()]) {
            const ids = [granter.featId, ...(resolve(granter.featId)?.ids ?? [])];
            if (ids.includes(feat.grantedBy)) { flagged.set(feat, missing); break; }
        }
    }

    return [...flagged.entries()].map(([feat, missing]) => ({ feat, missing }));
}

const defaultResolver: FeatResolver = featId => {
    const f = getFeatById(featId);
    return f ? { name: f.name, traits: f.traits, prerequisites: f.prerequisites, ids: [f.id, f.rawId].filter((x): x is string => !!x) } : undefined;
};

/** Convenience wrapper over the loaded feat data. */
export function getUnmetDedicationFeats(character: Pick<Character, 'feats' | 'variantRules'>): UnmetFeat[] {
    // An inactive Dedication (hand-picked in an archetype slot with Free Archetype off) is not owned, and inactive feats are not flagged
    // (they are already struck through): both are left out of the list.
    return getFeatsWithMissingDedication(getActiveFeats(character), defaultResolver);
}
