/**
 * Speed bonuses granted by class features (not by feats).
 * Monk - Incredible Movement (level 3): +10 ft status bonus to Speed while not armored,
 * +5 ft for every 4 levels beyond 3rd (rule: 5 * floor((level + 5) / 4)).
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';

export function getIncredibleMovementBonus(level: number): number {
    if (level < 3) return 0;
    return 5 * Math.floor((level + 5) / 4);
}

/** Total class-feature land speed bonus; `armored` = wearing any armor other than explorer's clothing. */
export function getClassSpeedBonus(character: Pick<Character, 'classId' | 'level'> & Partial<Character>, armored: boolean): number {
    // Dual Class: the Monk may be the second class
    if (hasClassFeatureOf(character as Character, 'Monk') && !armored) {
        return getIncredibleMovementBonus(character.level || 1);
    }
    return 0;
}
