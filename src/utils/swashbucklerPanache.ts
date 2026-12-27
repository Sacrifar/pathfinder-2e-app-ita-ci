/**
 * Swashbuckler Panache System
 *
 * The Panache system is the core resource mechanic for Swashbucklers.
 * Swashbucklers gain panache by succeeding on bravado actions (varies by style)
 * and spend panache to use finisher abilities.
 *
 * Key Features:
 * - Panache state tracking (has/doesn't have panache)
 * - Gaining panache through bravado actions
 * - Losing panache when using finishers
 * - Panache duration (until end of turn or end of encounter)
 * - Style-specific bravado actions
 */

import { lookupBySpecialization } from './specializationKeys';
import type { Character } from '../types/character';
import { hasClassFeatureOf, viewForClass } from './classFeatureOf';

// ============================================
// SWASHBUCKLER STYLE TYPES
// ============================================

export type SwashbucklerStyle =
    | 'battledancer'   // Performance - Fascinating Performance
    | 'braggart'       // Intimidation - Demoralize
    | 'fencer'         // Deception - Create a Diversion / Feint
    | 'gymnast'        // Athletics - Grapple / Reposition / Shove / Trip
    | 'rascal'         // Thievery - Dirty Trick
    | 'wit';           // Diplomacy - Bon Mot

export interface SwashbucklerStyleInfo {
    id: SwashbucklerStyle;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    skill: string;          // Associated skill
    skillIt: string;        // Italian skill name
    bravadoActions: string[]; // Actions that gain bravado trait
    grantedFeat?: string;    // Free feat granted by style
}

// ============================================
// SWASHBUCKLER PANACHE STATE
// ============================================

export interface SwashbucklerPanacheState {
    hasPanache: boolean;         // Currently has panache
    panacheSource?: string;      // What granted panache (e.g., 'tumble-through', 'demoralize')
    panacheGainedAt?: string;    // ISO timestamp when panache was gained
    expiresAt?: string;          // Legacy ISO expiry (real time); no longer written
    turnsRemaining?: number;     // "Until the end of your next turn": owner turn ends left (see turnEffects)
    encounterOnly: boolean;      // Panache is lost at end of encounter
}

// ============================================
// STYLE DEFINITIONS
// ============================================

export const SWASHBUCKLER_STYLES: Record<SwashbucklerStyle, SwashbucklerStyleInfo> = {
    'battledancer': {
        id: 'battledancer',
        name: 'Battledancer',
        nameIt: 'Ballerino di Battaglia',
        description: 'You treat combat as a performance art, mesmerizing foes with graceful motions.',
        descriptionIt: 'Tratti il combattimento come un\'arte performativa, stordendo i nemici con movimenti graziosi.',
        skill: 'performance',
        skillIt: 'Esibizione',
        bravadoActions: ['perform'],
        grantedFeat: 'fascinating-performance',
    },
    'braggart': {
        id: 'braggart',
        name: 'Braggart',
        nameIt: 'Fanfarone',
        description: 'You boast, taunt, and psychologically needle your foes.',
        descriptionIt: 'Vanti, minacci e provi psicologicamente i tuoi avversari.',
        skill: 'intimidation',
        skillIt: 'Intimidazione',
        bravadoActions: ['demoralize'],
    },
    'fencer': {
        id: 'fencer',
        name: 'Fencer',
        nameIt: 'Schermitore',
        description: 'You move carefully, feinting and creating false openings to lead foes into inopportune attacks.',
        descriptionIt: 'Ti muovi con cura, fingendo e creando aperture false per indurre i nemici ad attacchi inopportuni.',
        skill: 'deception',
        skillIt: 'Inganno',
        bravadoActions: ['create-a-diversion', 'feint'],
    },
    'gymnast': {
        id: 'gymnast',
        name: 'Gymnast',
        nameIt: 'Ginnasta',
        description: 'You reposition, maneuver, and bewilder foes with daring feats of physical prowess.',
        descriptionIt: 'Riposizioni, manovri e disorienti i nemici con audaci imprese di prodezza fisica.',
        skill: 'athletics',
        skillIt: 'Atletica',
        bravadoActions: ['grapple', 'reposition', 'shove', 'trip'],
    },
    'rascal': {
        id: 'rascal',
        name: 'Rascal',
        nameIt: 'Briccone',
        description: 'You use underhanded tactics to get the edge over your opponents.',
        descriptionIt: 'Usi tattiche subdole per avere il sopravvento sui tuoi avversari.',
        skill: 'thievery',
        skillIt: 'Furto',
        bravadoActions: ['dirty-trick'],
        grantedFeat: 'dirty-trick',
    },
    'wit': {
        id: 'wit',
        name: 'Wit',
        nameIt: 'Arguzia',
        description: 'You are friendly, clever, and full of humor, always knowing just what to say.',
        descriptionIt: 'Sei amichevole, intelligente e pieno di umorismo, sapendo sempre cosa dire.',
        skill: 'diplomacy',
        skillIt: 'Diplomazia',
        bravadoActions: ['bon-mot'],
        grantedFeat: 'bon-mot',
    },
};

