// Pure character updates triggered by the sheet layout (HP, conditions, buffs, tactics, gear purchases).
// Extracted from DesktopCharacterLayout: every function takes the current character and returns the new one
// (or null when the action must not go ahead); the layout only wires them to onCharacterUpdate and closes its modals.
import type { Character, EquippedItem } from '../types';
import type { LoadedArmor, LoadedCondition, LoadedGear, LoadedShield, LoadedWeapon } from '../data/pf2e-loader';
import { keepEquippedDefenseItem } from './defenseEquip';
import { itemKey } from './equipmentInstance';
import { containerCopies } from './containerCopies';
import { resolveConditionValue } from './conditionValue';
import {
    gainedConditionValue, getConditionSlug, loseDyingCondition, removeConditionWithGrants, restoreHitPoints, updateConditionValue,
} from './conditionModifiers';
import { getGeneralFeatStats } from './generalFeatEffects';
import { getFolioTacticIds, getMaxPreparedTactics, getPreparedTacticIds, hiddenTierPreparations } from './commanderTactics';
import { generateInstanceId } from './equipmentInstance';
import { deductCurrency } from './currency';
import { addCoins, cpToCoins } from './coinPurse';
import { appliedCustomBuffIdOfBuff, setAppliedBuffDuration } from './customBuffLibrary';
import { withBaseRunes } from './baseRunes';
import { createCustomEquippedItem, customItemTotalGp, type CustomItemFormValues } from './customItems';
import { findCraftingProjectItem } from './alchemicalCraftingFormulas';

/** HP change: from 0 HP to 1 or more Dying and Unconscious are lost; unconscious with HP above 0 is lost on healing or on damage that does not bring it to 0 */
export function applyHpChange(
    character: Character,
    newHP: { current: number; temporary?: number },
    event?: 'damage' | 'healing',
): Character {
    return {
        ...character,
        hitPoints: {
            ...character.hitPoints,
            current: newHP.current,
            temporary: newHP.temporary ?? character.hitPoints.temporary,
        },
        conditions: restoreHitPoints(character.conditions || [], character.hitPoints?.current ?? 0, newHP.current, getGeneralFeatStats(character).dyingMax, { event }),
    };
}

/** Player Core p. 447: only the highest value applies. Wounded adds to Dying only on first gain. */
export function addConditionToCharacter(character: Character, condition: LoadedCondition, chosenValue?: number): Character | null {
    const currentConditions = character.conditions || [];
    const slug = getConditionSlug(condition.id);
    // Older sheets can hold both the Foundry id and the slug, with independent durations.
    const existing = currentConditions.reduce<Character['conditions'][number] | undefined>((highest, c) =>
        getConditionSlug(c.id) === slug && (!highest || (c.value ?? 1) > (highest.value ?? 1)) ? c : highest, undefined);
    const value = resolveConditionValue(condition.isValued, chosenValue, condition.value);
    if (existing) {
        if (value === undefined || value <= (existing.value ?? 1)) return null;
        const next = setConditionValueOnCharacter(character, existing.id, value);
        const capped = next.conditions.find(c => c.id === existing.id)!.value!;
        return capped > (existing.value ?? 1) ? next : null;
    }
    const newCondition = {
        id: condition.id,
        value: gainedConditionValue(currentConditions, condition.id, value, getGeneralFeatStats(character).dyingMax),
    };
    return { ...character, conditions: [...currentConditions, newCondition] };
}

/** Losing Dying: Wounded 1 (or +1) and, at 0 HP, you stay Unconscious */
export function removeConditionFromCharacter(character: Character, conditionId: string): Character {
    const currentConditions = character.conditions || [];
    const isDying = getConditionSlug(conditionId) === 'dying';
    return {
        ...character,
        conditions: isDying
            ? loseDyingCondition(currentConditions, conditionId, character.hitPoints?.current ?? 0, getGeneralFeatStats(character).dyingMax)
            : removeConditionWithGrants(currentConditions, conditionId),
    };
}

/** Raising Dying by hand does not add Wounded (only gaining Dying does); Dying/Wounded stop at the (Doomed-reduced) maximum */
export function setConditionValueOnCharacter(character: Character, conditionId: string, value: number): Character {
    return {
        ...character,
        conditions: updateConditionValue(character.conditions || [], conditionId, value, getGeneralFeatStats(character).dyingMax),
    };
}

export { addBuffToCharacter } from './customBuff';

export function setBuffDuration(character: Character, buffId: string, duration: number): Character {
    const applied = appliedCustomBuffIdOfBuff(character, { id: buffId });
    if (applied) return setAppliedBuffDuration(character, applied, duration);
    return { ...character, buffs: (character.buffs || []).map(b => (b.id === buffId ? { ...b, duration } : b)) };
}

