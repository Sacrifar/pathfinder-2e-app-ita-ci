/**
 * Inventor Innovation System
 *
 * The Inventor's Innovation is their core class feature, determining
 * their primary combat style and granting unique abilities.
 *
 * Key Features:
 * - 3 Innovation types: Weapon, Armor, Construct
 * - Initial modifications for each innovation type
 * - Overdrive synergy with innovation
 * - Reconfigure ability to change innovation
 */

import { getClassNameById } from '../data/classMetadata';
import { lookupBySpecialization } from './specializationKeys';
import { viewForClass } from './classFeatureOf';
import type { Character } from '../types/character';

// ============================================
// INNOVATION TYPES
// ============================================

export type InventorInnovation =
    | 'weapon'     // Custom weapon with modifications
    | 'armor'      // Medium armor with resistances
    | 'construct' // Companion construct with upgrades
    | 'light-mortar'; // Munitions Master: mounted light mortar siege weapon

export interface InventorInnovationInfo {
    id: InventorInnovation;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    modifications: string[];     // Initial modifications available
    overdriveBenefit: string;    // Special overdrive benefit
    overdriveBenefitIt: string;
}

// ============================================
// INNOVATION DEFINITIONS
// ============================================

export const INVENTOR_INNOVATIONS: Record<InventorInnovation, InventorInnovationInfo> = {
    'weapon': {
        id: 'weapon',
        name: 'Weapon Innovation',
        nameIt: 'Innovazione Arma',
        description: 'Your innovation is a complex and impossible-looking weapon augmented by numerous mechanisms. It begins with the same statistics as a level 0 common simple or martial weapon of your choice, with initial modifications granting additional weapon traits and abilities.',
        descriptionIt: 'La tua innovazione è un\'arma complessa e impossibile potenziata da numerosi meccanismi. Ha le stesse statistiche di un\'arma semplice o marziale comune di livello 0 a tua scelta, con modifiche iniziali che conferiscono tratti arma e abilità aggiuntive.',
        modifications: [
            'Blunt Shot',           // Concussive, ranged trip
            'Complex Simplicity',   // Increased damage die, versatile traits
            'Dynamic Weighting',    // Two-hand trait, versatile B
            'Entangling Form',      // Disarm, grapple, trip
            'Hampering Spikes',     // Hampering, trip, versatile P
            'Hefty Composition',    // Shove, razing, versatile B
            'Modular Head',         // Modular damage types
            'Pacification Tools',   // Disarm, hampering, nonlethal
            'Razor Prongs',         // Tearing, trip, versatile S
            'Segmented Frame',      // Modular, collapsible, concealable
        ],
        overdriveBenefit: 'Change additional damage from Overdrive to fire damage',
        overdriveBenefitIt: 'Cambia il danno aggiuntivo di Sovraccarico a danno di fuoco',
    },
    'armor': {
        id: 'armor',
        name: 'Armor Innovation',
        nameIt: 'Innovazione Armatura',
        description: 'Your innovation is a cutting-edge suit of medium armor with a variety of attached gizmos and devices. Choose initial armor modifications that grant resistances, speed bonuses, or skill bonuses when under Overdrive.',
        descriptionIt: 'La tua innovazione è un\'armatura media all\'avanguardia con vari congegni e dispositivi allegati. Scegli modifiche iniziali dell\'armatura che conferiscono resistenze, bonus alla velocità o bonus alle abilità quando sei sotto Sovraccarico.',
        modifications: [
            'Harmonic Oscillator',      // Resistance to force/sonic
            'Metallic Reactance',       // Resistance to acid/electricity
            'Muscular Exoskeleton',     // Athletics bonus (Power Suit only)
            'Otherworldly Protection',  // Resistance to void/vitality/spirit
            'Phlogistonic Regulator',   // Resistance to cold/fire
            'Speed Boosters',           // Speed bonus
            'Subtle Dampeners',         // Stealth bonus (Subterfuge only)
        ],
        overdriveBenefit: 'Resistances increase by 2 or skill bonuses increase',
        overdriveBenefitIt: 'Le resistenze aumentano di 2 o i bonus alle abilità aumentano',
    },
    'construct': {
        id: 'construct',
        name: 'Construct Innovation',
        nameIt: 'Innovazione Costrutto',
        description: 'Your innovation is a mechanical creature, such as a clockwork construct made of cogs and gears. It\'s a prototype construct companion. When you use Overdrive, your construct gains the same benefits and takes the same fire damage on a critical failure.',
        descriptionIt: 'La tua innovazione è una creatura meccanica, come un costrutto a orologeria fatto di ingranaggi. È un compagno costrutto prototipo. Quando usi Sovraccarico, il tuo costrutto ottiene gli stessi benefici e subisce lo stesso danno di fuoco in caso di fallimento critico.',
        modifications: [
            'Accelerated Mobility',     // Speed 40 ft
            'Amphibious Construction',  // Swim Speed 25 ft
            'Increased Size',           // Large size
            'Manual Dexterity',         // Manipulate actions
            'Projectile Launcher',      // Ranged unarmed attack
            'Sensory Array',            // Darkvision, tremorsense
            'Wonder Gears',             // Trained skills
        ],
        overdriveBenefit: 'Construct gains same Overdrive benefits and fire damage on critical failure',
        overdriveBenefitIt: 'Il costrutto ottiene gli stessi benefici di Sovraccarico e il danno di fuoco in caso di fallimento critico',
    },
    'light-mortar': {
        id: 'light-mortar',
        name: 'Light Mortar Innovation',
        nameIt: 'Innovazione Mortaio Leggero',
        description: 'Munitions Master adjustment: your innovation is a mounted siege weapon, a light mortar (2 Bulk) you deploy with an Interact action, then Aim, Load and Launch. You must take Munitions Master Dedication as your 2nd-level class feat. Inventive Expertise comes at 7th level and Inventive Mastery at 15th.',
        descriptionIt: "Variante Maestro di Munizioni: la tua innovazione è un'arma d'assedio montata, un mortaio leggero (2 Ingombro) che schieri con un'azione Interagire, poi Mira, Carica e Lancia. Devi prendere la Dedizione del Maestro di Munizioni come talento di classe di 2° livello. Esperienza Inventiva arriva al 7° livello e Maestria Inventiva al 15°.",
        modifications: [
            'Contained Shrapnel',
            'Enhanced Shrapnel',
            'Spring-Loaded',
        ],
        overdriveBenefit: 'The Overdrive extra damage (and Offensive Boost) applies to Launches with the light mortar as if they were Strikes',
        overdriveBenefitIt: "Il danno extra di Sovraccarico (e Potenziamento Offensivo) si applica ai Lanci del mortaio leggero come se fossero Colpi",
    },
};

