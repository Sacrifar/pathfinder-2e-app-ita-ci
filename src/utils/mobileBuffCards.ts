import type { Buff } from '../types/character';
import { CUSTOM_BUFF_SOURCE_PREFIX } from './customEffects';
import { isListedBuff } from './derivedBuffs';

/** A buff card of the mobile Defense tab, plus whether the player may remove it with the × (as on the desktop active-effects list). */
export interface MobileBuffCard {
    buff: Buff;
    /** Rebuilt by every recalculation from its source (item, material, feat): no × and no toggle, it would come straight back. */
    derived: boolean;
}

/**
 * Buffs listed as cards on the mobile Defense tab. Same rules as the desktop `ActiveConditions` list:
 * - buffs derived from feats, equipment and library effects are not listed (the effect itself is);
 * - a conditional buff ("+1 status, only against magical creatures") is an optional roll modifier, listed only while ticked;
 * - a buff rebuilt from a custom-pack source (not an applied `customPack:buff:` instance) cannot be removed or switched off.
 * `armedIds` are the ids of the armed optional modifiers (`buff:<buff id>`).
 */
export function listMobileBuffCards(active: readonly Buff[], paused: readonly Buff[], armedIds: readonly string[]): MobileBuffCard[] {
    return active.filter(isListedBuff)
        .filter(b => !b.condition || armedIds.includes(`buff:${b.id}`))
        // A paused row no longer offers the optional modifier. Keep its switch reachable.
        .concat(paused)
        .map(buff => ({
            buff,
            derived: !!buff.source?.startsWith(CUSTOM_BUFF_SOURCE_PREFIX) && !buff.id.startsWith('customPack:buff:'),
        }));
}