export function removeBuffFromCharacter(character: Character, buffId: string): Character {
    return { ...character, buffs: (character.buffs || []).filter(b => b.id !== buffId) };
}

/** Prepares / unprepares a Commander tactic; null when the prepared list is already full */
export function togglePreparedTacticOnCharacter(character: Character, tacticId: string): Character | null {
    const currentTactics = character.tactics || { known: [], prepared: [] };
    const usable = getPreparedTacticIds(character);
    const isPrepared = usable.includes(tacticId);
    // The list is rewritten from the prepared tactics on screen: one hidden by the maximum (level lowered) must not come back and take the slot
    let newPrepared: string[];
    if (isPrepared) {
        newPrepared = usable.filter(id => id !== tacticId);
    } else {
        if (!getFolioTacticIds(character).includes(tacticId) || usable.length >= getMaxPreparedTactics(character)) return null;
        newPrepared = [...usable, tacticId];
    }
    return { ...character, tactics: { ...currentTactics, prepared: [...newPrepared, ...hiddenTierPreparations(character)] } };
}

/** Inventory entry created from a catalog gear item */
export function buildGearEquipmentItem(gear: LoadedGear): EquippedItem {
    return {
        id: gear.id,
        instanceId: generateInstanceId(),
        name: gear.name,
        bulk: gear.bulk,
        quantity: gear.qty ?? 1,
        invested: false,
        worn: false,
        // Set container properties if this is a container item
        isContainer: gear.isContainer,
        capacity: gear.capacity,
        ...(gear.baseRunes ? { runes: { ...gear.baseRunes }, baseRunesApplied: true } : {}),
    };
}

export function addGearToCharacter(character: Character, gear: LoadedGear): Character {
    const equipment = character.equipment ?? [];
    const copies = containerCopies(buildGearEquipmentItem(gear), new Set(equipment.map(itemKey)));
    return { ...character, equipment: [...equipment, ...copies] };
}

/** Buys a gear item; null when the character cannot pay for it */
export function buyGearForCharacter(character: Character, gear: LoadedGear): Character | null {
    const newCurrency = deductCurrency(character, gear.priceGp);
    if (!newCurrency) return null;
    return addGearToCharacter({ ...character, currency: newCurrency }, gear);
}

type CraftingProject = NonNullable<Character['crafting']>['projects'][number];

/** Player Core pp. 236–237: at least half the price in materials. Only whole copper pieces change hands. */
export function craftingCost(priceGp: string) {
    const price = Number(priceGp);
    const total = Math.round(price * 100);
    if (!Number.isSafeInteger(total) || total < 1 || total / 100 !== price) return null;
    return { total, materials: Math.ceil(total / 2) };
}

export function startCraftingProject(character: Character, name: string, priceGp: string): Character | null {
    const cost = craftingCost(priceGp);
    if (!cost) return null;
    const currency = deductCurrency(character, cost.materials / 100);
    if (!currency) return null;
    const project: CraftingProject = {
        id: generateInstanceId(), name, daysSpent: 0, paidCopper: cost.materials,
        targetValue: cost.total / 10, progress: cost.materials / 10, isFinished: cost.total === cost.materials,
    };
    const crafting = character.crafting;
    return {
        ...character, currency,
        crafting: { ...crafting, dailyItems: crafting?.dailyItems ?? [], projects: [...(crafting?.projects ?? []), project] },
    };
}

export function remainingCraftingCopper(project: CraftingProject): number {
    return Math.round(project.targetValue * 10) - Math.round(project.progress * 10);
}

export function payCraftingBalance(character: Character, projectId: string): Character | null {
    const crafting = character.crafting;
    const project = crafting?.projects.find(p => p.id === projectId);
    if (!crafting || !project || project.paidCopper === undefined || project.isFinished) return null;
    const remaining = remainingCraftingCopper(project);
    if (!Number.isSafeInteger(remaining) || remaining <= 0) return null;
    const currency = deductCurrency(character, remaining / 100);
    if (!currency) return null;
    const finished = { ...project, progress: project.targetValue, isFinished: true, paidCopper: project.paidCopper + remaining };
    return { ...character, currency, crafting: { ...crafting, projects: crafting.projects.map(p => p === project ? finished : p) } };
}

