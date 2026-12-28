/**
 * Cry Havoc! (tattica del Comandante, lotto 3D-fix B): «2d6 bludgeoning damage and 2d6 sonic damage, plus an additional 2d6 bludgeoning and 2d6 sonic
 * damage for every squadmate participating». Il numero dei compagni si sceglie sulla carta dell'azione: di partenza 1 e al massimo 2 + modificatore
 * di Intelligenza, fra 1 e 9, come le sotto-opzioni dei dati (RollOption `cry-havoc`). La scelta salvata non si tocca se il massimo scende.
 */
import type { Character } from '../types/character';
import { getAbilityModifier } from './abilityModifier';

export interface CryHavocDamage {
    squadmates: number;
    max: number;
    /** Dadi di ciascuno dei due tipi (contundente e sonoro) */
    dice: string;
}

export function getCryHavoc(character: Pick<Character, 'abilityScores' | 'cryHavocSquadmates'>): CryHavocDamage {
    const intMod = getAbilityModifier(character.abilityScores?.int ?? 10);
    const max = Math.min(9, Math.max(1, intMod + 2));
    const squadmates = Math.min(max, Math.max(1, character.cryHavocSquadmates ?? 1));
    return { squadmates, max, dice: `${2 + 2 * squadmates}d6` };
}
