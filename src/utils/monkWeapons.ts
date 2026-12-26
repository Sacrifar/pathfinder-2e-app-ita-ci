/**
 * Monk Weapon System Utility Functions
 * Handles monk weapons, weapon progression, and weapon-specific feats
 */

import type { IconName } from '../icons/names';
import { getWeaponSpecializationDamage } from './weaponSpecialization';
import { localizeStanceDamageType } from './monkStances';
import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';

// ============================================
// MONK WEAPON DEFINITIONS
// ============================================

export interface MonkWeapon {
    id: string;
    name: string;
    nameIt: string;
    damage: string;
    damageType: 'bludgeoning' | 'piercing' | 'slashing';
    traits: string[];
    group: string;
    level: number;
    description?: string;
    descriptionIt?: string;
}

/**
 * Get all monk weapons
 */
export function getAllMonkWeapons(): MonkWeapon[] {
    return [
        // Core Monk Weapons (Level 0)
        {
            id: 'fist',
            name: 'Fist',
            nameIt: 'Pugno',
            damage: '1d6',
            damageType: 'bludgeoning',
            traits: ['agile', 'finesse', 'nonlethal', 'unarmed'],
            group: 'Brawling',
            level: 0,
        },
        {
            id: 'kama',
            name: 'Kama',
            nameIt: 'Kama',
            damage: '1d6',
            damageType: 'slashing',
            traits: ['agile', 'finesse', 'monk', 'trip'],
            group: 'Knife',
            level: 0,
        },
        {
            id: 'nunchaku',
            name: 'Nunchaku',
            nameIt: 'Nunchaku',
            damage: '1d6',
            damageType: 'bludgeoning',
            traits: ['agile', 'finesse', 'monk', 'two-hand-d8'],
            group: 'Flail',
            level: 0,
        },
        {
            id: 'quarterstaff',
            name: 'Quarterstaff',
            nameIt: 'Bastone',
            damage: '1d4',
            damageType: 'bludgeoning',
            traits: ['two-hand-d8', 'trip'],
            group: 'Club',
            level: 0,
        },
        {
            id: 'sai',
            name: 'Sai',
            nameIt: 'Sai',
            damage: '1d6',
            damageType: 'piercing',
            traits: ['agile', 'finesse', 'disarm', 'monk', 'thrown-10'],
            group: 'Knife',
            level: 0,
        },
        {
            id: 'shuriken',
            name: 'Shuriken',
            nameIt: 'Shuriken',
            damage: '1d6',
            damageType: 'piercing',
            traits: ['agile', 'finesse', 'monk', 'thrown-10'],
            group: 'Knife',
            level: 0,
        },
        {
            id: 'temple-sword',
            name: 'Temple Sword',
            nameIt: 'Spada del Tempio',
            damage: '1d6',
            damageType: 'slashing',
            traits: ['finesse', 'monk', 'two-hand-d8'],
            group: 'Sword',
            level: 0,
        },

        // Advanced Monk Weapons (Level 1+)
        {
            id: 'bo-staff',
            name: 'Bo Staff',
            nameIt: 'Bastone Bō',
            damage: '1d4',
            damageType: 'bludgeoning',
            traits: ['monk', 'parry', 'reach', 'two-hand-d8', 'trip'],
            group: 'Club',
            level: 1,
            description: 'A long staff used for blocking and striking.',
            descriptionIt: 'Un lungo bastone usato per bloccare e colpire.',
        },
        {
            id: 'dagger',
            name: 'Dagger',
            nameIt: 'Pugnale',
            damage: '1d4',
            damageType: 'piercing',
            traits: ['agile', 'finesse', 'thrown-10'],
            group: 'Knife',
            level: 0,
        },
        {
            id: 'shortspear',
            name: 'Shortspear',
            nameIt: 'Lancia Corta',
            damage: '1d6',
            damageType: 'piercing',
            traits: ['thrown-20'],
            group: 'Spear',
            level: 0,
        },
        {
            id: 'spiked-gauntlet',
            name: 'Spiked Gauntlet',
            nameIt: "Guanto d'Arme Chiodato",
            damage: '1d4',
            damageType: 'piercing',
            traits: ['agile', 'finesse', 'unarmed'],
            group: 'Brawling',
            level: 0,
        },
        {
            id: 'dan-bong',
            name: 'Dan Bong',
            nameIt: 'Dan Bong',
            damage: '1d4',
            damageType: 'bludgeoning',
            traits: ['agile', 'finesse', 'monk', 'nonlethal', 'parry', 'two-hand-d6'],
            group: 'Club',
            level: 2,
            description: 'A short club used for blocking and striking.',
            descriptionIt: 'Un corto randello usato per bloccare e colpire.',
        },
        {
            id: 'hooked-sword',
            name: 'Hooked Sword',
            nameIt: 'Spada Uncinata',
            damage: '1d6',
            damageType: 'slashing',
            traits: ['agile', 'finesse', 'monk', 'trip', 'two-hand-d8'],
            group: 'Sword',
            level: 3,
            description: 'A curved sword with a hook for tripping.',
            descriptionIt: 'Una spada curva con un uncino perizzare.',
        },
        {
            id: 'kusarigama',
            name: 'Kusarigama',
            nameIt: 'Kusarigama',
            damage: '1d6',
            damageType: 'slashing',
            traits: ['agile', 'finesse', 'monk', 'reach', 'trip', 'two-hand-d8'],
            group: 'Flail',
            level: 3,
            description: 'A kama on a chain for reach attacks.',
            descriptionIt: 'Un kama su una catena per attacchi a gittata.',
        },
        {
            id: 'lajatang',
            name: 'Lajatang',
            nameIt: 'Lajatang',
            damage: '1d8',
            damageType: 'slashing',
            traits: ['finesse', 'monk', 'reach', 'trip', 'two-hand-d10'],
            group: 'Sword',
            level: 4,
            description: 'A double-ended sword with long blades.',
            descriptionIt: 'Una spada a doppia lama con lame lunghe.',
        },
        {
            id: 'monk-gauntlet',
            name: 'Monk Gauntlet',
            nameIt: 'Guantale da Monaco',
            damage: '1d4',
            damageType: 'bludgeoning',
            traits: ['agile', 'finesse', 'monk', 'nonlethal', 'unarmed'],
            group: 'Brawling',
            level: 4,
            description: 'A reinforced gauntlet for unarmed strikes.',
            descriptionIt: 'Un guantale rinforzato per colpi disarmati.',
        },
        {
            id: 'seven-branched-sword',
            name: 'Seven-Branched Sword',
            nameIt: 'Spada a Sette Branche',
            damage: '1d6',
            damageType: 'slashing',
            traits: ['finesse', 'monk', 'parry', 'trip', 'two-hand-d8'],
            group: 'Sword',
            level: 5,
            description: 'A ceremonial sword with seven branches.',
            descriptionIt: 'Una spada cerimoniale con sette rami.',
        },
        {
            id: 'tiger-fork',
            name: 'Tiger Fork',
            nameIt: 'Forchetta della Tigre',
            damage: '1d6',
            damageType: 'piercing',
            traits: ['finesse', 'monk', 'reach', 'trip'],
            group: 'Polearm',
            level: 5,
            description: 'A trident-like weapon for disarming.',
            descriptionIt: 'Un\'arma simile a un tridente per disarmare.',
        },
        {
            id: 'arrow-shooting-bow',
            name: 'Arrow-Shooting Bow',
            nameIt: 'Arco Sparafreccia',
            damage: '1d6',
            damageType: 'piercing',
            traits: ['monk', 'propulsive', 'range-100-300', 'volley'],
            group: 'Bow',
            level: 6,
            description: 'A specialized bow for archer monks.',
            descriptionIt: 'Un arco specializzato per monaci arcieri.',
        },
    ];
}

