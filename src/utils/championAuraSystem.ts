/**
 * Champion Aura System
 *
 * Champions are surrounded by an aura in a 15-foot emanation (30 feet with Expand Aura feat).
 * This aura is used as the range for the champion's reaction and for various other effects.
 *
 * Key Features:
 * - Base aura: 15-foot emanation
 * - Expand Aura (Level 6): Increases aura to 30 feet
 * - Aura of Courage (Level 4): Reduces frightened condition for allies
 * - Aura of Despair (Level 4): Frightens enemies
 * - Aura of Faith (Level 12): Grants allies resistance to evil damage
 * - Aura of Life (Level 14): Grants resistance to negative damage
 * - Aura of Righteousness (Level 14): Grants resistance to physical and evil damage
 * - Aura of Vengeance (Level 14): Grants resistance to physical damage when damaged
 * - Aura of Determination (Level 14): Grants immunity to frightened
 * - Anchoring Aura (Level 14): Prevents teleportation
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
// Possesso con effetto: attivo e di livello <= quello del PG (invariante del builder)
import { characterHasEffectiveFeatId as hasActiveFeat } from './featIdMatch';

// ============================================
// CHAMPION AURA DATA TYPES
// ============================================

export interface ChampionAura {
    id: string;
    featId: string;
    name: string;
    nameIt: string;
    level: number;
    cause: string; // legacy cause tag ('paladin' | 'liberator' | 'redeemer' | 'tyrant' | 'any')
    description: string;
    descriptionIt: string;
    effects: string[]; // Array of effect descriptions
    effectsIt: string[];
}

// ============================================
// CHAMPION AURA DEFINITIONS
// ============================================

// All Champion auras with their effects
export const CHAMPION_AURAS: Record<string, ChampionAura> = {
    'aura-of-courage': {
        id: 'aura-of-courage',
        featId: 'aura-of-courage',
        name: 'Aura of Courage',
        nameIt: 'Aura del Coraggio',
        level: 4,
        cause: 'paladin',
        description: 'Whenever you become frightened, reduce the condition value by 1 (to a minimum of 0). At the end of your turn, each ally in your champion\'s aura reduces its frightened value by 1.',
        descriptionIt: 'Ogni volta che diventi Spaventato, riduci il valore della condizione di 1 (fino a un minimo di 0). Alla fine del tuo turno, ogni alleato nella tua aura del campione riduce il proprio valore Spaventato di 1.',
        effects: [
            'Reduce your own frightened value by 1 (minimum 0)',
            'Allies in aura reduce frightened value by 1 at end of your turn',
            'Works against fear effects and frightened condition',
        ],
        effectsIt: [
            'Riduci il tuo stesso valore Spaventato di 1 (minimo 0)',
            'Gli alleati nell\'aura riducono il valore Spaventato di 1 alla fine del tuo turno',
            'Funziona contro gli effetti di paura e la condizione Spaventato',
        ],
    },
    'aura-of-despair': {
        id: 'aura-of-despair',
        featId: 'aura-of-despair',
        name: 'Aura of Despair',
        nameIt: 'Aura della Disperazione',
        level: 4,
        cause: 'tyrant',
        description: 'Enemies in your aura are frightened 1 while they are in the aura. They can\'t reduce this frightened value below 1 as long as they remain in the aura.',
        descriptionIt: 'I nemici nella tua aura sono Spaventati 1 mentre sono nell\'aura. Non possono ridurre questo valore Spaventato sotto 1 finché rimangono nell\'aura.',
        effects: [
            'Enemies in aura are frightened 1',
            'Frightened value can\'t be reduced below 1 while in aura',
            'Demoralize and Coerce actions gain +1 circumstance bonus against enemies in aura',
        ],
        effectsIt: [
            'I nemici nell\'aura sono Spaventati 1',
            'Il valore Spaventato non può essere ridotto sotto 1 mentre nell\'aura',
            'Le azioni Demoralizzare e Costringere guadagnano +1 di bonus circostanziale contro i nemici nell\'aura',
        ],
    },
    'aura-of-faith': {
        id: 'aura-of-faith',
        featId: 'aura-of-faith',
        name: 'Aura of Faith',
        nameIt: 'Aura della Fede',
        level: 12,
        cause: 'paladin',
        description: 'Allies in your aura gain resistance 5 to evil damage. This applies only to damage from enemies, not from allies or environmental effects.',
        descriptionIt: 'Gli alleati nella tua aura guadagnano resistenza 5 al danno malvagio. Questo si applica solo al danno dai nemici, non dagli alleati o effetti ambientali.',
        effects: [
            'Allies in aura gain resistance 5 to evil damage',
            'Resistance applies only to enemy damage',
            'Holy champions: allies also gain +1 status bonus to saving throws against spells',
        ],
        effectsIt: [
            'Gli alleati nell\'aura guadagnano resistenza 5 al danno malvagio',
            'La resistenza si applica solo al danno nemico',
            'Campioni santi: gli alleati guadagnano anche +1 di bonus di stato ai tiri di salvezza contro gli incantesimi',
        ],
    },
    'aura-of-life': {
        id: 'aura-of-life',
        featId: 'aura-of-life',
        name: 'Aura of Life',
        nameIt: 'Aura della Vita',
        level: 14,
        cause: 'paladin',
        description: 'Allies in your aura gain resistance 5 to negative damage. When an ally in your aura would take damage from a disease or poison, they can reduce that damage by 5.',
        descriptionIt: 'Gli alleati nella tua aura guadagnano resistenza 5 al danno negativo. Quando un alleato nella tua aura subirebbe danno da una malattia o veleno, possono ridurre quel danno di 5.',
        effects: [
            'Allies in aura gain resistance 5 to negative damage',
            'Allies can reduce disease and poison damage by 5',
            'Does not prevent the disease or poison condition, only reduces damage',
        ],
        effectsIt: [
            'Gli alleati nell\'aura guadagnano resistenza 5 al danno negativo',
            'Gli alleati possono ridurre il danno da malattie e veleni di 5',
            'Non impedisce la condizione malattia o veleno, riduce solo il danno',
        ],
    },
    'aura-of-righteousness': {
        id: 'aura-of-righteousness',
        featId: 'aura-of-righteousness',
        name: 'Aura of Righteousness',
        nameIt: 'Aura della Rettitudine',
        level: 14,
        cause: 'paladin',
        description: 'Allies in your aura gain resistance 5 to physical damage and 5 to evil damage. These resistances are doubled to 10 against attacks from evil enemies.',
        descriptionIt: 'Gli alleati nella tua aura guadagnano resistenza 5 ai danni fisici e 5 ai danni malvagi. Queste resistenze sono raddoppiate a 10 contro gli attacchi dai nemici malvagi.',
        effects: [
            'Allies in aura gain resistance 5 to physical damage',
            'Allies in aura gain resistance 5 to evil damage',
            'Resistances are doubled (10) against evil enemies',
            'Physical resistance applies to all physical damage types (slashing, piercing, bludgeoning)',
        ],
        effectsIt: [
            'Gli alleati nell\'aura guadagnano resistenza 5 ai danni fisici',
            'Gli alleati nell\'aura guadagnano resistenza 5 ai danni malvagi',
            'Le resistenze sono raddoppiate (10) contro i nemici malvagi',
            'La resistenza fisica si applica a tutti i tipi di danno fisico (tagliente, perforante, contundente)',
        ],
    },
    'aura-of-vengeance': {
        id: 'aura-of-vengeance',
        featId: 'aura-of-vengeance',
        name: 'Aura of Vengeance',
        nameIt: 'Aura della Vendetta',
        level: 14,
        cause: 'tyrant',
        description: 'When you take damage, you gain resistance 5 to physical damage until the start of your next turn. Allies in your aura gain the same benefit if they take damage while in the aura.',
        descriptionIt: 'Quando subisci danno, guadagni resistenza 5 ai danni fisici fino all\'inizio del tuo prossimo turno. Gli alleati nella tua aura guadagnano lo stesso beneficio se subiscono danno mentre sono nell\'aura.',
        effects: [
            'Gain resistance 5 to physical damage when taking damage',
            'Resistance lasts until start of next turn',
            'Allies in aura gain same benefit when they take damage',
            'Resistance applies after the triggering damage is dealt',
        ],
        effectsIt: [
            'Guadagni resistenza 5 ai danni fisici quando subisci danno',
            'La resistenza dura fino all\'inizio del prossimo turno',
            'Gli alleati nell\'aura guadagnano lo stesso beneficio quando subiscono danno',
            'La resistenza si applica dopo che il danno triggerante è stato inflitto',
        ],
    },
    'aura-of-determination': {
        id: 'aura-of-determination',
        featId: 'aura-of-determination',
        name: 'Aura of Determination',
        nameIt: 'Aura della Determinazione',
        level: 14,
        cause: 'liberator',
        description: 'You and allies in your aura are immune to the frightened condition. When you or an ally would become frightened, you become immune to that specific fear effect instead.',
        descriptionIt: 'Tu e gli alleati nella tua aura siete immuni alla condizione Spaventato. Quando tu o un alleato diventereste Spaventati, diventate immuni a quello specifico effetto di paura invece.',
        effects: [
            'Immunity to frightened condition for you and allies in aura',
            'Immunity extends to the specific fear effect that would cause frightened',
            'Does not grant immunity to fear effects that don\'t cause frightened',
        ],
        effectsIt: [
            'Immunità alla condizione Spaventato per te e gli alleati nell\'aura',
            'L\'immunità si estende allo specifico effetto di paura che causerebbe Spaventato',
            'Non concede immunità agli effetti di paura che non causano Spaventato',
        ],
    },
    'anchoring-aura': {
        id: 'anchoring-aura',
        featId: 'anchoring-aura',
        name: 'Anchoring Aura',
        nameIt: 'Aura di Ancoraggio',
        level: 14,
        cause: 'any',
        description: 'Enemies in your aura can\'t use teleportation effects or abilities. If an enemy starts its turn in your aura, they\'re unable to use teleportation for that turn.',
        descriptionIt: 'I nemici nella tua aura non possono usare effetti o abilità di teletrasporto. Se un nemico inizia il suo turno nella tua aura, non è in grado di usare il teletrasporto per quel turno.',
        effects: [
            'Enemies in aura cannot use teleportation effects or abilities',
            'Prevents teleportation, dimension door, blink, and similar effects',
            'Does not prevent forced teleportation (e.g., banishment)',
        ],
        effectsIt: [
            'I nemici nell\'aura non possono usare effetti o abilità di teletrasporto',
            'Impedisce il teletrasporto, Trasferire, lampeggiamento e effetti simili',
            'Non impedisce il teletrasporto forzato (es. bando)',
        ],
    },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get the base aura radius for a Champion
 * Base: 15 feet
 * With Expand Aura feat (Level 6): 30 feet
 */
