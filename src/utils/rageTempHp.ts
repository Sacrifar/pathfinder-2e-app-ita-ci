/**
 * Which part of the temporary HP pool is the Rage's: «When you stop raging, you lose any remaining temporary Hit Points from Rage»
 * (Player Core 2). The sheet keeps one number (`hitPoints.temporary`), so the Rage records how many of those are its own
 * (`activeRage.tempHpLeft`: 0 when another source was higher and stayed, took over, or all were spent).
 *
 * Leaf module (types only): read by the recalculation and by stopRaging (barbarianRage.ts).
 */

import type { Character } from '../types/character';

/** The wait after a Rage is over: by hand («a minute has passed»), after a long rest, or when the initiative is reset */
export function clearRageTempHpLock(character: Character): Character {
    return character.rageTempHpLock ? { ...character, rageTempHpLock: undefined } : character;
}

/** A ten-minute break also clears the shorter wait for temporary HP. */
export function resetRageAfterTenMinutes(character: Character): Character {
    const c = clearRageTempHpLock(character);
    return c.rageHealingRounds ? { ...c, rageHealingRounds: undefined } : c;
}

/** One round of the 1 minute wait, at the start of the owner's turn (Revitalizing Rage's full turn is in turnEffects.ts) */
export function tickRageTempHpLock(character: Character): Character {
    const lock = character.rageTempHpLock;
    if (!lock) return character;
    const left = lock.roundsRemaining - 1;
    return left > 0 ? { ...character, rageTempHpLock: { roundsRemaining: left } } : clearRageTempHpLock(character);
}

/**
 * The pool a form had set is replaced (the Rage's, or another source's on top of a stacked one): ending the form takes nothing.
 * Spread into the character; empty when the form granted no temporary HP.
 */
export function formTempHpReplaced(character: Character): Partial<Pick<Character, 'battleForm'>> {
    const form = character.battleForm;
    return form?.tempHpGranted ? { battleForm: { ...form, tempHpGranted: undefined, tempHpStacked: undefined } } : {};
}

/**
 * Keeps `tempHpLeft` in line with the pool, after every change of the sheet. A lower pool means some of the Rage's HP were spent; a
 * higher one means another source raised it, and temporary HP don't stack: the pool is no longer the Rage's. In that case the HP a
 * form had added on top of the Rage's (Dragon Transformation) are gone with it, so ending the form takes nothing.
 * Same object when nothing changes; a Rage saved before the field is left alone (stopRaging reads it its own way).
 */
export function reconcileRageTempHp(character: Character): Character {
    const rage = character.activeRage;
    if (!rage || rage.tempHpLeft === undefined) return character;
    const pool = character.hitPoints?.temporary ?? 0;
    if (pool === rage.tempHpLeft) return character;
    if (pool < rage.tempHpLeft) return { ...character, activeRage: { ...rage, tempHpLeft: pool } };
    if (rage.tempHpLeft === 0) return character;
    return {
        ...character,
        activeRage: { ...rage, tempHpLeft: 0 },
        ...(character.battleForm?.tempHpStacked ? formTempHpReplaced(character) : {}),
    };
}
