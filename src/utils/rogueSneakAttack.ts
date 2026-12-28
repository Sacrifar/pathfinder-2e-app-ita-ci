/**
 * Rogue Sneak Attack System
 *
 * This module handles the Sneak Attack mechanics for Rogues, including:
 * - Sneak attack damage calculation
 * - Off-guard condition checking
 * - Weapon compatibility checking
 * - Racket-specific sneak attack rules
 */

import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getCharacterRacket, isRogue, getSneakAttackDice, canSneakAttackWithWeapon, hasSneakAttack, getSneakAttackFaces, getSneakAttackDamageString } from './rogueRacket';
import { getAbilityProgression } from '../data/classAbilityProgressions';
import { isRangedWeapon } from './pf2e-math';
import type { OptionalRollModifier } from './situationalEffects';
import { isAvengerFavoredWeapon } from './rogueAvenger';

// Re-export for convenience
export { getSneakAttackDice, getSneakAttackDamageString };

/**
 * Sneak Attack damage result
 */
export interface SneakAttackDamage {
    enabled: boolean;
    diceCount: number;
    damageString: string;
    damageType: 'precision';
    reason?: string;
}

/**
 * Calculate sneak attack damage for a character
 *
 * @param character - The character to calculate sneak attack for
 * @param targetIsOffGuard - Whether the target has the Off-Guard condition
 * @param weaponTraits - Array of weapon traits (agile, finesse, etc.)
 * @param weaponDamageDie - Weapon damage die (e.g., "1d6", "2d4")
 * @param isMelee - Whether the attack is melee
 * @param isRanged - Whether the attack is ranged
 * @param isUnarmedAttack - Whether the attack is unarmed
 * @returns SneakAttackDamage result with damage details
 */
export function calculateSneakAttack(
    character: Character,
    targetIsOffGuard: boolean,
    weaponTraits: string[],
    weaponDamageDie: string,
    isMelee: boolean,
    isRanged: boolean,
    _isUnarmedAttack: boolean = false
): SneakAttackDamage {
    // Check if character has sneak attack (Rogue or archetype Sneak Attacker)
    if (!hasSneakAttack(character)) {
        return {
            enabled: false,
            diceCount: 0,
            damageString: '0',
            damageType: 'precision',
            reason: 'Not a Rogue',
        };
    }

    // Off-Guard condition is required
    if (!targetIsOffGuard) {
        return {
            enabled: false,
            diceCount: 0,
            damageString: '0',
            damageType: 'precision',
            reason: 'Target is not Off-Guard',
        };
    }

    // Check if weapon can sneak attack
    const canSneakAttack = canSneakAttackWithWeapon(
        character,
        weaponTraits,
        weaponDamageDie,
        isMelee,
        isRanged
    );

    if (!canSneakAttack) {
        return {
            enabled: false,
            diceCount: 0,
            damageString: '0',
            damageType: 'precision',
            reason: 'Weapon cannot sneak attack',
        };
    }

    // Calculate sneak attack damage
    const diceCount = getSneakAttackDice(character);
    const damageString = `${diceCount}d${getSneakAttackFaces(character)}`;

    return {
        enabled: true,
        diceCount,
        damageString,
        damageType: 'precision',
        reason: 'Sneak Attack',
    };
}

/**
 * Get sneak attack bonus damage (for display in UI)
 * Returns the damage string and whether it's currently applicable
 */
export function getSneakAttackBonus(
    character: Character,
    targetIsOffGuard: boolean
): { damage: string; enabled: boolean; dice: number } {
    const dice = getSneakAttackDice(character);

    return {
        damage: `${dice}d${getSneakAttackFaces(character)}`,
        enabled: hasSneakAttack(character) && targetIsOffGuard,
        dice,
    };
}

/**
 * Check if a weapon is compatible with sneak attack
 */
export function isWeaponCompatibleWithSneakAttack(
    character: Character,
    weaponTraits: string[],
    weaponDamageDie: string,
    isMelee: boolean,
    isRanged: boolean
): boolean {
    return canSneakAttackWithWeapon(character, weaponTraits, weaponDamageDie, isMelee, isRanged);
}

/**
 * Get sneak attack progression by level
 * Returns a list of levels where sneak attack damage increases
 */