export function getChampionAuraRadius(character: Character): number {
    // Check if character is a Champion
    if (!character.classId || character.classId !== getClassIdByName('Champion')) return 0;

    let radius = 15; // Base aura radius

    // Expand Aura feat (Level 6) doubles the radius
    if (hasExpandAura(character)) {
        radius = 30;
    }

    return radius;
}

/**
 * Check if the character has the Expand Aura feat (Level 6)
 */
export function hasExpandAura(character: Character): boolean {
    return hasActiveFeat(character, 'expand-aura');
}

/**
 * Get all active auras for a Champion
 */
export function getActiveAuras(character: Character): ChampionAura[] {
    if (!character.classId || character.classId !== getClassIdByName('Champion')) return [];

    const activeAuras: ChampionAura[] = [];

    // Check each aura feat
    for (const aura of Object.values(CHAMPION_AURAS)) {
        if (hasActiveFeat(character, aura.featId)) {
            activeAuras.push(aura);
        }
    }

    return activeAuras;
}

/**
 * Check if the character has a specific aura
 */
export function hasAura(character: Character, auraId: string): boolean {
    return hasActiveFeat(character, auraId);
}

/**
 * Get the resistance granted by auras
 */
export function getAuraResistances(character: Character): {
    physical: number;
    evil: number;
    negative: number;
    physicalAgainstEvil: number;
    evilAgainstEvil: number;
} {
    const resistances = {
        physical: 0,
        evil: 0,
        negative: 0,
        physicalAgainstEvil: 0,
        evilAgainstEvil: 0,
    };

    if (!character.classId || character.classId !== getClassIdByName('Champion')) return resistances;

    // Aura of Faith (Level 12)
    if (hasAura(character, 'aura-of-faith')) {
        resistances.evil = 5;
    }

    // Aura of Life (Level 14)
    if (hasAura(character, 'aura-of-life')) {
        resistances.negative = 5;
    }

    // Aura of Righteousness (Level 14)
    if (hasAura(character, 'aura-of-righteousness')) {
        resistances.physical = 5;
        resistances.evil = Math.max(resistances.evil, 5);
        resistances.physicalAgainstEvil = 10;
        resistances.evilAgainstEvil = 10;
    }

    return resistances;
}

