/**
 * Fighter Stance System
 *
 * Fighters have access to various combat stances that provide passive benefits
 * while active. Stances typically last for 1 minute and can be switched during combat.
 *
 * Il testo delle posizioni segue i talenti Foundry pf2e. Le posizioni sono
 * attivabili (toggle self:stance:<slug>) ma la maggior parte non ha numeri calcolati.
 */

import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { clearOtherStances, endStance } from './stanceState';
import { activeFusion } from './fuseStance';
import { getFeatById } from '../data/pf2e-loader';

// ============================================
// FIGHTER STANCE DATA
// ============================================

export interface FighterStance {
    id: string;
    featId: string;
    name: string;
    nameIt: string;
    level: number;
    description: string;
    descriptionIt: string;
    benefits: string[]; // Array of benefit descriptions
    benefitsIt: string[];
}

// All Fighter stances (testo conforme ai talenti Foundry pf2e; nessun effetto calcolato automaticamente tranne dove indicato)
export const FIGHTER_STANCES: Record<string, FighterStance> = {
    'point-blank-stance': {
        id: 'point-blank-stance',
        featId: 'point-blank-stance',
        name: 'Point Blank Stance',
        nameIt: 'Posizione da Tiro Ravvicinato',
        level: 1,
        description: 'With a ranged volley weapon you don\'t take the volley trait penalty to attack rolls. With a ranged weapon without volley you gain a +2 circumstance bonus to damage rolls against targets within the weapon\'s first range increment.',
        descriptionIt: 'Con un\'arma a distanza con il tratto parabola non subisci la penalità ai tiri per colpire del tratto parabola. Con un\'arma a distanza senza parabola ottieni +2 di bonus circostanziale ai tiri di danno contro bersagli entro il primo incremento di gittata dell\'arma.',
        benefits: ['No volley penalty with volley weapons', '+2 circumstance to damage with non-volley ranged weapons in the first range increment'],
        benefitsIt: ['Nessuna penalità di parabola con armi con parabola', '+2 circostanziale ai danni con armi a distanza senza parabola entro il primo incremento di gittata'],
    },
    'impassable-wall-stance': {
        id: 'impassable-wall-stance',
        featId: 'impassable-wall-stance',
        name: 'Impassable Wall Stance',
        nameIt: 'Posizione del Muro Invalicabile',
        level: 8,
        description: 'When you critically hit with a Reactive Strike triggered by a move action, you disrupt that move action.',
        descriptionIt: 'Quando colpisci con un critico con un Colpo Reattivo innescato da un\'azione di movimento, interrompi quell\'azione di movimento.',
        benefits: ['Critical Reactive Strike disrupts move actions'],
        benefitsIt: ['Colpo Reattivo critico interrompe le azioni di movimento'],
    },
    'ricochet-stance-fighter': {
        id: 'ricochet-stance-fighter',
        featId: 'ricochet-stance-fighter',
        name: 'Ricochet Stance (Fighter)',
        nameIt: 'Posizione da Rimbalzo (Guerriero)',
        level: 6,
        description: 'Thrown weapons used in a ranged Strike dealing bludgeoning or slashing damage immediately return to your hand (you must be within the range increment and have a free hand).',
        descriptionIt: 'Le armi da lancio usate in un Colpo a distanza che infligge danno contundente o tagliente tornano subito nella tua mano (devi essere entro l\'incremento di gittata e avere una mano libera).',
        benefits: ['Thrown bludgeoning/slashing weapons return to hand'],
        benefitsIt: ['Armi da lancio contundenti/taglienti tornano in mano'],
    },
    'mobile-shot-stance': {
        id: 'mobile-shot-stance',
        featId: 'mobile-shot-stance',
        name: 'Mobile Shot Stance',
        nameIt: 'Posizione da Tiro in Movimento',
        level: 8,
        description: 'Your ranged Strikes don\'t trigger Reactive Strike or other reactions triggered by a ranged attack. If you have Reactive Strike, you can use it with a loaded ranged weapon against a creature within 5 feet.',
        descriptionIt: 'I tuoi Colpi a distanza non innescano Colpo Reattivo né altre reazioni innescate da un attacco a distanza. Con Colpo Reattivo puoi usarlo con un\'arma a distanza carica contro una creatura entro 1,5 m.',
        benefits: ['Ranged Strikes don\'t trigger Reactive Strike'],
        benefitsIt: ['I Colpi a distanza non innescano Colpo Reattivo'],
    },
    'disarming-stance': {
        id: 'disarming-stance',
        featId: 'disarming-stance',
        name: 'Disarming Stance',
        nameIt: 'Posizione da Disarmo',
        level: 6,
        description: '+1 circumstance bonus to Athletics checks to Disarm and +2 circumstance bonus to your Reflex DC against checks to Disarm you; you can Disarm creatures up to two sizes larger than you.',
        descriptionIt: '+1 di bonus circostanziale alle prove di Atletica per Disarmare e +2 di bonus circostanziale alla tua CD su Riflessi contro le prove per Disarmarti; puoi Disarmare creature fino a due taglie più grandi di te.',
        benefits: ['+1 circumstance to Athletics to Disarm', '+2 circumstance to Reflex DC vs. Disarm', 'Disarm up to two sizes larger'],
        benefitsIt: ['+1 circostanziale ad Atletica per Disarmare', '+2 circostanziale alla CD su Riflessi contro Disarmare', 'Disarmi fino a due taglie più grandi'],
    },
    'disruptive-stance': {
        id: 'disruptive-stance',
        featId: 'disruptive-stance',
        name: 'Disruptive Stance',
        nameIt: 'Posizione del Disturbatore',
        level: 10,
        description: 'You can use Reactive Strike when a creature within reach uses a concentrate action (in addition to manipulate and move). You disrupt a triggering concentrate or manipulate action if your Strike hits, not only on a critical hit.',
        descriptionIt: 'Puoi usare Colpo Reattivo quando una creatura entro portata usa un\'azione di concentrazione (oltre a maneggiare e movimento). Interrompi l\'azione di concentrazione o maneggiare se il Colpo va a segno, non solo con un critico.',
        benefits: ['Reactive Strike also on concentrate actions', 'Disrupt on any hit'],
        benefitsIt: ['Colpo Reattivo anche contro azioni di concentrazione', 'Interruzione con qualsiasi colpo a segno'],
    },
    'lunging-stance': {
        id: 'lunging-stance',
        featId: 'lunging-stance',
        name: 'Lunging Stance',
        nameIt: 'Posizione d\'Allungo',
        level: 12,
        description: 'You can use Reactive Strike against a creature outside your reach but within the reach you would have with Lunge. If you do, you increase your range with the Strike by 5 feet.',
        descriptionIt: 'Puoi usare Colpo Reattivo contro una creatura fuori dalla tua portata ma entro la portata che avresti con Allungo, aumentando di 1,5 m la portata del Colpo.',
        benefits: ['Reactive Strike up to Lunge reach'],
        benefitsIt: ['Colpo Reattivo fino alla portata di Allungo'],
    },
    'multishot-stance': {
        id: 'multishot-stance',
        featId: 'multishot-stance',
        name: 'Multishot Stance',
        nameIt: 'Posizione da Tiro Multiplo',
        level: 16,
        description: 'Your Double Shot penalty is reduced to –1 (–2 with Triple Shot making three Strikes). If you move from your position, the stance ends.',
        descriptionIt: 'La penalità di Tiro Doppio è ridotta a –1 (–2 con Tiro Triplo per tre Colpi). Se ti muovi dalla tua posizione, la posizione termina.',
        benefits: ['Double Shot penalty –1 (–2 with Triple Shot)'],
        benefitsIt: ['Penalità di Tiro Doppio –1 (–2 con Tiro Triplo)'],
    },
    'everstand-stance': {
        id: 'everstand-stance',
        featId: 'everstand-stance',
        name: 'Everstand Stance',
        nameIt: 'Posizione Incrollabile',
        level: 1,
        description: "Requirements: you are wielding a shield. You brace your shield with both hands. In this stance you wield the shield with both hands: the weapon damage die of the shield's boss or spikes increases by one step, and the shield's Hardness increases by 2 when using the Shield Block reaction.",
        descriptionIt: "Requisiti: impugni uno scudo. Rinforzi lo scudo con entrambe le mani. In questa posizione impugni lo scudo con due mani: il dado di danno dell'umbone o della chiodatura dello scudo aumenta di un grado e la Durezza dello scudo aumenta di 2 quando usi la reazione Parare con lo Scudo.",
        benefits: [
            'Boss/spikes damage die +1 step',
            'Shield Hardness +2 when using Shield Block',
        ],
        benefitsIt: [
            "Dado di danno di umbone/chiodatura +1 grado",
            'Durezza dello scudo +2 usando Parare con lo Scudo',
        ],
    },
};