// ============================================
// PANACHE STATE MANAGEMENT
// ============================================

/**
 * Get the Swashbuckler panache state for a character
 */
export function getSwashbucklerPanache(character: Character): SwashbucklerPanacheState | undefined {
    // Check if character is a Swashbuckler (classId is the Foundry id)
    // Dual Class: the Swashbuckler may be the second class (the panache state is the character's)
    if (!hasClassFeatureOf(character, 'Swashbuckler')) {
        return undefined;
    }
    return character.swashbucklerPanache;
}

/**
 * Check if character currently has panache
 */
export function hasPanache(character: Character): boolean {
    const panache = getSwashbucklerPanache(character);
    if (!panache?.hasPanache) return false;

    // Check if panache has expired
    if (panache.expiresAt) {
        const now = new Date();
        const expiresAt = new Date(panache.expiresAt);
        if (now > expiresAt) {
            return false; // Panache has expired
        }
    }
    return true;
}

/**
 * Get the Swashbuckler style for a character
 */
export function getSwashbucklerStyle(character: Character): SwashbucklerStyleInfo | undefined {
    // Builder ids (`style_braggart` from older saves, or the Foundry _id) resolve through the option name
    const byFoundryId: Record<string, SwashbucklerStyleInfo> = {
        '5HoEwzLDJGTCZtFa': SWASHBUCKLER_STYLES.battledancer,
        'KBhwFjdptrKyN5EM': SWASHBUCKLER_STYLES.braggart,
        'Jgid6Ja6Y879COlN': SWASHBUCKLER_STYLES.fencer,
        'B7RMnrHwQHlezlJT': SWASHBUCKLER_STYLES.gymnast,
        'XKhg55V7WmpLrvqL': SWASHBUCKLER_STYLES.rascal,
        '4lGhbEjlEoGP4scl': SWASHBUCKLER_STYLES.wit,
    };
    // Dual Class: the Swashbuckler may be the second class (its view carries the style as classSpecializationId)
    return lookupBySpecialization(viewForClass(character, 'Swashbuckler'), { ...SWASHBUCKLER_STYLES, ...byFoundryId });
}

/**
 * Gain panache. A bravado action gives it until you use a finisher or the encounter ends ('encounter');
 * reactions like Flashy Dodge give it "until the end of your next turn" ('end-of-turn'),
 * counted on the remote session's initiative by turnEffects.
 * A failed (not critically failed) bravado check on your own turn is 'end-of-next-turn': two turn ends, the current one included.
 * A limited gain never shortens panache that already lasts longer.
 */
export function gainPanache(
    character: Character,
    source: string,
    duration: 'end-of-turn' | 'end-of-next-turn' | 'encounter' = 'encounter'
): Partial<Character> {
    const turns = duration === 'encounter' ? undefined : duration === 'end-of-next-turn' ? 2 : 1;
    const current = character.swashbucklerPanache;
    if (turns !== undefined && current?.hasPanache && (current.turnsRemaining === undefined || current.turnsRemaining >= turns)) {
        return { swashbucklerPanache: current };
    }
    return {
        swashbucklerPanache: {
            hasPanache: true,
            panacheSource: source,
            panacheGainedAt: new Date().toISOString(),
            ...(turns !== undefined ? { turnsRemaining: turns } : {}),
            encounterOnly: turns === undefined,
        },
    };
}

/**
 * Lose panache (when using a finisher or ending encounter)
 */
export function losePanache(_character: Character): Partial<Character> {
    return {
        swashbucklerPanache: {
            hasPanache: false,
            encounterOnly: true,
        },
    };
}

/**
 * Check if an action is a bravado action for the character's style
 */
