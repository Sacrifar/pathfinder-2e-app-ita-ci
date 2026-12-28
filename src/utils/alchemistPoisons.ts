/**
 * Alchemist Poison System Utility Functions
 * Handles poison creation, application, damage, and poison-specific mechanics
 */

import { Character } from '@/types/character';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import {
    getAlchemistResearchField,
    AlchemistResearchField,
} from './alchemistResearchField';
import {
    hasPerniciousPoison,
    hasTenaciousToxins,
    hasStickyPoison,
    hasDoublePoison,
    hasPotentPoisoner,
    hasPinpointPoisoner,
    hasShapedContaminant,
} from './alchemistSimpleFeats';
import { getAbilityModifier } from './abilityModifier';
import { proficiencyLevel } from './proficiencyBonus';

// ============================================
// POISON TYPES
// ============================================

export interface PoisonType {
    id: string;
    name: string;
    nameIt: string;
    level: number;
    price: number; // In gold pieces
    researchField: AlchemistResearchField;
    savingThrow: 'fortitude' | 'reflex' | 'will';
    dc: number; // Base DC, can be modified
    onset: string; // How long before poison takes effect
    maximumDuration: string; // How long poison lasts
    stage1: string; // First stage effect
    stage2?: string; // Second stage effect (if any)
    stage3?: string; // Third stage effect (if any)
    description: string;
    descriptionIt: string;
}

/**
 * Get available poison types based on research field and level
 */
export function getAvailablePoisons(character: Character): PoisonType[] {
    const field = getAlchemistResearchField(character);
    const level = character.level;

    // Only Toxicologists can create poisons by default
    if (field !== 'toxicologist') {
        return [];
    }

    return getToxicologistPoisons(level);
}

function getToxicologistPoisons(level: number): PoisonType[] {
    const poisons: PoisonType[] = [];

    // Level 1 Poisons
    if (level >= 1) {
        poisons.push({
            id: 'basic-poison',
            name: 'Basic Poison',
            nameIt: 'Veleno Base',
            level: 1,
            price: 3,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 16, // Class DC based, this is base
            onset: '1 round',
            maximumDuration: '4 rounds',
            stage1: '1d6 poison damage',
            stage2: '1d8 poison damage and flat-footed',
            description: 'A basic poison that damages the target and can make them flat-footed.',
            descriptionIt: 'Un veleno base che danneggia il bersaglio e può renderlo vulnerabile.',
        });

        poisons.push({
            id: 'giant-centipede-poison',
            name: 'Giant Centipede Poison',
            nameIt: 'Veleno di Millepiedi Gigante',
            level: 2,
            price: 5,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 17,
            onset: '1 round',
            maximumDuration: '6 rounds',
            stage1: '1d4 poison damage and enfeebled 1',
            stage2: '1d6 poison damage and enfeebled 2',
            description: 'Causes poison damage and weakens the target.',
            descriptionIt: 'Causa danni da veleno e indebolisce il bersaglio.',
        });

        poisons.push({
            id: 'dark-adder-venom',
            name: 'Dark Adder Venom',
            nameIt: 'Veleno di Vipera Oscura',
            level: 3,
            price: 8,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 18,
            onset: '1 round',
            maximumDuration: '4 rounds',
            stage1: '1d6 poison damage and clumsy 1',
            stage2: '2d6 poison damage and clumsy 2',
            description: 'Causes poison damage and makes the target clumsy.',
            descriptionIt: 'Causa danni da veleno e rende il bersaglio Maldestro.',
        });
    }

    // Level 4-7 Poisons
    if (level >= 4) {
        poisons.push({
            id: 'purple-worm-poison',
            name: 'Purple Worm Poison',
            nameIt: 'Veleno di Verme Porpora',
            level: 7,
            price: 30,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 22,
            onset: '1 round',
            maximumDuration: '6 rounds',
            stage1: '2d6 poison damage and drained 1',
            stage2: '4d6 poison damage and drained 2',
            stage3: '6d6 poison damage and drained 3',
            description: 'Potent poison that can drain the target\'s abilities.',
            descriptionIt: 'Veleno potente che può prosciugare le abilità del bersaglio.',
        });
    }

    // Level 8-11 Poisons
    if (level >= 8) {
        poisons.push({
            id: 'black-adder-venom',
            name: 'Black Adder Venom',
            nameIt: 'Veleno di Aspide Nera',
            level: 10,
            price: 90,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 27,
            onset: '1 round',
            maximumDuration: '6 rounds',
            stage1: '3d6 poison damage and paralyzed 1 round',
            stage2: '6d6 poison damage and paralyzed 1 round',
            stage3: '9d6 poison damage and paralyzed 1 round',
            description: 'Extremely potent poison that can paralyze the target.',
            descriptionIt: 'Veleno estremamente potente che può paralizzare il bersaglio.',
        });
    }

    // Level 12+ Poisons
    if (level >= 12) {
        poisons.push({
            id: 'dragon-bile-poison',
            name: 'Dragon Bile Poison',
            nameIt: 'Veleno di Bile di Drago',
            level: 13,
            price: 250,
            researchField: 'toxicologist',
            savingThrow: 'fortitude',
            dc: 30,
            onset: '1 round',
            maximumDuration: '6 rounds',
            stage1: '4d6 poison damage and doomed 1',
            stage2: '8d6 poison damage and doomed 2',
            stage3: '12d6 poison damage and doomed 3',
            description: 'Legendary poison that can doom the target to death.',
            descriptionIt: 'Veleno leggendario che può condannare il bersaglio alla morte.',
        });
    }

    return poisons;
}

