/**
 * Guardian Taunt System
 *
 * Guardians use the Taunt action to draw enemy aggression and protect allies.
 * Key systems:
 * - Taunt: Draw enemy focus, imposing -1 penalty (-2 with Bodyguard vs charge)
 * - Bodyguard: Select one ally as your charge for increased taunt penalty
 * - Group Taunt: Taunt up to 3 enemies at once
 * - Guardian's Aegis: Shield bonuses and protective effects
 * - Stances: Covering Stance, Hampering Stance
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getEffectiveFeats } from './featSlotUsage';
import { hasFighterStance } from './fighterStanceSystem';
import { getAlteredWornArmor } from './armorAlterations';
import { armorBreakKey, hasArmorBreakActive } from './armorBreak';
import { hasArmorBreak, hasShieldSalvation } from './guardianSimpleFeats';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { keepEquippedDefenseItem } from './defenseEquip';
import { dropTakeCoverWhenLowered, isShieldRaised, lowestShieldHp } from './shieldStats';
import { isArmorSuppressedByForm } from './acSuppression';
import { clearOtherStances, endStance } from './stanceState';

export { hasArmorBreakActive };

// ============================================
// TAUNT DATA TYPES
// ============================================

export interface TauntedEnemy {
    targetId: string;  // ID or nickname of creature
    targetName?: string;  // Display name
    penalty: number;  // -1 normally, -2 with Bodyguard vs charge
    startedAt: string;  // ISO timestamp
}

export interface GuardianTauntState {
    activeTaunts: TauntedEnemy[];
    maxTaunts: number;  // 1 default, 3 with Group Taunt
    bodyguardChargeId?: string;  // Selected charge ally ID
    bodyguardChargeName?: string;  // Charge ally name
    shieldBonusActive: boolean;  // Guardian's Aegis active
    shieldBonusValue: number;  // Shield bonus amount
    activeStance?: string;  // Active stance ID
    shieldSalvationUsed: boolean;  // Shield Salvation used today
    savedShieldKeys?: string[];
    armorBreakActive: boolean;  // Armor Break active
    brokenArmorKeys?: string[];
}

// ============================================
// TRANSLATIONS
// ============================================

export const TAUNT_TRANSLATIONS = {
    // Tab titles
    taunt: {
        en: 'Taunt',
        it: 'Provocazione'
    },
    aegis: {
        en: "Guardian's Aegis",
        it: 'Egida del Guardiano'
    },
    feats: {
        en: 'Feats',
        it: 'Talenti'
    },
    overview: {
        en: 'Overview',
        it: 'Panoramica'
    },

    // Taunt system
    activeTaunts: {
        en: 'Active Taunts',
        it: 'Provocazioni Attive'
    },
    noActiveTaunts: {
        en: 'No active taunts',
        it: 'Nessuna provocazione attiva'
    },
    maxTaunts: {
        en: 'Max Taunts',
        it: 'Max Provocazioni'
    },
    bodyguardCharge: {
        en: "Bodyguard's Charge",
        it: 'Protetto della Guardia del Corpo'
    },
    noChargeSelected: {
        en: 'No charge selected',
        it: 'Nessun protetto selezionato'
    },
    selectCharge: {
        en: 'Select Charge',
        it: 'Seleziona Protetto'
    },
    changeCharge: {
        en: 'Change Charge',
        it: 'Cambia Protetto'
    },
    clearAllTaunts: {
        en: 'Clear All Taunts',
        it: 'Cancella Tutte le Provocazioni'
    },

    // Aegis system
    guardianAegis: {
        en: "Guardian's Aegis",
        it: 'Egida del Guardiano'
    },
    shieldBonus: {
        en: 'Shield Bonus',
        it: 'Bonus Scudo'
    },
    activeStance: {
        en: 'Active Stance',
        it: 'Posizione Attiva'
    },
    noActiveStance: {
        en: 'No active stance',
        it: 'Nessuna posizione attiva'
    },
    coveringStance: {
        en: 'Covering Stance',
        it: 'Posizione Protettiva'
    },
    hamperingStance: {
        en: 'Hampering Stance',
        it: 'Posizione Intralciante'
    },

    // Shield abilities
    shieldSalvation: {
        en: 'Shield Salvation',
        it: 'Salvezza dello Scudo'
    },
    shieldSalvationUsed: {
        en: 'Used today (resets at daily preparations)',
        it: 'Usato oggi (si resetta ai preparativi giornalieri)'
    },
    shieldSalvationAvailable: {
        en: 'Available',
        it: 'Disponibile'
    },
    armorBreak: {
        en: 'Armor Break',
        it: 'Spezzare l\'Armatura'
    },
    armorBreakActive: {
        en: 'Armor armor is broken (retain bulwark bonus -1)',
        it: 'L\'armatura è Rotta (mantieni bonus baluardo -1)'
    },

    // Taunt details
    targetName: {
        en: 'Target',
        it: 'Bersaglio'
    },
    penalty: {
        en: 'Penalty',
        it: 'Penalità'
    },
    duration: {
        en: 'Duration',
        it: 'Durata'
    },
    removeTaunt: {
        en: 'Remove',
        it: 'Rimuovi'
    },
    addTaunt: {
        en: 'Add Taunt',
        it: 'Aggiungi Provocazione'
    },
    tauntTarget: {
        en: 'Taunt Target',
        it: 'Provoca Bersaglio'
    },

    // Descriptions
    tauntDescription: {
        en: 'Taunt draws enemy focus, imposing penalties against your allies. With Bodyguard, the penalty increases to -2 against your charge.',
        it: 'La Provocazione attira l\'attenzione dei nemici, imponendo penalità contro i tuoi alleati. Con Guardia del Corpo, la penalità aumenta a -2 contro il tuo protetto.'
    },
    aegisDescription: {
        en: 'Guardian\'s Aegis provides protective bonuses through shield and armor abilities.',
        it: 'L\'Egida del Guardiano fornisce bonus protettivi attraverso abilità di scudo e armatura.'
    },
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if character has the Bodyguard feat
 */
