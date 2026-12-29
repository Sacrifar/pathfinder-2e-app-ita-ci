/**
 * Le creature con il tratto Tirapiedi che il giocatore pubblica in sessione (`SessionCharacterStats.minions`): numeri e nomi già
 * calcolati, mai lo statblock. Le stesse fonti della scheda Compagni e della stampa (`getPrintCompanions`), senza l'eidolon: non è
 * un tirapiedi (condivide i PF e le azioni dell'evocatore). I promemoria degli incantesimi spirituali, che tirapiedi non sono
 * (spiritEffects.ts), stanno prima delle evocazioni: se si supera il tetto a restare fuori sono le evocazioni.
 */
import type { Character, Pet } from '../types/character';
import { getAnimalCompanionById } from '../data/pets';
import { classCompanionPets } from './classCompanionPets';
import { calculateCompanionStats } from './companionStats';
import { calculateConstructStats, getConstructCondition } from './inventorConstruct';
import { CONSTRUCT_COMPANION_NAME } from './inventorConstructLabels';
import { calculateFamiliarStats, isAnimalCompanionPet, isFamiliarPet } from './petStats';
import { getSummonStatus, getSummons } from './summonedCreatures';
import { getVisiblePets } from './summonSources';
import { getSpiritRows } from './spiritEffects';
import { readSessionMinions, type PublishedMinion } from './sessionMinionsRead';

function companionOrFamiliar(character: Character, pet: Pet): PublishedMinion | null {
    if (isAnimalCompanionPet(pet)) {
        const stats = calculateCompanionStats(pet, character);
        const type = getAnimalCompanionById(pet.data.companionType);
        return {
            id: pet.id, kind: 'companion', name: pet.name.trim(), type: type?.name, typeIt: type?.nameIt,
            hp: stats?.hitPoints.current, maxHp: stats?.hitPoints.max,
        };
    }
    if (isFamiliarPet(pet)) {
        const { hitPoints } = calculateFamiliarStats(pet, character);
        return { id: pet.id, kind: 'familiar', name: pet.name.trim(), hp: hitPoints.current, maxHp: hitPoints.max };
    }
    return null;
}

function construct(character: Character): PublishedMinion | null {
    const stats = calculateConstructStats(character);
    const state = character.inventorConstruct;
    if (!stats || getConstructCondition(state, stats.hp) === 'destroyed') return null;
    return {
        id: 'construct', kind: 'construct', name: '', type: CONSTRUCT_COMPANION_NAME.name, typeIt: CONSTRUCT_COMPANION_NAME.nameIt,
        hp: Math.min(state?.currentHp ?? stats.hp, stats.hp), maxHp: stats.hp,
    };
}

/** Compagni, famiglio, costrutto, incantesimi spirituali ed evocazioni attive; `[]` se non ce ne sono. */
export function getSessionMinions(character: Character): PublishedMinion[] {
    const pets = [...classCompanionPets(character), ...getVisiblePets(character)].map(pet => companionOrFamiliar(character, pet));
    const summons = getSummons(character).filter(pet => getSummonStatus(pet) === 'active').map((pet): PublishedMinion => ({
        id: pet.id, kind: 'summon', name: pet.name, hp: pet.data.hp.current, maxHp: pet.data.hp.max, tempHp: pet.data.tempHp,
        sustained: pet.data.requiresSustain ? pet.data.sustained : undefined,
    }));
    // La stessa sanificazione di chi legge: tetti e nessun `undefined` (Firestore lo rifiuta)
    return readSessionMinions([...pets, construct(character), ...getSpiritRows(character), ...summons].filter(Boolean));
}