// ============================================
// POISON DC CALCULATION
// ============================================

/**
 * Poison DC of the alchemist's own concoctions: the class DC (key ability Intelligence).
 * Potent Poisoner raises an item's DC by up to 4 without exceeding the class DC (item DCs are not tracked here).
 */
export function getPoisonDC(_character: Character, baseDC: number): number {
    return baseDC;
}

/** Key ability of the alchemist class DC: always Intelligence (Pinpoint Poisoner changes the target's save, not the DC). */
export function getPoisonKeyAbility(_character: Character): 'int' {
    return 'int';
}

/** Class DC used for the alchemist's poisons (the Alchemist's, also as the Dual Class second class: classFeatureOf.ts). */
export function calculatePoisonDC(character: Character): number {
    const dc = calculateClassDCWithConditions(viewForClass(character, 'Alchemist'), ['int']);
    return getPoisonDC(character, dc?.value ?? 10 + proficiencyLevel(character.level, character.variantRules?.proficiencyWithoutLevel)
        + getAbilityModifier(character.abilityScores.int));
}

// ============================================
// PERNICIOUS POISON (Level 2)
// ============================================

/**
 * Check if character has Pernicious Poison feat
 * Can apply poison as a free action
 */
export function hasPerniciousPoisonAvailable(character: Character): boolean {
    return hasPerniciousPoison(character) && character.level >= 2;
}

/**
 * Get the action cost to apply poison
 * Pernicious Poison: Free action
 * Normal: 1 Interact action
 */
export function getPoisonApplicationAction(character: Character): string {
    if (hasPerniciousPoisonAvailable(character)) {
        return 'Free Action';
    }
    return '1 Action (Interact)';
}

// ============================================
// TENACIOUS TOXINS (Level 4)
// ============================================

/**
 * Check if character has Tenacious Toxins feat
 * Poison lasts longer before the target can attempt another save
 */
export function hasTenaciousToxinsAvailable(character: Character): boolean {
    return hasTenaciousToxins(character) && character.level >= 4;
}

/**
 * Get the frequency of saves against poison
 * Normal: Every round
 * Tenacious Toxins: Every other round (target gets fewer saves to clear poison)
 */
export function getPoisonSaveFrequency(character: Character): string {
    if (hasTenaciousToxinsAvailable(character)) {
        return 'Every other round';
    }
    return 'Every round';
}

// ============================================
// STICKY POISON (Level 6)
// ============================================

/**
 * Check if character has Sticky Poison feat
 * Poison remains on weapon after first hit
 */
export function hasStickyPoisonAvailable(character: Character): boolean {
    return hasStickyPoison(character) && character.level >= 6;
}

/**
 * Get the number of attacks poison remains on weapon
 * Normal: 1 attack
 * Sticky Poison: Until next hit deals damage (potentially multiple attacks)
 */
export function getPoisonAttackLimit(character: Character): number {
    if (hasStickyPoisonAvailable(character)) {
        return 999; // Until next hit deals damage
    }
    return 1; // Single attack
}

