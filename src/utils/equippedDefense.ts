import { missingCustomGear } from './customGear';
import type { Character, EquippedItem } from '../types';

/**
 * Which inventory entry is the worn armor / carried shield.
 *
 * `character.equippedArmor` / `equippedShield` hold the game id (shared by every copy of the same item);
 * `equippedArmorInstanceId` / `equippedShieldInstanceId` (optional) pin the exact inventory entry, so two copies of
 * the same armor with different runes/customization resolve to the right one. When the instance id is missing or
 * stale (legacy sheets, entry deleted) the first entry with that game id is used, as before.
 */
function resolveEntry(equipment: EquippedItem[] | undefined, id: string | undefined, instanceId: string | undefined): EquippedItem | undefined {
    if (!id || !equipment) return undefined;
    if (instanceId) {
        const exact = equipment.find(e => e.instanceId === instanceId && e.id === id);
        if (exact) return exact;
    }
    // No pin (or a stale one): an active copy wins over an inactive granted one, the same rule everywhere (panel, recalculation)
    return equipment.find(e => e.id === id && !e.grantedInactive) ?? equipment.find(e => e.id === id);
}

/** Physical copy in the slot, including armor whose definition is missing. For inventory operations only. */
export function getSlottedArmorEntry(character: Pick<Character, 'equippedArmor' | 'equippedArmorInstanceId' | 'equipment'>): EquippedItem | undefined {
    return resolveEntry(character.equipment, character.equippedArmor, character.equippedArmorInstanceId);
}

/** Rules may only use runes and customization while the armor definition is available. */
export function getEquippedArmorEntry(character: Pick<Character, 'equippedArmor' | 'equippedArmorInstanceId' | 'equipment'>): EquippedItem | undefined {
    return missingCustomGear(character.equippedArmor, 'armors') ? undefined : getSlottedArmorEntry(character);
}

/** Inventory entry of the carried shield (runes, customization, saved HP), or undefined. */
export function getEquippedShieldEntry(character: Pick<Character, 'equippedShield' | 'equippedShieldInstanceId' | 'equipment'>): EquippedItem | undefined {
    return resolveEntry(character.equipment, character.equippedShield, character.equippedShieldInstanceId);
}
