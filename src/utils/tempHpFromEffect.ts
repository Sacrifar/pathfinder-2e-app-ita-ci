/**
 * Which part of the temporary HP pool came from a switched-on effect (`Character.tempHpFromEffect`): when the effect ends, what is left
 * of it goes with it. «Most temporary Hit Points last for a limited duration… You can have temporary Hit Points from only one source at a
 * time» (Player Core, Temporary Hit Points): one owner is enough. Same rule as the Rage's share (rageTempHp.ts).
 *
 * Written by `activateEffect` and `renewAllyTempHp` when they raise the pool; read by the recalculation, so every way an effect leaves
 * the sheet is covered (turn, combat reset, rest, by hand, withdrawn by the ally), and by turnEffects.ts before the renewals.
 * Leaf module (types only).
 */
import type { ActiveEffect, Character } from '../types/character';

function withoutOwner(character: Character): Character {
    const { tempHpFromEffect: _owner, ...rest } = character;
    return rest as Character;
}

/** The whole pool is now this effect's */
export function claimTempHp(character: Character, effect: Pick<ActiveEffect, 'id' | 'effectId'>): Character {
    return { ...character, tempHpFromEffect: { instanceId: effect.id, effectId: effect.effectId, left: character.hitPoints.temporary } };
}

/**
 * Keeps the share in line with the sheet. A lower pool means some of those HP were spent; a higher one comes from another source, and
 * the pool is no longer the effect's. An effect that is no longer on takes the pool with it. Same object when nothing changes.
 */
export function reconcileEffectTempHp(character: Character): Character {
    const owner = character.tempHpFromEffect;
    if (!owner) return character;
    const pool = character.hitPoints?.temporary ?? 0;
    if (pool <= 0 || pool > owner.left) return withoutOwner(character);
    if (!character.activeEffects?.some(e => e.id === owner.instanceId)) {
        return { ...withoutOwner(character), hitPoints: { ...character.hitPoints, temporary: 0 } };
    }
    return pool === owner.left ? character : { ...character, tempHpFromEffect: { ...owner, left: pool } };
}
