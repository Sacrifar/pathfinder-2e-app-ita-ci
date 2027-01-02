/**
 * Centralized Level-Based Progression Tables
 *
 * This file contains all class ability progressions that scale with level.
 * This eliminates hard-coded level checks scattered throughout the codebase
 * and makes it trivial to apply errata/patches.
 *
 * Pattern:
 * - Each progression has a unique ID
 * - Each entry specifies level and value
 * - Values can be numbers, strings (dice formulas), or objects
 * - Helper functions provide type-safe access
 *
 * Usage:
 * ```typescript
 * const progression = getAbilityProgression('sneak-attack');
 * const value = getProgressionValue(progression, character.level);
 * ```
 */

export interface ProgressionEntry<T = unknown> {
    level: number;
    value: T;
}

export interface AbilityProgression<T = unknown> {
    id: string;
    className: string;
    abilityName: string;
    abilityNameIt?: string;
    progression: ProgressionEntry<T>[];
    description?: string;
    descriptionIt?: string;
}

/**
 * All class ability progressions indexed by ID
 */
export const CLASS_ABILITY_PROGRESSIONS: Record<string, AbilityProgression> = {
    'animist-invocations': {
        id: 'animist-invocations', className: 'Animist', abilityName: 'Animistic Practice',
        progression: [{ level: 1, value: 1 }, { level: 9, value: 2 }, { level: 17, value: 3 }],
    },
    'scroll-esoterica': {
        id: 'scroll-esoterica', className: 'Thaumaturge', abilityName: 'Scroll Esoterica',
        progression: [6, 8, 12, 14, 16, 18, 20].map((level, index) => ({ level, value: index + 1 })),
    },
    'alchemical-shot-bomb': {
        id: 'alchemical-shot-bomb', className: 'Gunslinger', abilityName: 'Alchemical Shot', abilityNameIt: 'Colpo Alchemico',
        progression: [{ level: 1, value: 1 }, { level: 11, value: 2 }, { level: 17, value: 3 }],
    },
    'fulminating-shot': {
        id: 'fulminating-shot', className: 'Gunslinger', abilityName: 'Fulminating Shot', abilityNameIt: 'Colpo Fulminante',
        progression: [{ level: 6, value: 1 }, { level: 12, value: 2 }, { level: 18, value: 3 }],
    },
    'wings-of-bone-and-sinew': {
        id: 'wings-of-bone-and-sinew',
        className: 'Necromancer',
        abilityName: 'Wings of Bone and Sinew',
        progression: [{ level: 1, value: 'minutes' }, { level: 16, value: 'permanent' }],
    },
    // ============================================================================
    // ROGUE: Sneak Attack
    // ============================================================================
    'sneak-attack': {
        id: 'sneak-attack',
        className: 'Rogue',
        abilityName: 'Sneak Attack',
        abilityNameIt: 'Attacco Furtivo',
        progression: [
            { level: 1, value: { dice: 1, formula: '1d6' } },
            { level: 5, value: { dice: 2, formula: '2d6' } },
            { level: 11, value: { dice: 3, formula: '3d6' } },
            { level: 17, value: { dice: 4, formula: '4d6' } },
        ],
        description: 'Extra precision damage dealt when attacking flat-footed creatures',
        descriptionIt: 'Danno di precisione extra inflitto quando si attaccano creature Impreparate',
    },

    // ============================================================================
    // FIGHTER: Weapon Specialization
    // ============================================================================
    'weapon-specialization': {
        id: 'weapon-specialization',
        className: 'Fighter',
        abilityName: 'Weapon Specialization',
        abilityNameIt: 'Specializzazione con le Armi',
        progression: [
            { level: 7, value: 2 },
            { level: 15, value: 4 },
        ],
        description: 'Additional damage with weapons in which you have expert proficiency or better',
        descriptionIt: 'Danno addizionale con le armi in cui hai competenza esperto o superiore',
    },

    // ============================================================================
    // BARBARIAN: Rage Damage (Remaster: flat +2 on melee Strikes, halved for agile weapons; no scaling by level)
    // Barbarian Weapon Specialization uses the shared table in utils/weaponSpecialization.ts (L7 / Greater L15)
    // ============================================================================
    'rage-damage': {
        id: 'rage-damage',
        className: 'Barbarian',
        abilityName: 'Rage Damage',
        abilityNameIt: 'Danno da Furia',
        progression: [
            { level: 1, value: 2 },
        ],
        description: 'Additional damage on melee Strikes while raging (halved for agile weapons)',
        descriptionIt: 'Danno addizionale con i Colpi in mischia mentre sei in Furia (dimezzato per armi agili)',
    },

    // ============================================================================
    // RANGER: Hunt Prey Precision
    // ============================================================================
    'hunt-prey-precision': {
        id: 'hunt-prey-precision',
        className: 'Ranger',
        abilityName: 'Hunt Prey Precision Damage',
        abilityNameIt: 'Danno di Precisione Preda Cacciata',
        progression: [
            { level: 1, value: { dice: 1, formula: '1d8' } },
            { level: 11, value: { dice: 2, formula: '2d8' } },
            { level: 19, value: { dice: 3, formula: '3d8' } },
        ],
        description: 'Precision damage the first time you hit your hunted prey in a round (Precision hunter edge)',
        descriptionIt: 'Danno di precisione contro la preda cacciata (solo Ranger Precisione)',
    },

    // ============================================================================
    // ALCHEMIST: Perpetual Infusions - Item Level
    // ============================================================================
    'perpetual-infusions-level': {
        id: 'perpetual-infusions-level',
        className: 'Alchemist',
        abilityName: 'Perpetual Infusions Item Level',
        abilityNameIt: 'Livello Oggetto Infusioni Perpetue',
        progression: [
            { level: 7, value: 3 },
            { level: 11, value: 5 },
            { level: 13, value: 7 },
            { level: 15, value: 9 },
            { level: 17, value: 11 },
        ],
        description: 'Maximum item level for perpetual infusions',
        descriptionIt: 'Livello massimo oggetto per infusioni perpetue',
    },

    // ============================================================================
    // MONK: Flurry of Blows Extra Attacks
    // ============================================================================
    'flurry-of-blows-attacks': {
        id: 'flurry-of-blows-attacks',
        className: 'Monk',
        abilityName: 'Flurry of Blows',
        abilityNameIt: 'Raffica di Colpi',
        progression: [
            { level: 1, value: 2 }, // 2 Strikes (no feat adds a third)
        ],
        description: 'Number of strikes in Flurry of Blows',
        descriptionIt: 'Numero di colpi in Raffica di Colpi',
    },

    // ============================================================================
    // DRUID: Wild Shape Duration
    // ============================================================================
    'wild-shape-duration': {
        id: 'wild-shape-duration',
        className: 'Druid',
        abilityName: 'Wild Shape Duration',
        abilityNameIt: 'Durata Forma Selvatica',
        progression: [
            { level: 1, value: { minutes: 10 } },
            { level: 8, value: { hours: 1 } },
        ],
        description: 'Duration of Wild Shape transformation',
        descriptionIt: 'Durata della trasformazione Forma Selvatica',
    },


    // ============================================================================
    // INVESTIGATOR: Strategic Strike
    // ============================================================================
    'strategic-strike': {
        id: 'strategic-strike',
        className: 'Investigator',
        abilityName: 'Strategic Strike',
        abilityNameIt: 'Colpo Strategico',
        progression: [
            { level: 1, value: { dice: 1, formula: '1d6' } },
            { level: 5, value: { dice: 2, formula: '2d6' } },
            { level: 9, value: { dice: 3, formula: '3d6' } },
            { level: 13, value: { dice: 4, formula: '4d6' } },
            { level: 17, value: { dice: 5, formula: '5d6' } },
        ],
        description: 'Extra precision damage when using Devise a Stratagem',
        descriptionIt: 'Danno di precisione extra quando usi Escogitare uno Stratagemma',
    },

    // ============================================================================
    // RUNESMITH: Runic Repertoire (known runes) and maximum etched runes
    // ============================================================================
    'runesmith-repertoire-size': {
        id: 'runesmith-repertoire-size',
        className: 'Runesmith',
        abilityName: 'Runic Repertoire',
        abilityNameIt: 'Repertorio Runico',
        progression: [
            { level: 1, value: 4 },
            { level: 5, value: 6 },
            { level: 9, value: 8 },
            { level: 13, value: 10 },
            { level: 17, value: 12 },
        ],
        description: 'Number of runes known in the runic repertoire',
        descriptionIt: 'Numero di rune conosciute nel repertorio runico',
    },
    'runesmith-max-etched-runes': {
        id: 'runesmith-max-etched-runes',
        className: 'Runesmith',
        abilityName: 'Maximum Etched Runes',
        abilityNameIt: 'Rune Incise Massime',
        progression: [
            { level: 1, value: 2 },
            { level: 5, value: 3 },
            { level: 9, value: 4 },
            { level: 13, value: 5 },
            { level: 17, value: 6 },
        ],
        description: 'Maximum number of runes that can be etched at once',
        descriptionIt: 'Numero massimo di rune che possono essere incise contemporaneamente',
    },

    // ============================================================================
    // MAGUS: Arcane Cascade extra damage (flat; also the spell resistance while in the stance)
    // Arcane Cascade: 1 extra force damage; 2 with Weapon Specialization (L7); 3 with Greater (L15)
    // ============================================================================
    'arcane-cascade-damage': {
        id: 'arcane-cascade-damage',
        className: 'Magus',
        abilityName: 'Arcane Cascade Extra Damage',
        abilityNameIt: 'Danno Extra Cascata Arcana',
        progression: [
            { level: 1, value: 1 },
            { level: 7, value: 2 },
            { level: 15, value: 3 },
        ],
        description: 'Extra damage (and spell resistance) while in Arcane Cascade stance',
        descriptionIt: 'Danno extra (e resistenza agli incantesimi) mentre sei in posizione Cascata Arcana',
    },

    // ============================================================================
    // KINETICIST: Elemental Blast Damage Dice
    // ============================================================================
    'elemental-blast-damage': {
        id: 'elemental-blast-damage',
        className: 'Kineticist',
        abilityName: 'Elemental Blast Damage',
        abilityNameIt: 'Danno Esplosione Elementale',
        progression: [
            { level: 1, value: { dice: 1, diceSize: 6 } },
            { level: 5, value: { dice: 2, diceSize: 6 } },
            { level: 9, value: { dice: 3, diceSize: 6 } },
            { level: 13, value: { dice: 4, diceSize: 6 } },
            { level: 17, value: { dice: 5, diceSize: 6 } },
        ],
        description: 'Base damage dice for elemental blast',
        descriptionIt: 'Dadi danno base per esplosione elementale',
    },

    // Impulse attack proficiency (Kineticist): Trained, Expert at 7, Master at 15, Legendary at 19 (same thresholds the impulse panel used before)
    'impulse-proficiency': {
        id: 'impulse-proficiency',
        className: 'Kineticist',
        abilityName: 'Impulse Attack Proficiency',
        abilityNameIt: "Competenza d'attacco degli impulsi",
        progression: [
            { level: 1, value: 'trained' },
            { level: 7, value: 'expert' },
            { level: 15, value: 'master' },
            { level: 19, value: 'legendary' },
        ],
        description: 'Proficiency rank of impulse attack rolls and DCs',
        descriptionIt: "Grado di competenza dei tiri per colpire e delle CD degli impulsi",
    },

    // ============================================================================
    // GUNSLINGER: Singular Expertise
    // ============================================================================
    'singular-expertise-damage': {
        id: 'singular-expertise-damage',
        className: 'Gunslinger',
        abilityName: 'Singular Expertise',
        abilityNameIt: 'Competenza Singolare',
        progression: [
            { level: 5, value: 1 },
            { level: 11, value: 2 },
            { level: 17, value: 3 },
        ],
        description: 'Additional damage with firearms and crossbows',
        descriptionIt: 'Danno addizionale con armi da fuoco e balestre',
    },

    // ============================================================================
    // INVENTOR: Overdrive Extra Damage
    // ============================================================================
    'overdrive-damage': {
        id: 'overdrive-damage',
        className: 'Inventor',
        abilityName: 'Overdrive Damage',
        abilityNameIt: 'Danno Sovraccarico',
        progression: [
            { level: 1, value: 1 },
            { level: 7, value: 2 },
            { level: 15, value: 3 },
        ],
        description: 'Additional damage while in overdrive',
        descriptionIt: 'Danno addizionale mentre sei in sovraccarico',
    },

    // ============================================================================
    // SUMMONER: Eidolon proficiency ranks (Secrets of Magic)
    // Shared Vigilance 3, Eidolon Unarmed Expertise 5, Shared Reflexes 9,
    // Eidolon Defensive Expertise 11, Twin Juggernauts 11, Eidolon Unarmed Mastery 13,
    // Shared Resolve 15, Eidolon Defensive Mastery 19
    // ============================================================================
    'eidolon-perception': {
        id: 'eidolon-perception',
        className: 'Summoner',
        abilityName: 'Eidolon Perception',
        abilityNameIt: 'Percezione Eidolon',
        progression: [
            { level: 1, value: 'trained' },
            { level: 3, value: 'expert' },
        ],
        description: 'Eidolon Perception proficiency rank',
        descriptionIt: "Grado di competenza in Percezione dell'eidolon",
    },
    'eidolon-fortitude': {
        id: 'eidolon-fortitude',
        className: 'Summoner',
        abilityName: 'Eidolon Fortitude',
        abilityNameIt: 'Tempra Eidolon',
        progression: [
            { level: 1, value: 'expert' },
            { level: 11, value: 'master' },
        ],
        description: 'Eidolon Fortitude proficiency rank',
        descriptionIt: "Grado di competenza in Tempra dell'eidolon",
    },
    'eidolon-reflex': {
        id: 'eidolon-reflex',
        className: 'Summoner',
        abilityName: 'Eidolon Reflex',
        abilityNameIt: 'Riflessi Eidolon',
        progression: [
            { level: 1, value: 'trained' },
            { level: 9, value: 'expert' },
        ],
        description: 'Eidolon Reflex proficiency rank',
        descriptionIt: "Grado di competenza in Riflessi dell'eidolon",
    },
    'eidolon-will': {
        id: 'eidolon-will',
        className: 'Summoner',
        abilityName: 'Eidolon Will',
        abilityNameIt: 'Volontà Eidolon',
        progression: [
            { level: 1, value: 'expert' },
            { level: 15, value: 'master' },
        ],
        description: 'Eidolon Will proficiency rank',
        descriptionIt: "Grado di competenza in Volontà dell'eidolon",
    },
    'eidolon-unarmed-attacks': {
        id: 'eidolon-unarmed-attacks',
        className: 'Summoner',
        abilityName: 'Eidolon Unarmed Attacks',
        abilityNameIt: "Attacchi senz'armi Eidolon",
        progression: [
            { level: 1, value: 'trained' },
            { level: 5, value: 'expert' },
            { level: 13, value: 'master' },
        ],
        description: 'Eidolon unarmed attack proficiency rank',
        descriptionIt: "Grado di competenza negli attacchi senz'armi dell'eidolon",
    },
    'eidolon-unarmored-defense': {
        id: 'eidolon-unarmored-defense',
        className: 'Summoner',
        abilityName: 'Eidolon Unarmored Defense',
        abilityNameIt: 'Difesa senza armatura Eidolon',
        progression: [
            { level: 1, value: 'trained' },
            { level: 11, value: 'expert' },
            { level: 19, value: 'master' },
        ],
        description: 'Eidolon unarmored defense proficiency rank',
        descriptionIt: "Grado di competenza nella difesa senza armatura dell'eidolon",
    },

    // ============================================================================
    // SUMMONER: Eidolon Weapon Specialization (7) / Greater (15), extra damage by attack rank
    // ============================================================================
    'eidolon-weapon-specialization': {
        id: 'eidolon-weapon-specialization',
        className: 'Summoner',
        abilityName: 'Eidolon Weapon Specialization',
        abilityNameIt: "Specializzazione con le Armi dell'Eidolon",
        progression: [
            { level: 7, value: { expert: 2, master: 3, legendary: 4 } },
            { level: 15, value: { expert: 4, master: 6, legendary: 8 } },
        ],
        description: 'Extra damage with eidolon unarmed attacks, by proficiency rank',
        descriptionIt: "Danno extra con gli attacchi senz'armi dell'eidolon, in base al grado di competenza",
    },

    // ============================================================================
    // SWASHBUCKLER: Eternal Confidence (19): a finisher Strike or Opportune Riposte can carry the failure effect of Confident Finisher
    // ============================================================================
    'eternal-confidence': {
        id: 'eternal-confidence',
        className: 'Swashbuckler',
        abilityName: 'Eternal Confidence',
        abilityNameIt: 'Fiducia Eterna',
        progression: [
            { level: 19, value: { confidentFailureOnEveryFinisher: true } },
        ],
        description: 'Any finisher Strike (and Opportune Riposte) can have the failure effect of Confident Finisher, with the Precise Finisher increase',
        descriptionIt: "Ogni Colpo di un finalizzatore (e Riposta Opportuna) può avere l'effetto sul fallimento di Finalizzatore Sicuro, con l'aumento di Finalizzatore Preciso",
    },
};