export function hasBodyguardFeat(character: Character): boolean {
    return getEffectiveFeats(character).some(f =>
        f.featId === 'bodyguard' ||
        f.featId === 'hLchognQOno3KWr1'
    );
}

/**
 * Check if character has the Group Taunt feat
 */
export function hasGroupTauntFeat(character: Character): boolean {
    return getEffectiveFeats(character).some(f =>
        f.featId === 'group-taunt' ||
        f.featId === 'i991vEx2T7y5L6Ke'
    );
}

/**
 * Get the maximum number of taunts allowed
 */
export function getMaxTaunts(character: Character): number {
    if (hasGroupTauntFeat(character)) {
        return 3;
    }
    return 1;
}

/**
 * Penalty a taunted enemy takes: -1, or -2 against the Bodyguard charge (an ally, not the enemy).
 * `againstCharge` tells whether the enemy is acting against the charge (attacking it or targeting it).
 */
export function getTauntPenalty(character: Character, targetId: string, againstCharge = false): number {
    const taunted = character.guardianTaunt?.activeTaunts?.find(t => t.targetId === targetId);
    if (!taunted) return 0;
    if (againstCharge && character.guardianTaunt?.bodyguardChargeId && hasBodyguardFeat(character)) return -2;
    return taunted.penalty;
}

/**
 * Check if a specific creature is currently taunted
 */
export function isCreatureTaunted(character: Character, targetId: string): boolean {
    const tauntState = character.guardianTaunt;
    if (!tauntState || !tauntState.activeTaunts) return false;

    return tauntState.activeTaunts.some(t => t.targetId === targetId);
}

/** Keep the chosen target, even on a timestamp tie. The first of equally old enemies leaves first. */
export function oldestOtherTaunt(taunts: TauntedEnemy[], targetId: string): TauntedEnemy | undefined {
    let oldest: TauntedEnemy | undefined;
    for (const taunt of taunts) {
        if (taunt.targetId !== targetId && (!oldest || Date.parse(taunt.startedAt) < Date.parse(oldest.startedAt))) oldest = taunt;
    }
    return oldest;
}

/** Add a new taunted enemy */
export function addTaunt(
    character: Character,
    targetId: string,
    targetName?: string
): Character {
    const maxTaunts = getMaxTaunts(character);
    const tauntState = character.guardianTaunt || {
        activeTaunts: [],
        maxTaunts: maxTaunts,
        shieldBonusActive: false,
        shieldBonusValue: 0,
        shieldSalvationUsed: false,
        armorBreakActive: false,
    };

    const activeTaunts = [...(tauntState.activeTaunts ?? [])];
    const index = activeTaunts.findIndex(t => t.targetId === targetId);
    const startedAt = new Date().toISOString();
    if (index >= 0) {
        const previous = activeTaunts[index];
        activeTaunts[index] = { ...previous, targetName: targetName || previous.targetName, startedAt };
    }
    else activeTaunts.push({ targetId, targetName: targetName || targetId, penalty: -1, startedAt });

    // The limit may have dropped since the last action.
    while (activeTaunts.length > maxTaunts) {
        const oldest = oldestOtherTaunt(activeTaunts, targetId);
        activeTaunts.splice(oldest ? activeTaunts.indexOf(oldest) : -1, 1);
    }

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            maxTaunts,
            activeTaunts,
        },
    };
}

/**
 * Remove a taunted enemy
 */