// ============================================
// INNOVATION STATE MANAGEMENT
// ============================================

export interface InventorInnovationState {
    innovationType: InventorInnovation | null;
    initialModification: string | null;
    innovationLevel: number;
    isDestroyed: boolean;
}

/**
 * Get the Inventor innovation for a character
 */
export function getInventorInnovation(character: Character): InventorInnovationInfo | undefined {
    // Builder stores the Foundry _id; the lookup resolves it through the option name (Weapon Innovation -> weapon)
    // (the Inventor may be the second class with Dual Class: its view holds that specialization)
    return lookupBySpecialization(viewForClass(character, 'Inventor'), INVENTOR_INNOVATIONS);
}

/**
 * Check if character is an Inventor
 */
export function isInventor(character: Character): boolean {
    return !!character.classId && getClassNameById(character.classId) === 'Inventor';
}

// ============================================
// OVERDRIVE SYSTEM
// ============================================

export interface OverdriveState {
    isActive: boolean;
    level: number;        // Current overdrive tier
    fatigueLevel: number; // Fatigue from overdrive use
    canUse: boolean;      // Can use overdrive (not fatigued)
}

/**
 * Get Overdrive tier based on character level
 * Level 1-2: base Overdrive; 3-6 Expert (+1); 7-14 Master (+2); 15+ Legendary (+3)
 */