// ============================================
// STANCE DETECTION
// ============================================

/**
 * Get all stance feats the character has
 */
export function getFighterStanceFeats(character: Character): string[] {
    const stanceFeatIds = Object.keys(FIGHTER_STANCES);
    return getEffectiveFeats(character)
        .filter(feat => stanceFeatIds.includes(feat.featId))
        .map(feat => feat.featId);
}

/**
 * Check if character has a specific stance
 */
export function hasFighterStance(character: Character, stanceId: string): boolean {
    // Slug or Foundry _id; effective feats only (level and free-archetype slots)
    return getEffectiveFeats(character).some(feat => feat.featId === stanceId || getFeatById(feat.featId)?.id === stanceId);
}

/**
 * Get the active stance from character state. The saved id is only IGNORED (never cleared: builder-mode invariant) while the character has no
 * effective feat for it (level lowered below the feat, Free Archetype off), so it comes back when the feat is effective again (QA 01-07).
 */
export function getActiveFighterStance(character: Character): string | null {
    const saved = character.activeFighterStance || null;
    return saved && hasFighterStance(character, saved) ? saved : null;
}

/**
 * Check if a stance is currently active
 */
export function isStanceActive(character: Character, stanceId: string): boolean {
    return getActiveFighterStance(character) === stanceId || !!activeFusion(character)?.parts.some(s => s.id === stanceId);
}

