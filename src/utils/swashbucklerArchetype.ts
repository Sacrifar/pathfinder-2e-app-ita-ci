/**
 * Swashbuckler Archetype System
 *
 * Handles Swashbuckler archetype dedication feats for multiclass characters.
 * This system manages:
 * - Swashbuckler Style selection (Battledancer, Braggart, Fencer, Gymnast, Rascal, Wit)
 * - Panache system integration (reuses existing swashbucklerPanache.ts)
 * - Reflex save rank (Evasiveness feat: master)
 * - Speed bonuses (Swashbuckler's Speed feat)
 * - Opportune Riposte reaction
 *
 * Archetype Feats:
 * - Swashbuckler Dedication (Level 2): Style selection, Panache class feature, skill training
 * - Evasiveness (Level 12): Reflex saves proficiency becomes master
 * - Swashbuckler's Riposte (Level 6): Opportune Riposte reaction
 * - Swashbuckler's Speed (Level 8): Speed bonuses with/without panache
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;
import {
    SWASHBUCKLER_STYLES,
    type SwashbucklerStyle,
    type SwashbucklerStyleInfo,
    gainPanache,
    losePanache,
    hasPanache,
} from './swashbucklerPanache';

// ============================================
// SWASHBUCKLER ARCHETYPE STATE TYPE
// ============================================

/**
 * Swashbuckler archetype state for non-swashbuckler characters
 */
export interface SwashbucklerArchetypeState {
    // The selected swashbuckler style (from Swashbuckler Dedication)
    selectedStyle?: SwashbucklerStyle;

    // Feat access tracking
    feats: {
        hasDedication: boolean;      // Swashbuckler Dedication (Level 2)
        hasEvasiveness: boolean;     // Evasiveness (Level 12)
        hasRiposte: boolean;         // Swashbuckler's Riposte (Level 6)
        hasSwashbucklersSpeed: boolean; // Swashbuckler's Speed (Level 8)
    };

    // Proficiency tracking
    proficiencies: {
        swashbucklerDC: {
            trained: boolean;
        };
    };

    // Skill training (from dedication - style skill or choice)
    trainedSkill?: string;

    // Date of last update (for tracking changes)
    lastUpdated?: string;
}

// ============================================
// ARCHETYPE FEAT DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has Swashbuckler Dedication feat
 */
export function hasSwashbucklerDedication(character: Character): boolean {
    return hasEffectiveFeat(character, 'swashbuckler-dedication');
}

/**
 * Check if character has Evasiveness feat (shared archetype feat, level 12; Player Core 2, p. 182)
 * Your proficiency rank for Reflex saves increases to master. The rank itself is applied by the saves recalculation
 * (it reads the feat's subfeatures.proficiencies), not here: no bonus, nothing to do with panache.
 */
export function hasEvasiveness(character: Character): boolean {
    return hasEffectiveFeat(character, 'evasiveness');
}

/**
 * Check if character has Swashbuckler's Riposte feat
 * Opportune Riposte reaction
 */
export function hasSwashbucklersRiposte(character: Character): boolean {
    return hasEffectiveFeat(character, 'swashbuckler\'s-riposte');
}

/**
 * Check if character has Swashbuckler's Speed feat
 * Speed bonuses: +10 ft with panache, +5 ft without
 */
export function hasSwashbucklersSpeed(character: Character): boolean {
    return hasEffectiveFeat(character, 'swashbuckler\'s-speed');
}

/**
 * Check if character is a Swashbuckler archetype (has dedication but is not Swashbuckler class)
 */
export function isSwashbucklerArchetype(character: Character): boolean {
    return hasSwashbucklerDedication(character) && !isSwashbucklerClass(character);
}

/**
 * Check if character is a Swashbuckler class (not archetype)
 */
export function isSwashbucklerClass(character: Character): boolean {
    return hasClassFeatureOf(character, 'Swashbuckler');
}

// ============================================
// ARCHETYPE STATE MANAGEMENT
// ============================================

/**
 * Get the Swashbuckler archetype state for a character
 */
