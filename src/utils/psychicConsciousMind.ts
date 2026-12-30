/**
 * Psychic Conscious Mind System
 * Handles the 6 Conscious Mind options with their unique psi cantrips, granted spells, and amp mechanics
 */

import { lookupBySpecialization } from './specializationKeys';
import { Character } from '@/types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { planSpell } from './classFeatSpell';

// ============================================
// CONSCIOUS MIND DEFINITIONS
// ============================================

export interface PsychicConsciousMind {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    source: string;
    sourceIt: string;
    // Granted spells at each level (1-9)
    grantedSpells: {
        level1: string;
        level2: string;
        level3: string;
        level4: string;
        level5: string;
        level6: string;
        level7: string;
        level8: string;
        level9: string;
    };
    // Standard psi cantrips (2 cantrips shared across all minds of this type)
    standardCantrips: string[];
    // Unique psi cantrips (surface, deeper, deepest)
    uniqueCantrips: {
        surface: string;
        deeper: string;
        deepest: string;
    };
}

// The 6 Psychic Conscious Minds
export const PSYCHIC_CONSCIOUS_MINDS: PsychicConsciousMind[] = [
    {
        id: 'the-distant-grasp',
        name: 'The Distant Grasp',
        nameIt: 'L\'Afferrare a Distanza',
        description: 'Motion characterizes the physical. You wield telekinesis as an arm that can grasp the furthest and finest of objects.',
        descriptionIt: 'Il movimento caratterizza il fisico. Usi la telecinesi come un braccio che può afferrare gli oggetti più lontani e più piccoli.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Kinetic Ram',
            level2: 'Telekinetic Maneuver',
            level3: 'Gravity Well',
            level4: 'Fly',
            level5: 'Telekinetic Haul',
            level6: "Poltergeist's Fury",
            level7: 'Telekinetic Bombardment',
            level8: 'Falling Sky',
            level9: 'Implosion',
        },
        standardCantrips: ['Telekinetic Hand', 'Telekinetic Projectile'],
        uniqueCantrips: {
            surface: 'Telekinetic Rend',
            deeper: 'Vector Screen',
            deepest: 'Dancing Blade',
        },
    },
    {
        id: 'the-infinite-eye',
        name: 'The Infinite Eye',
        nameIt: 'L\'Occhio Infinito',
        description: 'The true strength of the mind lies in knowledge. You devote yourself to observing as much as possible with clairvoyance and precognition.',
        descriptionIt: 'La vera forza della mente risiede nella conoscenza. Ti dedichi a osservare il più possibile con chiaroveggenza e precognizione.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Sure Strike',
            level2: 'Augury',
            level3: 'Locate',
            level4: 'Clairvoyance',
            level5: 'Scouting Eye',
            level6: 'Truesight',
            level7: 'True Target',
            level8: 'Unrelenting Observation',
            level9: 'Foresight',
        },
        standardCantrips: ['Detect Magic', 'Guidance'],
        uniqueCantrips: {
            surface: 'Glimpse Weakness',
            deeper: 'Omnidirectional Scan',
            deepest: 'Foresee the Path',
        },
    },
    {
        id: 'the-oscillating-wave',
        name: 'The Oscillating Wave',
        nameIt: "L'Onda Oscillante",
        description: 'Energy is eternal and fundamental. Your powers let you shift energy—concentrating heat or freezing objects—in an endless oscillation.',
        descriptionIt: 'L\'energia è eterna e fondamentale. I tuoi poteri ti permettono di spostare l\'energia—concentrando il calore o congelando gli oggetti—in un\'oscillazione infinita.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Breathe Fire',
            level2: 'Blazing Bolt',
            level3: 'Fireball',
            level4: 'Ice Storm',
            level5: 'Howling Blizzard',
            level6: 'Frozen Fog',
            level7: 'Volcanic Eruption',
            level8: 'Arctic Rift',
            level9: 'Falling Stars',
        },
        standardCantrips: ['Ignition', 'Frostbite'],
        uniqueCantrips: {
            surface: 'Thermal Stasis',
            deeper: 'Entropic Wheel',
            deepest: 'Redistribute Potential',
        },
    },
    {
        id: 'the-silent-whisper',
        name: 'The Silent Whisper',
        nameIt: 'Il Sussurro Silenzioso',
        description: 'Every mind murmurs constantly. Your versatile telepathic abilities let you soothe allies or control enemies.',
        descriptionIt: 'Ogni mente mormora costantemente. Le tue abilità telepatiche versatili ti permettono di calmare gli alleati o controllare i nemici.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Mindlink',
            level2: 'Stupefy',
            level3: 'Heroism',
            level4: 'Telepathy',
            level5: 'Synaptic Pulse',
            level6: 'Sending',
            level7: 'Visions of Danger',
            level8: 'Uncontrollable Dance',
            level9: 'Telepathic Demand',
        },
        standardCantrips: ['Daze', 'Message'],
        uniqueCantrips: {
            surface: 'Forbidden Thought',
            deeper: 'Shatter Mind',
            deepest: 'Contagious Idea',
        },
    },
    {
        id: 'the-tangible-dream',
        name: 'The Tangible Dream',
        nameIt: 'Il Sogno Tangibile',
        description: 'You pull colors and shapes from the depth of your mind, projecting impossible creations into the world.',
        descriptionIt: 'Estrai colori e forme dalla profondità della tua mente, proiettando creazioni impossibili nel mondo.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Dizzying Colors',
            level2: 'Invisibility',
            level3: 'Sea of Thought',
            level4: 'Containment',
            level5: 'Etheric Shards',
            level6: 'Scintillating Safeguard',
            level7: 'Project Image',
            level8: 'Confusing Colors',
            level9: 'Resplendent Mansion',
        },
        standardCantrips: ['Figment', 'Shield'],
        uniqueCantrips: {
            surface: 'Imaginary Weapon',
            deeper: 'Astral Rain',
            deepest: 'Hologram Cage',
        },
    },
    {
        id: 'the-unbound-step',
        name: 'The Unbound Step',
        nameIt: 'Il Passo Disancorato',
        description: 'The mind can flit from thought to thought; why shouldn\'t you? You focus on motion in higher dimensions.',
        descriptionIt: 'La mente può passare da un pensiero all\'altro; perché non dovresti farlo anche tu? Ti concentri sul movimento in dimensioni superiori.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        grantedSpells: {
            level1: 'Thoughtful Gift',
            level2: 'Enlarge',
            level3: 'Rally Point',
            level4: 'Translocate',
            level5: 'Strange Geometry',
            level6: 'Collective Transposition',
            level7: 'Momentary Recovery',
            level8: 'Quandary',
            level9: 'Bilocation',
        },
        standardCantrips: ['Phase Bolt', 'Warp Step'],
        uniqueCantrips: {
            surface: 'Distortion Lens',
            deeper: 'Ghostly Shift',
            deepest: 'Tesseract Tunnel',
        },
    },
];

