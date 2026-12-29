import { isCustomId } from './customPack';
import { missingCustomGear } from './customGear';
import type { Character, EquippedItem, ShieldCustomization, ArmorCustomization } from '../types';
import { missingShieldMaterial, reconcileShieldCurrentHp } from './customMaterials';
import { itemKey, matchesItemKey, generateInstanceId } from './equipmentInstance';
import { getArmor, getShields } from '../data/pf2e-loader';
import { getArmorBaseRunes, getShieldBaseRunes, withBaseRunes } from './baseRunes';
import { getEquippedArmorEntry, getEquippedShieldEntry, getSlottedArmorEntry } from './equippedDefense';
import { getShieldMaxHp } from './shieldStats';

/**
 * Equip/unequip helpers shared by GearPanel (inventory -> Defense slot) and DefensePanel.
 *
 * The equipped armor/shield is identified by game id (`character.equippedArmor`) plus, since several copies can
 * share it, the exact inventory entry (`equippedArmorInstanceId` / `equippedShieldInstanceId`). The entry that carries
 * its runes and customization stays in `character.equipment`: AC, penalties and resistances read it from there
 * (`getEquippedArmorEntry`). Equipping therefore never removes the entry: dropping it would lose runes,
 * customName, bonusAC, overrides and any other copy of the same item.
 */

/**
 * Make the chosen inventory copy the one found first among the entries sharing its game id, so that
 * `equipment.find(e => e.id === id)` (used by every AC/penalty/rune reader) resolves to it. Only the order
 * changes; an unknown key, a missing entry or an already-first copy returns the same array.
 */
export function preferEquipmentCopy(equipment: EquippedItem[] | undefined, id: string, key?: string): EquippedItem[] {
    const list = equipment || [];
    if (!key) return list;
    const chosenIndex = list.findIndex(e => e.id === id && matchesItemKey(e, key));
    const firstIndex = list.findIndex(e => e.id === id);
    if (chosenIndex < 0 || chosenIndex === firstIndex) return list;
    const next = list.filter((_, i) => i !== chosenIndex);
    next.splice(firstIndex, 0, list[chosenIndex]);
    return next;
}

/**
 * The armor worn / the shield carried that is about to leave its Defense slot keeps its place in the inventory: one without an entry
 * (added for free from Defense in an older save) gets a stowed one, otherwise it would be gone, and the current HP of the shield are
 * saved on its entry (the copy the sheet shows). A temporary shield (the Hardlight barrier) never becomes an item: only its existing
 * entry gets the HP, which the recalculation then gives back to the bracelet. Every change of the shield slot goes through here.
 */
export function keepEquippedDefenseItem(character: Character, slot: 'armor' | 'shield'): Character {
    const id = slot === 'armor' ? character.equippedArmor : character.equippedShield;
    if (!id) return character;
    let entry = slot === 'armor' ? getSlottedArmorEntry(character) : getEquippedShieldEntry(character);
    let equipment = character.equipment || [];
    if (!entry) {
        const data: { id: string; name: string; bulk: number; temporary?: boolean } | undefined = (slot === 'armor' ? getArmor() : getShields()).find(d => d.id === id);
        if (data?.temporary) return character;
        // A legacy slot without a definition has only its stored id left.
        entry = withBaseRunes({ id, instanceId: generateInstanceId(), name: data?.name ?? id, bulk: data?.bulk ?? 0, invested: false, worn: false });
        if (slot === 'shield' && character.shieldState?.statsCorrected) entry = { ...entry, shieldStatsCorrected: true }; // the mark goes with the HP
        equipment = [...equipment, entry];
    }
    const currentHp = slot === 'shield' ? character.shieldState?.currentHp : undefined;
    // Older sheets also marked the copy taken from a container as worn. Clear only the departing copy.
    if (entry.worn || typeof currentHp === 'number') {
        const leaving = entry;
        const stored = leaving.worn ? { ...leaving, worn: false } : leaving;
        const updated = typeof currentHp === 'number'
            ? { ...stored, dormantShieldDamage: character.shieldState?.dormantShieldDamage, customization: { ...(stored.customization as ShieldCustomization | undefined), currentHP: currentHp } }
            : stored;
        equipment = equipment.map(e => e === leaving ? updated : e);
    }
    return equipment === character.equipment ? character : { ...character, equipment };
}

