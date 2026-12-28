/**
 * Witch hexes: nomi degli hex noti e riserva Focus, ricavati dagli stessi dati del ricalcolo
 * (witchSpells.ts: patrono, Hex Spells, lezioni, Cackle). Nessuna tabella parallela di id.
 */

import { Character } from '@/types/character';
import { isWitchClass } from './witchClass';
import { getWitchSpells } from './witchSpells';
import { getSpells } from '../data/pf2e-loader';

function spellNames(ids: string[]): string[] {
    const all = getSpells();
    return ids.map(id => all.find(s => s.id === id)?.name ?? id);
}

/** Cantrip hex noti (patrono). */
export function getCharacterHexCantrips(character: Character): string[] {
    if (!isWitchClass(character)) return [];
    return spellNames(getWitchSpells(character).cantrips);
}

/** Hex focus noti (Hex Spells, lezioni, Cackle). */
export function getCharacterFocusHexes(character: Character): string[] {
    if (!isWitchClass(character)) return [];
    return spellNames(getWitchSpells(character).focus);
}

/** Massimo della riserva Focus, quello calcolato da recalculateCharacter (focusCalculator). */
export function getWitchMaxFocusPool(character: Character): number {
    if (!isWitchClass(character)) return 0;
    return character.spellcasting?.focusPool?.max ?? 0;
}