export function getSwashbucklerArchetype(character: Character): SwashbucklerArchetypeState {
    // If character has archetype state, return it
    if (character.swashbucklerArchetype) {
        return character.swashbucklerArchetype;
    }

    // Otherwise, calculate from feats
    const state: SwashbucklerArchetypeState = {
        selectedStyle: undefined, // Will be set from feat choices
        feats: {
            hasDedication: hasSwashbucklerDedication(character),
            hasEvasiveness: hasEvasiveness(character),
            hasRiposte: hasSwashbucklersRiposte(character),
            hasSwashbucklersSpeed: hasSwashbucklersSpeed(character),
        },
        proficiencies: {
            swashbucklerDC: {
                trained: hasSwashbucklerDedication(character),
            },
        },
        trainedSkill: undefined, // Will be set from feat choices
        lastUpdated: new Date().toISOString(),
    };

    return state;
}

/**
 * Initialize Swashbuckler archetype state for a character
 * Called when Swashbuckler Dedication is taken
 */
export function initializeSwashbucklerArchetype(
    character: Character,
    style: SwashbucklerStyle,
    skill?: string
): Character {
    const state: SwashbucklerArchetypeState = {
        selectedStyle: style,
        feats: {
            hasDedication: true,
            hasEvasiveness: false,
            hasRiposte: false,
            hasSwashbucklersSpeed: false,
        },
        proficiencies: {
            swashbucklerDC: {
                trained: true,
            },
        },
        trainedSkill: skill,
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        swashbucklerArchetype: state,
        // Also initialize panache state for archetype characters
        swashbucklerPanache: {
            hasPanache: false,
            encounterOnly: true,
        },
    };
}

/**
 * Update Swashbuckler archetype state (e.g., when gaining additional feats)
 */