/**
 * Get monk weapons by level
 */
export function getMonkWeaponsByLevel(level: number): MonkWeapon[] {
    const allWeapons = getAllMonkWeapons();
    return allWeapons.filter(w => w.level <= level);
}

/**
 * Get monk weapon by ID
 */
export function getMonkWeaponById(weaponId: string): MonkWeapon | null {
    const allWeapons = getAllMonkWeapons();
    return allWeapons.find(w => w.id === weaponId) || null;
}

/**
 * Check if weapon is a monk weapon
 */
export function isMonkWeapon(weaponId: string): boolean {
    const allWeapons = getAllMonkWeapons();
    return allWeapons.some(w => w.id === weaponId);
}

// ============================================
// MONK WEAPON PROFICIENCY
// ============================================

/**
 * Check if character has Monastic Weaponry feat
 * Grants proficiency with monk weapons
 */
export function hasMonasticWeaponry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'monastic-weaponry' || feat.featId === 'YW4FdWgzTwRFneFF'
    ) || false;
}

/**
 * Check for Advanced Monastic Weaponry feat (Level 6)
 * Grants proficiency with advanced monk weapons
 */
export function hasAdvancedMonasticWeaponry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'advanced-monastic-weaponry' || feat.featId === 'Sebm8u9jyKPRguNf'
    ) || false;
}

