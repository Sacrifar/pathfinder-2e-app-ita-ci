/**
 * Summoner Eidolon System
 *
 * The Summoner's Eidolon is their core class feature, a powerful otherworldly
 * entity that manifests to fight alongside them.
 *
 * Key Features:
 * - Eidolon types (Angel, Demon, Elemental, Fey, Dragon, ecc.)
 * - Shared HP pool and actions
 * - Evolution feats for customization
 * - Link spells and shared abilities
 */

import { lookupBySpecialization, getSelectedSpecializationIds, specializationKeys } from './specializationKeys';
import { getSpecializationById, getSpecializationsForClass } from '../data/classSpecializations';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getActiveFeats } from './featSlotUsage';
import { viewForClass } from './classFeatureOf';
import { getDedicationEidolon } from './summonerDedication';

// ============================================
// EIDOLON TYPES
// ============================================

// Ooze: arcana secondo Impossible Magic (il rule element Foundry dice occult per errore).
// Tipi Remaster (Summoner Core). Tradizione da Foundry (flags.system.eidolon.tradition);
// il Drago la sceglie (arcana/divina/occulta/primale), quindi qui resta vuota.
export type EidolonType = 'aberrant' | 'angel' | 'anger-phantom' | 'beast' | 'construct' | 'demon' | 'devotion-phantom' | 'dragon' | 'elemental' | 'fey' | 'ooze' | 'plant' | 'psychopomp' | 'swarm' | 'undead';

export interface EidolonTypeInfo {
    id: EidolonType;
    name: string;
    nameIt: string;
    description?: string;
    descriptionIt?: string;
    tradition: string;      // Tradizione dell'eidolon ('' se scelta dal giocatore)
}

export const EIDOLON_TYPES: Record<EidolonType, EidolonTypeInfo> = {
    'aberrant': { id: 'aberrant', name: 'Aberrant Eidolon', nameIt: 'Eidolon Aberrante', tradition: 'occult' },
    'angel': { id: 'angel', name: 'Angel Eidolon', nameIt: 'Eidolon Angelo', tradition: 'divine' },
    'anger-phantom': { id: 'anger-phantom', name: 'Anger Phantom Eidolon', nameIt: 'Eidolon Fantasma dell\'Ira', tradition: 'occult' },
    'beast': { id: 'beast', name: 'Beast Eidolon', nameIt: 'Eidolon Bestia', tradition: 'primal' },
    'construct': { id: 'construct', name: 'Construct Eidolon', nameIt: 'Eidolon Costrutto', tradition: 'arcane' },
    'demon': { id: 'demon', name: 'Demon Eidolon', nameIt: 'Eidolon Demone', tradition: 'divine' },
    'devotion-phantom': { id: 'devotion-phantom', name: 'Devotion Phantom Eidolon', nameIt: 'Eidolon Fantasma della Devozione', tradition: 'occult' },
    'dragon': { id: 'dragon', name: 'Dragon Eidolon', nameIt: 'Eidolon Drago', tradition: '' },
    'elemental': { id: 'elemental', name: 'Elemental Eidolon', nameIt: 'Eidolon Elementale', tradition: 'primal' },
    'fey': { id: 'fey', name: 'Fey Eidolon', nameIt: 'Eidolon Fatato', tradition: 'primal' },
    'ooze': { id: 'ooze', name: 'Ooze Eidolon', nameIt: 'Eidolon Melma', tradition: 'arcane' },
    'plant': { id: 'plant', name: 'Plant Eidolon', nameIt: 'Eidolon Vegetale', tradition: 'primal' },
    'psychopomp': { id: 'psychopomp', name: 'Psychopomp Eidolon', nameIt: 'Eidolon Psicopompo', tradition: 'divine' },
    'swarm': { id: 'swarm', name: 'Swarm Eidolon', nameIt: 'Eidolon Sciame', tradition: 'primal' },
    'undead': { id: 'undead', name: 'Undead Eidolon', nameIt: 'Eidolon Non Morto', tradition: 'divine' },
};

// ============================================
// EIDOLON STATE MANAGEMENT
// ============================================

/**
 * Tipo di eidolon scelto dal personaggio: dalla classe (classSpecializationId) o dalla Dedizione dell'Evocatore.
 */
export function getEidolonType(character: Character): EidolonTypeInfo | undefined {
    const dedication = getDedicationEidolon(character);
    if (dedication) return dedication.template ? EIDOLON_TYPES[dedication.template.id as EidolonType] : undefined;
    const summoner = viewForClass(character, 'Summoner'); // Dual Class: the Summoner may be the second class
    const found = lookupBySpecialization(summoner, EIDOLON_TYPES as Record<string, EidolonTypeInfo>);
    if (!found) return undefined;
    const id = getSelectedSpecializationIds(summoner)[0];
    const spec = id ? getSpecializationById(id) : null;
    return spec ? { ...found, description: spec.description, descriptionIt: spec.descriptionIt } : found;
}

