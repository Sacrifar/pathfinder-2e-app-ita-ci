/**
 * Rogue Racket System
 *
 * This module handles Rogue rackets, including:
 * - Racket data and abilities
 * - Racket-specific mechanics
 * - Skill bonuses from rackets
 * - Special abilities (e.g., Thief's Dex to damage)
 */

import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { classViewOf, hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { getProgressionValue } from '../data/classAbilityProgressions';

import { getRacketById, ROGUE_RACKETS, type RogueRacket } from './rogueRacketData';
export { getRacketById, ROGUE_RACKETS, type RogueRacket };

/**
 * Get racket by name (case-insensitive)
 */
export function getRacketByName(racketName: string): RogueRacket | null {
    const normalizedName = racketName.toLowerCase().replace(/\s+/g, '');
    for (const racket of Object.values(ROGUE_RACKETS)) {
        const normalizedRacketName = racket.name.toLowerCase().replace(/\s+/g, '');
        if (normalizedRacketName === normalizedName) {
            return racket;
        }
    }
    return null;
}

/**
 * Get all racket IDs
 */
export function getAllRacketIds(): string[] {
    return Object.keys(ROGUE_RACKETS);
}

/**
 * Get all rackets
 */
export function getAllRackets(): RogueRacket[] {
    return Object.values(ROGUE_RACKETS);
}

/**
 * Check if a character is a Rogue (has the Rogue class, as first class or as the active Dual Class second class).
 * The racket is NOT required: Sneak Attack, Debilitating Strike, Master Strike and Weapon Tricks are Rogue class features that do
 * not depend on it (QA N-4). What does depend on the racket reads `getCharacterRacket` (null until one is chosen, no default).
 */
export function isRogue(character: Character): boolean {
    // Dual Class: the Rogue may be the second class (its view carries its racket as classSpecializationId)
    return !!classViewOf(character, 'Rogue');
}

const SNEAK_ATTACKER_FEAT_IDS = ['sneak-attacker', 'bCAvo59b5RyW12iI'];

/**
 * Rogue archetype "Sneak Attacker" (level 4): sneak attack for non-Rogues, 1d4 (1d6 from level 6), dice never increase.
 */
export function hasArchetypeSneakAttack(character: Character): boolean {
    if (hasClassFeatureOf(character, 'Rogue')) return false;
    if (character.level < 4) return false;
    return getEffectiveFeats(character).some(f => SNEAK_ATTACKER_FEAT_IDS.includes(f.featId));
}

/**
 * True for a Rogue with a racket or a character with the archetype Sneak Attacker feat
 */
export function hasSneakAttack(character: Character): boolean {
    return isRogue(character) || hasArchetypeSneakAttack(character);
}

/**
 * Die faces of the sneak attack damage (d6 for Rogues; d4 then d6 at level 6 for the archetype)
 */
export function getSneakAttackFaces(character: Character): number {
    if (isRogue(character)) return 6;
    return character.level < 6 ? 4 : 6;
}

/**
 * Get the character's racket
 */
export function getCharacterRacket(character: Character): RogueRacket | null {
    if (!isRogue(character)) {
        return null;
    }

    const raw = viewForClass(character, 'Rogue').classSpecializationId as string | string[];
    const racketId = Array.isArray(raw) ? raw[0] : raw;
    // No racket chosen yet: no default racket
    if (!racketId) return null;
    // The builder stores `racket_thief`; ROGUE_RACKETS is keyed `thief` but each racket carries the builder id
    return getRacketById(racketId) || Object.values(ROGUE_RACKETS).find(r => r.id === racketId) || null;
}

/**
 * Get sneak attack damage dice count based on character level
 * Level 1: 1d6, Level 5: 2d6, Level 11: 3d6, Level 17: 4d6
 */
export function getSneakAttackDice(character: Character): number {
    const level = character.level;

    if (!isRogue(character) && hasArchetypeSneakAttack(character)) return 1;

    return getProgressionValue<{ dice: number }>('sneak-attack', level)?.dice ?? 1;
}

/**
 * Get sneak attack damage as string (e.g., "2d6")
 */
export function getSneakAttackDamageString(character: Character): string {
    const dice = getSneakAttackDice(character);
    return `${dice}d${getSneakAttackFaces(character)}`;
}

/**
 * Check if a character can sneak attack with a specific weapon
 */
export function canSneakAttackWithWeapon(
    character: Character,
    weaponTraits: string[],
    weaponDamageDie: string,
    isMelee: boolean,
    isRanged: boolean,
    /** simple / martial / advanced / unarmed; se assente il limite dado del Rissoso non viene verificato */
    weaponCategory?: string,
    /** Avenger: the weapon is the deity's favored weapon (computed by the caller, which knows the weapon name) */
    avengerFavored?: boolean
): boolean {
    if (!hasSneakAttack(character)) {
        return false;
    }

    const hasAgile = weaponTraits.includes('agile');
    const hasFinesse = weaponTraits.includes('finesse');
    // Un'arma da mischia lanciata (thrown-N) conta come attacco a distanza solo se agile o finesse
    const thrownMelee = weaponTraits.some(t => /^thrown-\d+/.test(t));
    const standard = isRanged
        ? !thrownMelee || hasAgile || hasFinesse
        : isMelee && (hasAgile || hasFinesse);

    const racket = getCharacterRacket(character);
    if (!racket) {
        // Archetype Sneak Attacker: standard conditions only
        return standard;
    }

    // Vendicatore: arma preferita della divinita' (oltre alle armi agili/finesse)
    if (racket.abilities.avenger) return standard || avengerFavored === true;

    // Rissoso: qualunque arma, ma non semplici con dado > d8 ne' marziali/avanzate con dado > d6
    if (racket.abilities.anyWeaponSneakAttack) {
        if (standard) return true;
        const cat = (weaponCategory || '').toLowerCase();
        if (cat === 'unarmed') return false;
        if (!cat) return true;
        const faces = parseInt((weaponDamageDie.match(/d(\d+)/) || [])[1] || '0', 10);
        if (!faces) return true;
        return cat === 'simple' ? faces <= 8 : faces <= 6;
    }

    return standard;
}

/**
 * Check if target is off-guard (for rack-specific abilities)
 */
export function isTargetOffGuard(_character: Character): boolean {
    // This would need to be integrated with the condition tracking system
    // For now, return false as placeholder
    return false;
}

/**
 * Get Dex to damage bonus (for Thief racket)
 * Returns true if character can add Dex to damage instead of Str
 */
export function canUseDexToDamage(character: Character): boolean {
    if (!isRogue(character)) {
        return false;
    }

    const racket = getCharacterRacket(character);
    if (!racket) return false;

    return racket.abilities.dexToDamage || false;
}

/**
 * Get racket skills (as array)
 */
export function getRacketSkills(racketId: string): string[] {
    const racket = getRacketById(racketId);
    if (!racket) return [];

    return racket.grantedSkills;
}

/**
 * Check if a racket ID is valid
 */
export function isValidRacket(racketId: string): boolean {
    return racketId in ROGUE_RACKETS;
}

/**
 * Get off-guard duration for Mastermind Recall Knowledge
 */
export function getMastermindOffGuardDuration(character: Character, isCriticalSuccess: boolean): string {
    if (isCriticalSuccess) {
        return '1 minute';
    }
    return 'next turn';
}

/**
 * Get off-guard duration for Scoundrel Feint
 */
export function getScoundrelOffGuardDuration(isCriticalSuccess: boolean): string {
    if (isCriticalSuccess) {
        return 'all melee attacks until next turn';
    }
    return 'your melee attacks until next turn';
}
