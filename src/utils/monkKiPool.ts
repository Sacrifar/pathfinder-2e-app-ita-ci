/**
 * Monk Ki Pool System Utility Functions
 * Handles ki mechanics, ki point management, and ki-based abilities
 */

import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { hasFighterStance } from './fighterStanceSystem';
import { activeFusion } from './fuseStance';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// KI POINT CALCULATIONS
// ============================================

/**
 * Get the maximum ki points for a monk
 * Level 1-3: 1 ki point
 * Level 4-7: 2 ki points
 * Level 8-11: 3 ki points
 * Level 12-15: 4 ki points
 * Level 16-19: 5 ki points
 * Level 20: 6 ki points
 */
export function getMaxKiPoints(character: Character): number {
    if (character.level >= 20) return 6;
    if (character.level >= 16) return 5;
    if (character.level >= 12) return 4;
    if (character.level >= 8) return 3;
    if (character.level >= 4) return 2;
    return 1;
}

/**
 * Get current ki points from character
 */
export function getCurrentKiPoints(character: Character): number {
    return character.monkKiPool?.currentPoints || 0;
}

/**
 * Get the Wisdom modifier for ki calculations
 * Many ki abilities scale with Wisdom
 */
export function getKiWisdomModifier(character: Character): number {
    return getAbilityModifier(character.abilityScores.wis);
}

/**
 * Get ki damage bonus
 * Some abilities add ki to damage as Wis modifier
 */
export function getKiDamageBonus(character: Character): number {
    const wisMod = getKiWisdomModifier(character);
    return Math.max(0, wisMod);
}

// ============================================
// KI SPELL COSTS
// ============================================

/**
 * Get the ki cost for a specific ability
 */
export function getKiCost(abilityName: string): number {
    const kiCosts: Record<string, number> = {
        // Flurry of Blows (free, but requires stance)
        'flurry-of-blows': 0,

        // Ki Strike abilities
        'ki-strike': 1,
        'ki-strike-burst': 1,
        'ki-strike-push': 1,
        'ki-strike-stand': 1,

        // Movement abilities
        'wind-jump': 1,
        'wall-run': 1,
        'flying-kick': 1,

        // Defensive abilities
        'diamond-soul': 1,
        'abundant-step': 1,

        // Elemental Fist
        'elemental-fist': 1,

        // Qi Spells
        'basic-qi-spell': 1,
        'advanced-qi-spell': 2,
        'master-qi-spell': 3,
        'grandmaster-qi-spell': 4,

        // Special abilities
        'stunning-blows': 1,
        'ki-cutting-sight': 1,
        'tongue-of-sun-and-moon': 1,
        'lightning-qi': 1,
    };

    return kiCosts[abilityName] || 1;
}

// ============================================
// KI STATE MANAGEMENT
// ============================================

/**
 * Check if character can spend ki points
 */
export function canSpendKi(character: Character, amount: number): boolean {
    const current = getCurrentKiPoints(character);
    return current >= amount;
}

/**
 * Spend ki points - returns updated character
 */
