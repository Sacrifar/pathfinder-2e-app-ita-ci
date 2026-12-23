/**
 * Custom ancestries converted to the loader's `LoadedAncestry`, so the ancestry picker, the ability boost / HP /
 * speed / size / language steps of recalculateCharacter and the ancestry feat filter see them like a game ancestry.
 */

import type { LoadedAncestry } from './pf2e-loader';
import type { CustomAncestry } from '../types/customAncestry';
import { getCustomAncestries } from '../utils/customPack';

export const CUSTOM_ANCESTRY_SOURCE = 'Custom Pack';

const languageSlug = (name: string) => name.trim().toLowerCase().replace(/\s+/g, '-');

export function customAncestryToLoaded(def: CustomAncestry): LoadedAncestry {
    return {
        id: def.id,
        name: def.name,
        hp: def.hp,
        speed: def.speed,
        size: def.size,
        // Fixed boosts first, then the free ones (same encoding as the Foundry ancestries)
        boosts: [...def.boosts, ...Array.from({ length: def.freeBoosts }, () => 'free')],
        flaws: [...def.flaws],
        languages: def.languages.map(languageSlug),
        bonusLanguages: 0,
        traits: def.traits.map(t => t.trim().toLowerCase()).filter(Boolean),
        rarity: 'common',
        vision: 'normal',
        description: def.description,
        source: def.source || CUSTOM_ANCESTRY_SOURCE,
        remaster: true,
        featureNames: def.specialIds,
    };
}

export function getCustomLoadedAncestries(): LoadedAncestry[] {
    return getCustomAncestries().map(customAncestryToLoaded);
}
