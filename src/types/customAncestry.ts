/**
 * Custom Pack: homebrew ancestry (Pathbuilder "Custom Pack > Ancestries").
 * Stored in the same library as the other custom definitions (`pf2e-custom-pack`), id `custom:<slug>`.
 * Converted to the loader's `LoadedAncestry` by data/customAncestryLoaded.ts so every picker / recalculation step sees it.
 */

import type { AbilityName } from './character';
import type { CustomEffect } from './customPack';

export type CustomAncestrySize = 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';

export interface CustomAncestry {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    /** Hit points granted once by the ancestry */
    hp: number;
    /** Land Speed in feet */
    speed: number;
    size: CustomAncestrySize;
    /** Fixed ability boosts (0-2) */
    boosts: AbilityName[];
    /** Fixed ability flaws (0-1) */
    flaws: AbilityName[];
    /** Extra free ability boosts the player assigns (0-2) */
    freeBoosts: number;
    /** Languages known at 1st level (names) */
    languages: string[];
    /** Specials (CustomSpecial ids) granted by the ancestry: separate entries in the build panel, their effects always apply */
    specialIds: string[];
    /** Source / book label shown in the picker */
    source?: string;
    effects: CustomEffect[];
}
