/**
 * Alchemist: Versatile Vials counter. The state is the class resource 'Versatile Vials' / 'Fiale Versatili'
 * (Character.customResources, created from the Resources panel template; refilled by the daily rest).
 */
import type { Character, CustomResource } from '../types/character';
import { setResources } from './classResources';

const VIALS_NAMES = ['versatile vials', 'fiale versatili'];

export function findVersatileVialsResource(character: Character): CustomResource | undefined {
    return character.customResources?.find(r => VIALS_NAMES.includes(r.name.trim().toLowerCase()));
}

function patch(character: Character, resource: CustomResource, current: number): Character {
    return setResources(character, character.customResources.map(r => (r.id === resource.id ? { ...r, current } : r)), r => r.id === resource.id);
}

/** Quick Alchemy: Create Consumable (1 vial, or `count` with Double Brew). No-op if not enough vials. */
export function spendVersatileVials(character: Character, count = 1): Character {
    const res = findVersatileVialsResource(character);
    if (!res || res.current < count) return character;
    return patch(character, res, res.current - count);
}

/** Vials regained per 10 minutes of exploration: 2, or 3 with Alchemical Expertise (level 9). */
export function getVialRecoveryPer10Minutes(character: Character): number {
    return character.level >= 9 ? 3 : 2;
}

export function recoverVersatileVials(character: Character): Character {
    const res = findVersatileVialsResource(character);
    if (!res) return character;
    return patch(character, res, Math.min(res.max, res.current + getVialRecoveryPer10Minutes(character)));
}