/**
 * Everstand Stance is active and a shield is equipped (requirement of the stance)
 */
export function isEverstandBraced(character: Character): boolean {
    return isStanceActive(character, 'everstand-stance') && !!character.equippedShield;
}

/** Hardness bonus of the equipped shield when using Shield Block in Everstand Stance */
export const EVERSTAND_HARDNESS_BONUS = 2;

// ============================================
// STANCE STATE MANAGEMENT
// ============================================

/**
 * Set the active stance for a Fighter
 */
export function setActiveFighterStance(
    character: Character,
    stanceId: string | null
): Character {
    // Validate that the character has this stance feat
    if (stanceId && !hasFighterStance(character, stanceId)) {
        throw new Error(`Character does not have stance feat: ${stanceId}`);
    }

    if (!stanceId) return clearActiveFighterStance(character);
    return {
        ...clearOtherStances(character, stanceId),
        activeFighterStance: stanceId,
    };
}

/**
 * Clear the active stance
 */
export function clearActiveFighterStance(character: Character): Character {
    return character.activeFighterStance ? endStance(character, character.activeFighterStance) : character;
}

// ============================================
// STANCE BENEFITS
// ============================================

/**
 * Get the stance data for a specific stance ID
 */
export function getStanceData(stanceId: string): FighterStance | null {
    return FIGHTER_STANCES[stanceId] || null;
}

/**
 * Get active stance data
 */
export function getActiveStanceData(character: Character): FighterStance | null {
    const activeStance = getActiveFighterStance(character);
    if (!activeStance) return null;
    return getStanceData(activeStance);
}

/**
 * Get all available stances for a character
 */
export function getAvailableStances(character: Character): FighterStance[] {
    const stanceFeats = getFighterStanceFeats(character);
    return stanceFeats
        .map(featId => FIGHTER_STANCES[featId])
        .filter(stance => stance !== undefined);
}

/**
 * Check if character is in any stance
 */
export function isInAnyStance(character: Character): boolean {
    return getActiveFighterStance(character) !== null;
}

/**
 * Get stance bonus information for display
 */
export interface StanceBonusInfo {
    stanceId: string | null;
    stanceName: string;
    stanceNameIt: string;
    benefits: string[];
    benefitsIt: string[];
    isActive: boolean;
}

/**
 * Get stance bonus info for UI display
 */
export function getStanceBonusInfo(character: Character): StanceBonusInfo | null {
    const activeStance = getActiveStanceData(character);
    if (!activeStance) return null;

    return {
        stanceId: activeStance.id,
        stanceName: activeStance.name,
        stanceNameIt: activeStance.nameIt,
        benefits: activeStance.benefits,
        benefitsIt: activeStance.benefitsIt,
        isActive: true,
    };
}

/**
 * Get all stance bonuses (including active stance)
 */
export function getAllStanceBonuses(character: Character): StanceBonusInfo[] {
    const availableStances = getAvailableStances(character);
    const activeStanceId = getActiveFighterStance(character);

    return availableStances.map(stance => ({
        stanceId: stance.id,
        stanceName: stance.name,
        stanceNameIt: stance.nameIt,
        benefits: stance.benefits,
        benefitsIt: stance.benefitsIt,
        isActive: stance.id === activeStanceId,
    }));
}

/** Point Blank Stance: l'arma volley non subisce la penalità del tratto volley. */
export function ignoresVolleyTraitPenalty(character: Character): boolean {
    return isStanceActive(character, 'point-blank-stance');
}

/** Disarming Stance: +1 circostanziale ad Atletica per Disarmare. */
export function getDisarmingStanceBonus(character: Character): number {
    return isStanceActive(character, 'disarming-stance') ? 1 : 0;
}
