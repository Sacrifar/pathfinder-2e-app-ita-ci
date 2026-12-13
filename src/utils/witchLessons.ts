/**
 * Witch Lesson System
 *
 * This file contains the lesson system for the Witch class.
 * Lessons are granted by Basic Lesson, Greater Lesson, and Major Lesson feats.
 * Each lesson grants a hex and teaches the familiar a spell.
 */

import { Character } from '@/types/character';
import { isWitchClass } from './witchClass';
import { getEffectiveFeats } from './featSlotUsage';

export type WitchLessonId =
    // Basic Lessons (Level 2)
    | 'lesson-of-dreams'
    | 'lesson-of-elements'
    | 'lesson-of-life'
    | 'lesson-of-protection'
    | 'lesson-of-vengeance'
    | 'lesson-of-calamity'
    // Greater Lessons (Level 6)
    | 'lesson-of-mischief'
    | 'lesson-of-shadow'
    | 'lesson-of-snow'
    | 'lesson-of-favors'
    | 'lesson-of-decay'
    | 'lesson-of-the-flock'
    | 'lesson-of-the-shark'
    | 'lesson-of-memory'
    | 'lesson-of-vows'
    // Major Lessons (Level 10)
    | 'lesson-of-bargains'
    | 'lesson-of-death'
    | 'lesson-of-renewal'
    | 'lesson-of-the-frozen-queen';

export type WitchLessonTier = 'basic' | 'greater' | 'major';

export type WitchLesson = {
    id: WitchLessonId;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    tier: WitchLessonTier;
    level: number;
    hexSpell: string; // Hex spell ID
    familiarSpell: string | string[]; // Familiar spell ID(s) - some lessons offer choice
    rarity: 'common' | 'uncommon' | 'rare';
};