export function spendKi(character: Character, amount: number): Character {
    if (!canSpendKi(character, amount)) {
        return character;
    }

    const current = getCurrentKiPoints(character);
    const newKi = Math.max(0, current - amount);

    return {
        ...character,
        monkKiPool: {
            currentPoints: newKi,
            maxPoints: getMaxKiPoints(character),
            ...(character.monkKiPool || {}),
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Regain ki points (usually from resting)
 */
export function regainKi(character: Character, amount: number): Character {
    const max = getMaxKiPoints(character);
    const current = getCurrentKiPoints(character);
    const newKi = Math.min(max, current + amount);

    return {
        ...character,
        monkKiPool: {
            currentPoints: newKi,
            maxPoints: max,
            ...(character.monkKiPool || {}),
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Refocus ki points ( regain all ki points)
 * During daily preparations, ki points are fully restored
 */
export function refocusKi(character: Character): Character {
    const max = getMaxKiPoints(character);

    return {
        ...character,
        monkKiPool: {
            currentPoints: max,
            maxPoints: max,
            lastRefocus: new Date().toISOString(),
            ...(character.monkKiPool || {}),
        },
        updatedAt: new Date().toISOString(),
    };
}

// ============================================
// KI ABILITY DAMAGE TYPES
// ============================================

export type KiDamageType = 'fire' | 'cold' | 'electricity' | 'acid' | 'poison' | 'force' | 'positive' | 'negative';

/**
 * Get available elemental damage types from ki
 * Based on stance and feats
 */
export function getKiDamageTypes(character: Character): KiDamageType[] {
    const types: KiDamageType[] = ['force']; // Default force damage

    // Add elemental types based on feats
    if (hasElementalFist(character)) {
        types.push('fire', 'cold', 'electricity', 'acid');
    }

    // Add specific elemental types based on stances
    const savedStance = character.activeMonkStance?.stanceId;
    // A saved stance whose feat is not effective now is ignored, never cleared (QA 01-07)
    const fusion = activeFusion(character);
    const stances = fusion?.parts.map(p => p.id) ?? (savedStance && hasFighterStance(character, savedStance) ? [savedStance] : []);
    for (const stance of stances) {
        if (stance.includes('ember') || stance.includes('flame')) {
            types.push('fire');
        }
        if (stance.includes('flood') || stance.includes('water')) {
            types.push('cold');
        }
        if (stance.includes('lightning')) {
            types.push('electricity');
        }
    }

    return fusion ? [...new Set(types)] : types;
}

/**
 * Get the ki damage dice for ki strike
 * Level 1-9: 1d6
 * Level 10-17: 2d6
 * Level 18-20: 3d6
 */
export function getKiStrikeDamage(character: Character): string {
    if (character.level >= 18) return '3d6';
    if (character.level >= 10) return '2d6';
    return '1d6';
}

// ============================================
// KI FEAT DETECTION
// ============================================

/**
 * Check for Elemental Fist feat
 * Can change damage type of ki strike to elemental
 */
export function hasElementalFist(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'elemental-fist' || feat.featId === 'BU4NBIBkVZxdWLLH'
    ) || false;
}

/**
 * Check for Ki Cutting Sight feat
 * Can spend ki to see invisible creatures
 */
export function hasKiCuttingSight(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'ki-cutting-sight' || feat.featId === 'sNth17W3rRvtqjQp'
    ) || false;
}

/**
 * Check for Inner Fire Monk feat
 * Deal fire damage when touched
 */
export function hasInnerFireMonk(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'inner-fire-monk' || feat.featId === 'PdQAAKtCW5dS9IYj'
    ) || false;
}

/**
 * Check for Diamond Soul feat
 * Immune to negative energy and damage from ki
 */
export function hasDiamondSoul(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'diamond-soul' || feat.featId === 'GMrJdGwajADbL1y5'
    ) || false;
}

/**
 * Check for Tongue of Sun and Moon feat
 * Can speak with any creature
 */
export function hasTongueOfSunAndMoon(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'tongue-of-sun-and-moon' || feat.featId === 'ct4dJHBn1Dj4cx4B'
    ) || false;
}

/**
 * Check for Lightning Ki feat
 * Can move through enemies
 */
export function hasLightningKi(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'lightning-qi' || feat.featId === 'ZhiO6FDz68VCWybl'
    ) || false;
}

/**
 * Check for Qi Spells feat
 * Gain focus spells using ki
 */
export function hasQiSpells(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'qi-spells' || feat.featId === 'yA9tsWT9uzL2REnw'
    ) || false;
}

/**
 * Check for Advanced Qi Spells feat
 */
export function hasAdvancedQiSpells(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'advanced-qi-spells' || feat.featId === '10DbphslCihq8mxQ'
    ) || false;
}

/**
 * Check for Master Qi Spells feat
 */
export function hasMasterQiSpells(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'master-qi-spells' || feat.featId === 'DAFF7zJphhDPcAws'
    ) || false;
}

/**
 * Check for Grandmaster Qi Spells feat
 */
export function hasGrandmasterQiSpells(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'grandmaster-qi-spells' || feat.featId === '6GUl9WG7OKvfVQo4'
    ) || false;
}

