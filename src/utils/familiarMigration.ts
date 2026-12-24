/**
 * Famigli salvati prima del catalogo dai dati Foundry (causa N03). Modulo senza dati di gioco: lo usa `migrateCharacter`.
 *  - Le 6 abilità che l'app offriva ma non esistono nelle regole restano come «voci non riconosciute»: non occupano più una scelta e la carta
 *    del famiglio le segnala finché il giocatore non toglie l'avviso.
 *  - Il vecchio salvataggio copiava tutto il catalogo dentro il famiglio: le copie si tolgono (il testo arriva dal catalogo). Restano le abilità
 *    che il catalogo non ha: quelle dei famigli del Custom Pack e quelle con id fuori dal prefisso `fam-` (per esempio `construct`).
 */
import type { FamiliarData, Pet, UnrecognizedFamiliarAbility } from '../types/character';

export const INVENTED_FAMILIAR_ABILITIES: readonly UnrecognizedFamiliarAbility[] = [
    { id: 'fam-babble', name: 'Babble', nameIt: 'Borbottio' },
    { id: 'fam-mage-hand', name: 'Mage Hand', nameIt: 'Mano del Mago' },
    { id: 'fam-labrador', name: 'Labrador', nameIt: 'Labrador' },
    { id: 'fam-draw-from-hat', name: 'Draw from Hat', nameIt: 'Estrarre dal Cappello' },
    { id: 'fam-embarrassing-secret', name: 'Embarrassing Secret', nameIt: 'Segreto Imbarazzante' },
    { id: 'fam-quick-cache', name: 'Quick Cache', nameIt: 'Riposto Rapido' },
];

const invented = (id: string) => INVENTED_FAMILIAR_ABILITIES.find(a => a.id === id);

const isCatalogueCopy = (id: string) => id.startsWith('fam-') && !id.startsWith('fam-custom-');

/** Divide una scelta di abilità fra quelle che esistono e quelle inventate */
export function splitFamiliarSelection(selected: readonly string[]): { selected: string[]; unrecognized: UnrecognizedFamiliarAbility[] } {
    return {
        selected: selected.filter(id => !invented(id)),
        unrecognized: selected.flatMap(id => invented(id) ?? []),
    };
}

function migrateFamiliarData(data: FamiliarData): FamiliarData {
    const abilities = Array.isArray(data.abilities) ? data.abilities : [];
    const split = splitFamiliarSelection(Array.isArray(data.selectedAbilities) ? data.selectedAbilities : []);
    const kept = abilities.filter(a => a?.id && !isCatalogueCopy(a.id));
    const known = data.unrecognizedAbilities ?? [];
    const added = split.unrecognized.filter(a => !known.some(k => k.id === a.id));
    const unrecognized = [...known, ...added];
    return {
        ...data,
        abilities: kept,
        selectedAbilities: split.selected,
        ...(unrecognized.length ? { unrecognizedAbilities: unrecognized } : {}),
    };
}

export function migrateFamiliarPets(pets: Pet[]): Pet[] {
    return pets.map(pet => (pet?.type === 'familiar' && pet.data ? { ...pet, data: migrateFamiliarData(pet.data as FamiliarData) } : pet));
}
