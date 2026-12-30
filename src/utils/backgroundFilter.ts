import { catalogNameMatches } from '../data/formerCatalogNames';
import type { Background } from '../types';

export interface BackgroundFilters {
    query?: string;
    /** Ability id (str, dex, ...) that the background can boost (fixed options only; 'free' is ignored). */
    ability?: string;
    /** Skill id/name (case-insensitive) trained by the background. */
    skill?: string;
}

/** Filters backgrounds by name (English or Italian), boostable ability and trained skill. */
export function filterBackgrounds(list: Background[], filters: BackgroundFilters): Background[] {
    const q = filters.query?.trim();
    const ability = filters.ability?.toLowerCase();
    const skill = filters.skill?.toLowerCase();
    return list.filter(b => {
        if (q && !catalogNameMatches('backgrounds', b, q)) return false;
        if (ability && !b.abilityBoosts.some(a => a !== 'free' && a.toLowerCase() === ability)) return false;
        if (skill) {
            const all = [...(b.trainedSkills ?? []), ...(b.skillChoices ?? [])];
            if (!all.some(s => s.toLowerCase() === skill)) return false;
        }
        return true;
    });
}
