/**
 * Pure part of the investment toggle (see InvestToggle.tsx): the investiture limit and the recalculation, so apex
 * items (equipmentRules.applyApexItem), spell-granting items and item rules follow the change.
 */

import type { AbilityName, Character, EquippedItem } from '../../types';
import { getApexItemInfo, nextInvestedAt } from '../../utils/equipmentRules';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { itemKey, matchesItemKey } from '../../utils/equipmentInstance';
import { equipArmorFromInventory } from '../../utils/defenseEquip';
import { countInvestedItems } from '../../utils/grantedItemsActive';

export type InvestToggleResult =
    | { status: 'toggled'; character: Character }
    | { status: 'limit'; limit: number }
    | { status: 'missing' };

/** Flip `invested` on the entry identified by `key`; investing past the limit (10, more with feats) is refused. */
export function toggleItemInvestment(character: Character, key: string): InvestToggleResult {
    const equipment = character.equipment || [];
    const index = equipment.findIndex(item => matchesItemKey(item, key));
    if (index === -1) return { status: 'missing' };
    const next = !equipment[index].invested;
    const newEquipment = [...equipment];
    const { investedAt: _old, ...rest } = equipment[index];
    void _old;
    newEquipment[index] = next ? { ...rest, containerId: undefined, invested: true, investedAt: nextInvestedAt(equipment) } : { ...rest, invested: false };
    // Counted after the change: an aeon stone in an invested wayfinder adds nothing (they count as one item, grantedItemsActive)
    if (next) {
        const limit = getGeneralFeatStats(character).investitureMax;
        if (countInvestedItems(newEquipment) > limit) return { status: 'limit', limit };
    }
    return { status: 'toggled', character: recalculateCharacter({ ...character, equipment: newEquipment }) };
}

/** True for a weapon or armor entry whose item data has the `invested` trait (Heroic artifacts, apex weapons...). */
export function isInvestableWeaponOrArmor(item: Pick<EquippedItem, 'id'>): boolean {
    const data = getWeapons().find(w => w.id === item.id) ?? getArmor().find(a => a.id === item.id);
    return !!data?.traits.some(trait => trait.toLowerCase() === 'invested');
}

/**
 * Wearing an armor with the `invested` trait invests it (PF2e: you invest an item by wearing it for the 10-minute daily preparations;
 * the sheet has no "worn but not invested" step for armor, and the rules that need the investiture, e.g. the Unholy Plate Horns Strike,
 * read `invested`). So «Equip armor» from Defense / Gear invests the armor when it is investable and the limit allows it; otherwise the
 * armor is worn as it was and `limit` tells the caller to warn («Investiture limit reached»), so the player can free a slot and invest by hand.
 */
export function investEquippedArmor(equipped: Character): { character: Character; limit?: number } {
    const instanceId = equipped.equippedArmorInstanceId;
    const entry = (equipped.equipment || []).find(e => e.id === equipped.equippedArmor && (!instanceId || e.instanceId === instanceId));
    if (!entry || entry.invested || !isInvestableWeaponOrArmor(entry)) return { character: equipped };
    const result = toggleItemInvestment(equipped, itemKey(entry));
    if (result.status === 'toggled') return { character: result.character };
    return { character: equipped, ...(result.status === 'limit' ? { limit: result.limit } : {}) };
}

/** What the «Equip armor» handlers of Defense and Gear call: equip from the inventory, then invest when it is investable (B26). */
export function equipAndInvestArmor(
    character: Character,
    armor: { id: string; acBonus: number; dexCap: number },
    entryKey?: string,
): { character: Character; limit?: number } {
    return investEquippedArmor(equipArmorFromInventory(character, armor, entryKey));
}

/** The item's own apex attribute when it is a «Heroic» artifact (its attribute is chosen on the entry), else undefined. */
export function getHeroicApexDefault(item: Pick<EquippedItem, 'id'>): AbilityName | undefined {
    const info = getApexItemInfo(item.id);
    return info && info.extra > 0 ? info.apex : undefined;
}

/** Set the apex attribute chosen for a Heroic artifact (picking the item's own attribute clears the choice) and recalculate. */
export function setApexChoice(character: Character, key: string, ability: AbilityName): Character {
    const equipment = character.equipment || [];
    const index = equipment.findIndex(item => matchesItemKey(item, key));
    if (index === -1) return character;
    const own = getHeroicApexDefault(equipment[index]);
    if (!own) return character;
    const { apexChoice: _previous, ...rest } = equipment[index];
    void _previous;
    const next = ability === own ? rest : { ...rest, apexChoice: ability };
    const newEquipment = [...equipment];
    newEquipment[index] = next as EquippedItem;
    return recalculateCharacter({ ...character, equipment: newEquipment });
}
