/**
 * Wizard Arcane Thesis Utility Functions
 * Handles arcane thesis mechanics, abilities, and focus spell management
 *
 * Wizard arcane theses provide:
 * - Initial spellshape feat or special ability
 * - Daily spellshape feat selection (for some theses)
 * - Thesis-specific abilities and benefits
 */

import type { Character } from '../types/character';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../data/classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from './formatDistance';

// ============================================
// ARCANE THESIS DATA
// ============================================

export interface WizardThesis {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    /** Italian description (unofficial translation), shown instead of `description` when the UI is Italian. */
    descriptionIt?: string;
    source: string;
    grantsFeat: boolean;
    featSelection?: ThesisFeatSelection;
    abilities: ThesisAbility[];
}

export interface ThesisFeatSelection {
    initialLevel: number;
    dailyLevel: number; // Level at which daily feat selection begins
    maxFeatLevel?: (level: number) => number; // Function to calculate max feat level
}

export interface ThesisAbility {
    name: string;
    nameIt: string;
    description: string;
    level?: number;
}

/**
 * All 5 Wizard Arcane Theses
 * Based on Player Core
 */
const WIZARD_ARCANE_THESES_BASE: Record<string, WizardThesis> = {
    // Testi riscritti dalle descrizioni Foundry (class-features/<tesi>.json).
    'experimental-spellshaping': {
        id: 'experimental-spellshaping',
        name: "Experimental Spellshaping",
        nameIt: "Sperimentazione Magimorfica",
        description: "Your thesis posits that spellshaping can be realized more efficiently by altering variables and parameters as you cast. You gain one 1st-level spellshape wizard feat of your choice.",
        source: "Player Core",
        grantsFeat: true,
        featSelection: {
            initialLevel: 1,
            dailyLevel: 4,
            maxFeatLevel: (characterLevel: number) => Math.floor(characterLevel / 2),
        },
        abilities: [
            {
                name: "Initial Spellshape Feat",
                nameIt: "Talento Magimorfico Iniziale",
                description: "Gain one 1st-level spellshape wizard feat of your choice.",
                level: 1,
            },
            {
                name: "Daily Spellshape Selection",
                nameIt: "Selezione Magimorfica Giornaliera",
                description: "At 4th level, during your daily preparations, you can gain a spellshape wizard feat of your choice that has a level requirement of no more than half your level, which you can use until your next daily preparations.",
                level: 4,
            },
        ],
    },

    'improved-familiar-attunement': {
        id: 'improved-familiar-attunement',
        name: "Improved Familiar Attunement",
        nameIt: "Armonizzazione Migliorata con il Famiglio",
        description: "You gain the Familiar wizard feat and a pact that grants your familiar more abilities than most wizards' familiars.",
        source: "Player Core",
        grantsFeat: false,
        abilities: [
            {
                name: "Familiar and Extra Ability",
                nameIt: "Famiglio e Abilità Extra",
                description: "You gain the Familiar wizard feat. Your familiar gains an extra ability, and an additional extra ability when you reach 6th, 12th, and 18th levels.",
                level: 1,
            },
            {
                name: "Drain Familiar",
                nameIt: "Scaricare Famiglio",
                description: "Your arcane bond stores your magical energy in your familiar rather than an item. You gain the Drain Familiar free action instead of Drain Bonded Item; it can be used any time an ability would allow Drain Bonded Item and functions identically, drawing magic from your familiar.",
                level: 1,
            },
        ],
    },

    'spell-blending': {
        id: 'spell-blending',
        name: "Spell Blending",
        nameIt: "Fusione di Incantesimi",
        description: "You theorize that spell slots are shorthand for an underlying energy, and you've found a way to combine them to fuel more powerful spells.",
        source: "Player Core",
        grantsFeat: false,
        abilities: [
            {
                name: "Combine Slots",
                nameIt: "Combinare gli Slot",
                description: "During your daily preparations, you can trade two spell slots of the same spell rank for a bonus spell slot of up to 2 spell ranks higher than the traded slots. You can exchange as many spell slots as you have available. Bonus slots must be of a rank you can normally cast, and each bonus slot must be of a different spell rank.",
                level: 1,
            },
            {
                name: "Extra Cantrips",
                nameIt: "Trucchetti Extra",
                description: "You can also trade any spell slot for two additional cantrips, though you can't trade more than one spell slot at a time for additional cantrips in this way.",
                level: 1,
            },
        ],
    },

    'spell-substitution': {
        id: 'spell-substitution',
        name: "Spell Substitution",
        nameIt: "Rimpiazzo di Incantesimi",
        description: "You've uncovered a shortcut allowing you to substitute new spells for those you originally prepared.",
        source: "Player Core",
        grantsFeat: false,
        abilities: [
            {
                name: "Swap Prepared Spell",
                nameIt: "Scambiare un Incantesimo Preparato",
                description: "You can spend 10 minutes to empty one of your prepared spell slots and prepare a different spell from your spellbook in its place. If you are interrupted during such a swap, the original spell remains prepared and can still be cast. You can try again later, but you must start the process over.",
                level: 1,
            },
        ],
    },

    'staff-nexus': {
        id: 'staff-nexus',
        name: "Staff Nexus",
        nameIt: "Legame del Bastone",
        description: "Your thesis maintains that early and intense adoption of staves can create a symbiotic bond between spellcaster and staff. You begin play with a makeshift staff of your own invention.",
        source: "Player Core",
        grantsFeat: false,
        abilities: [
            {
                name: "Makeshift Staff",
                nameIt: "Bastone Improvvisato",
                description: "You begin play with a makeshift staff (magical trait) containing one cantrip and one 1st-rank spell, both from your spellbook. During daily preparations you can expend one spell to grant the staff charges equal to that spell's rank, which dissipate after 24 hours. The 1st-rank spell consumes 1 charge; the cantrip needs no charges. If it is destroyed you can create a new one in 1 hour, with no charges. During daily preparations you can merge it with another staff you own, adding the two chosen spells to it.",
                level: 1,
            },
            {
                name: "Improved Staff Preparation",
                nameIt: "Preparazione del Bastone Migliorata",
                description: "At 8th level, you can expend two spells instead of one when preparing any staff, adding charges equal to the combined ranks of the expended spells.",
                level: 8,
            },
            {
                name: "Master Staff Preparation",
                nameIt: "Preparazione del Bastone Maestra",
                description: "At 16th level, you can expend up to a total of three spells to add charges to the staff, equal to the combined ranks of all three spells.",
                level: 16,
            },
        ],
    },
};

