/**
 * Sorcerous Potency (Stregone, liv 1): quando lanci un incantesimo da uno slot che infligge danni
 * o cura PF, ottieni un bonus di stato al danno/guarigione pari al rango dell'incantesimo.
 * Vale solo per il danno/guarigione iniziale. Offerto come modificatore opzionale spuntabile
 * sul tiro di danno (non sempre attivo: non si applica a trucchetti, incantesimi di focalizzazione o oggetti).
 */
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { damageTypeIt } from '../data/damageTypes';
import type { OptionalRollModifier } from './situationalEffects';
import { isLineageBloodMagicChosen } from './sorcererBloodMagicEffects';

export const SORCEROUS_POTENCY_ID = 'class:sorcerous-potency';

export function hasSorcerousPotency(character: Character): boolean {
    const sorcererId = getClassIdByName('Sorcerer');
    return !!sorcererId && character.classId === sorcererId;
}

/** Modificatore opzionale `spell-damage` pari al rango di lancio, o null se non applicabile. */
export function getSorcerousPotencyModifier(character: Character, castRank: number): OptionalRollModifier | null {
    if (!hasSorcerousPotency(character) || !(castRank >= 1)) return null;
    return {
        id: SORCEROUS_POTENCY_ID,
        name: 'Sorcerous Potency',
        bonus: castRank,
        bonusType: 'status',
        selectors: ['spell-damage'],
        conditions: ['item:spell-slot'],
        source: 'Sorcerous Potency',
        // Il bonus è il rango dell'incantesimo lanciato: la spunta vale solo per quel lancio, non passa a un altro incantesimo
        castBound: true,
    };
}

export const ELEMENTAL_FURY_TYPE: Record<string, string> = {
    air: 'slashing', earth: 'bludgeoning', fire: 'fire', metal: 'piercing', water: 'bludgeoning', wood: 'bludgeoning',
};

/**
 * Blood Magic dell'Elemental (Elemental Fury): un bersaglio subisce 1 danno per rango dell'incantesimo
 * del tipo dell'influenza scelta. Modificatore opzionale che il giocatore spunta quando il Blood Magic scatta.
 */
export function getElementalFuryModifier(character: Character, spellRank: number): OptionalRollModifier | null {
    if (!hasSorcerousPotency(character) || !(spellRank >= 1)) return null;
    const id = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    if (id !== 'bloodline_elemental') return null;
    // Il Blood Magic e' un effetto solo: se la scelta e' un talento (o il lignaggio secondario) Elemental Fury non scatta
    if (!isLineageBloodMagicChosen(character, id)) return null;
    const type = ELEMENTAL_FURY_TYPE[(character.sorcererExemplar || '').toLowerCase()];
    if (!type) return null;
    return {
        id: 'class:elemental-fury',
        name: `Elemental Fury (${type})`,
        nameIt: `Furia Elementale (${damageTypeIt(type) ?? type})`,
        bonus: spellRank,
        bonusType: 'untyped',
        selectors: ['spell-damage'],
        conditions: [],
        source: 'Elemental Fury',
        sourceIt: 'Furia Elementale',
        castBound: true,
    };
}