// ============================================
// CONSCIOUS MIND HELPER FUNCTIONS
// ============================================

/**
 * Get the character's selected Conscious Mind
 */
export function getPsychicConsciousMind(character: Character): PsychicConsciousMind | null {
    const mindId = character.psychicConsciousMind;
    if (mindId) return PSYCHIC_CONSCIOUS_MINDS.find(mind => mind.id === mindId) || null;
    // Builder stores the Foundry _id of the conscious mind in classSpecializationId; resolve via the option name
    const table: Record<string, PsychicConsciousMind> = {};
    for (const m of PSYCHIC_CONSCIOUS_MINDS) table[m.id] = m;
    return lookupBySpecialization(character, table) || null;
}

/**
 * Check if character has a specific Conscious Mind
 */
export function hasConsciousMind(character: Character, mindId: string): boolean {
    return character.psychicConsciousMind === mindId;
}

/**
 * Get the name of the character's Conscious Mind (localized)
 */
export function getConsciousMindName(character: Character, language: 'en' | 'it' = 'en'): string {
    const mind = getPsychicConsciousMind(character);
    if (!mind) return '';
    return language === 'it' ? mind.nameIt : mind.name;
}

/**
 * Get the psi cantrips granted by the Conscious Mind: three at level 1 (two common + surface), the deeper at level 6 and the deepest at level 10
 */