/**
 * Check if the character has Aura of Courage
 */
export function hasAuraOfCourage(character: Character): boolean {
    return hasAura(character, 'aura-of-courage');
}

/**
 * Check if the character has Aura of Despair
 */
export function hasAuraOfDespair(character: Character): boolean {
    return hasAura(character, 'aura-of-despair');
}

/**
 * Check if the character has Aura of Faith
 */
export function hasAuraOfFaith(character: Character): boolean {
    return hasAura(character, 'aura-of-faith');
}

/**
 * Check if the character has Aura of Life
 */
export function hasAuraOfLife(character: Character): boolean {
    return hasAura(character, 'aura-of-life');
}

/**
 * Check if the character has Aura of Righteousness
 */
export function hasAuraOfRighteousness(character: Character): boolean {
    return hasAura(character, 'aura-of-righteousness');
}

/**
 * Check if the character has Aura of Vengeance
 */
export function hasAuraOfVengeance(character: Character): boolean {
    return hasAura(character, 'aura-of-vengeance');
}

/**
 * Check if the character has Aura of Determination
 */
export function hasAuraOfDetermination(character: Character): boolean {
    return hasAura(character, 'aura-of-determination');
}

/**
 * Check if the character has Anchoring Aura
 */
export function hasAnchoringAura(character: Character): boolean {
    return hasAura(character, 'anchoring-aura');
}