export const WITCH_LESSONS: Record<WitchLessonId, WitchLesson> = {
    // Basic Lessons (Level 2)
    'lesson-of-dreams': {
        id: 'lesson-of-dreams',
        name: 'Lesson of Dreams',
        nameIt: 'Lezione dei Sogni',
        description: 'You gain the Veil of Dreams hex, and your familiar learns Sleep.',
        descriptionIt: 'Ottieni il maleficio Velo dei Sogni e il tuo famiglio impara Sonno.',
        tier: 'basic',
        level: 2,
        hexSpell: 'veil-of-dreams', // Veil of Dreams hex
        familiarSpell: 'sleep', // Sleep
        rarity: 'common',
    },
    'lesson-of-elements': {
        id: 'lesson-of-elements',
        name: 'Lesson of the Elements',
        nameIt: 'Lezione degli Elementi',
        description: 'You gain the Elemental Betrayal hex. Your familiar learns your choice of Breathe Fire, Air Bubble, Hydraulic Push, or Pummeling Rubble.',
        descriptionIt: 'Ottieni il maleficio Tradimento Elementale. Il tuo famiglio impara la tua scelta tra Soffiare Fuoco, Bolla d\'Aria, Spinta Idraulica o Macerie Martellanti.',
        tier: 'basic',
        level: 2,
        hexSpell: 'elemental-betrayal', // Elemental Betrayal hex
        familiarSpell: ['breathe-fire', 'air-bubble', 'hydraulic-push', 'pummeling-rubble'], // Choice
        rarity: 'common',
    },
    'lesson-of-life': {
        id: 'lesson-of-life',
        name: 'Lesson of Life',
        nameIt: 'Lezione della Vita',
        description: 'You gain the Life Boost hex, and your familiar learns Spirit Link.',
        descriptionIt: 'Ottieni il maleficio Impulso Vitale e il tuo famiglio impara Legame Spirituale.',
        tier: 'basic',
        level: 2,
        hexSpell: 'life-boost', // Life Boost hex
        familiarSpell: 'spirit-link', // Spirit Link
        rarity: 'common',
    },
    'lesson-of-protection': {
        id: 'lesson-of-protection',
        name: 'Lesson of Protection',
        nameIt: 'Lezione della Protezione',
        description: 'You gain the Blood Ward hex; your familiar learns Mystic Armor.',
        descriptionIt: 'Ottieni il maleficio Protezione del Sangue e il tuo famiglio impara Armatura Mistica.',
        tier: 'basic',
        level: 2,
        hexSpell: 'blood-ward', // Blood Ward hex
        familiarSpell: 'mystic-armor', // Mystic Armor
        rarity: 'common',
    },
    'lesson-of-vengeance': {
        id: 'lesson-of-vengeance',
        name: 'Lesson of Vengeance',
        nameIt: 'Lezione della Vendetta',
        description: 'You gain the Needle of Vengeance hex, and your familiar learns Phantom Pain.',
        descriptionIt: 'Ottieni il maleficio Ago della Vendetta e il tuo famiglio impara Dolore Fantasma.',
        tier: 'basic',
        level: 2,
        hexSpell: 'needle-of-vengeance', // Needle of Vengeance hex
        familiarSpell: 'phantom-pain', // Phantom Pain
        rarity: 'common',
    },
    'lesson-of-calamity': {
        id: 'lesson-of-calamity',
        name: 'Lesson of Calamity',
        nameIt: 'Lezione della Calamità',
        description: 'You gain the Stumbling Curse hex, and your familiar learns Ill Omen.',
        descriptionIt: 'Ottieni il maleficio Maledizione Vacillante e il tuo famiglio impara Cattivo Presagio.',
        tier: 'basic',
        level: 2,
        hexSpell: 'stumbling-curse', // Stumbling Curse hex
        familiarSpell: 'ill-omen', // Ill Omen
        rarity: 'uncommon',
    },
    // Greater Lessons (Level 6)
    'lesson-of-mischief': {
        id: 'lesson-of-mischief',
        name: 'Lesson of Mischief',
        nameIt: 'Lezione della Malizia',
        description: 'You gain the Deceiver\'s Cloak hex, and your familiar learns Mad Monkeys.',
        descriptionIt: 'Ottieni il maleficio Mantello dell\'Ingannatore e il tuo famiglio impara Scimmie Pazze.',
        tier: 'greater',
        level: 6,
        hexSpell: 'deceivers-cloak', // Deceiver's Cloak hex
        familiarSpell: 'mad-monkeys', // Mad Monkeys
        rarity: 'common',
    },
    'lesson-of-shadow': {
        id: 'lesson-of-shadow',
        name: 'Lesson of Shadow',
        nameIt: 'Lezione dell\'Ombra',
        description: 'You gain the Malicious Shadow hex, and your familiar learns Chilling Darkness.',
        descriptionIt: 'Ottieni il maleficio Ombra Malvagia e il tuo famiglio impara Oscurità Gelida.',
        tier: 'greater',
        level: 6,
        hexSpell: 'malicious-shadow', // Malicious Shadow hex
        familiarSpell: 'chilling-darkness', // Chilling Darkness
        rarity: 'common',
    },
    'lesson-of-snow': {
        id: 'lesson-of-snow',
        name: 'Lesson of Snow',
        nameIt: 'Lezione della Neve',
        description: 'You gain the Personal Blizzard hex, and your familiar learns Wall of Wind.',
        descriptionIt: 'Ottieni il maleficio Bufera Personale e il tuo famiglio impara Muro di Vento.',
        tier: 'greater',
        level: 6,
        hexSpell: 'personal-blizzard', // Personal Blizzard hex
        familiarSpell: 'wall-of-wind', // Wall of Wind
        rarity: 'common',
    },
    'lesson-of-favors': {
        id: 'lesson-of-favors',
        name: 'Lesson of Favors',
        nameIt: 'Lezione dei Favori',
        description: 'You gain the Return the Favor hex, and your familiar learns Mind of Menace.',
        descriptionIt: 'Ottieni il maleficio Ricambiare il Favore e il tuo famiglio impara Mente Minacciosa.',
        tier: 'greater',
        level: 6,
        hexSpell: 'return-the-favor', // Return the Favor hex
        familiarSpell: 'mind-of-menace', // Mind of Menace
        rarity: 'common',
    },
    'lesson-of-decay': {
        id: 'lesson-of-decay',
        name: 'Lesson of Decay',
        nameIt: 'Lezione del Decadimento',
        description: 'All living things eventually decay. You gain the Mycological Malady hex, and your familiar learns Insect Form.',
        descriptionIt: 'Tutte le cose viventi alla fine decadono. Ottieni il maleficio Malattia Micologica e il tuo famiglio impara Forma di Insetto.',
        tier: 'greater',
        level: 6,
        hexSpell: 'mycological-malady', // Mycological Malady hex
        familiarSpell: 'insect-form', // Insect Form
        rarity: 'common',
    },
    'lesson-of-the-flock': {
        id: 'lesson-of-the-flock',
        name: 'Lesson of the Flock',
        nameIt: 'Lezione del Gregge',
        description: 'Power flows when many work as one. You gain the Sheltering Wings hex, and your familiar learns Levitate.',
        descriptionIt: 'Il potere fluisce quando molti lavorano come uno. Ottieni il maleficio Ali Protettive e il tuo famiglio impara Levitazione.',
        tier: 'greater',
        level: 6,
        hexSpell: 'sheltering-wings', // Sheltering Wings hex
        familiarSpell: 'levitate', // Levitate
        rarity: 'common',
    },
    'lesson-of-the-shark': {
        id: 'lesson-of-the-shark',
        name: 'Lesson of the Shark',
        nameIt: 'Lezione dello Squalo',
        description: 'Learn the ways of this deadly oceanic predator. You gain the Blood in the Water hex, and your familiar learns Feet to Fins.',
        descriptionIt: 'Impara i modi di questo predatore oceanico mortale. Ottieni il maleficio Sangue nell\'Acqua e il tuo famiglio impara Piedi in Pinne.',
        tier: 'greater',
        level: 6,
        hexSpell: 'blood-in-the-water', // Blood in the Water hex
        familiarSpell: 'feet-to-fins', // Feet to Fins
        rarity: 'common',
    },
    'lesson-of-memory': {
        id: 'lesson-of-memory',
        name: 'Lesson of Memory',
        nameIt: 'Lezione della Memoria',
        description: 'Cobyslarni has untold years of memories. You gain the Unravel Knowledge hex, and your familiar learns Hypercognition.',
        descriptionIt: 'Cobyslarni ha infiniti anni di memorie. Ottieni il maleficio Disfare la Conoscenza e il tuo famiglio impara Ipercognizione.',
        tier: 'greater',
        level: 6,
        hexSpell: 'unravel-knowledge', // Unravel Knowledge hex
        familiarSpell: 'hypercognition', // Hypercognition
        rarity: 'common',
    },
    'lesson-of-vows': {
        id: 'lesson-of-vows',
        name: 'Lesson of Vows',
        nameIt: 'Lezione dei Voti',
        description: 'Words have power, and those who use them to deceive should be prepared to face the consequences. You gain the Censure Falsehoods hex, and your familiar learns Ring of Truth.',
        descriptionIt: 'Le parole hanno potere, e coloro che le usano per ingannare devono essere pronti ad affrontarne le conseguenze. Ottieni il maleficio Censura delle Menzogne e il tuo famiglio impara Anello della Verità.',
        tier: 'greater',
        level: 6,
        hexSpell: 'censure-falsehoods', // Censure Falsehoods hex
        familiarSpell: 'ring-of-truth', // Ring of Truth
        rarity: 'common',
    },
    // Major Lessons (Level 10)
    'lesson-of-bargains': {
        id: 'lesson-of-bargains',
        name: 'Lesson of Bargains',
        nameIt: 'Lezione dei Patti',
        description: 'You gain the Over the Coals hex, and your familiar learns Subconscious Suggestion.',
        descriptionIt: 'Ottieni il maleficio Sui Carboni Ardenti e il tuo famiglio impara Suggestione Subconscia.',
        tier: 'major',
        level: 10,
        hexSpell: 'over-the-coals', // Over the Coals hex
        familiarSpell: 'subconscious-suggestion', // Subconscious Suggestion
        rarity: 'common',
    },
    'lesson-of-death': {
        id: 'lesson-of-death',
        name: 'Lesson of Death',
        nameIt: 'Lezione della Morte',
        description: 'You gain the Curse of Death hex, and your familiar learns Raise Dead.',
        descriptionIt: 'Ottieni il maleficio Maledizione della Morte e il tuo famiglio impara Resuscitare Morti.',
        tier: 'major',
        level: 10,
        hexSpell: 'curse-of-death', // Curse of Death hex
        familiarSpell: 'raise-dead', // Raise Dead
        rarity: 'common',
    },
    'lesson-of-renewal': {
        id: 'lesson-of-renewal',
        name: 'Lesson of Renewal',
        nameIt: 'Lezione del Rinnovamento',
        description: 'You gain the Restorative Moment hex, and your familiar learns Field of Life.',
        descriptionIt: 'Ottieni il maleficio Momento Ristoratore e il tuo famiglio impara Campo di Vita.',
        tier: 'major',
        level: 10,
        hexSpell: 'restorative-moment', // Restorative Moment hex
        familiarSpell: 'field-of-life', // Field of Life
        rarity: 'common',
    },
    'lesson-of-the-frozen-queen': {
        id: 'lesson-of-the-frozen-queen',
        name: 'Lesson of the Frozen Queen',
        nameIt: 'Lezione della Regina Gelata',
        description: 'You gain the Glacial Heart hex and your familiar learns Wall of Ice.',
        descriptionIt: 'Ottieni il maleficio Cuore Glaciale e il tuo famiglio impara Muro di Ghiaccio.',
        tier: 'major',
        level: 10,
        hexSpell: 'glacial-heart', // Glacial Heart hex
        familiarSpell: 'wall-of-ice', // Wall of Ice
        rarity: 'rare',
    },
};

