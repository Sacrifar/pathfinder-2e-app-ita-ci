/**
 * Exemplar: danno dei Colpi dato dalle class feature Humble Strikes, Spirit Striking e Greater Spirit Striking.
 *
 * - Humble Strikes (liv. 1): arma semplice impugnata, il dado di danno sale di un passo.
 * - Spirit Striking (liv. 7): +2/+3/+4 danni spirituali con armi e attacchi disarmati in cui sei
 *   esperto/maestro/leggendario.
 * - Greater Spirit Striking (liv. 15): il bonus di Spirit Striking raddoppia (4/6/8).
 *
 * Il livello viene confrontato con il livello corrente del personaggio: niente viene cancellato scendendo
 * di livello (invariante builder-mode).
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { hasClassFeatureOf } from './classFeatureOf';
import { getWeaponProficiencyRankForWeapon, type WeaponLike } from './weaponFamiliarity';

const DICE_STEPS = [4, 6, 8, 10, 12];

export function isExemplarCharacter(character: Pick<Character, 'classId'>): boolean {
    const id = character.classId;
    if (!id) return false;
    // Dual Class: the Exemplar may be the second class
    return id === getClassIdByName('Exemplar') || id.toLowerCase() === 'exemplar' || hasClassFeatureOf(character as Character, 'Exemplar');
}

/** Dado di danno aumentato di `steps` passi (d4 -> d6 -> d8 -> d10 -> d12), al massimo d12. */
export function stepDamageDie(size: number, steps: number): number {
    const index = DICE_STEPS.indexOf(size);
    if (index < 0 || steps <= 0) return size;
    return DICE_STEPS[Math.min(DICE_STEPS.length - 1, index + steps)];
}

/** Humble Strikes: passi di dado per questa arma (1 se l'Esemplare impugna un'arma semplice). */
export function getHumbleStrikesDieSteps(character: Character, weapon: Pick<WeaponLike, 'category'>): number {
    if (!isExemplarCharacter(character)) return 0;
    return weapon.category?.toLowerCase() === 'simple' ? 1 : 0;
}

export interface SpiritStrikingBonus {
    /** Nome della class feature che da' il bonus (quella di livello piu' alto) */
    name: string;
    value: number;
}

/** Bonus ai danni spirituali dei Colpi con questa arma; undefined se non si applica. */
export function getSpiritStrikingBonus(character: Character, weapon: WeaponLike): SpiritStrikingBonus | undefined {
    if (!isExemplarCharacter(character)) return undefined;
    const level = character.level || 1;
    if (level < 7) return undefined;
    // 0/2/4/6/8 = non addestrato/addestrato/esperto/maestro/leggendario
    const rank = getWeaponProficiencyRankForWeapon(character, weapon);
    if (rank < 4) return undefined;
    const base = rank === 4 ? 2 : rank === 6 ? 3 : 4;
    const greater = level >= 15;
    return { name: greater ? 'Greater Spirit Striking' : 'Spirit Striking', value: greater ? base * 2 : base };
}
