/**
 * Alchemist Mutagen System Utility Functions
 * Handles mutagen creation, effects, drawbacks, and mutagen-specific mechanics
 */

import { Character } from '@/types/character';
import {
    getAlchemistResearchField,
    AlchemistResearchField,
} from './alchemistResearchField';
import {
    hasRevivifyingMutagen,
    hasRegurgitateMutagen,
    hasPersistentMutagen,
    hasPerfectMutagen,
    hasMutantPhysique,
    hasMutantInnervation,
} from './alchemistSimpleFeats';

// ============================================
// MUTAGEN TYPES
// ============================================

export interface MutagenType {
    id: string;
    name: string;
    nameIt: string;
    level: number;
    price: number; // In gold pieces
    researchField: AlchemistResearchField;
    boost: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
    drawback: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
    description: string;
    descriptionIt: string;
    bonusSkill?: string; // Skill that gets item bonus
    otherEffects?: string; // Additional effects beyond ability boost
}

/**
 * Get available mutagen types based on research field and level
 */
export function getAvailableMutagens(character: Character): MutagenType[] {
    const field = getAlchemistResearchField(character);

    // Only Mutagenists can create mutagens by default
    // Other research fields can use them with certain feats
    if (field !== 'mutagenist') {
        return [];
    }

    return getMutagenistMutagens(character.level);
}

function getMutagenistMutagens(level: number): MutagenType[] {
    const mutagens: MutagenType[] = [];

    // Level 1 Mutagens
    if (level >= 1) {
        mutagens.push({
            id: 'mutagen-brawn',
            name: 'Mutagen (Brawn)',
            nameIt: 'Mutageno (Forza)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            boost: 'str',
            drawback: 'int',
            description: '+2 item bonus to Athletics checks and +1 circumstance bonus to melee damage.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri di Atletica e bonus circostanziale +1 ai danni in mischia.',
            bonusSkill: 'athletics',
            otherEffects: '+1 item bonus to Athletics, +1 circumstance bonus to melee damage',
        });

        mutagens.push({
            id: 'mutagen-brains',
            name: 'Mutagen (Brains)',
            nameIt: 'Mutageno (Intelligenza)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            boost: 'int',
            drawback: 'str',
            description: '+2 item bonus to Crafting and Medicine checks.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri di Artigianato e Medicina.',
            bonusSkill: 'crafting', // Also Medicine
            otherEffects: '+1 item bonus to Crafting and Medicine',
        });

        mutagens.push({
            id: 'mutagen-reflexes',
            name: 'Mutagen (Reflexes)',
            nameIt: 'Mutageno (Riflessi)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            boost: 'dex',
            drawback: 'wis',
            description: '+2 item bonus to Acrobatics and Stealth checks.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri di Acrobazia e Furtività.',
            bonusSkill: 'acrobatics', // Also Stealth
            otherEffects: '+1 item bonus to Acrobatics and Stealth',
        });

        mutagens.push({
            id: 'mutagan-vitality',
            name: 'Mutagen (Vitality)',
            nameIt: 'Mutageno (Vitalità)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            boost: 'con',
            drawback: 'cha',
            description: '+2 item bonus to Fortitude saves.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri salvezza su Tempra.',
            otherEffects: '+1 item bonus to Fortitude saves',
        });

        mutagens.push({
            id: 'mutagen-senses',
            name: 'Mutagen (Senses)',
            nameIt: 'Mutageno (Sensi)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            boost: 'wis',
            drawback: 'cha',
            description: '+2 item bonus to Perception and Survival checks.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri di Percezione e Sopravvivenza.',
            bonusSkill: 'perception', // Also Survival
            otherEffects: '+1 item bonus to Perception and Survival',
        });
    }

    // Higher level mutagens could be added here
    // Level 5, 9, 13, 17 versions with stronger effects

    return mutagens;
}

// ============================================
// MUTAGEN EFFECTS
// ============================================

