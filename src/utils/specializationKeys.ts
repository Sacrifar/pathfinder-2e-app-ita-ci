/**
 * Resolves the `classSpecializationId` stored by the builder (hand-written ids like `way_drifter`
 * or Foundry `_id`s) to the slug keys the per-class modules use (`drifter`, `the-distant-grasp`...).
 */

import type { Character } from '../types/character';
import { getSpecializationById } from '../data/classSpecializations';

const slugify = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** All ids selected by the builder (single value or array). */
export function getSelectedSpecializationIds(character: Pick<Character, 'classSpecializationId'>): string[] {
    const raw = character.classSpecializationId as string | string[] | undefined;
    if (!raw) return [];
    return (Array.isArray(raw) ? raw : [raw]).filter((x): x is string => typeof x === 'string' && !!x);
}

/** Candidate slug keys for one specialization id (raw id first). */
export function specializationKeys(id: string): string[] {
    const keys: string[] = [id];
    const spec = getSpecializationById(id);
    if (spec) {
        keys.push(slugify(spec.name));
        keys.push(slugify(spec.name.replace(/^[^:]+:\s*/, ''))); // "Bloodline: Aberrant" -> "aberrant"
        keys.push(slugify(spec.name.replace(/^(way of the|the)\s+/i, '').replace(/\s+(eidolon|instinct|innovation|racket|style|study)$/i, '')));
    } else {
        const m = id.match(/^[a-z]+_(.+)$/);
        if (m) keys.push(m[1].replace(/_/g, '-'));
    }
    return Array.from(new Set(keys));
}

/** Finds the first value of `table` matching any selected specialization (by raw id or slug key). */
export function lookupBySpecialization<T>(character: Pick<Character, 'classSpecializationId'>, table: Record<string, T>): T | undefined {
    for (const id of getSelectedSpecializationIds(character)) {
        for (const key of specializationKeys(id)) {
            if (table[key] !== undefined) return table[key];
        }
    }
    return undefined;
}