function takeOutOfContainer(equipment: EquippedItem[], entry?: EquippedItem): EquippedItem[] {
    return entry?.containerId
        ? equipment.map(e => e === entry ? { ...e, containerId: undefined } : e)
        : equipment;
}

/** Stowing the exact Defense copy via the inventory must also clear its slot, retaining shield damage. */
export function releaseDefenseForStow(character: Character, entry: EquippedItem): Character {
    if (getEquippedShieldEntry(character) === entry) {
        return { ...keepEquippedDefenseItem(character, 'shield'), equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined };
    }
    if (getSlottedArmorEntry(character) === entry) {
        return {
            ...character, equippedArmor: undefined, equippedArmorInstanceId: undefined,
            armorClass: { ...character.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 },
        };
    }
    return character;
}

/** Equip an armor from the inventory: keeps the entry (runes/customization) and applies its Dex cap override. */
export function equipArmorFromInventory(
    previous: Character,
    armor: { id: string; acBonus: number; dexCap: number },
    entryKey?: string,
): Character {
    const character = keepEquippedDefenseItem(previous, 'armor');
    let equipment = preferEquipmentCopy(character.equipment, armor.id, entryKey);
    let entry = (entryKey ? equipment.find(e => e.id === armor.id && matchesItemKey(e, entryKey)) : undefined)
        ?? equipment.find(e => e.id === armor.id);
    // A specific armor (Percher's Jacket +1) with no inventory entry yet: create it so its built-in runes have a place to live
    if (!entry && getArmorBaseRunes(armor.id)) {
        const data = getArmor().find(a => a.id === armor.id);
        if (data) {
            entry = withBaseRunes({ id: data.id, instanceId: generateInstanceId(), name: data.name, bulk: data.bulk, invested: false, worn: false });
            equipment = [...equipment, entry];
        }
    }
    const customization = entry?.customization as ArmorCustomization | undefined;
    return {
        ...character,
        equippedArmor: armor.id,
        equippedArmorInstanceId: entry?.instanceId,
        equipment: takeOutOfContainer(equipment, entry),
        armorClass: {
            ...character.armorClass,
            acBonus: armor.acBonus,
            // The potency rune and the manual bonus are read from the entry (getACItemBonus / bonusAC), not stored here
            itemBonus: 0,
            dexCap: customization?.dexCapOverride ?? armor.dexCap,
        },
    };
}

/**
 * Equip a shield from the inventory: keeps the entry and restores the HP saved on it when it was stowed
 * (`customization.currentHP`), instead of repairing the shield for free; without any it is whole. The maximum is the one the Defense panel shows
 * (`getShieldMaxHp`, Blessed Shield included), not `shield.hp`: the current HP of the data are not always the maximum (Resolute Shield 92 of 96).
 * The shield that leaves the slot keeps its HP first (before the copies are reordered: without a pinned copy the carried one is the first of its id).
 */
export function equipShieldFromInventory(
    previous: Character,
    shield: { id: string; hp: number; maxHp: number; hardness: number },
    entryKey?: string,
): Character {
    const character = keepEquippedDefenseItem(previous, 'shield');
    let equipment = preferEquipmentCopy(character.equipment, shield.id, entryKey);
    let entry = (entryKey ? equipment.find(e => e.id === shield.id && matchesItemKey(e, entryKey)) : undefined)
        ?? equipment.find(e => e.id === shield.id);
    if (getShieldBaseRunes(shield.id)) {
        if (!entry) {
            // A specific shield (Dragon Shield +3) with no inventory entry yet: create it so its built-in reinforcing rune has a place to live
            const data = getShields().find(s => s.id === shield.id);
            if (data) {
                entry = withBaseRunes({ id: data.id, instanceId: generateInstanceId(), name: data.name, bulk: data.bulk, invested: false, worn: false });
                equipment = [...equipment, entry];
            }
        } else if (!entry.baseRunesApplied) {
            // An entry saved before the built-in rune was materialized: merge it now so the maximum HP below already counts it
            const merged = withBaseRunes(entry);
            equipment = equipment.map(e => (e === entry ? merged : e));
            entry = merged;
        }
    }
    const maxHp = getShieldMaxHp(character, shield, entry);
    const saved = (entry?.customization as ShieldCustomization | undefined)?.currentHP;
    const limit = missingShieldMaterial(entry?.customization) ? Infinity : maxHp;
    const currentHp = typeof saved === 'number' && Number.isFinite(saved) ? Math.max(0, Math.min(saved, limit)) : maxHp;
    return {
        ...character,
        equippedShield: shield.id,
        equippedShieldInstanceId: entry?.instanceId,
        equipment: takeOutOfContainer(equipment, entry),
        shieldState: { currentHp, raised: false, ...(entry?.dormantShieldDamage && !currentHp ? { dormantShieldDamage: entry.dormantShieldDamage } : {}) },
    };
}

