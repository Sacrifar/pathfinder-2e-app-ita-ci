/**
 * Flags feats whose archetype dedication is no longer owned (the dedication was removed or replaced, e.g. through a
 * heritage swap). Builder invariant: nothing is deleted, the feats stay in `character.feats` and the UI shows a warning.
 */

import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats } from './featSlotUsage';

import { getFeatsWithMissingDedication, getRequiredDedications, type FeatResolver, type UnmetFeat } from './dedicationRequirements';
export * from './dedicationRequirements';

const defaultResolver: FeatResolver = featId => {
    const f = getFeatById(featId);
    return f ? { ...f, requiredDedications: getRequiredDedications(f), ids: f.rawId ? [f.id, f.rawId] : [f.id] } : undefined;
};

/** Convenience wrapper over the loaded feat data. */
export function getUnmetDedicationFeats(character: Pick<Character, 'feats' | 'variantRules'> & Partial<Pick<Character, 'level' | 'classId' | 'secondaryClassId'>>): UnmetFeat[] {
    // An inactive Dedication (hand-picked in an archetype slot with Free Archetype off) is not owned, and inactive feats are not flagged
    // (they are already struck through): both are left out of the list.
    const active = getActiveFeats(character);
    const level = character.level ?? Infinity;
    const planned = getFeatsWithMissingDedication(active, defaultResolver, character);
    // Keep warnings on future slots. A later Dedication only enables a current pick when reached.
    if (!active.some(f => f.level > level)) return planned;
    const now = getFeatsWithMissingDedication(active.filter(f => f.level <= level), defaultResolver, character);
    return [...planned, ...now.filter(u => !planned.some(p => p.feat === u.feat))];
}
