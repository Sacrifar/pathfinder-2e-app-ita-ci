/**
 * Undersea Privateer Dedication (livello 2, Lost Omens: Hellfire Dispatches): «se sei almeno esperto nell'arma che usi quando
 * combatti in acqua o sott'acqua, ottieni l'effetto di specializzazione critica di quell'arma quando ottieni un colpo critico».
 * L'ambiente (in acqua / sott'acqua) non lo traccia la scheda: è una spunta del giocatore, mai sempre attiva (RollOption `undersea-privateer`,
 * `toggleable`). La riga compare solo sulle armi in cui il personaggio è esperto, le altre non hanno nulla da spuntare.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { isToggleOn } from './situationalToggles';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';

export const UNDERSEA_PRIVATEER_TOGGLE = 'self:effect:undersea-privateer';

/** Slug e `_id` Foundry del talento (i salvataggi più vecchi usano l'`_id`). */
const UNDERSEA_PRIVATEER_IDS = ['undersea-privateer-dedication', 'VKpPMt0W3eVGnjB3'];

type StrikeWeapon = Parameters<typeof getWeaponProficiencyRankForWeapon>[1];

/** Dedizione presa e attiva al livello corrente (getEffectiveFeats: le voci sopra il livello restano nella scheda ma non contano). */
export function hasUnderseaPrivateerDedication(character: Character): boolean {
    return getEffectiveFeats(character).some(f => UNDERSEA_PRIVATEER_IDS.includes(f.featId));
}

/** La riga «specializzazione critica in acqua» ha senso solo con il talento e con un'arma in cui sei almeno esperto (grado 4 = esperto). */
export function hasUnderseaPrivateerCritSpec(character: Character, weapon: StrikeWeapon): boolean {
    return hasUnderseaPrivateerDedication(character) && getWeaponProficiencyRankForWeapon(character, weapon) >= 4;
}

export function isUnderseaPrivateerCritSpecOn(character: Character, weapon: StrikeWeapon): boolean {
    return hasUnderseaPrivateerCritSpec(character, weapon) && isToggleOn(character, UNDERSEA_PRIVATEER_TOGGLE);
}