/**
 * Get the frightened reduction from Aura of Courage
 * Returns 1 if the character has Aura of Courage, 0 otherwise
 */
export function getFrightenedReduction(character: Character): number {
    return hasAuraOfCourage(character) ? 1 : 0;
}

/**
 * Check if the character is immune to frightened due to Aura of Determination
 */
export function isImmuneToFrightened(character: Character): boolean {
    return hasAuraOfDetermination(character);
}

/**
 * Get all aura display data for UI
 */
export function getChampionAuraDisplayData(character: Character): {
    radius: number;
    auras: ChampionAura[];
    resistances: {
        physical: number;
        evil: number;
        negative: number;
        physicalAgainstEvil: number;
        evilAgainstEvil: number;
    };
    frightenedReduction: number;
    immuneToFrightened: boolean;
    anchoringActive: boolean;
} {
    const radius = getChampionAuraRadius(character);
    const auras = getActiveAuras(character);
    const resistances = getAuraResistances(character);
    const frightenedReduction = getFrightenedReduction(character);
    const immuneToFrightened = isImmuneToFrightened(character);
    const anchoringActive = hasAnchoringAura(character);

    return {
        radius,
        auras,
        resistances,
        frightenedReduction,
        immuneToFrightened,
        anchoringActive,
    };
}
