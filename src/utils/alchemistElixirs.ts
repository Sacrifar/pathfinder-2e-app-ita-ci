/**
 * Alchemist Elixir System Utility Functions
 * Handles elixir creation, effects, and elixir-specific mechanics
 */

import { Character } from '@/types/character';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { getAutoHeightenRank } from './spellRanks';
import {
    getAlchemistResearchField,
    AlchemistResearchField,
} from './alchemistResearchField';
import {
    hasInvigoratingElixir,
    hasImprovedInvigoratingElixir,
    hasSupremeInvigoratingElixir,
    hasMercifulElixir,
    hasGreaterMercifulElixir,
    hasFermentingLiquors,
    hasExtendElixir,
    hasEternalElixir,
    hasImprobableElixirs,
    hasCombineElixirs,
} from './alchemistSimpleFeats';

// ============================================
// ELIXIR TYPES
// ============================================

export interface ElixirType {
    id: string;
    name: string;
    nameIt: string;
    level: number;
    price: number; // In gold pieces
    researchField?: AlchemistResearchField;
    description: string;
    descriptionIt: string;
    duration: string;
    effect: string;
}

/**
 * Get available elixir types based on research field and level
 */
export function getAvailableElixirs(character: Character): ElixirType[] {
    const field = getAlchemistResearchField(character);
    const level = character.level;
    const elixirs: ElixirType[] = [];

    // Basic elixirs available to all fields
    elixirs.push(...getBasicElixirs(level));

    // Field-specific elixirs
    if (field === 'chirurgeon') {
        elixirs.push(...getChirurgeonElixirs(level));
    } else if (field === 'mutagenist') {
        elixirs.push(...getMutagenistElixirs(level));
    }

    return elixirs.sort((a, b) => a.level - b.level);
}

function getBasicElixirs(level: number): ElixirType[] {
    const elixirs: ElixirType[] = [];

    // Level 1 Elixirs
    if (level >= 1) {
        elixirs.push({
            id: 'elixir-of-life-minor',
            name: 'Elixir of Life (Minor)',
            nameIt: 'Elisir della Vita (Minore)',
            level: 1,
            price: 3,
            description: 'Restores 1d8 Hit Points when consumed.',
            descriptionIt: 'Ripristina 1d8 Punti Ferita quando consumato.',
            duration: 'Instantaneous',
            effect: 'Heal 1d8 HP',
        });

        elixirs.push({
            id: 'anticipate-peril',
            name: 'Anticipate Peril',
            nameIt: 'Anticipare il Pericolo',
            level: 1,
            price: 3,
            description: 'Gain a +1 item bonus to the next saving throw you attempt within 1 minute.',
            descriptionIt: 'Ottieni un bonus di oggetto +1 al prossimo tiro salvezza che tenti entro 1 minuto.',
            duration: '1 minute',
            effect: '+1 item bonus to next save',
        });

        elixirs.push({
            id: 'bottled-optimism',
            name: 'Bottled Optimism',
            nameIt: 'Ottimismo in Bottiglia',
            level: 1,
            price: 3,
            description: 'Gain a +1 item bonus to the next attack roll, attribute check, or skill check you attempt within 1 minute.',
            descriptionIt: 'Ottieni un bonus di oggetto +1 al prossimo tiro per colpire o alla prossima prova di caratteristica o di abilità che effettui entro 1 minuto.',
            duration: '1 minute',
            effect: '+1 item bonus to next d20 test',
        });
    }

    // Level 3 Elixirs
    if (level >= 3) {
        elixirs.push({
            id: 'elixir-of-life-lesser',
            name: 'Elixir of Life (Lesser)',
            nameIt: 'Elisir della Vita (Inferiore)',
            level: 3,
            price: 8,
            description: 'Restores 2d8 Hit Points when consumed.',
            descriptionIt: 'Ripristina 2d8 Punti Ferita quando consumato.',
            duration: 'Instantaneous',
            effect: 'Heal 2d8 HP',
        });
    }

    // Level 5 Elixirs
    if (level >= 5) {
        elixirs.push({
            id: 'elixir-of-life-moderate',
            name: 'Elixir of Life (Moderate)',
            nameIt: 'Elisir della Vita (Moderato)',
            level: 5,
            price: 18,
            description: 'Restores 3d8 Hit Points when consumed.',
            descriptionIt: 'Ripristina 3d8 Punti Ferita quando consumato.',
            duration: 'Instantaneous',
            effect: 'Heal 3d8 HP',
        });
    }

    // Level 7 Elixirs
    if (level >= 7) {
        elixirs.push({
            id: 'elixir-of-life-greater',
            name: 'Elixir of Life (Greater)',
            nameIt: 'Elisir della Vita (Superiore)',
            level: 7,
            price: 40,
            description: 'Restores 4d8 Hit Points when consumed.',
            descriptionIt: 'Ripristina 4d8 Punti Ferita quando consumato.',
            duration: 'Instantaneous',
            effect: 'Heal 4d8 HP',
        });
    }

    // Level 9+ Elixirs
    if (level >= 9) {
        elixirs.push({
            id: 'elixir-of-life-major',
            name: 'Elixir of Life (Major)',
            nameIt: 'Elisir della Vita (Maggiore)',
            level: 9,
            price: 90,
            description: 'Restores 5d8 Hit Points when consumed.',
            descriptionIt: 'Ripristina 5d8 Punti Ferita quando consumato.',
            duration: 'Instantaneous',
            effect: 'Heal 5d8 HP',
        });
    }

    return elixirs;
}