export function removeTaunt(character: Character, targetId: string): Character {
    const tauntState = character.guardianTaunt;
    if (!tauntState || !tauntState.activeTaunts) return character;

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            activeTaunts: tauntState.activeTaunts.filter(t => t.targetId !== targetId),
        },
    };
}

/**
 * Clear all taunts
 */
export function clearAllTaunts(character: Character): Character {
    const tauntState = character.guardianTaunt;
    if (!tauntState?.activeTaunts?.length) return character;

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            activeTaunts: [],
        },
    };
}

/**
 * Set the bodyguard charge
 */
export function setBodyguardCharge(
    character: Character,
    chargeId: string,
    chargeName?: string
): Character {
    const tauntState = character.guardianTaunt || {
        activeTaunts: [],
        maxTaunts: getMaxTaunts(character),
        shieldBonusActive: false,
        shieldBonusValue: 0,
        shieldSalvationUsed: false,
        armorBreakActive: false,
    };

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            bodyguardChargeId: chargeId,
            bodyguardChargeName: chargeName || chargeId,
        },
    };
}

/**
 * Remove the bodyguard charge
 */
export function removeBodyguardCharge(character: Character): Character {
    const tauntState = character.guardianTaunt;
    if (!tauntState) return character;

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            bodyguardChargeId: undefined,
            bodyguardChargeName: undefined,
        },
    };
}

export function activateStance(character: Character, stanceId: string): Character {
    const tauntState = character.guardianTaunt || {
        activeTaunts: [],
        maxTaunts: getMaxTaunts(character),
        shieldBonusActive: false,
        shieldBonusValue: 0,
        shieldSalvationUsed: false,
        armorBreakActive: false,
    };

    return {
        ...clearOtherStances(character, stanceId),
        guardianTaunt: {
            ...tauntState,
            activeStance: stanceId,
        },
    };
}

/**
 * Deactivate current stance
 */
export function deactivateStance(character: Character): Character {
    const state = character.guardianTaunt;
    if (!state) return character;
    if (state.activeStance) return endStance(character, state.activeStance);
    return { ...character, guardianTaunt: { ...state } };
}

/**
 * Check if character has Shield Salvation feat
 */
export function hasShieldSalvationFeat(character: Character): boolean {
    return hasShieldSalvation(character);
}

function shieldKey(character: Character) {
    return getEquippedShieldEntry(character)?.instanceId ?? character.equippedShield;
}

export function shieldSalvationSpent(character: Character): boolean {
    const key = shieldKey(character);
    const state = character.guardianTaunt;
    return !!key && (state?.savedShieldKeys?.includes(key) ?? !!state?.shieldSalvationUsed);
}

export function canSaveShield(character: Character): boolean {
    return !!character.equippedShield && hasShieldSalvation(character) && isShieldRaised(character)
        && !shieldSalvationSpent(character) && lowestShieldHp(character) === 0;
}

/**
 * The player declares a destructive Shield Block. Ordinary HP edits are not blocks.
 */
export function useShieldSalvation(character: Character): Character {
    if (!canSaveShield(character)) return character;
    const c = getEquippedShieldEntry(character) ? character : keepEquippedDefenseItem(character, 'shield');
    const key = shieldKey(c)!;
    return dropTakeCoverWhenLowered({
        ...c,
        shieldState: { ...c.shieldState, currentHp: 1, raised: false },
        guardianTaunt: { ...c.guardianTaunt, shieldSalvationUsed: true,
            savedShieldKeys: [...(c.guardianTaunt?.savedShieldKeys ?? []), key] },
    });
}

/**
 * Reset Shield Salvation (call during daily preparations)
 */
export function resetShieldSalvation(character: Character, heldOnly = false): Character {
    const tauntState = character.guardianTaunt;
    if (!tauntState?.shieldSalvationUsed) return character;
    const key = shieldKey(character);
    const savedShieldKeys = heldOnly ? (tauntState.savedShieldKeys ?? []).filter(k => k !== key) : [];

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            shieldSalvationUsed: savedShieldKeys.length > 0,
            savedShieldKeys,
        },
    };
}

export function canActivateArmorBreak(character: Character): boolean {
    const { current, max } = character.hitPoints;
    return max > 0 && current * 2 <= max && hasArmorBreak(character) && guardianArmorApplies(character)
        && !isArmorSuppressedByForm(character) && !hasArmorBreakActive(character)
        && character.championData?.sacrificedArmorId !== character.equippedArmor;
}

/**
 * Activate Armor Break
 */
export function activateArmorBreak(character: Character): Character {
    if (!canActivateArmorBreak(character)) return character;
    if (!getEquippedArmorEntry(character)) character = keepEquippedDefenseItem(character, 'armor');
    const key = armorBreakKey(character)!;
    return {
        ...character,
        guardianTaunt: {
            ...character.guardianTaunt,
            armorBreakActive: true,
            brokenArmorKeys: [...(character.guardianTaunt?.brokenArmorKeys ?? []), key],
        },
    };
}