export function isBravadoAction(character: Character, actionId: string): boolean {
    const style = getSwashbucklerStyle(character);
    if (!style) return false;

    return style.bravadoActions.includes(actionId);
}

// ============================================
// PANACHE DISPLAY FUNCTIONS
// ============================================

/**
 * Get panache status for display
 */
export function getPanacheStatus(character: Character): {
    hasPanache: boolean;
    source?: string;
    timeRemaining?: string;
} {
    const panache = getSwashbucklerPanache(character);
    const has = hasPanache(character);

    if (!has || !panache) {
        return { hasPanache: false };
    }

    let timeRemaining: string | undefined;
    if (panache.expiresAt) {
        const now = new Date();
        const expiresAt = new Date(panache.expiresAt);
        const remainingMs = expiresAt.getTime() - now.getTime();

        if (remainingMs > 0) {
            const remainingSec = Math.ceil(remainingMs / 1000);
            timeRemaining = `${remainingSec}s`;
        }
    }

    return {
        hasPanache: true,
        source: panache.panacheSource,
        timeRemaining,
    };
}

// ============================================
// FEAT DETECTION FUNCTIONS
// ============================================

/**
 * The feat detectors live in swashbucklerSimpleFeats.ts (the copies the app uses): re-exported here, with no second list of slugs, so the
 * API of this module is unchanged. Flashy Dodge, Extravagant Parry (L1), Precise Finisher (L6), Stunning / Bleeding / Dual Finisher and
 * Vivacious Bravado (L8), Cheat Death (L12), Panache Paragon and Illimitable Finisher (L20).
 */
export {
    hasFlashyDodge, hasExtravagantParry, hasStunningFinisher, hasBleedingFinisher, hasDualFinisher,
    hasVivaciousBravado, hasCheatDeath, hasPanacheParagon, hasIllimitableFinisher, hasPreciseFinisher,
} from './swashbucklerSimpleFeats';

/**
 * Precise Strike flat precision damage: 2 at level 1, +1 at levels 5, 9, 13 and 17
 * (Foundry: ceil(level / 4) + 1)
 */
export function getPreciseStrikeDamage(character: Character): number {
    return Math.ceil(character.level / 4) + 1;
}

/**
 * Precise Strike precision dice (d6) when the Strike is part of a finisher: 2d6 at level 1, +1d6 at 5, 9, 13, 17
 */
export function getPreciseStrikeFinisherDice(character: Character): number {
    return Math.ceil(character.level / 4) + 1;
}

/**
 * Get Exemplary Finisher effect based on style (Level 9). Player Core 2: the effect is added to a finisher Strike that hits.
 */
export function getExemplaryFinisherEffect(character: Character, language: 'en' | 'it' = 'en'): string | null {
    if (character.level < 9) return null;

    const style = getSwashbucklerStyle(character);
    if (!style) return null;

    const effects: Record<SwashbucklerStyle, { en: string; it: string }> = {
        'battledancer': {
            en: 'You can Step as a free action immediately after the finisher.',
            it: 'Puoi effettuare un Passo come azione gratuita subito dopo il finalizzatore.',
        },
        'braggart': {
            en: 'If the foe was temporarily immune to your Demoralize, their temporary immunity ends.',
            it: 'Se il nemico era temporaneamente immune al tuo Demoralizzare, la sua immunità temporanea termina.',
        },
        'fencer': {
            en: 'The foe is off-guard until your next turn.',
            it: 'Il nemico è colto di sorpresa fino al tuo prossimo turno.',
        },
        'gymnast': {
            en: 'If the foe is grabbed, restrained, or prone, you gain a circumstance bonus to the damage roll equal to double the number of weapon damage dice.',
            it: 'Se il nemico è Afferrato, Trattenuto o Prono, ottieni un bonus di circostanza al tiro per il danno pari al doppio del numero di dadi di danno dell’arma.',
        },
        'rascal': {
            en: 'The foe takes a -10 circumstance penalty to its Speeds until the start of your next turn.',
            it: 'Il nemico subisce una penalità di circostanza di -10 alle sue Velocità fino all’inizio del tuo prossimo turno.',
        },
        'wit': {
            en: 'The foe takes a -2 circumstance penalty to attack rolls against you until the start of your next turn.',
            it: 'Il nemico subisce una penalità di circostanza di -2 ai tiri per colpire contro di te fino all’inizio del tuo prossimo turno.',
        },
    };

    return effects[style.id]?.[language] ?? null;
}
