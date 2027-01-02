/**
 * Homebrew weapons / armor / shields created from scratch (Pathbuilder "Custom Items").
 * Definitions live in the Custom Pack library (utils/customGear.ts, `weapons` / `armors` / `shields`);
 * the data loader merges them into getWeapons()/getArmor()/getShields(), so the whole sheet treats them like
 * game items (id `custom:<slug>`). `effects` are applied while the item is equipped (utils/customEffects.ts).
 */

import type { CustomEffect } from './customPack';

export const CUSTOM_WEAPON_CATEGORIES = ['simple', 'martial', 'advanced', 'unarmed'] as const;
export const CUSTOM_ARMOR_CATEGORIES = ['unarmored', 'light', 'medium', 'heavy'] as const;
export const CUSTOM_WEAPON_DICE = [4, 6, 8, 10, 12] as const;

interface CustomGearBase {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    effects: CustomEffect[];
    level: number;
    priceGp: number;
    /** 0 = negligible, 0.1 = light */
    bulk: number;
    rarity?: string;
    /** Free-text activation (action + effect) appended to the description */
    activation?: string;
}

export interface CustomWeapon extends CustomGearBase {
    category: (typeof CUSTOM_WEAPON_CATEGORIES)[number];
    group: string;
    diceNumber: number;
    die: (typeof CUSTOM_WEAPON_DICE)[number];
    damageType: string;
    hands: 0 | 1 | 2;
    /** Range increment (ft) of a ranged weapon; null = melee */
    range: number | null;
    /** Reload actions as text ("0", "1", "2"); '' = none */
    reload: string;
}

export interface CustomArmor extends CustomGearBase {
    category: (typeof CUSTOM_ARMOR_CATEGORIES)[number];
    acBonus: number;
    /** 99 = no cap */
    dexCap: number;
    /** <= 0 */
    checkPenalty: number;
    /** <= 0 (feet) */
    speedPenalty: number;
    strength: number | null;
}

export interface CustomShield extends CustomGearBase {
    acBonus: number;
    hardness: number;
    hp: number;
    /** <= 0 (feet) */
    speedPenalty: number;
}

export type CustomGearKind = 'weapons' | 'armors' | 'shields';
export type CustomGearDef = CustomWeapon | CustomArmor | CustomShield;

export interface CustomGearLibrary {
    weapons: CustomWeapon[];
    armors: CustomArmor[];
    shields: CustomShield[];
}
