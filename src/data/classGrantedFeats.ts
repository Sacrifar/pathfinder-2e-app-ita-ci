/**
 * Class-Granted Feats Database
 *
 * This file defines feats that are automatically granted to characters
 * based on their class specializations. These include:
 * - Bard Muse feats (granted at level 1 based on chosen muse)
 * - Other class specialization feats that are granted automatically
 *
 * Each entry defines:
 * - The class name (e.g., 'Bard') - automatically converted to Foundry ID
 * - The specialization ID (e.g., muse_enigma)
 * - The feat ID that is granted
 * - The level at which it's granted (usually 1)
 *
 * NOTE: This file now uses class names instead of hardcoded Foundry IDs
 * for better maintainability. The classMetadata system handles ID conversion.
 */

import type { CharacterFeat } from '../types';
import { getClassIdByName } from './classMetadata';
import { getClassFeatureByName } from './classFeatures';
import { whenGameDataReady } from './gameDataStore';

export interface ClassGrantedFeat {
    featId: string;        // The feat ID (generated from feat name in lowercase with hyphens)
    grantedAtLevel: number; // Level when this feat is granted
    source: CharacterFeat['source']; // Usually 'class'
    slotType: CharacterFeat['slotType']; // Usually 'class'
    lock?: boolean; // If true, this feat cannot be manually changed by the user
}

export interface ClassSpecializationGrantedFeats {
    classId: string;        // Foundry class ID (for backward compatibility)
    className?: string;     // Class name (preferred, auto-converted to ID)
    grantedFeats: Record<string, ClassGrantedFeat[]>; // Map of specialization ID to granted feats
}

/**
 * Database of class specialization granted feats (using class names)
 *
 * Maps class names and specialization IDs to their automatically granted feats.
 * Class names are automatically converted to Foundry IDs at runtime.
 */
