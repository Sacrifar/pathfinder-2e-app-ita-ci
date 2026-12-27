import type { Character } from '../types';
import { getFeatById } from '../data';
import { recalculateCharacter } from './characterRecalculator';

const cache = new WeakMap<Character, Map<string, Character>>();

/**
 * The character as it is at `level`: proficiency ranks, skills, abilities and feats of the slots up to that level.
 * Used to check feat prerequisites against the level of the SLOT being filled, not the level currently set on the sheet
 * (set level 5, open the level 6 slot: the rank gained at 6 counts; set level 20, open a level 2 slot: the ranks gained
 * later do not, and neither do feats taken in later slots: a Dedication picked at 8 does not unlock its follow-ups at 4).
 * Choices are never touched (builder-mode invariant): the returned character is a view for the check, never stored.
 * Feats with an entry level above `level` are left out of that view; feats without a usable level are always kept.
 * `openSlotFeatIndex` (index in `character.feats`) is the feat that occupies the slot being opened: picking another feat
 * replaces it, so it and the feats it granted are left out too (a Dedication in the open slot does not unlock its own follow-ups).
 * Memoized per (character object, level, open slot): the recalculation runs once for a slot, never once per feat.
 */
export function characterAtLevel(character: Character, level: number, openSlotFeatIndex?: number): Character {
    const excluded = openSlotExclusions(character, openSlotFeatIndex);
    const hasLaterFeats = character.feats?.some(isLaterFeat(level)) ?? false;
    if (level === character.level && !hasLaterFeats && excluded.size === 0) return character;
    let byLevel = cache.get(character);
    if (!byLevel) {
        byLevel = new Map();
        cache.set(character, byLevel);
    }
    const key = `${level}:${[...excluded].join(',')}`;
    let result = byLevel.get(key);
    if (!result) {
        const later = isLaterFeat(level);
        const feats = hasLaterFeats || excluded.size > 0 ? character.feats.filter((f, i) => !later(f) && !excluded.has(i)) : character.feats;
        result = recalculateCharacter({ ...character, level, feats });
        byLevel.set(key, result);
    }
    return result;
}

function isLaterFeat(level: number) {
    return (feat: { level?: number }) => typeof feat.level === 'number' && Number.isFinite(feat.level) && feat.level > level;
}

/** Indices of the feat in the open slot and of the feats it granted (they leave the build together with it) */
function openSlotExclusions(character: Character, openSlotFeatIndex: number | undefined): Set<number> {
    const excluded = new Set<number>();
    const occupant = openSlotFeatIndex === undefined ? undefined : character.feats?.[openSlotFeatIndex];
    if (openSlotFeatIndex === undefined || !occupant) return excluded;
    excluded.add(openSlotFeatIndex);
    const known = getFeatById(occupant.featId);
    const ids = new Set([occupant.featId, known?.id, known?.rawId].filter((x): x is string => !!x));
    character.feats.forEach((f, i) => {
        if (f.grantedBy && ids.has(f.grantedBy)) excluded.add(i);
    });
    return excluded;
}