const firstSentence = (text: string): string => text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text;

/**
 * Tutti i tipi di eidolon, con la prima frase della specializzazione come descrizione breve.
 * Da chiamare dentro un componente: il testo inglese si legge dai dati di gioco.
 */
export function getAllEidolonTypes(): EidolonTypeInfo[] {
    const classId = getClassIdByName('Summoner');
    const specs = classId ? getSpecializationsForClass(classId).flatMap(type => type.options) : [];
    return Object.values(EIDOLON_TYPES).map(type => {
        const spec = specs.find(option => specializationKeys(option.id).includes(type.id));
        return spec
            ? { ...type, description: firstSentence(spec.description), descriptionIt: firstSentence(spec.descriptionIt ?? '') }
            : type;
    });
}

/**
 * Check if character is a Summoner
 */
export function isSummoner(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Summoner');
}

// ============================================
// SHARED ACTIONS SYSTEM
// ============================================

/**
 * Get shared action pool
 * Summoner and eidolon share 3 actions + reactions
 */
export function getSharedActions(_character: Character): number {
    return 3; // Base 3 actions, modified by conditions
}

/**
 * Check if eidolon can Act Together
 * 1 action for both summoner and eidolon to act
 */
export function canActTogether(character: Character): boolean {
    return isSummoner(character) && character.level >= 1;
}

// ============================================
// SHARED HP SYSTEM
// ============================================

/**
 * Get shared HP pool
 * Summoner and eidolon share a single HP pool
 */
export function getSharedHp(character: Character): number {
    // This would typically be calculated from character.hitPoints
    return character.hitPoints?.current || 0;
}

/**
 * Check if summoner has Twin Juggernauts (Level 11)
 * Fortitude rank of summoner and eidolon becomes master; Fortitude successes become critical successes (no HP bonus)
 */
export function hasTwinJuggernauts(character: Character): boolean {
    return character.level >= 11 && isSummoner(character);
}

// ============================================
// EVOLUTION FEAT SYSTEM
// ============================================

/**
 * Get evolution feat count
 * Evolution feats modify eidolon abilities
 */
export function getEvolutionFeatCount(character: Character): number {
    return getActiveFeats(character).filter(f => f.featId?.includes('evolution')).length;
}

/**
 * Check if summoner has unlimited signature spells (Level 3)
 */
export function hasUnlimitedSignatureSpells(character: Character): boolean {
    return character.level >= 3 && isSummoner(character);
}

// ============================================
// SHARED ABILITIES SYSTEM
// ============================================

/**
 * Check if summoner has Shared Vigilance (Level 3)
 * Eidolon gains +1 to Perception
 */
export function hasSharedVigilance(character: Character): boolean {
    return character.level >= 3 && isSummoner(character);
}

/**
 * Check if summoner has Shared Reflexes (Level 9)
 * Eidolon gains +1 to Reflex
 */
export function hasSharedReflexes(character: Character): boolean {
    return character.level >= 9 && isSummoner(character);
}

/**
 * Check if summoner has Shared Resolve (Level 15)
 * Eidolon gains +1 to Will
 */
export function hasSharedResolve(character: Character): boolean {
    return character.level >= 15 && isSummoner(character);
}

// ============================================
// EIDOLON PROGRESSION
// ============================================

/**
 * Get eidolon proficiency bonus
 * Eidolon proficiency matches summoner level
 */
export function getEidolonProficiencyBonus(character: Character): number {
    return character.level;
}

/**
 * Check if summoner has Eidolon Unarmed Expertise (Level 5)
 * Eidolon unarmed attacks gain weapon specialization
 */
export function hasEidolonUnarmedExpertise(character: Character): boolean {
    return character.level >= 5 && isSummoner(character);
}

/**
 * Check if summoner has Eidolon Unarmed Mastery (Level 13)
 * Eidolon unarmed attacks gain greater specialization
 */
export function hasEidolonUnarmedMastery(character: Character): boolean {
    return character.level >= 13 && isSummoner(character);
}

/**
 * Check if summoner has Eidolon Weapon Specialization (Level 7)
 * Eidolon weapon attacks gain specialization
 */
export function hasEidolonWeaponSpecialization(character: Character): boolean {
    return character.level >= 7 && isSummoner(character);
}

/**
 * Check if summoner has Greater Eidolon Specialization (Level 15)
 * Eidolon attacks gain greater specialization
 */
export function hasGreaterEidolonSpecialization(character: Character): boolean {
    return character.level >= 15 && isSummoner(character);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

// getSummonerFeats / getSummonerFeatCount: unica implementazione in summonerSimpleFeats.ts