/**
 * Get lesson by ID
 */
export function getWitchLesson(lessonId: string | undefined): WitchLesson | null {
    if (!lessonId) return null;
    return WITCH_LESSONS[lessonId as WitchLessonId] || null;
}

/**
 * Get all lessons
 */
export function getAllWitchLessons(): WitchLesson[] {
    return Object.values(WITCH_LESSONS);
}

/**
 * Get lessons by tier
 */
export function getLessonsByTier(tier: WitchLessonTier): WitchLesson[] {
    return Object.values(WITCH_LESSONS).filter(l => l.tier === tier);
}

/**
 * Get basic lessons (for Basic Lesson feat)
 */
export function getBasicLessons(): WitchLesson[] {
    return getLessonsByTier('basic');
}

/**
 * Get greater lessons (for Greater Lesson feat)
 * Note: Greater Lesson feat allows choosing greater OR basic lessons
 */
export function getGreaterLessonChoices(): WitchLesson[] {
    return Object.values(WITCH_LESSONS).filter(l => l.tier === 'greater' || l.tier === 'basic');
}

/**
 * Get major lessons (for Major Lesson feat)
 * Note: Major Lesson feat allows choosing major, greater, OR basic lessons
 */
export function getMajorLessonChoices(): WitchLesson[] {
    return Object.values(WITCH_LESSONS); // All lessons
}