/**
 * Get a progression by ID
 */
export function getAbilityProgression<T = unknown>(id: string): AbilityProgression<T> | undefined {
    return CLASS_ABILITY_PROGRESSIONS[id] as AbilityProgression<T> | undefined;
}

/**
 * Get the progression value for a specific level
 * Returns the value for the highest level <= characterLevel
 */
export function getProgressionValue<T = unknown>(
    progressionId: string,
    characterLevel: number
): T | undefined {
    const progression = getAbilityProgression(progressionId);
    if (!progression) return undefined;

    // Find the highest level entry that is <= characterLevel
    let result: T | undefined = undefined;
    for (const entry of progression.progression) {
        if (entry.level <= characterLevel) {
            result = entry.value as T;
        } else {
            break; // Progression is sorted by level
        }
    }
    return result;
}

/**
 * Get progression value with type assertion
 */
export function getProgressionValueTyped<T>(
    progressionId: string,
    characterLevel: number
): T | undefined {
    return getProgressionValue<T>(progressionId, characterLevel);
}

/**
 * Check if a character has reached a specific progression level
 */
export function hasReachedProgressionLevel(
    progressionId: string,
    characterLevel: number,
    targetLevel: number
): boolean {
    const progression = getAbilityProgression(progressionId);
    if (!progression) return false;

    return progression.progression.some(
        entry => entry.level === targetLevel && characterLevel >= targetLevel
    );
}