export function getOverdriveTier(character: Character): number {
    if (!isInventor(character)) return 0;
    if (character.level >= 15) return 4; // Legendary
    if (character.level >= 7) return 3;  // Master
    if (character.level >= 3) return 2;  // Expert
    if (character.level >= 1) return 1;  // Basic
    return 0;
}

/**
 * Overdrive extra Strike damage (Foundry action text): success = half Intelligence modifier, critical success =
 * Intelligence modifier, plus the Expert/Master/Legendary Overdrive bonus (+1 / +2 / +3 on a success; the critical
 * success scales the same way in the effect item). No dice are involved.
 */
export function getOverdriveDamageText(character: Character, language: 'en' | 'it' = 'en'): { success: string; critical: string } {
    const bonus = character.level >= 15 ? 3 : character.level >= 7 ? 2 : character.level >= 3 ? 1 : 0;
    const suffix = bonus > 0 ? ` +${bonus}` : '';
    return { success: `${language === 'it' ? 'metà' : 'half'} Int${suffix}`, critical: `Int${suffix}` };
}

/**
 * Get Overdrive action cost
 * Always 1 action for base overdrive
 */
export function getOverdriveActionCost(_character: Character): number {
    return 1;
}

/**
 * Check if character has Breakthrough Innovation (Level 7)
 * Grants additional overdrive usage
 */
export function hasBreakthroughInnovation(character: Character): boolean {
    return character.level >= 7 && isInventor(character);
}

/**
 * Check if character has Revolutionary Innovation (Level 15)
 * Grants powerful overdrive effects
 */
export function hasRevolutionaryInnovation(character: Character): boolean {
    return character.level >= 15 && isInventor(character);
}

/**
 * Check if character can use Overdrive
 * Level 1+: Always available
 * Level 20: Unlimited uses (Infinite Invention)
 */
export function canUseOverdrive(character: Character): boolean {
    return isInventor(character) && character.level >= 1;
}

// ============================================
// RECONFIGURE SYSTEM
// ============================================

/**
 * Check if character has Reconfigure (Level 3)
 * Can change innovation with 1 week of downtime
 */
export function hasReconfigure(character: Character): boolean {
    return character.level >= 3 && isInventor(character);
}

/**
 * Check if character has Complete Reconfiguration (Level 13)
 * Faster reconfigure time (3 days instead of 1 week)
 */
export function hasCompleteReconfiguration(character: Character): boolean {
    return character.level >= 13 && isInventor(character);
}

// ============================================
// EXPLODE SYSTEM
// ============================================

/**
 * Explode damage: max(2, level)d6 (action text: 2d6 at levels 1-2, +1d6 per level from 3rd), basic Reflex save.
 */
export function getExplodeDamage(character: Character): string {
    return `${Math.max(2, character.level)}d6`;
}

/**
 * Explode area: 5-foot emanation; breakthrough innovation allows 10 feet, revolutionary innovation 15 feet.
 */
export function getExplodeArea(character: Character, language: 'en' | 'it' = 'en'): string {
    const it = language === 'it';
    // Italian lengths are in metres, like the rest of the Italian text (1,5 m = 5 ft)
    if (hasRevolutionaryInnovation(character)) return it ? 'emanazione di 1,5/3/4,5 m (a scelta)' : '5/10/15-foot emanation (choose)';
    if (hasBreakthroughInnovation(character)) return it ? 'emanazione di 1,5/3 m (a scelta)' : '5/10-foot emanation (choose)';
    return it ? 'emanazione di 1,5 m' : '5-foot emanation';
}

// getInventorFeats / getInventorFeatCount: unica implementazione in inventorSimpleFeats.ts (solo talenti di classe, B424)