/**
 * Check for Clinging Shadows Initiate feat
 * Dark stairs ki manipulation
 */
export function hasClingingShadowsInitiate(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'clinging-shadows-initiate' || feat.featId === 'QkKMile0qqmuVY67'
    ) || false;
}

/**
 * Check for Entwined Energy Ki feat
 * Combine ki and spells
 */
export function hasEntwinedEnergyKi(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'entwined-energy-ki' || feat.featId === 'PSqxbLzKKzbMUnU9'
    ) || false;
}

/**
 * Check for Cobra Envenom feat
 * Poison ki strike
 */
export function hasCobraEnvenom(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'cobra-envenom' || feat.featId === 'xQuNswWB3eg1UM28'
    ) || false;
}

/**
 * Check for Disrupt Qi feat
 * Disrupt enemy ki
 */
export function hasDisruptQi(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'disrupt-qi' || feat.featId === 'P13ZhZcR67Ev0vrS'
    ) || false;
}

/**
 * Check for Sense Ki feat (Monk 12): imprecise lifesense 30 ft, added to the senses in recalculateSenses.
 */
export function hasSenseKi(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'sense-ki' || feat.featId === 'bbpFExz1RXCkOhnb'
    ) || false;
}

/**
 * Check for Qi Center feat
 * Ki pool center for allies
 */
export function hasQiCenter(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'qi-center' || feat.featId === 'wIRZDXOacqWfI670'
    ) || false;
}

// ============================================
// KI SPELL INTEGRATION
// ============================================

/**
 * Get available Qi spell slots based on level and feats
 */
export function getQiSpellSlots(character: Character): { level: number; count: number }[] {
    const slots: { level: number; count: number }[] = [];

    // Basic Qi Spells (Level 1+): 1 spell
    if (hasQiSpells(character)) {
        slots.push({ level: 1, count: 1 });
    }

    // Advanced Qi Spells (Level 6+): 2 spells of level 3
    if (hasAdvancedQiSpells(character) && character.level >= 6) {
        slots.push({ level: 3, count: 2 });
    }

    // Master Qi Spells (Level 16+): 2 spells of level 6
    if (hasMasterQiSpells(character) && character.level >= 16) {
        slots.push({ level: 6, count: 2 });
    }

    // Grandmaster Qi Spells (Level 18+): 2 spells of level 8
    if (hasGrandmasterQiSpells(character) && character.level >= 18) {
        slots.push({ level: 8, count: 2 });
    }

    return slots;
}

/**
 * Cast a Qi spell using ki
 */
export function castQiSpell(character: Character, spellLevel: number): Character {
    const cost = getKiCost(spellLevel <= 1 ? 'basic-qi-spell' :
                          spellLevel <= 3 ? 'advanced-qi-spell' :
                          spellLevel <= 6 ? 'master-qi-spell' :
                          'grandmaster-qi-spell');

    return spendKi(character, cost);
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get ki pool information for UI display
 */
export function getKiPoolInfo(character: Character): {
    maxPoints: number;
    currentPoints: number;
    wisModifier: number;
    damageBonus: number;
    kiStrikeDamage: string;
    damageTypes: KiDamageType[];
    hasQiSpells: boolean;
    qiSpellSlots: { level: number; count: number }[];
} {
    return {
        maxPoints: getMaxKiPoints(character),
        currentPoints: getCurrentKiPoints(character),
        wisModifier: getKiWisdomModifier(character),
        damageBonus: getKiDamageBonus(character),
        kiStrikeDamage: getKiStrikeDamage(character),
        damageTypes: getKiDamageTypes(character),
        hasQiSpells: hasQiSpells(character),
        qiSpellSlots: getQiSpellSlots(character),
    };
}

/**
 * Format ki points for display
 */
export function formatKiPoints(character: Character): string {
    const current = getCurrentKiPoints(character);
    const max = getMaxKiPoints(character);
    return `${current} / ${max}`;
}

/**
 * Get ki pool percentage for progress bar
 */
export function getKiPoolPercentage(character: Character): number {
    const current = getCurrentKiPoints(character);
    const max = getMaxKiPoints(character);
    return max > 0 ? (current / max) * 100 : 0;
}
