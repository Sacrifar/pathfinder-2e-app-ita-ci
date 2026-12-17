/**
 * Bonds of Death (Rianimatore, 8°, Book of the Dead p. 34): «You Sustain your previous casting of animate dead ... On subsequent rounds,
 * you can Sustain both animate dead spells with a single action». La scheda offre il tasto quando ci sono esattamente due creature di
 * Summon Undead attive: un tocco segna entrambe come sostenute. L'«una volta al giorno» non si conta (la scheda non conta le frequenze
 * dei talenti).
 */
import type { Character } from '../types/character';
import { BONDS_OF_DEATH_FEAT, hasReanimatorFeat } from './reanimatorFeats';
import { getSummonStatus, getSummons, markSummonSustained, updateSummon, type SummonPet } from './summonedCreatures';

/** Le due creature di Summon Undead che Bonds of Death lega; elenco vuoto senza talento o se non sono esattamente due. */
export function getBondedUndeadSummons(character: Character): SummonPet[] {
    if (!hasReanimatorFeat(character, BONDS_OF_DEATH_FEAT)) return [];
    const undead = getSummons(character).filter(pet => pet.data.sourceKind === 'spell' && pet.data.sourceId === 'summon-undead' && getSummonStatus(pet) === 'active');
    return undead.length === 2 ? undead : [];
}

export function sustainBondedUndead(character: Character): Character {
    return getBondedUndeadSummons(character).reduce((next, pet) => updateSummon(next, pet.id, markSummonSustained), character);
}