export function cancelCraftingProject(character: Character, projectId: string): Character | null {
    const crafting = character.crafting;
    const project = crafting?.projects.find(p => p.id === projectId);
    if (!crafting || !project || project.paidCopper === undefined) return null;
    const refund = project.daysSpent === 0 ? project.paidCopper : 0;
    if (!Number.isSafeInteger(refund) || refund < 0 || refund > Math.round(project.progress * 10)) return null;
    return {
        ...character, currency: refund ? addCoins(character.currency, cpToCoins(refund)) : character.currency,
        crafting: { ...crafting, projects: crafting.projects.filter(p => p !== project) },
    };
}

/**
 * Collects a finished crafting project: the project leaves the list and the item it names goes into the inventory, as one more entry like a
 * purchase (an alchemical bomb is a weapon of the catalog: it goes in the bag, not in hand). The project only saves the item's name, so there is
 * no quantity, material or rune to carry over. Null when the project is unknown, not finished, or names an item the catalog doesn't have (nothing
 * changes, the project stays). The work and payments already covered the price: nothing is deducted here.
 */
export function completeCraftingProject(
    character: Character,
    projectId: string,
    catalog: Array<LoadedGear | LoadedWeapon>,
): Character | null {
    const project = character.crafting?.projects.find(p => p.id === projectId);
    if (!character.crafting || !project || !project.isFinished) return null;
    const item = findCraftingProjectItem(catalog, project.name);
    if (!item) return null;
    const collected = {
        ...character,
        crafting: { ...character.crafting, projects: character.crafting.projects.filter(p => p.id !== projectId) },
    };
    if (!('hands' in item)) return addGearToCharacter(collected, item);
    const entry = withBaseRunes({ id: item.id, instanceId: generateInstanceId(), name: item.name, bulk: item.bulk, invested: false, worn: false });
    return { ...collected, equipment: [...(character.equipment ?? []), entry] };
}

/** Homebrew item, optionally paid for; null when the character cannot pay */
export function addCustomItemToCharacter(character: Character, values: CustomItemFormValues, pay: boolean): Character | null {
    let currency = character.currency;
    if (pay) {
        const newCurrency = deductCurrency(character, customItemTotalGp(values));
        if (!newCurrency) return null;
        currency = newCurrency;
    }
    const item = createCustomEquippedItem(values);
    const equipment = character.equipment ?? [];
    return { ...character, currency, equipment: [...equipment, ...containerCopies(item, new Set(equipment.map(itemKey)))] };
}

/** Armor/shield added from the Gear browser go to the inventory (equip them from Defense); null when buying and funds are short */
export function addDefenseItemToCharacter(character: Character, item: LoadedArmor | LoadedShield, buy: boolean): Character | null {
    let currency = character.currency;
    if (buy) {
        const newCurrency = deductCurrency(character, item.priceGp);
        if (!newCurrency) return null;
        currency = newCurrency;
    }
    return {
        ...character,
        currency,
        equipment: [...(character.equipment || []), withBaseRunes({
            id: item.id,
            instanceId: generateInstanceId(),
            name: item.name,
            bulk: item.bulk,
            invested: false,
            worn: false,
        })],
    };
}

/** Inventory entry of a weapon taken from the catalog, already in hand (Weapons panel: «Buy», and «Give» when no copy is there) */
export function buildWeaponEquipmentItem(weapon: LoadedWeapon): EquippedItem {
    return withBaseRunes({
        id: weapon.id,
        instanceId: generateInstanceId(),
        name: weapon.name,
        bulk: weapon.bulk,
        invested: false,
        worn: false,
        wielded: { hands: weapon.hands as 1 | 2 },
    });
}

/** «Buy» from the Weapons panel: always one more copy, in hand; the copies already owned stay as they are. Null when funds are short. */
export function buyWeaponForCharacter(character: Character, weapon: LoadedWeapon): Character | null {
    const newCurrency = deductCurrency(character, weapon.priceGp);
    if (!newCurrency) return null;
    return { ...character, currency: newCurrency, equipment: [...(character.equipment || []), buildWeaponEquipmentItem(weapon)] };
}

/**
 * «Buy» from Defense (and «Add for free» of an item not owned, with `pay` false): one more copy in the inventory; the caller then
 * equips exactly that one (`entryKey`). The item leaving the slot keeps its entry first, so a same-id one without an entry never
 * resolves to the new copy. Null when funds are short (nothing changes).
 */
export function buyDefenseCopy(
    character: Character,
    item: LoadedArmor | LoadedShield,
    slot: 'armor' | 'shield',
    pay = true,
): { character: Character; entryKey: string } | null {
    const bought = addDefenseItemToCharacter(keepEquippedDefenseItem(character, slot), item, pay);
    if (!bought) return null;
    return { character: bought, entryKey: itemKey(bought.equipment[bought.equipment.length - 1]) };
}
