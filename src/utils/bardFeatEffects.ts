/**
 * Effetti numerici dei talenti del Bardo derivati da zero a ogni ricalcolo:
 * - Perfect Encore (liv 20): un ulteriore slot incantesimo di 10° rango
 * - Soulsight (Bard) (liv 8): spiritsense impreciso, 60 ft
 * - Studious Capacity (liv 16): risorsa giornaliera "1 incantesimo senza slot" nel pannello Risorse
 * - Inspirational Focus (liv 12): il Rifocalizzare riempie tutta la riserva di Focus (vedi RestModal)
 */
import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { resourceSourcePlan } from './resourceSourcePlan';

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
 * Si traccia come risorsa giornaliera (si ripristina con il riposo); aggiunta/rimossa a ogni ricalcolo,
 * preservando l'uso corrente.
 */
export function applyBardStudiousCapacity(character: Character, fullPlan?: Character): Character {
    const resources = character.customResources || [];
    const existing = resources.find(r => r.id === STUDIOUS_CAPACITY_RESOURCE_ID);
    const { dormantStudiousCapacity, ...rest } = character;
    if (!hasActiveFeat(character, STUDIOUS_CAPACITY_IDS)) {
        if (!existing && !dormantStudiousCapacity) return character;
        // feats-grezzo: conta anche il talento sospeso, solo per conservare la spesa.
        const planned = resourceSourcePlan(character, fullPlan).feats?.some(f => STUDIOUS_CAPACITY_IDS.includes(f.featId));
        if (!existing && planned) return character;
        const spent = existing ? existing.current === 0 : dormantStudiousCapacity;
        return {
            ...rest,
            customResources: resources.filter(r => r.id !== STUDIOUS_CAPACITY_RESOURCE_ID),
            ...(planned && spent ? { dormantStudiousCapacity: true } : {}),
        };
    }
    if (existing) return dormantStudiousCapacity ? rest : character;
    return {
        ...rest,
        customResources: [...resources, {
            id: STUDIOUS_CAPACITY_RESOURCE_ID,
            name: 'Studious Capacity',
            max: 1,
            current: dormantStudiousCapacity ? 0 : 1,
            frequency: 'daily',
            description: 'Lancia 1 incantesimo al giorno anche senza slot di quel grado (non del grado più alto). / Cast one spell per day even with no slots left of that rank (not your highest rank).',
        }],
    };
}