/**
 * Deactivate Armor Break
 */
export function deactivateArmorBreak(character: Character): Character {
    const tauntState = character.guardianTaunt;
    if (!tauntState || !hasArmorBreakActive(character)) return character;
    const key = armorBreakKey(character);
    const brokenArmorKeys = (tauntState.brokenArmorKeys ?? []).filter(k => k !== key);

    return {
        ...character,
        guardianTaunt: {
            ...tauntState,
            armorBreakActive: brokenArmorKeys.length > 0,
            brokenArmorKeys,
        },
    };
}

/**
 * Get Guardian's Armor resistance value
 */
export function getGuardianArmorResistance(character: Character): number {
    // Base: 1 + half level
    const baseResistance = 1 + Math.floor(character.level / 2);

    // Level 20 feat Unyielding Force increases to 6 + half level
    const hasUnyieldingForce = getEffectiveFeats(character).some(f =>
        f.featId === 'unyielding-force' ||
        f.featId === 'kMB1fIU6SVbHUgXn'
    );

    if (hasUnyieldingForce) {
        return 6 + Math.floor(character.level / 2);
    }

    return baseResistance;
}

/**
 * Check if Guardian's Armor resistance applies (needs medium or heavy armor)
 */
export function guardianArmorApplies(character: Character): boolean {
    // Check if wearing medium or heavy armor
    if (!character.equippedArmor) return false;

    const armorData = getAlteredWornArmor(character);
    if (!armorData) return false;

    return armorData.category === 'medium' || armorData.category === 'heavy';
}

/**
 * Get covering stance details
 */
export function getCoveringStanceDetails() {
    return {
        id: 'covering-stance',
        name: 'Covering Stance',
        nameIt: 'Posizione Protettiva',
        description: 'At the end of each of your turns while in this stance, choose one adjacent ally to gain lesser cover until the start of your next turn.',
        descriptionIt: 'Alla fine di ognuno dei tuoi turni mentre sei in questa posizione, scegli un alleato adiacente per concedergli copertura minore fino all\'inizio del tuo prossimo turno.',
        level: 2,
        traits: ['stance', 'guardian'],
    };
}

/**
 * Get hampering stance details
 */
export function getHamperingStanceDetails() {
    return {
        id: 'hampering-stance',
        name: 'Hampering Stance',
        nameIt: 'Posizione Intralciante',
        description: 'While in this stance, squares in a 5-foot emanation are difficult terrain for your enemies.',
        descriptionIt: 'Mentre sei in questa posizione, i quadrati in un\'emanazione di 1,5 m sono terreno difficile per i tuoi nemici.',
        level: 2,
        traits: ['stance', 'aura', 'guardian'],
    };
}

/**
 * Get active stance details
 */
export function getActiveStanceDetails(character: Character) {
    const stanceId = character.guardianTaunt?.activeStance;
    // A saved stance whose feat is not effective now is ignored, never cleared (QA 01-07)
    if (!stanceId || !hasFighterStance(character, stanceId)) return null;

    if (stanceId === 'covering-stance') {
        return getCoveringStanceDetails();
    }
    if (stanceId === 'hampering-stance') {
        return getHamperingStanceDetails();
    }

    return null;
}

/**
 * Calculate armor resistance for display
 */
export function getArmorResistanceDisplay(character: Character): {
    applies: boolean;
    value: number;
    label: string;
    labelIt: string;
} {
    const applies = guardianArmorApplies(character);
    const value = getGuardianArmorResistance(character);

    return {
        applies,
        value,
        label: applies
            ? `Resistance ${value} to physical damage`
            : 'Requires medium or heavy armor',
        labelIt: applies
            ? `Resistenza ${value} ai danni fisici`
            : 'Richiede armatura media o pesante',
    };
}

/**
 * Check if character is a Guardian
 */
export function isGuardian(character: Character): boolean {
    // Dual Class: the Guardian may be the second class
    return hasClassFeatureOf(character, 'Guardian');
}

/**
 * Initialize Guardian state for a new Guardian character
 */
export function initializeGuardianState(character: Character): Character {
    if (!isGuardian(character)) {
        return character;
    }

    if (!character.guardianTaunt) {
        return {
            ...character,
            guardianTaunt: {
                activeTaunts: [],
                maxTaunts: 1,
                bodyguardChargeId: undefined,
                bodyguardChargeName: undefined,
                shieldBonusActive: false,
                shieldBonusValue: 0,
                activeStance: undefined,
                shieldSalvationUsed: false,
                armorBreakActive: false,
            },
        };
    }

    return character;
}