export function getPsiCantrips(character: Character): string[] {
    const mind = getPsychicConsciousMind(character);
    if (!mind) return [];
    // Dark Archive (Remastered), Conscious Mind: "You automatically gain the surface psi cantrip at 1st level,
    // automatically gain the deeper psi cantrip at 6th level, and automatically gain the deepest psi cantrip at 10th level" (B387).
    const level = character.level || 1;
    const out = [...mind.standardCantrips, mind.uniqueCantrips.surface];
    if (level >= 6) out.push(mind.uniqueCantrips.deeper);
    if (level >= 10) out.push(mind.uniqueCantrips.deepest);
    const extra = getParallelBreakthroughCantrip(character);
    if (extra && !out.includes(extra)) out.push(extra);
    return out;
}

/** Cantrips Parallel Breakthrough can pick: the common cantrips and the surface unique cantrip of the other conscious minds. */
export function getParallelBreakthroughOptions(character: Character): string[] {
    const own = getPsychicConsciousMind(character);
    const out: string[] = [];
    for (const m of PSYCHIC_CONSCIOUS_MINDS) {
        if (m.id === own?.id) continue;
        out.push(...m.standardCantrips, m.uniqueCantrips.surface);
    }
    return out;
}

/** The extra psi cantrip of Parallel Breakthrough (feat at or below the current level and a valid choice), else null. */
export function getParallelBreakthroughCantrip(character: Character): string | null {
    const has = characterHasEffectiveFeatId(character, 'parallel-breakthrough');
    if (!has) return null;
    const chosen = character.psychicParallelBreakthrough ?? planSpell(character, 'parallel-breakthrough')?.name;
    if (!chosen) return null;
    return getParallelBreakthroughOptions(character).find(n => n === chosen) ?? null;
}

/**
 * Get granted spells for a specific level from the Conscious Mind
 */
export function getGrantedSpell(character: Character, spellLevel: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9): string | null {
    const mind = getPsychicConsciousMind(character);
    if (!mind) return null;

    const levelMap: Record<number, keyof PsychicConsciousMind['grantedSpells']> = {
        1: 'level1',
        2: 'level2',
        3: 'level3',
        4: 'level4',
        5: 'level5',
        6: 'level6',
        7: 'level7',
        8: 'level8',
        9: 'level9',
    };

    return mind.grantedSpells[levelMap[spellLevel]] || null;
}

/**
 * Get all granted spells for the Conscious Mind
 */
export function getAllGrantedSpells(character: Character): string[] {
    const mind = getPsychicConsciousMind(character);
    if (!mind) return [];
    return Object.values(mind.grantedSpells);
}

/**
 * Set the character's Conscious Mind
 */
export function setPsychicConsciousMind(character: Character, mindId: string): Character {
    return {
        ...character,
        psychicConsciousMind: mindId,
    };
}

/**
 * Check if a cantrip is a psi cantrip for the character's Conscious Mind
 */
export function isPsiCantrip(character: Character, cantripName: string): boolean {
    const psiCantrips = getPsiCantrips(character);
    return psiCantrips.some(cantrip =>
        cantrip.toLowerCase() === cantripName.toLowerCase() ||
        cantripName.toLowerCase().includes(cantrip.toLowerCase().replace(/\s+/g, '-'))
    );
}

/**
 * Get Conscious Mind by ID
 */
export function getConsciousMindById(mindId: string): PsychicConsciousMind | null {
    return PSYCHIC_CONSCIOUS_MINDS.find(mind => mind.id === mindId) || null;
}