/** A slot retained after deletion or loss of a grant now uses the fallback copy, including its position, Dex cap and HP. */
export function replaceRemovedDefenseCopies(character: Character, remaining: Character): Character {
    let next = remaining;
    const worn = getEquippedArmorEntry(character);
    const replacement = getEquippedArmorEntry(next);
    if (worn && replacement && worn.id === replacement.id && itemKey(worn) !== itemKey(replacement)) {
        const armor = getArmor().find(a => a.id === replacement.id);
        if (armor) next = equipArmorFromInventory({ ...next, equippedArmor: undefined }, armor, itemKey(replacement));
    }
    if (!next.equippedShield || next.equippedShield !== character.equippedShield) return next;
    const shield = getShields().find(s => s.id === character.equippedShield);
    const held = getEquippedShieldEntry(character);
    const other = getEquippedShieldEntry(next);
    if (!shield || !held || (other && itemKey(other) === itemKey(held))) return next;
    if (other) return equipShieldFromInventory({ ...next, equippedShield: undefined, shieldState: undefined }, shield, itemKey(other));
    // With no replacement the shield stays in hand, on the maximum left without the entry's rune and manual maximum.
    if (typeof character.shieldState?.currentHp !== 'number') return next;
    const currentHp = reconcileShieldCurrentHp(character.shieldState.currentHp, getShieldMaxHp(character, shield, held), getShieldMaxHp(next, shield, undefined));
    return { ...next, shieldState: { ...character.shieldState, currentHp } };
}

/** Take an entry out of the inventory («-» on the last one). */
export function withoutEquipmentEntry(character: Character, key: string): Character {
    const entry = character.equipment?.find(e => matchesItemKey(e, key));
    // A missing definition cannot supply a replacement or a standalone Defense slot.
    const owner = entry && missingCustomGear(entry.id) ? releaseDefenseForStow(character, entry) : character;
    return replaceRemovedDefenseCopies(character, {
        ...owner, equipment: (owner.equipment || []).filter(e => !matchesItemKey(e, key)),
    });
}

/**
 * Save the HP of the shield being stowed on its inventory entry (the exact `instanceId` copy when given and found,
 * else the first entry with that game id), so it survives.
 */
export function withShieldCurrentHp(equipment: EquippedItem[], shieldId: string, currentHp: number | undefined, instanceId?: string): EquippedItem[] {
    if (typeof currentHp !== 'number') return equipment;
    const exact = instanceId ? equipment.findIndex(e => e.id === shieldId && e.instanceId === instanceId) : -1;
    const index = exact >= 0 ? exact : equipment.findIndex(e => e.id === shieldId);
    if (index < 0) return equipment;
    const entry = equipment[index];
    return equipment.map((e, i) => (i === index
        ? { ...entry, customization: { ...(entry.customization as ShieldCustomization | undefined), currentHP: currentHp } }
        : e));
}

/** The live shield HP follows the "Current HP" saved from the shield options modal (equipped shield only), never under `lowest` (`lowestShieldHp`). NaN is not a value. */
export function shieldStateWithSavedHp(
    shieldState: Character['shieldState'],
    customization: ShieldCustomization | undefined,
    lowest = 0,
): Character['shieldState'] {
    const saved = customization?.currentHP;
    if (!shieldState || typeof saved !== 'number' || !Number.isFinite(saved)) return shieldState;
    return { ...shieldState, currentHp: Math.max(lowest, saved) };
}

