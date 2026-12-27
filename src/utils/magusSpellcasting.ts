/**
 * Magus spellcasting extras (pure functions):
 * - Studious Spells (class feature, level 7): Gecko Grip + a spell from the hybrid study; Haste + one at 11; Fly + one at 13.
 *   They are added to the spellbook (not extra slots).
 * - Conflux spells (focus spells): one from the hybrid study, plus one per conflux feat. The focus pool equals the
 *   number of focus spells, never more than 3.
 */

import type { Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

export interface MagusStudySpells {
    /** Foundry _id of the hybrid study class feature */
    id: string;
    slug: string;
    conflux: string;
    /** Studious spells added at levels 7 / 11 / 13 (besides Gecko Grip / Haste / Fly) */
    studious: [string, string, string];
}

export const MAGUS_STUDIES: MagusStudySpells[] = [
    { id: '9CC5Ek0Mq768Lhgx', slug: 'aloof-firmament', conflux: 'Sky Laughs at Waves', studious: ['Water Walk', 'Wall of Wind', 'Variable Gravity'] },
    { id: 'ZslXrvYRxHBXc1Ds', slug: 'inexorable-iron', conflux: 'Thunderous Strike', studious: ['Enlarge', 'Earthbind', 'Planar Tether'] },
    { id: '3gVDqDPSz4fB5T9G', slug: 'laughing-shadow', conflux: 'Dimensional Assault', studious: ['Blur', 'Ghostly Weapon', 'Translocate'] },
    { id: 'X3nPGnqh6rkRJ75i', slug: 'resurgent-maelstrom', conflux: 'Turbulent Tide', studious: ['Water Walk', 'Aqueous Orb', 'Unfettered Movement'] },
    { id: 'maGzhKLmgubAdUlN', slug: 'sparkling-targe', conflux: 'Shielding Strike', studious: ['Resist Energy', 'Warding Aggression', 'Mountain Resilience'] },
    { id: 'Pew7duAozEeAemif', slug: 'starlit-span', conflux: 'Shooting Star', studious: ['Telekinetic Maneuver', 'Wall of Wind', 'Unfettered Movement'] },
    { id: '6YJ8KFl7THkVy6Gm', slug: 'twisting-tree', conflux: 'Spinning Staff', studious: ['Oaken Resilience', 'Slow', 'Flicker'] },
    { id: 'h6WJ9Se8ahvOG3XB', slug: 'twofold-tine', conflux: 'Force Fling', studious: ['Blur', 'Gravity Well', 'Unfettered Movement'] },
    { id: 'y0WQzzshwGIymZsr', slug: 'unfurling-brocade', conflux: 'Home Among Mulberry Leaves', studious: ['Web', 'Whirling Scarves', 'Planar Tether'] },
    { id: 'aRDNtB0mh6MMRSKf', slug: 'volatile-spark', conflux: 'Booming Blast', studious: ['Entangling Flora', 'Earthbind', 'Seal Fate'] },
];

/** Every magus has Gecko Grip (7th), Haste (11th), Fly (13th) as studious spells regardless of study */
export const COMMON_STUDIOUS: Array<[number, string]> = [[7, 'Gecko Grip'], [11, 'Haste'], [13, 'Fly']];

/** Magus feats that teach a conflux spell (Foundry _id, slug) -> spell name */
export const CONFLUX_FEATS: Array<{ rawId: string; slugs: string[]; spell: string }> = [
    { rawId: 'mzpLIuRQ81DCYdKU', slugs: ['force-fang'], spell: 'Force Fang' },
    { rawId: 'hJlLmjW0NNeV1Ous', slugs: ['conjurer\'s-countermeasure', 'cascade-countermeasure'], spell: "Conjurer's Countermeasure" },
    { rawId: 'ZlL18xGsa76isqkX', slugs: ['runic-impression'], spell: 'Runic Impression' },
    { rawId: 'l5nqNPmZPG6lYFnZ', slugs: ['hasted-assault'], spell: 'Hasted Assault' },
];

export const MAGUS_MAX_FOCUS = 3;

const norm = (s: string) => s.toLowerCase().replace(/^study[_-]/, '').replace(/[_\s]+/g, '-');

/** Find the hybrid study from classSpecializationId (study_xxx / Foundry _id) or the Magus modal's own selection. */
export function getMagusStudyData(character: Pick<Character, 'classSpecializationId' | 'magusHybridStudy'>): MagusStudySpells | undefined {
    const ids = Array.isArray(character.classSpecializationId)
        ? character.classSpecializationId
        : character.classSpecializationId ? [character.classSpecializationId] : [];
    const candidates = [...ids, character.magusHybridStudy?.studyId].filter((x): x is string => !!x);
    for (const c of candidates) {
        const found = MAGUS_STUDIES.find(s => s.id === c || s.slug === norm(c));
        if (found) return found;
    }
    return undefined;
}

let nameToId: Map<string, string> | null = null;
/** Spell name -> Foundry _id (first non-ritual match). */
export function getSpellIdByName(name: string): string | undefined {
    if (!nameToId) {
        nameToId = new Map();
        for (const sp of getSpells()) {
            const key = sp.name.toLowerCase();
            if (!sp.isRitual && !nameToId.has(key)) nameToId.set(key, sp.id);
        }
    }
    return nameToId.get(name.toLowerCase());
}

/** Spell names that are studious spells at the given level (empty below level 7). */
export function getStudiousSpellNames(character: Character): string[] {
    const level = character.level || 1;
    if (level < 7) return [];
    const study = getMagusStudyData(character);
    const names: string[] = [];
    COMMON_STUDIOUS.forEach(([minLevel, name], i) => {
        if (level >= minLevel) {
            names.push(name);
            if (study) names.push(study.studious[i]);
        }
    });
    return names;
}

/** Conflux spell names: the study's plus one per conflux feat (feats above the character level ignored). */
export function getConfluxSpellNames(character: Character): string[] {
    const names: string[] = [];
    const study = getMagusStudyData(character);
    if (study) names.push(study.conflux);
    const level = character.level || 1;
    for (const def of CONFLUX_FEATS) {
        const has = getEffectiveFeats(character).some(f =>
            (f.featId === def.rawId || def.slugs.includes(f.featId)) && (f.level ?? 1) <= level);
        if (has && !names.includes(def.spell)) names.push(def.spell);
    }
    return names;
}

/** Focus pool: one point per conflux spell (the hybrid study's and the conflux feats'), at most 3. */
export function getMagusFocusPoolMax(character: Character): number {
    // No hybrid study and no conflux feat: no conflux spell, so no pool (Player Core p. 298: the pool comes with the first focus spell)
    const count = getConfluxSpellNames(character).length;
    return Math.min(MAGUS_MAX_FOCUS, count);
}

export function getAllConfluxSpellIds(): string[] {
    const names = [
        ...MAGUS_STUDIES.map(s => s.conflux),
        ...CONFLUX_FEATS.map(f => f.spell),
    ];
    return names.map(getSpellIdByName).filter((x): x is string => !!x);
}
