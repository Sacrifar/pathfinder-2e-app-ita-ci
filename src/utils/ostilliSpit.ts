/**
 * Sputare la Magia Ambientale (Spit Ambient Magic, azione concessa da Ostilli Host Dedication; Howl of the Wild).
 * Regola (descrizione Foundry): «a dart of magic at a target within 30 feet. This magical dart deals ((1+floor((@actor.level -2)/4))d6) piercing damage (basic Reflex save
 * against the higher of your class DC or spell DC). This damage increases by 1d6 at 6th level and every 4 levels thereafter.» Frequenza: una volta per round.
 * Versatile Mutation cambia il tipo (contundente, tagliente, o l'energia scelta all'8°): `pickedActionDamageType`.
 * La scheda dà dadi, tipo e CD; il tiro salvezza e il bersaglio si giocano al tavolo (tre tiri di danno, come le Schegge Mentali).
 */
import type { Character } from '../types/character';
import { evaluateFormula } from './formulaEvaluator';
import { getCharacterActions } from './characterActions';
import { pickedActionDamageType } from './featInlineDamage';
import { getDragonetBreathDC } from './dragonetBreath';

/** Formula Foundry dei dadi di danno (livello 4 → 1d6, 6 → 2d6, 10 → 3d6, 14 → 4d6). */
const SPIT_DICE_FORMULA = '1+floor((@actor.level-2)/4)';
const SPIT_RANGE_FT = 30;
const SPIT_ACTION_NAME = 'Spit Ambient Magic';

export interface SpitAmbientMagic {
    damage: { dice: string; type: string };
    save: { stat: 'reflex'; basic: true };
    /** CD: la più alta tra CD di classe e CD degli incantesimi (senza incantesimi, la sola CD di classe) */
    dc: number;
    lengthFt: number;
}

/** Il dardo dell'Ostilli del personaggio, o null se l'azione non gli è concessa (Dedizione assente o sopra il livello). */
export function getSpitAmbientMagic(character: Character): SpitAmbientMagic | null {
    if (!getCharacterActions(character, 'en').some(action => action.name === SPIT_ACTION_NAME)) return null;
    const level = Math.max(1, character.level || 1);
    const evaluated = Number(evaluateFormula(SPIT_DICE_FORMULA, { actor: { level } }));
    const dice = Math.max(1, Number.isFinite(evaluated) ? Math.floor(evaluated) : 1);
    return {
        damage: { dice: `${dice}d6`, type: pickedActionDamageType(character, SPIT_ACTION_NAME) ?? 'piercing' },
        save: { stat: 'reflex', basic: true },
        dc: getDragonetBreathDC(character),
        lengthFt: SPIT_RANGE_FT,
    };
}
