/**
 * Which part of the temporary HP pool came from a switched-on effect (`Character.tempHpFromEffect`): when the effect ends, what is left
 * of it goes with it. «Most temporary Hit Points last for a limited duration… You can have temporary Hit Points from only one source at a
 * time» (Player Core, Temporary Hit Points): one owner is enough. Same rule as the Rage's share (rageTempHp.ts).
 *
 * Written by `activateEffect` and `renewAllyTempHp` when they raise the pool; read by the recalculation, so every way an effect leaves
 * the sheet is covered (turn, combat reset, rest, by hand, withdrawn by the ally), and by turnEffects.ts before the renewals.
 * A share marked `until` does not need a card: an aura whose HP «last until the start of its next turn» (Wood Aura Junction) outlives it,
 * and the feats and class abilities that give timed temporary HP have none (`grantTimedTempHp`). It goes at `expireTimedTempHp`.
 * Leaf module (types only).
 */
import type { ActiveEffect, Character } from '../types/character';

function withoutOwner(character: Character): Character {
    const { tempHpFromEffect: _owner, ...rest } = character;
    return rest as Character;
}

/** Empties the pool along with its owner */
const emptied = (character: Character): Character => ({ ...withoutOwner(character), hitPoints: { ...character.hitPoints, temporary: 0 } });

const isOn = (character: Character, instanceId: string) => !!character.activeEffects?.some(e => e.id === instanceId);

/** When a share marked `until` goes: at the start of your next turn, or only with the long rest (a duration in minutes) */
export type TempHpExpiry = NonNullable<NonNullable<Character['tempHpFromEffect']>['until']>;

/** The whole pool is now this effect's */
export function claimTempHp(character: Character, effect: Pick<ActiveEffect, 'id' | 'effectId'>, until?: TempHpExpiry): Character {
    return {
        ...character,
        tempHpFromEffect: { instanceId: effect.id, effectId: effect.effectId, left: character.hitPoints.temporary, ...(until ? { until } : {}) },
    };
}

/**
 * Temporary HP of a feat or class ability with a duration. They do not stack: nothing changes (same object) unless they are more than
 * the pool already there.
 */
export function grantTimedTempHp(character: Character, amount: number, source: string, until: TempHpExpiry): Character {
    if (amount <= (character.hitPoints?.temporary ?? 0)) return character;
    const id = `source:${source}`;
    return claimTempHp({ ...character, hitPoints: { ...character.hitPoints, temporary: amount } }, { id, effectId: id }, until);
}

/** The share this effect owns, if any, lasts until the start of your next turn whatever happens to the card */
export function keepTempHpUntilTurnStart(character: Character, instanceId: string): Character {
    const owner = character.tempHpFromEffect;
    return owner?.instanceId === instanceId ? { ...character, tempHpFromEffect: { ...owner, until: 'turn-start' } } : character;
}

/**
 * Keeps the share in line with the sheet. A lower pool means some of those HP were spent; a higher one comes from another source, and
 * the pool is no longer the effect's. An effect that is no longer on takes the pool with it (but see `until`). Same object
 * when nothing changes.
 */
export function reconcileEffectTempHp(character: Character): Character {
    const owner = character.tempHpFromEffect;
    if (!owner) return character;
    const pool = character.hitPoints?.temporary ?? 0;
    if (pool <= 0 || pool > owner.left) return withoutOwner(character);
    if (!owner.until && !isOn(character, owner.instanceId)) return emptied(character);
    return pool === owner.left ? character : { ...character, tempHpFromEffect: { ...owner, left: pool } };
}

/**
 * The turn (or the whole combat) that a 'turn-start' share was waiting for has come: what is left goes when its card is gone. A card
 * still on renews them right after. `rest` (a long rest): hours have passed, every marked share goes whatever the card says.
 */
export function expireTimedTempHp(character: Character, options: { rest?: boolean } = {}): Character {
    const owner = reconcileEffectTempHp(character);
    const share = owner.tempHpFromEffect;
    if (!share?.until || (!options.rest && (share.until !== 'turn-start' || isOn(owner, share.instanceId)))) return owner;
    return emptied(owner);
}