/**
 * Get lessons by level
 */
export function getLessonsByLevel(level: number): WitchLesson[] {
    return Object.values(WITCH_LESSONS).filter(l => l.level <= level);
}

/**
 * Get lessons by rarity
 */
export function getLessonsByRarity(rarity: 'common' | 'uncommon' | 'rare'): WitchLesson[] {
    return Object.values(WITCH_LESSONS).filter(l => l.rarity === rarity);
}

/**
 * Get hex spell from lesson
 */
export function getLessonHexSpell(lessonId: string | undefined): string | null {
    const lesson = getWitchLesson(lessonId);
    return lesson?.hexSpell || null;
}

/**
 * Get familiar spells from lesson
 */
export function getLessonFamiliarSpells(lessonId: string | undefined): string | string[] | null {
    const lesson = getWitchLesson(lessonId);
    return lesson?.familiarSpell || null;
}

/**
 * Check if character has a specific lesson
 */
export function hasWitchLesson(character: Character, lessonId: WitchLessonId): boolean {
    if (!isWitchClass(character)) return false;
    // Lessons are stored in feats as choices
    return getEffectiveFeats(character).some(feat =>
        feat.choices?.some(choice =>
            choice === lessonId || choice === `lesson-${lessonId}`
        )
    );
}

/**
 * Get all lessons a character has learned
 */
export function getCharacterWitchLessons(character: Character): WitchLesson[] {
    if (!isWitchClass(character)) return [];
    const lessons: WitchLesson[] = [];
    for (const feat of getEffectiveFeats(character)) {
        if (feat.choices) {
            for (const choice of feat.choices) {
                const lesson = getWitchLesson(choice);
                if (lesson) {
                    lessons.push(lesson);
                }
            }
        }
    }
    return lessons;
}

/**
 * Count lessons by tier for a character
 */
export function countLessonsByTier(character: Character): { basic: number; greater: number; major: number } {
    const lessons = getCharacterWitchLessons(character);
    return {
        basic: lessons.filter(l => l.tier === 'basic').length,
        greater: lessons.filter(l => l.tier === 'greater').length,
        major: lessons.filter(l => l.tier === 'major').length,
    };
}