/**
 * Get monk weapon proficiency level
 */
export function getMonkWeaponProficiency(character: Character): 'trained' | 'expert' | 'master' | 'legendary' {
    // Monk: Expert Strikes (level 5), Master Strikes (level 13); no legendary Strikes
    if (character.level >= 13) return 'master';
    if (character.level >= 5) return 'expert';
    return 'trained';
}

/**
 * Get available monk weapons based on feats
 */
export function getAvailableMonkWeapons(character: Character): MonkWeapon[] {
    const basicWeapons = getMonkWeaponsByLevel(character.level);
    const hasAdvanced = hasAdvancedMonasticWeaponry(character);

    if (hasAdvanced) {
        // Include all advanced weapons
        return basicWeapons;
    }

    // Only include basic monk weapons (level 0-4)
    return basicWeapons.filter(w => w.level <= 4);
}

// ============================================
// WEAPON SPECIALIZATION DAMAGE
// ============================================

/**
 * Weapon specialization damage for monk weapons: from the shared rules (expert +2, master +3, legendary +4 from the
 * class level, doubled by Greater Weapon Specialization), see weaponSpecialization.ts.
 */
export function getMonkWeaponSpecialization(character: Character): number {
    if (!hasMonasticWeaponry(character)) return 0;
    const rank = getMonkWeaponProficiency(character);
    return getWeaponSpecializationDamage(character, rank === 'master' ? 6 : rank === 'expert' ? 4 : 2);
}

/**
 * Get weapon damage for monk
 * Includes specialization bonus
 */
export function getMonkWeaponDamage(character: Character, weaponId: string): {
    baseDamage: string;
    specializationBonus: number;
    totalDamage: string;
} {
    const weapon = getMonkWeaponById(weaponId);
    if (!weapon) {
        return {
            baseDamage: '1d6',
            specializationBonus: 0,
            totalDamage: '1d6',
        };
    }

    const specBonus = getMonkWeaponSpecialization(character);
    const sign = specBonus >= 0 ? '+' : '';

    return {
        baseDamage: weapon.damage,
        specializationBonus: specBonus,
        totalDamage: specBonus > 0 ? `${weapon.damage}${sign}${specBonus}` : weapon.damage,
    };
}

// ============================================
// CRITICAL SPECIALIZATION
// ============================================

/**
 * Check if character has critical specialization with monk weapons
 */
export function hasMonkCriticalSpecialization(character: Character): boolean {
    // Requires weapon proficiency of expert or higher
    const prof = getMonkWeaponProficiency(character);
    return prof === 'expert' || prof === 'master' || prof === 'legendary';
}

/**
 * Get critical specialization effect for monk weapon
 */
export function getMonkCriticalSpecialization(weaponId: string): string {
    const weapon = getMonkWeaponById(weaponId);
    if (!weapon) return '';

    // Brawling weapons: Target is flat-footed until the start of your next turn
    if (weapon.group === 'Brawling') {
        return 'Target is flat-footed until the start of your next turn.';
    }

    // Knife weapons: You deal extra precision damage equal to your weapon\'s damage dice
    if (weapon.group === 'Knife') {
        return 'Deal extra precision damage equal to your weapon\'s damage dice.';
    }

    // Club weapons: Critical success with a bull rush or trip allows you to avoid triggering reactions
    if (weapon.group === 'Club') {
        return 'Critical success with a bull rush or trip allows you to avoid triggering reactions.';
    }

    // Flail weapons: Target takes a -2 circumstance penalty to attack rolls until the start of your next turn
    if (weapon.group === 'Flail') {
        return 'Target takes a -2 circumstance penalty to attack rolls until the start of your next turn.';
    }

    // Polearm weapons: Gain a +2 circumstance bonus to the trigger attack roll
    if (weapon.group === 'Polearm') {
        return 'Gain a +2 circumstance bonus to the trigger attack roll.';
    }

    // Sword weapons: Inflict lingering wounds
    if (weapon.group === 'Sword') {
        return 'Inflict persistent bleed damage equal to your Strength modifier.';
    }

    // Spear weapons: Gain a +2 circumstance bonus to the trigger attack roll
    if (weapon.group === 'Spear') {
        return 'Gain a +2 circumstance bonus to the trigger attack roll.';
    }

    // Bow weapons: Target is flat-footed until the start of your next turn
    if (weapon.group === 'Bow') {
        return 'Target is flat-footed until the start of your next turn.';
    }

    return '';
}