export function getSneakAttackProgression(): Array<{ level: number; dice: number; damage: string }> {
    // Use centralized progression table
    const progression = getAbilityProgression<{ dice: number; formula: string }>('sneak-attack');
    if (!progression) {
        // Fallback to default values if progression not found
        return [
            { level: 1, dice: 1, damage: '1d6' },
            { level: 5, dice: 2, damage: '2d6' },
            { level: 11, dice: 3, damage: '3d6' },
            { level: 17, dice: 4, damage: '4d6' },
        ];
    }

    return progression.progression.map(entry => ({
        level: entry.level,
        dice: entry.value.dice,
        damage: entry.value.formula,
    }));
}

/**
 * Calculate next sneak attack damage increase
 */
export function getNextSneakAttackIncrease(character: Character): { level: number; dice: number } | null {
    const currentLevel = character.level;
    const progression = getSneakAttackProgression();

    // Find the next progression entry after current level
    for (const entry of progression) {
        if (entry.level > currentLevel) {
            return { level: entry.level, dice: entry.dice };
        }
    }

    return null; // Already at max
}

/**
 * Get sneak attack tooltip text for UI
 */
export function getSneakAttackTooltip(character: Character): string {
    const dice = getSneakAttackDice(character);
    const racket = getCharacterRacket(character)?.id;

    let tooltip = `Sneak Attack: ${dice}d${getSneakAttackFaces(character)} precision damage when target is Off-Guard.\n\n`;

    tooltip += `Compatible with:\n`;
    tooltip += `- Agile or finesse melee weapons\n`;
    tooltip += `- Agile or finesse unarmed attacks\n`;
    tooltip += `- Ranged weapons\n`;

    // Ruffian special case
    if (racket === 'racket_ruffian') {
        tooltip += `\nRuffian: Can sneak attack with any weapon (with die restrictions).\n`;
    }

    // Thief Dex to damage
    if (racket === 'racket_thief') {
        tooltip += `\nThief: Add Dex modifier to damage instead of Str with finesse weapons.\n`;
    }

    return tooltip;
}

/**
 * Get sneak attack description for character sheet
 */
export function getSneakAttackDescription(character: Character, language: 'en' | 'it' = 'en'): string {
    const it = language === 'it';
    if (!hasSneakAttack(character)) {
        return it ? 'Non sei una Canaglia' : 'Not a Rogue';
    }

    const dice = getSneakAttackDice(character);
    const damage = `${dice}d${getSneakAttackFaces(character)} ${it ? 'danni di precisione' : 'precision damage'}`;

    const racket = getCharacterRacket(character)?.id;

    let description = it
        ? `Attacco Furtivo [${damage}] quando colpisci una creatura con la condizione Impreparato.`
        : `Sneak Attack [${damage}] when striking a creature with the Off-Guard condition.`;

    if (racket === 'racket_ruffian') {
        description += it ? ' (Picchiatore: qualsiasi arma, con restrizioni sul dado)' : ' (Ruffian: Any weapon with die restrictions)';
    } else if (racket === 'racket_thief') {
        description += it ? ' (Ladro: Des ai danni con armi accurate)' : ' (Thief: Dex to damage with finesse weapons)';
    }

    return description;
}

/**
 * Validate sneak attack conditions
 * Use this to show warnings to players when conditions aren't met
 */
export function validateSneakAttackConditions(
    character: Character,
    targetHasOffGuard: boolean,
    weaponTraits: string[],
    isMelee: boolean,
    _isRanged: boolean
): { valid: boolean; issues: string[] } {
    const issues: string[] = [];

    if (!hasSneakAttack(character)) {
        issues.push('Character is not a Rogue');
        return { valid: false, issues };
    }

    if (!targetHasOffGuard) {
        issues.push('Target is not Off-Guard');
    }

    const hasAgile = weaponTraits.includes('agile');
    const hasFinesse = weaponTraits.includes('finesse');

    if (isMelee && !hasAgile && !hasFinesse) {
        if (getCharacterRacket(character)?.id !== 'racket_ruffian') {
            issues.push('Melee weapon must have agile or finesse trait');
        }
    }

    return {
        valid: issues.length === 0,
        issues,
    };
}

/** Weapon data needed to know whether a Strike can deal sneak attack damage. */
export interface SneakAttackWeapon {
    name?: string;
    traits: string[];
    range: number | null;
    damage?: string;
    category?: string;
}