/**
 * Get all progression levels
 */
export function getProgressionLevels(progressionId: string): number[] {
    const progression = getAbilityProgression(progressionId);
    if (!progression) return [];

    return progression.progression.map(entry => entry.level);
}

/**
 * Get progressions for a specific class
 */
export function getProgressionsForClass(className: string): AbilityProgression[] {
    return Object.values(CLASS_ABILITY_PROGRESSIONS).filter(
        prog => prog.className === className
    );
}

/**
 * Validate that all progressions are correctly formatted
 */
export function validateProgressions(): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const [id, progression] of Object.entries(CLASS_ABILITY_PROGRESSIONS)) {
        // Check ID matches
        if (progression.id !== id) {
            errors.push(`Progression ${id}: ID mismatch (${progression.id})`);
        }

        // Check progressions are sorted by level
        for (let i = 1; i < progression.progression.length; i++) {
            if (progression.progression[i].level <= progression.progression[i - 1].level) {
                errors.push(
                    `Progression ${id}: Not sorted by level (${progression.progression[i - 1].level} -> ${progression.progression[i].level})`
                );
            }
        }

        // Check levels are valid (1-20)
        for (const entry of progression.progression) {
            if (entry.level < 1 || entry.level > 20) {
                errors.push(`Progression ${id}: Invalid level ${entry.level} (must be 1-20)`);
            }
        }

        // Warn if progression starts above level 1
        if (progression.progression[0]?.level > 1) {
            warnings.push(
                `Progression ${id}: Starts at level ${progression.progression[0].level} (not level 1)`
            );
        }
    }

    return { errors, warnings };
}