/**
 * Get the ability score boost from a mutagen
 * Level 1-4: +2
 * Level 5-8: +3
 * Level 9-12: +4
 * Level 13+: +4 (with Greater at level 11 adding additional effects)
 */
export function getMutagenBoostValue(character: Character, _mutagen: MutagenType): number {
    const baseBoost = 2 + Math.floor((character.level - 1) / 4);
    return Math.min(baseBoost, 4);
}

/**
 * Get the ability score penalty from mutagen drawback
 * Always -2 penalty
 */
export function getMutagenDrawbackValue(): number {
    return -2;
}

/**
 * Get the item bonus from a mutagen
 * Level 1-10: +1 item bonus
 * Level 11+: +2 item bonus (Greater Field Discovery)
 */
export function getMutagenItemBonus(character: Character): number {
    const field = getAlchemistResearchField(character);
    if (field === 'mutagenist' && character.level >= 11) {
        return 2; // Greater Field Discovery for Mutagenist
    }
    return 1;
}

// ============================================
// REVIVIFYING MUTAGEN (Level 2)
// ============================================

/**
 * Check if character has Revivifying Mutagen feat
 * Allows ending mutagen early to heal
 */
export function hasRevivifyingMutagenAvailable(character: Character): boolean {
    return hasRevivifyingMutagen(character) && character.level >= 2;
}

/**
 * Get healing from ending mutagen early with Revivifying Mutagen
 * Heals 1d6 HP for every 2 character levels (floor(level/2) d6)
 */
export function getRevivifyingMutagenHealing(characterLevel: number): string {
    return `${Math.max(1, Math.floor(characterLevel / 2))}d6`;
}

// ============================================
// REGURGITATE MUTAGEN (Level 4)
// ============================================

/**
 * Check if character has Regurgitate Mutagen feat
 * Allows drinking mutagen as a free action when consumed
 */
export function hasRegurgitateMutagenAvailable(character: Character): boolean {
    return hasRegurgitateMutagen(character) && character.level >= 4;
}

// ============================================
// MUTANT PHYSIQUE (Level 8)
// ============================================

/**
 * Check if character has Mutant Physique feat
 * Grants low-light vision or darkvision while under mutagen
 */
export function hasMutantPhysiqueAvailable(character: Character): boolean {
    return hasMutantPhysique(character) && character.level >= 8;
}

/**
 * Get vision type from Mutant Physique
 * Level 8: Low-light vision
 * Level 14+: Darkvision (if selected)
 */
export function getMutantPhysiqueVision(_character: Character): 'low-light' | 'darkvision' | null {
    // Mutant Physique grants no vision (invented earlier); kept for API compatibility.
    return null;
}

// ============================================
// MUTANT INNERVATION (Level 14)
// ============================================

/**
 * Check if character has Mutant Innervation feat
 * Can continue acting when struck by a condition that would normally end turn
 */
export function hasMutantInnervationAvailable(character: Character): boolean {
    return hasMutantInnervation(character) && character.level >= 14;
}

// ============================================
// PERSISTENT MUTAGEN (Level 16)
// ============================================

/**
 * Check if character has Persistent Mutagen feat
 * Mutagen duration lasts until the next daily preparations
 */
export function hasPersistentMutagenAvailable(character: Character): boolean {
    return hasPersistentMutagen(character) && character.level >= 16;
}

/**
 * Get mutagen duration
 * Normal: 1 hour
 * Persistent Mutagen: Until next daily preparations
 */
export function getMutagenDuration(character: Character): string {
    if (hasPersistentMutagenAvailable(character)) {
        return 'Until next daily preparations';
    }
    return '1 hour';
}

// ============================================
// PERFECT MUTAGEN (Level 20)
// ============================================

/**
 * Check if character has Perfect Mutagen feat
 * Eliminates the drawback penalty from mutagens
 */