export function updateSwashbucklerArchetypeState(
    character: Character
): Character {
    const currentState = getSwashbucklerArchetype(character);

    const newState: SwashbucklerArchetypeState = {
        ...currentState,
        feats: {
            hasDedication: hasSwashbucklerDedication(character),
            hasEvasiveness: hasEvasiveness(character),
            hasRiposte: hasSwashbucklersRiposte(character),
            hasSwashbucklersSpeed: hasSwashbucklersSpeed(character),
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        swashbucklerArchetype: newState,
    };
}

/**
 * Remove Swashbuckler archetype state (e.g., when dedication is removed)
 */
export function removeSwashbucklerArchetype(character: Character): Character {
    const newCharacter = { ...character };
    delete newCharacter.swashbucklerArchetype;
    return newCharacter;
}

// ============================================
// STYLE SELECTION FUNCTIONS
// ============================================

/**
 * Get the selected Swashbuckler style for an archetype character
 */
export function getArchetypeStyle(character: Character): SwashbucklerStyleInfo | undefined {
    const state = getSwashbucklerArchetype(character);
    if (!state.selectedStyle) return undefined;
    return SWASHBUCKLER_STYLES[state.selectedStyle];
}

/**
 * Set the Swashbuckler style for an archetype character
 * Called when selecting the style in Swashbuckler Dedication
 */
export function setArchetypeStyle(
    character: Character,
    style: SwashbucklerStyle,
    skill?: string
): Character {
    const state = getSwashbucklerArchetype(character);
    state.selectedStyle = style;
    state.trainedSkill = skill;
    state.lastUpdated = new Date().toISOString();

    return {
        ...character,
        swashbucklerArchetype: state,
    };
}

// ============================================
// PANACHE INTEGRATION FUNCTIONS
// ============================================

/**
 * Gain panache for archetype character
 * Wrapper around existing gainPanache function
 */
export function archetypeGainPanache(
    character: Character,
    source: string,
    duration: 'end-of-turn' | 'end-of-next-turn' | 'encounter' = 'encounter'
): Character {
    const panacheUpdate = gainPanache(character, source, duration);
    return {
        ...character,
        ...panacheUpdate,
    };
}

/**
 * Lose panache for archetype character
 * Wrapper around existing losePanache function
 */
export function archetypeLosePanache(character: Character): Character {
    const panacheUpdate = losePanache(character);
    return {
        ...character,
        ...panacheUpdate,
    };
}

/**
 * Check if archetype character has panache
 */
export function archetypeHasPanache(character: Character): boolean {
    // Swashbuckler class: the class feature (hasPanache only accepts the class)
    if (hasPanache(character)) return true;
    // Swashbuckler Dedication: «You gain the Panache … class feature»: the state lives in the same field, written by gainPanache
    // (the modal buttons, the situational toggle). Same legacy real-time expiry as hasPanache; deliberately NOT widening hasPanache,
    // which would turn on the class privileges of every multiclass character.
    if (!hasSwashbucklerDedication(character)) return false;
    const panache = character.swashbucklerPanache;
    if (!panache?.hasPanache) return false;
    return !(panache.expiresAt && new Date() > new Date(panache.expiresAt));
}

// ============================================
// BONUS CALCULATIONS
// ============================================

/**
 * Get speed bonus from Swashbuckler's Speed feat
 * +10 ft when you have panache, +5 ft when you don't
 */
export function getSpeedBonus(character: Character): number {
    if (!hasSwashbucklersSpeed(character)) {
        return 0;
    }
    return archetypeHasPanache(character) ? 10 : 5;
}

/**
 * Get all speed bonuses for display
 */
export function getSpeedBonuses(character: Character): {
    fromFeat: number;
    total: number;
    hasPanache: boolean;
} {
    const fromFeat = getSpeedBonus(character);
    const hasP = archetypeHasPanache(character);

    return {
        fromFeat,
        total: fromFeat || (hasP && hasSwashbucklerDedication(character) ? 5 : 0),
        hasPanache: hasP,
    };
}

// ============================================
// RIPOSTE FUNCTION
// ============================================

/**
 * Check if archetype character can use Opportune Riposte
 * Requires Swashbuckler's Riposte feat
 */
export function canUseOpportuneRiposte(character: Character): boolean {
    return hasSwashbucklersRiposte(character);
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

/** Archetype feats (Player Core 2, p. 182; Evasiveness is shared with the Rogue), in level order. */
const ARCHETYPE_FEAT_SLUGS = [
    'swashbuckler-dedication', 'basic-flair', 'finishing-precision', 'advanced-flair',
    'swashbuckler\'s-riposte', 'swashbuckler\'s-speed', 'evasiveness',
];

/** The two archetype feats that grant a swashbuckler class feat. */
const FLAIR_SLUGS = ['basic-flair', 'advanced-flair'];

/**
 * The feats the archetype lists show: the archetype feats taken, in level order, then the swashbuckler class feats obtained
 * through Basic Flair / Advanced Flair (only those: a shared feat such as Reactive Strike taken as a class feat is not the
 * archetype's). A repeated Advanced Flair stays one row per time it was taken.
 */
export function getArchetypeFeatList(character: Character): LoadedFeat[] {
    const seen = new Set<string>();
    const rows: { feat: LoadedFeat; order: number }[] = [];
    for (const entry of getEffectiveFeats(character)) {
        const feat = getFeatById(entry.featId);
        if (!feat) continue;
        const order = ARCHETYPE_FEAT_SLUGS.indexOf(feat.id);
        const granter = entry.grantedBy ? getFeatById(entry.grantedBy)?.id : undefined;
        if (order < 0 && !(granter && FLAIR_SLUGS.includes(granter))) continue;
        // The same entry saved twice (slug and `_id`) is one row
        const key = `${feat.id}|${entry.level}|${entry.slotType ?? entry.source}|${entry.planChoiceId ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ feat, order: order < 0 ? ARCHETYPE_FEAT_SLUGS.length : order });
    }
    return rows.sort((a, b) => a.order - b.order).map(r => r.feat);
}

/**
 * Get Swashbuckler archetype summary for display
 */
export function getArchetypeSummary(character: Character): {
    hasDedication: boolean;
    style?: SwashbucklerStyleInfo;
    feats: string[];
    proficiencies: {
        swashbucklerDC: string;
    };
    panache: {
        hasPanache: boolean;
        source?: string;
    };
    bonuses: {
        speedBonus: number;
    };
} {
    const style = getArchetypeStyle(character);
    const state = getSwashbucklerArchetype(character);

    return {
        hasDedication: hasSwashbucklerDedication(character),
        style: style,
        feats: getArchetypeFeatList(character).map(f => f.name),
        proficiencies: {
            swashbucklerDC: state.proficiencies.swashbucklerDC.trained ? 'trained' : 'untrained',
        },
        panache: {
            hasPanache: archetypeHasPanache(character),
            source: character.swashbucklerPanache?.panacheSource,
        },
        bonuses: {
            speedBonus: getSpeedBonuses(character).total,
        },
    };
}

/**
 * Get available bravado actions for archetype character based on style
 */
export function getAvailableBravadoActions(character: Character): string[] {
    const style = getArchetypeStyle(character);
    if (!style) return [];

    return style.bravadoActions;
}