// ============================================
// DOUBLE POISON (Level 14)
// ============================================

/**
 * Check if character has Double Poison feat
 * Can apply two doses of the same poison to increase effects
 */
export function hasDoublePoisonAvailable(character: Character): boolean {
    return hasDoublePoison(character) && character.level >= 14;
}

/**
 * Double Poison merges two injury poisons (lower DC and stages, combined effects): it does not change
 * dice or DC of a single poison, so no numeric adjustment is applied here.
 */
export function isPoisonDoubled(_character: Character): boolean {
    return false;
}

// ============================================
// SHAPED CONTAMINANT (Level 12)
// ============================================

/**
 * Check if character has Shaped Contaminant feat
 * Can deliver poison via contact or ingestion instead of injury
 */
export function hasShapedContaminantAvailable(character: Character): boolean {
    return hasShapedContaminant(character) && character.level >= 12;
}

// ============================================
// POISON APPLICATION AND USAGE
// ============================================

/**
 * Check if a character can create a specific poison
 * Takes into account research field restrictions and level requirements
 */
export function canCreatePoison(character: Character, poisonId: string): boolean {
    const availablePoisons = getAvailablePoisons(character);
    return availablePoisons.some(poison => poison.id === poisonId);
}

/**
 * Get the number of doses created
 * Quick Alchemy can create multiple doses
 */
export function getPoisonDosesCreated(character: Character): number {
    // This would be based on Quick Alchemy batch size
    // Default: 1 dose
    // Double Brew (Level 9): 2 doses
    if (character.level >= 9) {
        return 2;
    }
    return 1;
}

// ============================================
// POISON DAMAGE CALCULATION
// ============================================

/** Poison damage is shown as written (Double Poison does not double dice). */
export function getPoisonDamage(damageDice: string, _character: Character): string {
    return damageDice;
}

/** Poison DC is unchanged by Double Poison (the merged poison uses the lower of the two DCs). */
export function getPoisonDCWithDouble(baseDC: number, _character: Character): number {
    return baseDC;
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get poison information for UI display
 */
export function getPoisonInfo(character: Character) {
    return {
        availablePoisons: getAvailablePoisons(character),
        baseDC: calculatePoisonDC(character),
        keyAbility: getPoisonKeyAbility(character),
        applicationAction: getPoisonApplicationAction(character),
        saveFrequency: getPoisonSaveFrequency(character),
        attackLimit: getPoisonAttackLimit(character),
        hasPerniciousPoison: hasPerniciousPoisonAvailable(character),
        hasTenaciousToxins: hasTenaciousToxinsAvailable(character),
        hasStickyPoison: hasStickyPoisonAvailable(character),
        hasDoublePoison: hasDoublePoisonAvailable(character),
        hasPotentPoisoner: hasPotentPoisoner(character) && character.level >= 10,
        hasPinpointPoisoner: hasPinpointPoisoner(character) && character.level >= 8,
        hasShapedContaminant: hasShapedContaminantAvailable(character),
        dosesCreated: getPoisonDosesCreated(character),
    };
}

/**
 * Format poison DC for display
 */
export function formatPoisonDC(character: Character, _poison: PoisonType): string {
    const calculatedDC = calculatePoisonDC(character);

    return `DC ${calculatedDC}`;
}

/**
 * Format poison damage stages for display
 */
export function formatPoisonStages(poison: PoisonType, character: Character): string {
    const stages = [];

    stages.push(`Stage 1: ${getPoisonDamage(poison.stage1, character)}`);

    if (poison.stage2) {
        stages.push(`Stage 2: ${getPoisonDamage(poison.stage2, character)}`);
    }

    if (poison.stage3) {
        stages.push(`Stage 3: ${getPoisonDamage(poison.stage3, character)}`);
    }

    return stages.join(' → ');
}

/**
 * Get formatted poison description for UI
 */
export function formatPoisonDescription(poison: PoisonType, character: Character): string {
    const dc = formatPoisonDC(character, poison);
    const stages = formatPoisonStages(poison, character);
    const save = poison.savingThrow.charAt(0).toUpperCase() + poison.savingThrow.slice(1);

    return `${dc} ${save} save; Onset ${poison.onset}; ${stages}; Maximum Duration ${poison.maximumDuration}`;
}
