/**
 * Scelte riservate dai talenti del famiglio: una parte delle abilità del giorno si può usare solo per certe abilità («one must be…»).
 * Una riserva non ancora usata abbassa quante abilità libere si possono scegliere. featId: slug o `_id`, solo i talenti attivi al livello.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getMaxSlotRank } from './spellRanks';

export const ELEMENTAL_FAMILIAR_ABILITIES = ['air', 'earth', 'fire', 'metal', 'water', 'wood'].map(e => `fam-elemental-familiar-${e}`);

export interface FamiliarReservation { anyOf: readonly string[]; count: number }

const PSYCHOPOMP = ['psychopomp-familiar', 'GkPbsX5RZWyI0qFj'];
const ENHANCED_PSYCHOPOMP = ['enhanced-psychopomp-familiar', '4HqPkJeSDpqYeGNn'];
const DRACONIC = ['draconic-familiar', '9fTmP4NuLwSoNl8f'];
const EMISSARY = ['emissary-familiar', 'GIMHF8VV1KKjuQRE'];
const DIVINE_EMISSARY = ['divine-emissary', 'PiBXXCeDNQGfQVoJ'];
export const DIVINE_EMISSARY_ABILITIES = ['fam-erudite', 'fam-luminous', 'fam-medic', 'fam-radiant'];
export const ELEMENTAL_FAMILIAR_FEAT = ['elemental-familiar', 'KZJJ0WxcRd4RZKJR'];

const owns = (character: Character, ids: readonly string[]) => getEffectiveFeats(character).some(f => ids.includes(f.featId));

export const hasElementalFamiliarFeat = (character: Character) => owns(character, ELEMENTAL_FAMILIAR_FEAT);

/** Medic requires the ability to cast from slots of rank 3 or higher, even if those slots are spent. */
export function divineEmissaryOptions(character: Character): string[] {
    if (!owns(character, DIVINE_EMISSARY)) return [];
    const sc = character.spellcasting;
    const entries = [sc, sc?.archetypeEntry, ...(sc?.archetypeEntries ?? []),
        character.variantRules?.dualClass ? character.secondarySpellcasting : undefined];
    return entries.some(spellcasting => getMaxSlotRank({ spellcasting }) >= 3)
        ? DIVINE_EMISSARY_ABILITIES : DIVINE_EMISSARY_ABILITIES.filter(id => id !== 'fam-medic');
}

export function getFamiliarReservations(character: Character): FamiliarReservation[] {
    const reservations: FamiliarReservation[] = [];
    const enhanced = owns(character, ENHANCED_PSYCHOPOMP);
    // «one of its abilities must always be speech»
    if (enhanced || owns(character, PSYCHOPOMP)) reservations.push({ anyOf: ['fam-speech'], count: 1 });
    // Psychopomp: «one must be one of the following psychopomp familiar abilities»; Enhanced: «two must be from the Psychopomp Familiar feat or the following ability»
    if (enhanced) reservations.push({ anyOf: ['fam-soul-sight', 'fam-spirit-touch', 'fam-augury'], count: 2 });
    else if (owns(character, PSYCHOPOMP)) reservations.push({ anyOf: ['fam-soul-sight', 'fam-spirit-touch'], count: 1 });
    // «one of them must always be the Dragon familiar ability»
    if (owns(character, DRACONIC)) reservations.push({ anyOf: ['fam-dragon'], count: 1 });
    // «one of which must be used to select Synchronize Spirit»
    if (owns(character, EMISSARY)) reservations.push({ anyOf: ['fam-synchronize-spirit'], count: 1 });
    const divine = divineEmissaryOptions(character);
    if (divine.length) reservations.push({ anyOf: divine, count: 1 });
    // «one additional familiar ability each day, which must be one of the following elemental familiar abilities»
    if (hasElementalFamiliarFeat(character)) reservations.push({ anyOf: ELEMENTAL_FAMILIAR_ABILITIES, count: 1 });
    return reservations;
}

/** Quante delle `used` scelte del giorno servono, contando i posti riservati ancora vuoti */
export function familiarSlotsNeeded(reservations: readonly FamiliarReservation[], selected: readonly string[], used: number): number {
    const unfilled = reservations.reduce(
        (sum, r) => sum + Math.max(0, r.count - selected.filter(id => r.anyOf.includes(id)).length), 0);
    return used + unfilled;
}