// ============================================
// WEAPON FEAT DETECTION
// ============================================

/**
 * Check for Ancestral Weaponry feat
 */
export function hasAncestralWeaponry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'ancestral-weaponry' || feat.featId === 'VQz5VypVRLCloapa'
    ) || false;
}

/**
 * Check for Shattering Strike Monk feat (Level 16)
 * Ignore hardness of objects
 */
export function hasShatteringStrikeMonk(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'shattering-strike-monk' || feat.featId === 'E4xubBMtj81kX5Bk'
    ) || false;
}

/**
 * Check for Flinging Blow feat (Level 16)
 * Ranged flurry with monk weapons
 */
export function hasFlingingBlow(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'flinging-blow' || feat.featId === 'uL6q4wtwvuP8I4po'
    ) || false;
}

/**
 * Check for Improved Knockback feat (Level 12)
 * Push targets further with monk weapons
 */
export function hasImprovedKnockback(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'improved-knockback' || feat.featId === 'HPETR6zq8L6YJyi1'
    ) || false;
}

/**
 * Check for Projectile Snatching feat (Level 8)
 * Catch projectiles with monk weapons
 */
export function hasProjectileSnatching(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'projectile-snatching' || feat.featId === 'dTPVRVzfVBlBUV2l'
    ) || false;
}

/**
 * Check for Pinning Fire feat (Level 8)
 * Pin enemies with ranged monk weapons
 */
export function hasPinningFire(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'pinning-fire' || feat.featId === 'AiV2xFhYB90KHt2x'
    ) || false;
}

/**
 * Check for Focused Shot feat (Level 10)
 */
export function hasFocusedShot(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'focused-shot' || feat.featId === 'd7DQhCJKYcLxpHen'
    ) || false;
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get monk weapon information for UI display
 */
export function getMonkWeaponInfo(character: Character): {
    hasMonasticWeaponry: boolean;
    hasAdvancedMonasticWeaponry: boolean;
    proficiency: 'trained' | 'expert' | 'master' | 'legendary';
    specializationBonus: number;
    availableWeapons: MonkWeapon[];
    allWeapons: MonkWeapon[];
    hasCriticalSpecialization: boolean;
} {
    return {
        hasMonasticWeaponry: hasMonasticWeaponry(character),
        hasAdvancedMonasticWeaponry: hasAdvancedMonasticWeaponry(character),
        proficiency: getMonkWeaponProficiency(character),
        specializationBonus: getMonkWeaponSpecialization(character),
        availableWeapons: getAvailableMonkWeapons(character),
        allWeapons: getAllMonkWeapons(),
        hasCriticalSpecialization: hasMonkCriticalSpecialization(character),
    };
}

/**
 * Format weapon damage for display
 */
export function formatWeaponDamage(weapon: MonkWeapon, specBonus: number, language: 'en' | 'it'): string {
    let damage = weapon.damage;
    if (specBonus > 0) {
        const sign = specBonus >= 0 ? '+' : '';
        damage = `${damage}${sign}${specBonus}`;
    }
    return `${damage} ${localizeStanceDamageType(weapon.damageType, language)}`;
}

/**
 * Get weapon icon for UI
 */
export function getWeaponIcon(weaponId: string): IconName {
    const icons: Record<string, IconName> = {
        'fist': 'fist',
        'kama': 'kama',
        'nunchaku': 'nunchaku',
        'quarterstaff': 'quarterstaff',
        'sai': 'sai',
        'shuriken': 'shuriken',
        'temple-sword': 'temple-sword',
        'bo-staff': 'bo-staff',
        'dagger': 'dagger',
        'shortspear': 'shortspear',
        'spiked-gauntlet': 'spiked-gauntlet',
        'dan-bong': 'dan-bong',
        'hooked-sword': 'hooked-sword',
        'kusarigama': 'kusarigama',
        'lajatang': 'lajatang',
        'monk-gauntlet': 'monk-gauntlet',
        'seven-branched-sword': 'seven-branched-sword',
        'tiger-fork': 'tiger-fork',
        'arrow-shooting-bow': 'arrow-shooting-bow',
    };

    return icons[weaponId] || 'martial-arts';
}

/**
 * Get weapon group icon
 */
export function getWeaponGroupIcon(group: string): IconName {
    const icons: Record<string, IconName> = {
        'Brawling': 'fist',
        'Knife': 'dagger',
        'Flail': 'flail',
        'Club': 'club',
        'Sword': 'sword',
        'Spear': 'spear',
        'Bow': 'bow',
        'Polearm': 'polearm',
    };

    return icons[group] || 'sword';
}
