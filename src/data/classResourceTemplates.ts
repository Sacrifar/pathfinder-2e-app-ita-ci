/**
 * Class Resource Templates
 * Definisce le risorse automatiche per ogni classe in base al livello
 */

import type { Character } from '@/types/character';
import { getAbilityModifier } from '../utils/abilityModifier';

export interface ClassResourceTemplate {
    name: string;
    nameIt?: string;
    maxUses: number | ((level: number, character?: Character) => number);
    frequency: 'daily' | 'per-encounter';
    minLevel: number;
    // IDs delle classi (dal database delle classi)
    classIds: string[];
    description?: string;
    descriptionIt?: string;
}

export const classResourceTemplates: ClassResourceTemplate[] = [
    // ===== CLERIC =====
    // No resource of its own: in the Remaster there is no Channel Energy, the Divine Font gives extra spell slots (see ClericModal).
    // Sheets that loaded a retired resource (Cleric, Monk, Champion, Sorcerer) keep it as a plain custom resource.
    // ===== BARBARIAN =====
    // Rage is intentionally NOT a daily-limited resource: in PF2e it has no daily limit
    // (it is toggled from the Barbarian modal / Actions tab, see activeRage).
    // ===== MONK =====
    // No resource of its own: in the Remaster there is no ki pool, qi spells spend Focus Points (see MonkModal).
    // ===== ALCHEMIST =====
    {
        name: 'Versatile Vials',
        nameIt: 'Fiale Versatili',
        maxUses: (_level: number, character?: Character) => {
            // Player Core: 2 + Int modifier (also the maximum number of vials)
            const intMod = character ? getAbilityModifier(character.abilityScores.int) : 0;
            return Math.max(1, 2 + intMod);
        },
        frequency: 'daily',
        minLevel: 1,
        classIds: ['XwfcJuskrhI9GIjX'],
        description: 'Fast-acting chemicals prepared during daily preparations (2 + Int modifier). Regain 2 per 10 minutes of exploration gathering reagents.',
        descriptionIt: 'Sostanze a rapida azione preparate durante i preparativi giornalieri (2 + modificatore di Int). Se ne recuperano 2 ogni 10 minuti di esplorazione raccogliendo reagenti.',
    },
    // ===== CHAMPION =====
    // No resource: the champion's reaction is not limited per encounter, it comes back every turn like any reaction.
    // ===== SORCERER =====
    // No resource: Focus Points are the shared Focus Pool of the sheet (spellcasting.focusPool).
];

/**
 * Get available resource templates for a specific class
 */
export function getResourceTemplatesForClass(classId: string): ClassResourceTemplate[] {
    return classResourceTemplates.filter(template =>
        template.classIds.includes(classId)
    );
}

/**
 * Get all available resource templates for a character's level
 */
export function getAvailableResources(
    classId: string,
    level: number
): ClassResourceTemplate[] {
    return getResourceTemplatesForClass(classId).filter(
        template => template.minLevel <= level
    );
}
