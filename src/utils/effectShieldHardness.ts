/**
 * The Hardness the active effects give the shield the player picked (Emblazon Armament: «The shield gains a +1 status bonus to its Hardness»; Temper Armament). The pick
 * is the `instanceId` of the shield's inventory entry, as for a weapon (weaponChoiceEffects.ts). Read by shieldStats.ts: kept apart so that module stays free of the
 * Strike readers.
 */
import type { Character, EquippedItem } from '../types/character';
import { getEffectById } from '../data/effectLibrary';
import { effectLevelOnSheet } from './effectInstances';

export function effectShieldHardness(character: Character, entry: Pick<EquippedItem, 'instanceId'> | null | undefined): number {
    if (!entry?.instanceId) return 0;
    let status = 0;
    let other = 0;
    for (const effect of character.activeEffects ?? []) {
        const def = getEffectById(effect.effectId);
        if (!def?.choices.some(c => c.weapon?.shields && effect.choices?.[c.flag] === entry.instanceId)) continue;
        if (!effectLevelOnSheet(def, effect, character).active) continue;
        for (const rule of def.rules) {
            if (rule.key !== 'ItemAlteration' || rule.property !== 'hardness' || rule.mode !== 'add' || typeof rule.value !== 'number') continue;
            // Two status bonuses do not stack (Emblazon Armament is status; the Dwarf Smith's tempering names no type)
            if (def.name === 'Emblazon Armament') status = Math.max(status, rule.value);
            else other += rule.value;
        }
    }
    return status + other;
}
