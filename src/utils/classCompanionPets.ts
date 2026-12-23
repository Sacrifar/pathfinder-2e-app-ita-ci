/** Le carte della scheda Compagni ricavate dai campi di classe: non sono mai salvate in `pets[]` */
import type { Character, Pet } from '../types/character';
import { classCompanionData, resolveCompanion } from './animalCompanion';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';

/** Il nome è quello dato dal giocatore; vuoto = la carta mostra il nome del tipo nella lingua dell'interfaccia */
export function classCompanionPets(character: Character): Pet[] {
    return COMPANION_SOURCES.flatMap(source => {
        if (!resolveCompanion(character, source)) return [];
        const state = character[COMPANION_FIELDS[source]]!;
        return [{ id: `class-companion-${source}`, name: state.name ?? '', type: 'animal-companion' as const, data: classCompanionData(character, source, state), notes: state.notes }];
    });
}

/** Chi aggiunge un compagno animale nella scheda ne vuole un altro: i compagni di classe già scelti non si uniranno più */
export function markCompanionsSeparate(character: Character): Character {
    const marked = { ...character };
    for (const source of COMPANION_SOURCES) {
        const field = COMPANION_FIELDS[source];
        const state = character[field];
        if (state) marked[field] = { ...state, separateFromPets: true };
    }
    return marked;
}
