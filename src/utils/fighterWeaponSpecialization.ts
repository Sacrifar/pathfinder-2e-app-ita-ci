/**
 * Fighter Weapon Specialization System
 *
 * Fighters gain extra damage with weapons they are proficient with due to
 * their extensive training. This progresses through multiple tiers.
 *
 * Progression:
 * - Level 7: Weapon Specialization (+2 expert / +3 master / +4 legendary)
 * - Level 15: Greater Weapon Specialization (+4 / +6 / +8)
 *
 * Note: Advanced Weapon Training (Level 6) grants proficiency with advanced
 * weapons in a chosen group, allowing Weapon Specialization to apply.
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getWeaponSpecializationDamage } from './weaponSpecialization';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';

// ============================================
// WEAPON SPECIALIZATION PROGRESSION
// ============================================

/**
 * Get the Weapon Specialization damage bonus based on character level
 * This applies to all weapons the Fighter is proficient with (simple, martial,
 * and advanced weapons from Advanced Weapon Training)
 */
export function getWeaponSpecializationBonus(character: Character): number {
    // The Fighter's own feature: first class or active Dual Class second class (classFeatureOf.ts)
    if (!hasClassFeatureOf(character, 'Fighter')) {
        return 0;
    }

    // Best weapon rank the character actually has (same source as the Weapons tab); without
    // stored proficiencies fall back to the Fighter schedule (expert L5, master L13).
    const RANK: Record<string, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };
    const ranks = (character.weaponProficiencies || []).map(p => RANK[p.proficiency] ?? 0);
    const rank = ranks.length ? Math.max(...ranks) : (character.level >= 13 ? 6 : 4);
    return getWeaponSpecializationDamage(character, rank);
}

/**
 * Check if character has Weapon Specialization
 */
export function hasWeaponSpecialization(character: Character): boolean {
    return character.level >= 7 && hasClassFeatureOf(character, 'Fighter');
}

/**
 * Check if character has Greater Weapon Specialization (Level 15)
 */
export function hasGreaterWeaponSpecialization(character: Character): boolean {
    return character.level >= 15 && hasClassFeatureOf(character, 'Fighter');
}

/**
 * Get the specialization bonus for a specific weapon
 * Returns 0 if the Fighter is not proficient with the weapon
 */
export function getWeaponSpecializationBonusForWeapon(
    character: Character,
    weaponProficiency: 'simple' | 'martial' | 'advanced'
): number {
    // Check if Fighter is proficient with this weapon type
    const proficiencies = character.weaponProficiencies || [];

    const hasProficiency = proficiencies.some(p => {
        // Match the weapon type by category
        if (weaponProficiency === 'simple') {
            return p.category.includes('simple') || p.category === 'unarmed';
        }
        if (weaponProficiency === 'martial') {
            return p.category.includes('martial');
        }
        if (weaponProficiency === 'advanced') {
            return p.category.includes('advanced');
        }
        return false;
    });

    if (!hasProficiency) return 0;

    // Apply specialization bonus
    return getWeaponSpecializationBonus(character);
}

/**
 * Check if character has Advanced Weapon Training for a specific weapon group
 */
export function hasAdvancedWeaponTraining(character: Character): boolean {
    return characterHasEffectiveFeatId(character, 'advanced-weapon-training', 'advancedWeaponTraining');
}

/**
 * Get the chosen weapon group from Advanced Weapon Training
 */
export function getAdvancedWeaponTrainingGroup(character: Character): string | null {
    // 'advancedWeaponTraining' = old camelCase form some saves still hold (second argument, so the audit scanner sees it)
    const feat = getEffectiveFeats(character).find(f => featIdMatches(f.featId, 'advanced-weapon-training') || featIdMatches(f.featId, 'advancedWeaponTraining'));

    if (!feat || !feat.choices || feat.choices.length === 0) {
        return null;
    }

    return feat.choices[0] || null; // First choice is the weapon group
}

/**
 * Check if character is proficient with advanced weapons from a specific group
 * due to Advanced Weapon Training
 */
