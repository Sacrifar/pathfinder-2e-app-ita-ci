/**
 * Steal Death (War of Immortals, reaction): for a minute the rider and the apocalypse mount have fast healing 5 while within 10 feet of each
 * other; using it again within that minute adds 1. One reaction, one counter (`character.stealDeathUses`): the Defense panel heals the rider,
 * the mount's card heals the mount. Foundry's "Effect: Steal Death" is not in the effect library, so there is no second switch.
 * The daily preparations end it (endSoulSurgesOnRest). While it runs the rider's value is one more source in `character.fastHealing`
 * (recalcDefenses): fast healing does not add up, so the Defense panel lists the highest and the rider's button heals that one.
 */
import type { Character, FastHealingEntry, Pet } from '../types/character';
import { healMount } from './soulVesselMount';
import { applyHpChange } from './sheetCharacterActions';
import { stealDeathFastHealing } from './companionStage';

export { stealDeathFastHealing };

/** What the rider regains at the start of the turn while Steal Death runs; `other` is the higher source that applies instead of it */
export function riderFastHealing(character: Character): { value: number; other?: FastHealingEntry } {
    const own = stealDeathFastHealing(character);
    if (!own) return { value: 0 };
    // Situational entries stay out: the sheet cannot tell whether they apply now
    const other = (character.fastHealing ?? []).filter(entry => !entry.conditional && entry.value > own).sort((a, b) => b.value - a.value)[0];
    return other ? { value: other.value, other } : { value: own };
}

/** The reaction is used: it starts at 5, or goes up by 1 while already running */
export function triggerStealDeath(character: Character): Character {
    return { ...character, stealDeathUses: (character.stealDeathUses ?? 0) + 1 };
}

export function endStealDeath(character: Character): Character {
    return { ...character, stealDeathUses: undefined };
}

/** The start of the rider's turn. It is healing: at 0 HP Dying and Unconscious go away and Wounded goes up */
export function healRiderFromStealDeath(character: Character): Character {
    const healing = riderFastHealing(character).value;
    if (!healing) return character;
    const current = Math.min(character.hitPoints.max, character.hitPoints.current + healing);
    return applyHpChange(character, { current }, 'healing');
}

/** The start of the mount's turn: it regains its fast healing */
export function healMountFromStealDeath(character: Character, pet: Pet): Character {
    const healing = stealDeathFastHealing(character);
    return healing ? healMount(character, pet, healing) : character;
}
