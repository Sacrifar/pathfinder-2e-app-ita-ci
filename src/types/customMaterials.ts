/**
 * Custom materials (Custom Pack): homebrew precious / special materials usable on weapons, armor and shields,
 * next to the official ones. A character stores `customization.material = 'custom:<slug>'` + `materialGrade`.
 */

import type { CustomEffect } from './customPack';
import type { CustomItemActivation, MaterialGrade } from './character';

export const CUSTOM_MATERIAL_GRADES: MaterialGrade[] = ['low', 'standard', 'high'];

/** Part of a grade that applies to one kind of item (weapon / armor / shield) made of the material at that grade */
export interface CustomMaterialKindBlock {
    /** Descriptive text (EN / IT): everything tied to a target or context (crit effects, damage only vs some creatures, triggers) goes here */
    text?: string;
    textIt?: string;
    /** Only always-true values (resistances, fixed bonuses, light, immunities); conditional ones need `condition` (optional toggle, never automatic) */
    effects: CustomEffect[];
    /** Activated abilities (action, frequency, text) */
    activations: CustomItemActivation[];
}

export type CustomMaterialKind = 'weapon' | 'armor' | 'shield';
export const CUSTOM_MATERIAL_KINDS: CustomMaterialKind[] = ['weapon', 'armor', 'shield'];

export interface CustomMaterialGrade {
    /** Minimum item level to use this grade */
    minLevel: number;
    /** Price in gp: flat for light-Bulk items (Price per item), see `pricePerBulkGp` */
    priceGp: number;
    /** Extra gp per Bulk (PF2e: items pay 'Price + per Bulk'); the Bulk of the item multiplies it (light = 1/10) */
    pricePerBulkGp?: number;
    /** Common stats (armor and shields; shown on the card) */
    hardness?: number;
    hp?: number;
    /** Omitted = half of HP */
    bt?: number;
    craftingRequirement?: string;
    craftingRequirementIt?: string;
    weapon?: CustomMaterialKindBlock;
    armor?: CustomMaterialKindBlock;
    shield?: CustomMaterialKindBlock;
}

export interface CustomMaterial {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    /** Material level (informational, like the books) */
    level: number;
    rarity: 'common' | 'uncommon' | 'rare' | 'unique';
    /** At least one grade; others are absent when the material does not come in that grade */
    grades: Partial<Record<MaterialGrade, CustomMaterialGrade>>;
    /** Weapons only: counts as these materials against weaknesses/resistances (e.g. 'silver', 'cold-iron'); text for the player */
    bypasses?: string[];
    /** Bulk removed from the item (before size adjustment), e.g. 1 like mithral/dawnsilver; never below light */
    bulkReduction?: number;
}