export function hasAdvancedWeaponProficiency(
    character: Character,
    weaponGroup: string
): boolean {
    if (!hasAdvancedWeaponTraining(character)) {
        return false;
    }

    const chosenGroup = getAdvancedWeaponTrainingGroup(character);
    return chosenGroup === weaponGroup;
}

/**
 * Get all weapon groups the Fighter has advanced proficiency with
 */
export function getAdvancedWeaponGroups(character: Character): string[] {
    const groups: string[] = [];

    if (hasAdvancedWeaponTraining(character)) {
        const group = getAdvancedWeaponTrainingGroup(character);
        if (group) {
            groups.push(group);
        }
    }

    // Check for multiple Advanced Weapon Training feats
    const awtFeats = getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'advanced-weapon-training') || featIdMatches(f.featId, 'advancedWeaponTraining'));

    awtFeats.forEach(feat => {
        if (feat.choices && feat.choices.length > 0) {
            const group = feat.choices[0];
            if (group && !groups.includes(group)) {
                groups.push(group);
            }
        }
    });

    return groups;
}

/**
 * Get weapon specialization info for UI display
 */
export interface WeaponSpecializationInfo {
    hasSpecialization: boolean;
    hasGreaterSpecialization: boolean;
    bonus: number;
    advancedWeaponGroups: string[];
}

/**
 * Get weapon specialization summary for UI display
 */
export function getWeaponSpecializationInfo(character: Character): WeaponSpecializationInfo {
    return {
        hasSpecialization: hasWeaponSpecialization(character),
        hasGreaterSpecialization: hasGreaterWeaponSpecialization(character),
        bonus: getWeaponSpecializationBonus(character),
        advancedWeaponGroups: getAdvancedWeaponGroups(character),
    };
}

/**
 * Calculate total damage bonus for a Fighter's weapon attack
 * This combines Weapon Specialization bonus with any other relevant bonuses
 */
export function calculateFighterDamageBonus(
    character: Character,
    weaponProficiency: 'simple' | 'martial' | 'advanced'
): number {
    let bonus = 0;

    // Add Weapon Specialization bonus
    bonus += getWeaponSpecializationBonusForWeapon(character, weaponProficiency);

    // Note: Other bonuses (like from Rage, bardic inspiration, etc.)
    // would be added here in the full damage calculation

    return bonus;
}

/**
 * Get the description of Weapon Specialization for UI display
 */
export function getWeaponSpecializationDescription(character: Character): string {
    const bonus = getWeaponSpecializationBonus(character);

    if (bonus === 0) {
        return 'You do not yet have Weapon Specialization.';
    }

    let description = `You deal ${bonus} extra damage with weapons you are proficient with.`;

    if (character.level >= 15) {
        description += ' (Greater Weapon Specialization)';
    }

    return description;
}

/**
 * Get Italian description of Weapon Specialization for UI display
 */
export function getWeaponSpecializationDescriptionIt(character: Character): string {
    const bonus = getWeaponSpecializationBonus(character);

    if (bonus === 0) {
        return 'Non hai ancora la Specializzazione Armi.';
    }

    let description = `Infliggi ${bonus} danni extra con le armi con cui sei competente.`;

    if (character.level >= 15) {
        description += ' (Specializzazione con le Armi Superiore)';
    }

    return description;
}

/**
 * Check if a weapon qualifies for Fighter's Weapon Specialization
 */
export function weaponQualifiesForSpecialization(
    character: Character,
    weaponTraits: string[],
    weaponGroup: string
): boolean {
    // Must have Weapon Specialization (Level 6+)
    if (!hasWeaponSpecialization(character)) {
        return false;
    }

    // Check if weapon is simple or martial (Fighters are proficient with these)
    const isSimpleOrMartial = !weaponTraits.includes('advanced');

    // Check if weapon is advanced and Fighter has Advanced Weapon Training for its group
    const isAdvanced = weaponTraits.includes('advanced');
    const hasAdvancedProficiency = isAdvanced &&
        hasAdvancedWeaponProficiency(character, weaponGroup);

    return isSimpleOrMartial || hasAdvancedProficiency;
}
