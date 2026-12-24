/**
 * Talenti dell'Alchimista sui mutageni: chi li ha (con il suo livello minimo) e la resistenza di Fisico Mutante.
 * I mutageni veri sono gli oggetti del Remaster: carte della libreria degli effetti (mutagenRules.ts) e interruttori del modale
 * (alchemistPhysicalMutagens.ts).
 */

import type { Character } from '../types/character';
import {
    hasRevivifyingMutagen,
    hasRegurgitateMutagen,
    hasPersistentMutagen,
    hasPerfectMutagen,
    hasMutantPhysique,
} from './alchemistSimpleFeats';

/** Revivifying Mutagen (2°, 1 azione): chiude il mutageno e cura */
export function hasRevivifyingMutagenAvailable(character: Character): boolean {
    return hasRevivifyingMutagen(character) && character.level >= 2;
}

/** Regurgitate Mutagen (4°, 1 azione): chiude il mutageno e sputa acido entro 9 m */
export function hasRegurgitateMutagenAvailable(character: Character): boolean {
    return hasRegurgitateMutagen(character) && character.level >= 4;
}

/** Mutant Physique (8°): un beneficio in più sotto Bestiale, Colosso o Argentovivo */
export function hasMutantPhysiqueAvailable(character: Character): boolean {
    return hasMutantPhysique(character) && character.level >= 8;
}

/** Persistent Mutagen (16°): un mutageno al giorno dura fino alle prossime preparazioni */
export function hasPersistentMutagenAvailable(character: Character): boolean {
    return hasPersistentMutagen(character) && character.level >= 16;
}

/** Perfect Mutagen (20°): nessuno svantaggio dai mutageni fatti da te */
export function isMutagenPerfect(character: Character): boolean {
    return hasPerfectMutagen(character) && character.level >= 20;
}

/** Toggle: Juggernaut Mutagen active while Mutant Physique is known (manual, set by the player). */
export const JUGGERNAUT_PHYSIQUE_TOGGLE = 'alchemist:juggernaut-physique';

/** Mutant Physique + Juggernaut Mutagen: resistance to physical damage equal to half the level (0 when inactive). */
export function getMutantPhysiqueResistance(character: Character): number {
    if (!hasMutantPhysiqueAvailable(character)) return 0;
    if (!character.activeToggles?.includes(JUGGERNAUT_PHYSIQUE_TOGGLE)) return 0;
    return Math.floor(character.level / 2);
}