/**
 * Optional per-roll damage modifier for Sneak Attack: Nd6 (Nd4 for the archetype before level 6) precision damage,
 * ticked in the dice panel when the target is off-guard or otherwise vulnerable. Empty when the character has no
 * Sneak Attack or the weapon does not qualify (agile / finesse melee, ranged; Ruffian: any qualifying weapon).
 */
export function getSneakAttackStrikeModifiers(character: Character, weapon: SneakAttackWeapon): OptionalRollModifier[] {
    if (!hasSneakAttack(character)) return [];
    const traits = (weapon.traits || []).map(t => String(t).toLowerCase());
    const ranged = isRangedWeapon(weapon);
    // Only the Avenger's extra weapon eligibility requires hunted prey.
    const needsPrey = !canSneakAttackWithWeapon(character, traits, weapon.damage || '', !ranged, ranged, weapon.category);
    if (needsPrey && !isAvengerFavoredWeapon(character, weapon)) return [];
    const dice = getSneakAttackDice(character);
    return [{
        id: 'rogue:sneak-attack:damage', name: 'Sneak Attack', bonus: 0, dice: `${dice}d${getSneakAttackFaces(character)}`,
        bonusType: 'precision', selectors: ['damage'], conditions: needsPrey ? ['off-guard', 'target:mark:hunted-prey'] : ['sneak-attack'], source: 'Sneak Attack',
    }];
}

/**
 * Rogue critical specialization against an off-guard target (Weapon Tricks from level 5 with agile/finesse weapons;
 * Ruffian from level 1 with the weapons it can sneak attack with). Zero-value tick that only matters on a critical hit:
 * the player ticks it when the target is off-guard, and the damage roll notes that the weapon's critical specialization applies.
 */
export function getRogueCriticalSpecializationModifiers(character: Character, weapon: SneakAttackWeapon): OptionalRollModifier[] {
    if (!isRogue(character) || (weapon.category || '').toLowerCase() === 'unarmed' && !isAvengerFavoredWeapon(character, weapon) && !(weapon.traits || []).some(t => ['agile', 'finesse'].includes(String(t).toLowerCase()))) return [];
    const traits = (weapon.traits || []).map(t => String(t).toLowerCase());
    const agileFinesse = traits.includes('agile') || traits.includes('finesse');
    const weaponTricks = character.level >= 5 && agileFinesse;
    const ranged = isRangedWeapon(weapon);
    const ruffian = getCharacterRacket(character)?.abilities.anyWeaponSneakAttack === true
        && (weapon.category || '').toLowerCase() !== 'unarmed'
        && canSneakAttackWithWeapon(character, traits, weapon.damage || '', !ranged, ranged, weapon.category);
    // Avenger: critical specialization with the deity's favored weapon against an off-guard target (from level 1)
    const avenger = isAvengerFavoredWeapon(character, weapon);
    if (!weaponTricks && !ruffian && !avenger) return [];
    return [{
        // Labels without the off-guard clause: the tick line already prints it from `conditions`
        // The tick turns on the critical specialization: both languages say that, whichever feature grants it
        id: 'rogue:critical-specialization:damage', name: 'Critical Specialization', nameIt: 'Specializzazione critica', sourceIt: 'Specializzazione critica',
        bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: ['off-guard'], source: 'Critical Specialization', critical: true,
    }];
}

/**
 * Magical Trickster (talento di livello 4, 2 per l'Eldritch Trickster): sul tiro per colpire con incantesimo riuscito
 * contro un bersaglio impreparato, se l'incantesimo infligge danno, aggiungi il danno di Sneak Attack una volta per bersaglio.
 * Tick opzionale sul danno dell'incantesimo con tiro per colpire (selettore spell-damage), spuntato dal giocatore.
 */
export function getMagicalTricksterSpellModifiers(character: Character): OptionalRollModifier[] {
    if (!hasSneakAttack(character)) return [];
    if (!getEffectiveFeats(character).some(f => f.featId === 'magical-trickster' || f.featId === 'mxO7u59ms58q7zyj')) return [];
    return [{
        id: 'rogue:magical-trickster:spell-damage', name: 'Sneak Attack (spell)', nameIt: 'Attacco Furtivo (incantesimo)', sourceIt: 'Attacco Furtivo (incantesimo)', bonus: 0,
        dice: `${getSneakAttackDice(character)}d${getSneakAttackFaces(character)}`, bonusType: 'precision', selectors: ['spell-damage'],
        conditions: ['off-guard'], source: 'Magical Trickster',
    }];
}