function getChirurgeonElixirs(level: number): ElixirType[] {
    const elixirs: ElixirType[] = [];

    if (level >= 3) {
        elixirs.push({
            id: 'dragon-breath-elixir',
            name: 'Dragon-Breath Elixir',
            nameIt: 'Elisir del Respiro del Drago',
            level: 3,
            price: 8,
            researchField: 'chirurgeon',
            description: 'You can exhale a 30-foot cone of damaging breath. Choose acid, cold, electricity, or fire damage.',
            descriptionIt: 'Puoi esalare un cono di 9 m di respiro dannoso. Scegli danni acido, freddo, elettricità o fuoco.',
            duration: 'Instantaneous',
            effect: '2d6 damage in 30-ft cone (basic Reflex save)',
        });
    }

    if (level >= 5) {
        elixirs.push({
            id: 'glib-glower',
            name: 'Glib Glow',
            nameIt: 'Bagliore Labiale',
            level: 5,
            price: 18,
            researchField: 'chirurgeon',
            description: 'Gain a +2 item bonus to Deception checks to lie and to Impersonate someone.',
            descriptionIt: 'Ottieni un bonus di oggetto +2 ai tiri di Inganno per mentire e per Impersonare qualcuno.',
            duration: '1 hour',
            effect: '+2 item bonus to Deception (lies, Impersonate)',
        });
    }

    return elixirs;
}

function getMutagenistElixirs(level: number): ElixirType[] {
    const elixirs: ElixirType[] = [];

    // Mutagens are special elixirs that grant combat bonuses
    if (level >= 1) {
        elixirs.push({
            id: 'mutagen-brawn',
            name: 'Mutagen (Brawn)',
            nameIt: 'Mutageno (Forza)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            description: '+2 item bonus to Athletics checks and +1 circumstance bonus to damage with melee attacks.',
            descriptionIt: 'Bonus di oggetto di +2 alle prove di Atletica e bonus di circostanza di +1 ai danni con attacchi in mischia.',
            duration: '1 hour',
            effect: '+2 Athletics, +1 melee damage, -1 Will penalty',
        });

        elixirs.push({
            id: 'mutagen-brains',
            name: 'Mutagen (Brains)',
            nameIt: 'Mutageno (Intelligenza)',
            level: 1,
            price: 4,
            researchField: 'mutagenist',
            description: '+2 item bonus to Crafting and Medicine checks.',
            descriptionIt: 'Bonus di oggetto +2 ai tiri di Artigianato e Medicina.',
            duration: '1 hour',
            effect: '+2 Crafting/Medicine, -1 Fortitude penalty',
        });
    }

    return elixirs;
}

// ============================================
// ELIXIR DURATION MODIFICATIONS
// ============================================

/**
 * Get elixir duration multiplier based on feats
 * Extend Elixir (Level 12): Doubles duration
 * Eternal Elixir (Level 16): Lasts until the next time you make your daily preparations
 */
export function getElixirDurationModifier(character: Character): number {
    if (hasEternalElixir(character) && character.level >= 16) {
        return 9999; // Effectively unlimited - until next daily prep
    }

    if (hasExtendElixir(character) && character.level >= 12) {
        return 2; // Double duration
    }

    return 1; // Normal duration
}

/**
 * Check if elixir duration is extended
 */
export function isElixirExtended(character: Character): boolean {
    return hasExtendElixir(character) && character.level >= 12;
}

/**
 * Check if elixir is eternal (lasts until daily prep)
 */
export function isElixirEternal(character: Character): boolean {
    return hasEternalElixir(character) && character.level >= 16;
}

// ============================================
// ELIXIR HEALING BONUSES
// ============================================

/**
 * Soothing Vials grants a new Will save (+1 item bonus) against a mental effect to the creature healed by
 * a versatile vial: it does not add Hit Points, so there is no healing bonus.
 */
export function getElixirHealingBonus(_character: Character): number {
    return 0;
}

// ============================================
// INVIGORATING ELIXIR (Level 4)
// ============================================

/**
 * Check if character has Invigorating Elixir feat
 * Allows drinking two elixirs in one turn
 */
export function hasInvigoratingElixirAvailable(character: Character): boolean {
    return hasInvigoratingElixir(character) && character.level >= 4;
}

/**
 * Invigorating Elixir counteract check: rank = half level rounded up, modifier = class DC - 10 (the Alchemist's, also as the Dual Class
 * second class: classFeatureOf.ts).
 */
