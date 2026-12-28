/**
 * Effetti numerici dei talenti del Bardo derivati da zero a ogni ricalcolo:
 * - Perfect Encore (liv 20): un ulteriore slot incantesimo di 10° rango
 * - Soulsight (Bard) (liv 8): spiritsense impreciso, 60 ft
 * - Studious Capacity (liv 16): risorsa giornaliera "1 incantesimo senza slot" nel pannello Risorse
 * - Inspirational Focus (liv 12): il Rifocalizzare riempie tutta la riserva di Focus (vedi RestModal)
 */
import type { Character } from '../types';
import { hasClassFeatureOf } from './classFeatureOf';
import { applyClassResources, type SourcePlan } from './classResources';
import { getEffectiveFeats } from './featSlotUsage';

const PERFECT_ENCORE_IDS = ['perfect-encore', 'xhuXpOFOxDpJgngm'];
const SOULSIGHT_BARD_IDS = ['soulsight-bard', 'DYc108IqRBP9N9W6'];
const INSPIRATIONAL_FOCUS_IDS = ['inspirational-focus', 'UIRcjHxuSedoDOj4'];
const ENIGMAS_KNOWLEDGE_IDS = ['enigma\'s-knowledge', '8cbSVw8RnVzy5USe'];
const STUDIOUS_CAPACITY_IDS = ['studious-capacity', 'QGpcyvIezLMgmTia'];
export const STUDIOUS_CAPACITY_RESOURCE_ID = 'bard-studious-capacity';

function hasActiveFeat(character: Character, ids: string[]): boolean {
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level || 1));
}

export function hasPerfectEncore(character: Character): boolean {
    return hasActiveFeat(character, PERFECT_ENCORE_IDS) && (character.level || 1) >= 20;
}

export function hasBardSoulsight(character: Character): boolean {
    return hasActiveFeat(character, SOULSIGHT_BARD_IDS);
}

/** Aggiunge lo slot extra di 10° rango (il Bardo ne ha 1 dal liv 19) se il talento e' attivo. */
export function applyBardPerfectEncore(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc || !hasPerfectEncore(character)) return character;
    const cur = sc.spellSlots?.[10]?.max ?? 0;
    if (cur <= 0) return character;
    const max = cur + 1;
    return {
        ...character,
        spellcasting: {
            ...sc,
            spellSlots: { ...sc.spellSlots, 10: { max, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, max) } },
        },
    };
}

export function hasInspirationalFocus(character: Character): boolean {
    return hasActiveFeat(character, INSPIRATIONAL_FOCUS_IDS);
}

export function hasEnigmasKnowledge(character: Character): boolean {
    return hasActiveFeat(character, ENIGMAS_KNOWLEDGE_IDS);
}

/**
 * Studious Capacity: un incantesimo al giorno anche a slot esauriti (mai del rango piu' alto).
 * Risorsa giornaliera ricostruita a ogni ricalcolo, usi conservati (classResources.ts).
 */
export function applyBardStudiousCapacity(character: Character, sourcePlan?: SourcePlan): Character {
    return applyClassResources(character, [{
        id: STUDIOUS_CAPACITY_RESOURCE_ID, name: 'Studious Capacity', frequency: 'daily',
        max: c => hasClassFeatureOf(c, 'Bard') && hasActiveFeat(c, STUDIOUS_CAPACITY_IDS) ? 1 : 0,
        description: () => 'Lancia 1 incantesimo al giorno anche senza slot di quel grado (non del grado più alto). / Cast one spell per day even with no slots left of that rank (not your highest rank).',
    }], sourcePlan);
}