export function hasPerfectMutagenAvailable(character: Character): boolean {
    return hasPerfectMutagen(character) && character.level >= 20;
}

/**
 * Check if mutagen has no drawback due to Perfect Mutagen
 */
export function isMutagenPerfect(character: Character): boolean {
    return hasPerfectMutagenAvailable(character);
}

// ============================================
// ACTIVE MUTAGEN TRACKING
// ============================================

/**
 * Get the character's active mutagen data (if any)
 */
export function getActiveMutagenData(character: Character): NonNullable<Character['activeMutagen']> | null {
    return character.activeMutagen || null;
}

/**
 * Get the active mutagen type (if any)
 * Returns the full mutagen type definition
 */
export function getActiveMutagen(character: Character): MutagenType | null {
    if (!character.activeMutagen) {
        return null;
    }

    const availableMutagens = getAvailableMutagens(character);
    return availableMutagens.find(m => m.id === character.activeMutagen?.mutagenType) || null;
}

/**
 * Check if character is currently under the effects of a mutagen
 */
export function hasActiveMutagen(character: Character): boolean {
    return character.activeMutagen !== undefined && character.activeMutagen !== null;
}

/**
 * Apply mutagen effects to character
 * This stores the active mutagen data and calculates all effects
 */
export function applyMutagen(character: Character, mutagen: MutagenType): Character {
    const boostValue = getMutagenBoostValue(character, mutagen);
    const drawbackValue = isMutagenPerfect(character) ? 0 : Math.abs(getMutagenDrawbackValue());
    const itemBonus = getMutagenItemBonus(character);

    // Calculate duration in rounds (1 hour = 600 rounds, or -1 for persistent)
    const hasPersistent = hasPersistentMutagenAvailable(character);
    const durationRounds = hasPersistent ? -1 : 600; // -1 means "until next daily preparations"

    return {
        ...character,
        activeMutagen: {
            mutagenType: mutagen.id,
            abilityBoost: mutagen.boost,
            abilityDrawback: isMutagenPerfect(character) ? undefined : mutagen.drawback,
            boostValue,
            drawbackValue,
            itemBonus,
            durationRemaining: durationRounds,
            startedAt: new Date().toISOString(),
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Remove mutagen effects from character
 */
export function removeMutagen(character: Character): Character {
    if (!character.activeMutagen) {
        return character;
    }

    const { activeMutagen: _activeMutagen, ...rest } = character;
    return {
        ...rest,
        activeMutagen: undefined,
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Decrease mutagen duration by 1 round
 * Returns the character with updated duration, or with mutagen removed if expired
 */
export function decreaseMutagenDuration(character: Character): Character {
    if (!character.activeMutagen) {
        return character;
    }

    // Persistent mutagens don't expire
    if (character.activeMutagen.durationRemaining === -1) {
        return character;
    }

    const newDuration = character.activeMutagen.durationRemaining - 1;

    if (newDuration <= 0) {
        // Mutagen expired
        return removeMutagen(character);
    }

    return {
        ...character,
        activeMutagen: {
            ...character.activeMutagen,
            durationRemaining: newDuration,
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * End mutagen early with Revivifying Mutagen
 * Returns the character with mutagen removed and healing applied
 */
export function endMutagenEarlyWithRevivifying(character: Character): {
    character: Character;
    healingRoll: string;
} {
    if (!hasRevivifyingMutagenAvailable(character) || !character.activeMutagen) {
        return { character, healingRoll: '' };
    }

    const activeMutagen = getActiveMutagen(character);
    if (!activeMutagen) {
        return { character, healingRoll: '' };
    }

    // Healing: 1d6 for every 2 character levels
    const healingRoll = getRevivifyingMutagenHealing(character.level);

    // Remove the mutagen
    const updatedCharacter = removeMutagen(character);

    return {
        character: updatedCharacter,
        healingRoll,
    };
}

/**
 * Get current mutagen duration display
 * Returns either "X rounds remaining", "1 hour", or "Until next daily preparations"
 */
export function getMutagenDurationDisplay(character: Character): string {
    if (!character.activeMutagen) {
        return 'Not active';
    }

    if (character.activeMutagen.durationRemaining === -1) {
        return 'Until next daily preparations';
    }

    if (character.activeMutagen.durationRemaining >= 600) {
        return '1 hour';
    }

    return `${character.activeMutagen.durationRemaining} rounds remaining`;
}

// ============================================
// MUTAGEN CREATION AND USAGE
// ============================================

/**
 * Check if a character can create a specific mutagen
 * Takes into account research field restrictions and level requirements
 */
export function canCreateMutagen(character: Character, mutagenId: string): boolean {
    const availableMutagens = getAvailableMutagens(character);
    return availableMutagens.some(mutagen => mutagen.id === mutagenId);
}

/**
 * Get the action cost to drink a mutagen
 * Regurgitate Mutagen: Free action (if consumed same turn)
 * Normal: 1 Interact action
 */
export function getMutagenActionCost(character: Character, consumedThisTurn: boolean): string {
    if (consumedThisTurn && hasRegurgitateMutagenAvailable(character)) {
        return 'Free Action';
    }
    return '1 Action (Interact)';
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get mutagen information for UI display
 */
export function getMutagenInfo(character: Character) {
    const activeMutagen = getActiveMutagen(character);
    const availableMutagens = getAvailableMutagens(character);

    return {
        availableMutagens,
        activeMutagen,
        hasActiveMutagen: activeMutagen !== null,
        itemBonus: getMutagenItemBonus(character),
        boostValue: activeMutagen ? getMutagenBoostValue(character, activeMutagen) : 0,
        drawbackValue: Math.abs(getMutagenDrawbackValue()),
        duration: getMutagenDuration(character),
        hasRevivifyingMutagen: hasRevivifyingMutagenAvailable(character),
        hasRegurgitateMutagen: hasRegurgitateMutagenAvailable(character),
        hasMutantPhysique: hasMutantPhysiqueAvailable(character),
        hasPersistentMutagen: hasPersistentMutagenAvailable(character),
        hasPerfectMutagen: hasPerfectMutagenAvailable(character),
        visionType: getMutantPhysiqueVision(character),
        isPerfect: isMutagenPerfect(character),
        actionCost: getMutagenActionCost(character, false),
    };
}

/**
 * Get formatted display of mutagen effects
 */
export function formatMutagenEffects(mutagen: MutagenType, character: Character): string {
    const boost = getMutagenBoostValue(character, mutagen);
    const drawback = isMutagenPerfect(character) ? 0 : Math.abs(getMutagenDrawbackValue());
    const itemBonus = getMutagenItemBonus(character);

    let effects = `+${boost} ${mutagen.boost.toUpperCase()}`;

    if (drawback > 0) {
        effects += `, -${drawback} ${mutagen.drawback.toUpperCase()}`;
    }

    if (itemBonus > 0 && mutagen.bonusSkill) {
        effects += `, +${itemBonus} item bonus to ${mutagen.bonusSkill}`;
    }

    if (mutagen.otherEffects) {
        effects += `, ${mutagen.otherEffects}`;
    }

    return effects;
}

/** Toggle: Juggernaut Mutagen active while Mutant Physique is known (manual, set by the player). */
export const JUGGERNAUT_PHYSIQUE_TOGGLE = 'alchemist:juggernaut-physique';

/** Mutant Physique + Juggernaut Mutagen: resistance to physical damage equal to half the level (0 when inactive). */
export function getMutantPhysiqueResistance(character: Character): number {
    if (!hasMutantPhysiqueAvailable(character)) return 0;
    if (!character.activeToggles?.includes(JUGGERNAUT_PHYSIQUE_TOGGLE)) return 0;
    return Math.floor(character.level / 2);
}