export function getInvigoratingCounteract(character: Character): { rank: number; modifier: number } {
    const dc = calculateClassDCWithConditions(viewForClass(character, 'Alchemist'), ['int']);
    return { rank: getAutoHeightenRank(character.level), modifier: (dc ? dc.value : 10) - 10 };
}

/**
 * @deprecated Not a Player Core rule (Invigorating Elixir counteracts a condition, it does not allow extra
 * elixirs per turn); kept only for API compatibility and no longer shown.
 */
export function getAdditionalElixirsPerTurn(character: Character): number {
    if (hasSupremeInvigoratingElixir(character) && character.level >= 12) {
        return 999; // Unlimited with Quick Alchemy
    }

    if (hasImprovedInvigoratingElixir(character) && character.level >= 8) {
        return 2; // Can drink up to 3 total
    }

    if (hasInvigoratingElixir(character) && character.level >= 4) {
        return 1; // Can drink 2 total
    }

    return 0; // Normal: 1 per turn
}

// ============================================
// MERCIFUL ELIXIR (Level 10)
// ============================================

/**
 * Check if character has Merciful Elixir feat
 * Elixirs can be administered without actions to willing allies
 */
export function hasMercifulElixirAvailable(character: Character): boolean {
    return hasMercifulElixir(character) && character.level >= 10;
}

/**
 * Check if Greater Merciful Elixir is available (Level 14)
 * Can administer elixirs as free action instead of reaction
 */
export function hasGreaterMercifulElixirAvailable(character: Character): boolean {
    return hasGreaterMercifulElixir(character) && character.level >= 14;
}

// ============================================
// FERMENTING LIQUORS (Level 4)
// ============================================

/**
 * Check if character has Fermenting Liquors feat
 * Can create potent alcohol elixirs
 */
export function hasFermentingLiquorsAvailable(character: Character): boolean {
    return hasFermentingLiquors(character) && character.level >= 4;
}

// ============================================
// COMBINE ELIXIRS (Level 6)
// ============================================

/**
 * Check if character has Combine Elixirs feat
 * Can combine two elixirs into one with effects of both
 */
export function hasCombineElixirsAvailable(character: Character): boolean {
    return hasCombineElixirs(character) && character.level >= 6;
}

// ============================================
// IMPROBABLE ELIXIRS (Level 18)
// ============================================

/**
 * Check if character has Improbable Elixirs feat
 * Can create elixirs with random beneficial effects
 */
export function hasImprobableElixirsAvailable(character: Character): boolean {
    return hasImprobableElixirs(character) && character.level >= 18;
}

/**
 * Get random improbable elixir effect
 * This simulates the d1000 table from the feat
 */
export function getImprobableElixirEffect(): string {
    // This would be a random effect
    // For now, return a placeholder
    return 'Random beneficial effect (roll on table)';
}

// ============================================
// ELIXIR CREATION AND USAGE
// ============================================

/**
 * Check if a character can create a specific elixir
 * Takes into account research field restrictions and level requirements
 */
export function canCreateElixir(character: Character, elixirId: string): boolean {
    const availableElixirs = getAvailableElixirs(character);
    return availableElixirs.some(elixir => elixir.id === elixirId);
}

/**
 * Get the action cost to administer an elixir
 * Merciful Elixir: Reaction (or Free with Greater)
 * Normal: 1 Interact action
 */
export function getElixirActionCost(character: Character, targetIsWilling: boolean): string {
    if (targetIsWilling && hasGreaterMercifulElixirAvailable(character)) {
        return 'Free Action';
    }

    if (targetIsWilling && hasMercifulElixirAvailable(character)) {
        return 'Reaction';
    }

    return '1 Action (Interact)';
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get elixir information for UI display
 */
export function getElixirInfo(character: Character) {
    return {
        availableElixirs: getAvailableElixirs(character),
        healingBonus: getElixirHealingBonus(character),
        durationModifier: getElixirDurationModifier(character),
        isExtended: isElixirExtended(character),
        isEternal: isElixirEternal(character),
        additionalPerTurn: getAdditionalElixirsPerTurn(character),
        invigoratingCounteract: getInvigoratingCounteract(character),
        hasInvigoratingElixir: hasInvigoratingElixirAvailable(character),
        hasImprovedInvigoratingElixir: hasImprovedInvigoratingElixir(character),
        hasSupremeInvigoratingElixir: hasSupremeInvigoratingElixir(character),
        hasMercifulElixir: hasMercifulElixirAvailable(character),
        hasGreaterMercifulElixir: hasGreaterMercifulElixirAvailable(character),
        hasCombineElixirs: hasCombineElixirsAvailable(character),
        hasFermentingLiquors: hasFermentingLiquorsAvailable(character),
        hasImprobableElixirs: hasImprobableElixirsAvailable(character),
        actionCostForWilling: getElixirActionCost(character, true),
        actionCostForUnwilling: getElixirActionCost(character, false),
    };
}
