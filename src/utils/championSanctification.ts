/**
 * Sanctification (Remaster): holy / unholy / none.
 * Il default deriva dal deity: 'must' -> unico valore di `what`; 'can' -> 'none' finche' il giocatore non sceglie;
 * nessun deity o nessuna sanctification -> undefined.
 * Il calcolo del valore e del tratto sta in sanctificationTrait.ts (modulo foglia, usato anche dagli incantesimi); qui si riesporta e restano
 * la scelta del giocatore e i tratti degli Strike.
 */

import type { Character } from '../types/character';
import { getMagusStudyStrikeTraits, type StudyStrikeContext } from './magusStudyStrikes';
import { getExemplarStrikeTraits, type StrikeWeaponRef } from './exemplarSpark';
import { applyStrikeTraitToggles } from './strikeTraitToggles';
import { getAllyStrikeTraits } from './allyStrikeTraits';
import { deadlyGraceMode } from './swashbucklerSimpleFeats';
import { getDeityById } from '../data/deities';
import { getStrikeSanctificationTrait, type Sanctification } from './sanctificationTrait';

export { getChampionSanctificationTrait, getEffectiveSanctification, resolveSanctification } from './sanctificationTrait';
export type { Sanctification } from './sanctificationTrait';

/** Il giocatore puo' scegliere la sanctification solo se il deity ha modal 'can'. */
export function canChooseSanctification(character: Character): boolean {
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    return deity?.sanctification?.modal === 'can';
}

/** Opzioni selezionabili (sempre incluso 'none') per un deity con modal 'can'. */
export function getSanctificationOptions(character: Character): Sanctification[] {
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    if (deity?.sanctification?.modal !== 'can') return [];
    return [...deity.sanctification.what, 'none'];
}

/** Effective Strike traits, without modifying the weapon's stored traits. */
export function getStrikeTraits(weaponTraits: string[], character: Character, weapon?: StrikeWeaponRef, ctx?: StudyStrikeContext): string[] {
    weaponTraits = getExemplarStrikeTraits(weaponTraits, character, weapon);
    if (weapon && ctx) weaponTraits = getMagusStudyStrikeTraits(weaponTraits, character, weapon, ctx);
    // Follow-Up Assault, Toppling Dance: traits a feat's own toggle gives to melee Strikes
    weaponTraits = applyStrikeTraitToggles(weaponTraits, character, weapon);
    if (weapon && deadlyGraceMode(character, weaponTraits, weapon) === 'grant') weaponTraits = [...weaponTraits, 'deadly-d8'];
    // B730 Aura of Faith: the trait an ally's aura gives to your Strikes
    const added = [getStrikeSanctificationTrait(character), ...getAllyStrikeTraits(character)].filter((t): t is string => !!t && !weaponTraits.includes(t));
    const unique = [...new Set(added)];
    return unique.length === 0 ? weaponTraits : [...weaponTraits, ...unique];
}