/** Same theses with the Italian description (key `Wizard/<English name>` in FOUNDRY_SPEC_DESCRIPTIONS_IT) attached. */
export const WIZARD_ARCANE_THESES: Record<string, WizardThesis> = Object.fromEntries(
    Object.entries(WIZARD_ARCANE_THESES_BASE).map(([id, thesis]) => [
        id,
        { ...thesis, descriptionIt: convertFeetInItalianText(FOUNDRY_SPEC_DESCRIPTIONS_IT[`Wizard/${thesis.name}`]) },
    ])
);

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get arcane thesis data by thesis ID
 */
export function getArcaneThesisById(thesisId: string): WizardThesis | null {
    return WIZARD_ARCANE_THESES[thesisId] || null;
}

/**
 * Get all arcane theses
 */
export function getAllArcaneTheses(): WizardThesis[] {
    return Object.values(WIZARD_ARCANE_THESES);
}

/**
 * Get arcane thesis for a character
 */
export function getCharacterArcaneThesis(character: Character): WizardThesis | null {
    const thesisId = character.wizardArcaneThesis;
    if (!thesisId) return null;
    return getArcaneThesisById(thesisId);
}

/**
 * Check if character has a specific arcane thesis
 */
export function hasArcaneThesis(character: Character, thesisId: string): boolean {
    return character.wizardArcaneThesis === thesisId;
}

/**
 * Get thesis name in Italian or English
 */
export function getArcaneThesisName(thesisId: string, language: 'en' | 'it' = 'en'): string {
    const thesis = getArcaneThesisById(thesisId);
    if (!thesis) return '';
    return language === 'it' ? thesis.nameIt : thesis.name;
}

/**
 * Get thesis description
 */
export function getArcaneThesisDescription(thesisId: string, language: 'en' | 'it' = 'en'): string {
    const thesis = getArcaneThesisById(thesisId);
    if (language === 'it') return thesis?.descriptionIt || thesis?.description || '';
    return thesis?.description || '';
}

/**
 * Get thesis abilities available at a specific character level
 */
export function getThesisAbilitiesForLevel(thesisId: string, level: number): ThesisAbility[] {
    const thesis = getArcaneThesisById(thesisId);
    if (!thesis) return [];

    return thesis.abilities.filter(ability =>
        !ability.level || ability.level <= level
    );
}

/**
 * Check if thesis grants initial feat
 */
export function thesisGrantsFeat(thesisId: string): boolean {
    const thesis = getArcaneThesisById(thesisId);
    return thesis?.grantsFeat || false;
}

/**
 * Check if thesis has daily feat selection
 */
export function thesisHasDailyFeatSelection(thesisId: string): boolean {
    const thesis = getArcaneThesisById(thesisId);
    return thesis?.featSelection !== undefined;
}

/**
 * Get max feat level for daily feat selection
 */
export function getMaxFeatLevelForThesis(character: Character): number {
    const thesis = getCharacterArcaneThesis(character);
    if (!thesis || !thesis.featSelection) return 0;

    const { maxFeatLevel } = thesis.featSelection;
    return maxFeatLevel ? maxFeatLevel(character.level) : 0;
}

/**
 * Check if character can select daily spellshape feat (Experimental Spellshaping)
 */
export function canSelectDailySpellshape(character: Character): boolean {
    return hasArcaneThesis(character, 'experimental-spellshaping') &&
        character.level >= 4;
}

/**
 * Spell Substitution: nessun limite giornaliero nel testo Foundry (10 minuti per slot).
 */
export function hasSpellSubstitution(character: Character): boolean {
    return hasArcaneThesis(character, 'spell-substitution');
}

/**
 * Get staff preparation capacity (Staff Nexus)
 */
export function getStaffPreparationCapacity(character: Character): number {
    if (!hasArcaneThesis(character, 'staff-nexus')) return 0;

    const level = character.level;
    if (level >= 16) return 3;
    if (level >= 8) return 2;
    return 1;
}

/**
 * Abilita' extra del famiglio (Improved Familiar Attunement): +1, +1 ai livelli 6, 12 e 18.
 */
export function getFamiliarBonusAbilities(character: Character): number {
    if (!hasArcaneThesis(character, 'improved-familiar-attunement')) return 0;
    const level = character.level;
    return 1 + (level >= 6 ? 1 : 0) + (level >= 12 ? 1 : 0) + (level >= 18 ? 1 : 0);
}