/**
 * A saved character whose specific shield (Dragon Shield...) just received its built-in reinforcing rune (utils/baseRunes.ts):
 * a shield that was at full HP stays at full HP of the new maximum, instead of showing up "damaged". Damaged shields keep their value.
 * `before` and `after` are the same character around `applyBaseRunesToEquipment` (same entry order).
 */
export function syncShieldHpAfterBaseRunes(before: Character, after: Character): Character {
    const beforeList = before.equipment ?? [];
    const afterList = after.equipment ?? [];
    if (beforeList === afterList) return after;
    let next = after;
    const shields = getShields();
    afterList.forEach((entry, index) => {
        const old = beforeList[index];
        if (!old || old.instanceId !== entry.instanceId || old.baseRunesApplied || !entry.baseRunesApplied) return;
        const raw = shields.find(s => s.id === entry.id);
        if (!raw?.baseRunes || missingShieldMaterial(entry.customization)) return;
        const oldMax = getShieldMaxHp(before, raw, { ...old, baseRunesApplied: true }); // as it was: without the built-in rune
        const newMax = getShieldMaxHp(after, raw, entry);
        if (newMax <= oldMax) return;
        const equipped = next.equippedShield === entry.id
            && (!next.equippedShieldInstanceId || next.equippedShieldInstanceId === entry.instanceId);
        if (equipped && next.shieldState && next.shieldState.currentHp === oldMax) {
            next = { ...next, shieldState: { ...next.shieldState, currentHp: newMax } };
        }
        const saved = (entry.customization as ShieldCustomization | undefined)?.currentHP;
        if (saved === oldMax) {
            next = {
                ...next,
                equipment: (next.equipment ?? []).map(e => (e === entry
                    ? { ...e, customization: { ...(e.customization as ShieldCustomization | undefined), currentHP: newMax } }
                    : e)),
            };
        }
    });
    return next;
}

/** Rename one inventory entry (the worn copy found by id) without touching other copies of the same game item. */
export function renameEquipmentEntry(equipment: EquippedItem[], entry: EquippedItem, name: string): EquippedItem[] {
    return equipment.map(item => (item === entry ? { ...item, name } : item));
}

/** Keep the slot and inventory key so importing the definition can restore it. */
export function syncCustomDefenses(character: Character): Character {
    let next = character;
    if (isCustomId(character.equippedArmor)) {
        const armor = getArmor().find(a => a.id === character.equippedArmor);
        const options = getEquippedArmorEntry(character)?.customization as ArmorCustomization | undefined;
        next = { ...next, armorClass: {
            ...next.armorClass, acBonus: armor?.acBonus ?? 0, itemBonus: 0,
            dexCap: armor ? options?.dexCapOverride ?? armor.dexCap : 99,
        } };
    }

    // Only cap current HP. Raising the definition's limit is not a repair.
    const state = character.shieldState;
    const maximum = (id: string | undefined, item: EquippedItem | undefined) => {
        const material = (item?.customization as ShieldCustomization | undefined)?.material;
        if (isCustomId(material) ? missingShieldMaterial(item?.customization) : !isCustomId(id)) return undefined;
        const shield = getShields().find(s => s.id === id);
        return shield && getShieldMaxHp(character, shield, item);
    };
    if (state) {
        const max = maximum(character.equippedShield, getEquippedShieldEntry(character));
        if (max !== undefined && state.currentHp > max) next = { ...next, shieldState: { ...state, currentHp: max } };
    }
    for (const item of character.equipment ?? []) {
        const options = item.customization as ShieldCustomization | undefined;
        if (typeof options?.currentHP !== 'number') continue;
        const max = maximum(item.id, item);
        if (max !== undefined && options.currentHP > max) next = { ...next, equipment: next.equipment.map(e =>
            e === item ? { ...e, customization: { ...options, currentHP: max } } : e) };
    }
    return next;
}