export const CLASS_GRANTED_FEATS_BY_NAME: ClassSpecializationGrantedFeats[] = [
    // BARD
    // Muse feats are granted at level 1 based on the chosen muse
    {
        classId: '', // Will be auto-filled
        className: 'Bard',
        grantedFeats: {
            // Enigma Muse → Bardic Lore feat
            'muse_enigma': [
                {
                    featId: 'bardic-lore',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
            // Maestro Muse → Lingering Composition feat
            'muse_maestro': [
                {
                    featId: 'lingering-composition',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
            // Polymath Muse → Versatile Performance feat
            'muse_polymath': [
                {
                    featId: 'versatile-performance',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
            // Warrior Muse → Martial Performance feat
            'muse_warrior': [
                {
                    featId: 'martial-performance',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
            // Trickster Muse (Feybound) → Bamboozling Performance feat
            'muse_trickster': [
                {
                    featId: 'bamboozling-performance',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
            // Zoophonia Muse → Zoophonic Communication feat
            'muse_zoophonia': [
                {
                    featId: 'zoophonic-communication',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'class',
                    lock: true, // This feat cannot be manually changed
                },
            ],
        },
    },

    // INVESTIGATOR
    // Palatine Detective: the Esoterica methodology grants the Quick Identification skill feat and the other methodologies grant their own feats
    {
        classId: '', // Will be auto-filled
        className: 'Investigator',
        grantedFeats: {
            'method_esoterica': [
                {
                    featId: 'quick-identification',
                    grantedAtLevel: 1,
                    source: 'class',
                    slotType: 'skill',
                    lock: true,
                },
            ],
            // Methodologies (Player Core 2): the skill feats / investigator feat each one grants (Quick Tincture,
            // Expeditious Inspection and Pointed Question are actions, not feats)
            'method_alchemy': [
                { featId: 'alchemical-crafting', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
            ],
            'method_empiricism': [
                { featId: "that's-odd", grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true },
            ],
            'method_forensic': [
                { featId: 'forensic-acumen', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
                { featId: 'battle-medicine', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
            ],
            'method_interrogation': [
                { featId: 'no-cause-for-alarm', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
            ],
        },
    },

    // SWASHBUCKLER
    // Styles grant a feat (Foundry GrantItem of the style class feature). Keys are the style class feature _id.
    {
        classId: '', // Will be auto-filled
        className: 'Swashbuckler',
        grantedFeats: {
            // Battledancer → Fascinating Performance (skill feat)
            '5HoEwzLDJGTCZtFa': [
                { featId: 'fascinating-performance', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
            ],
            // Rascal → Dirty Trick (general feat)
            'XKhg55V7WmpLrvqL': [
                { featId: 'dirty-trick', grantedAtLevel: 1, source: 'class', slotType: 'general', lock: true },
            ],
            // Wit → Bon Mot (skill feat)
            '4lGhbEjlEoGP4scl': [
                { featId: 'bon-mot', grantedAtLevel: 1, source: 'class', slotType: 'skill', lock: true },
            ],
        },
    },

    // INVENTOR
    // Shield Block (level 1) and Peerless Inventor (level 20: the Inventor skill feat) come with every innovation.
    // The Munitions Master Dedication of the Light Mortar Innovation comes from the generic class archetype step (classArchetypeDedication.ts)
    {
        classId: '', // Will be auto-filled
        className: 'Inventor',
        // A getter: the class-feature ids come from the game-data blob (classFeatureFiles.ts), which is not there when this module is evaluated.
        // convertGrantedFeatsToIds reads it (spreads the entry) once the data are set
        get grantedFeats() {
            return Object.fromEntries(['Weapon Innovation', 'Armor Innovation', 'Construct Innovation', 'Light Mortar Innovation']
                .map(name => [name, getClassFeatureByName(name)?.id] as const)
                .filter((e): e is readonly [string, string] => !!e[1])
                .map(([, id]) => [id, [
                    { featId: 'shield-block', grantedAtLevel: 1, source: 'class' as const, slotType: 'general' as const, lock: true },
                    { featId: 'inventor', grantedAtLevel: 20, source: 'class' as const, slotType: 'skill' as const, lock: true },
                ]]));
        },
    },

    // DRUID
    // Druidic Order grants its druid feat at level 1 (Foundry class features animal-order ... wave-order)
    {
        classId: '',
        className: 'Druid',
        grantedFeats: {
            'order_animal': [{ featId: 'animal-companion', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_leaf': [{ featId: 'leshy-familiar', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_cultivation': [{ featId: 'leshy-familiar', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_spore': [{ featId: 'leshy-familiar', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_storm': [{ featId: 'storm-born', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_wild': [{ featId: 'untamed-form', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_flame': [{ featId: 'fire-lung', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_stone': [{ featId: 'steadying-stone', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
            'order_wave': [{ featId: 'shore-step', grantedAtLevel: 1, source: 'class', slotType: 'class', lock: true }],
        },
    },

    // TODO: Add other classes with specialization-granted feats
    // For example:
    // - Sorcerer bloodline feats
    // - Barbarian instinct feats
    // - Ranger hunter's edge feats
    // - Rogue racket feats
    // etc.
];

/**
 * Convert class-granted feats from names to IDs
 * @internal
 */
function convertGrantedFeatsToIds(): ClassSpecializationGrantedFeats[] {
    return CLASS_GRANTED_FEATS_BY_NAME.map(entry => {
        if (entry.className) {
            const classId = getClassIdByName(entry.className);
            if (!classId) {
                console.warn(
                    `[ClassGrantedFeats] Class "${entry.className}" not found. Granted feats will not work for this class.`
                );
                return entry;
            }
            return { ...entry, classId };
        }
        return entry;
    });
}

/**
 * Exported class granted feats with IDs (for backward compatibility).
 * Live array, empty until the game data are loaded (phase 8: the class ids come from them): filled in place by whenGameDataReady.
 */
export const CLASS_GRANTED_FEATS: ClassSpecializationGrantedFeats[] = [];
whenGameDataReady(() => {
    CLASS_GRANTED_FEATS.splice(0, CLASS_GRANTED_FEATS.length, ...convertGrantedFeatsToIds());
});

/**
 * Get granted feats configuration by class ID and specialization ID
 */
export function getGrantedFeatsForSpecialization(
    classId: string,
    specializationId: string
): ClassGrantedFeat[] {
    const classData = CLASS_GRANTED_FEATS.find(c => c.classId === classId);
    if (!classData) return [];

    return classData.grantedFeats[specializationId] || [];
}

/**
 * Check if a class has any granted feats configured
 */
export function classHasGrantedFeats(classId: string): boolean {
    return CLASS_GRANTED_FEATS.some(c => c.classId === classId);
}

/**
 * Get all granted feat IDs for a class and specialization at a specific level
 * Returns feat IDs that should be granted at or below the given level
 */
export function getGrantedFeatIdsForLevel(
    classId: string,
    specializationId: string,
    level: number
): string[] {
    const allGrantedFeats = getGrantedFeatsForSpecialization(classId, specializationId);
    return allGrantedFeats
        .filter(feat => feat.grantedAtLevel <= level)
        .map(feat => feat.featId);
}

/**
 * Check if a specific feat is granted by a class specialization
 */
export function isFeatGrantedBySpecialization(
    classId: string,
    specializationId: string,
    featId: string
): boolean {
    const grantedFeatIds = getGrantedFeatIdsForLevel(classId, specializationId, 20);
    return grantedFeatIds.includes(featId);
}
