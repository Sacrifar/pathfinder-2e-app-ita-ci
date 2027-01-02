/**
 * Alchemist Quick Alchemy Utility Functions
 * Handles Quick Alchemy and Advanced Alchemy
 */

import { Character } from '@/types/character';
import { getCraftingEntryValue, getMunitionSlots, getHerbalItemBatchSize } from './craftingSlots';
import { isMunition, knownCraftingFormulas, munitionBatchSize } from './alchemicalCraftingFormulas';
import { classViewOf } from './classFeatureOf';
import { getEffectiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { spendVersatileVials } from './alchemistVials';
import { generateInstanceId } from './equipmentInstance';
import { getGear } from '../data';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// ADVANCED ALCHEMY SLOTS
// ============================================

/**
 * Calculate the maximum number of Advanced Alchemy slots per day
 * Base: Intelligence modifier
 * Efficient Alchemy (level 4): 6 + Intelligence modifier
 * Advanced Efficient Alchemy (level 10): 8 + Intelligence modifier (10 + if level 16+)
 *
 * @param character - The character
 * @returns Maximum number of Advanced Alchemy slots
 */
export function getAdvancedAlchemyMaxSlots(character: Character): number {
    const intMod = getAbilityModifier(character.abilityScores.int);
    // Base: 4 + Intelligence modifier (Player Core, Advanced Alchemy). Efficient Alchemy / Advanced Efficient Alchemy
    // (6 / 8 / 10 + Int) and the Herbalist / Poisoner archetype feats (6 / 8) are `upgrade` rules on
    // `system.crafting.entries.advancedAlchemy.maxSlots`.
    const munitions = getMunitionSlots(character);
    const base = munitions && !classViewOf(character, 'Alchemist') ? 0 : 4 + intMod;
    return Math.max(munitions, getCraftingEntryValue(character, 'advancedAlchemy', 'maxSlots', base));
}

/**
 * Get the current number of used Advanced Alchemy slots
 */
export function getAdvancedAlchemyUsedSlots(character: Character): number {
    if (!character.crafting?.dailyItems) {
        return 0;
    }

    const batches = getMunitionSlots(character) > 0;
    return character.crafting.dailyItems.reduce((total, item) =>
        total + Math.ceil((item.quantity || 0) / (batches ? munitionBatchSize(item.id) : 1)), 0);
}

/**
 * Get the remaining Advanced Alchemy slots
 */
export function getAdvancedAlchemyRemainingSlots(character: Character): number {
    const max = getAdvancedAlchemyMaxSlots(character);
    const used = getAdvancedAlchemyUsedSlots(character);
    return Math.max(0, max - used);
}

// ============================================
// QUICK ALCHEMY
// ============================================

/**
 * Check if character can use Quick Alchemy (Alchemist class feature)
 */
export function canUseQuickAlchemy(character: Character): boolean {
    // Quick Alchemy is a class feature gained at level 1
    return character.level >= 1;
}

/**
 * Calculate the number of items created with Quick Alchemy in a single batch
 * Base: 1 item
 * Double Brew (level 9): 2 items
 *
 * @param character - The character
 * @returns Number of items created per batch
 */
export function getQuickAlchemyBatchSize(character: Character): number {
    // Double Brew is gained at level 9
    if (character.level >= 9) {
        return 2;
    }
    return 1;
}

// ============================================
// DAILY ITEMS MANAGEMENT
// ============================================

/**
 * One daily preparation. Explicit quantities (e.g. individual vials) stay in units.
 */
export function dailyBatchSize(character: Character, itemId: string): number {
    return getMunitionSlots(character) > 0 ? munitionBatchSize(itemId) : 1;
}

export function addDailyItem(character: Character, itemId: string, quantity = dailyBatchSize(character, itemId)): Character {
    const existingItem = character.crafting?.dailyItems?.find(item => item.id === itemId);

    if (existingItem) {
        // Update quantity
        return {
            ...character,
            crafting: {
                ...character.crafting!,
                dailyItems: character.crafting?.dailyItems?.map(item =>
                    item.id === itemId
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                ) || [{ id: itemId, quantity }],
                projects: character.crafting?.projects || [],
            },
        };
    } else {
        // Add new item
        return {
            ...character,
            crafting: {
                ...character.crafting!,
                dailyItems: [
                    ...(character.crafting?.dailyItems || []),
                    { id: itemId, quantity },
                ],
                projects: character.crafting?.projects || [],
            },
        };
    }
}

/**
 * Remove an item from the character's daily items
 */
export function removeDailyItem(character: Character, itemId: string, quantity: number = 1): Character {
    const existingItem = character.crafting?.dailyItems?.find(item => item.id === itemId);

    if (!existingItem) {
        return character;
    }

    if (existingItem.quantity <= quantity) {
        // Remove item entirely
        return {
            ...character,
            crafting: {
                ...character.crafting!,
                dailyItems: character.crafting?.dailyItems?.filter(item => item.id !== itemId) || [],
                projects: character.crafting?.projects || [],
            },
        };
    } else {
        // Reduce quantity
        return {
            ...character,
            crafting: {
                ...character.crafting!,
                dailyItems: character.crafting?.dailyItems?.map(item =>
                    item.id === itemId
                        ? { ...item, quantity: item.quantity - quantity }
                        : item
                ) || [],
                projects: character.crafting?.projects || [],
            },
        };
    }
}

/**
 * Clear all daily items (for daily reset)
 */
export function clearDailyItems(character: Character): Character {
    return {
        ...character,
        crafting: {
            ...character.crafting!,
            dailyItems: [],
            projects: character.crafting?.projects || [],
        },
    };
}

// ============================================
// ITEM CREATION VALIDATION
// ============================================

/**
 * Check if a character can create an item with Advanced Alchemy
 */
export function canCreateWithAdvancedAlchemy(character: Character, itemLevel: number): boolean {
    // Item level must not exceed character level
    if (itemLevel > character.level) {
        return false;
    }

    // Must have remaining slots
    const remainingSlots = getAdvancedAlchemyRemainingSlots(character);
    return remainingSlots > 0;
}

/**
 * Check if a character can create an item with Quick Alchemy
 */
export function canCreateWithQuickAlchemy(character: Character, itemLevel: number): boolean {
    // Item level must not exceed character level
    if (itemLevel > character.level) {
        return false;
    }

    // Quick Alchemy doesn't use slots (it's an action)
    // But perpetual infusions can be created without cost
    return canUseQuickAlchemy(character);
}

// ============================================
// REAGENT TRACKING
// ============================================

/**
 * Get the number of alchemical reagents a character has
 * In Pathfinder 2e, Alchemists have a formula book but don't track individual reagents
 * They can create items up to their daily slot limit
 * This function returns the daily slot limit as the "reagent" count
 */
export function getAlchemicalReagents(character: Character): number {
    return getAdvancedAlchemyMaxSlots(character);
}

/**
 * Get the number of used alchemical reagents
 */
export function getUsedAlchemicalReagents(character: Character): number {
    return getAdvancedAlchemyUsedSlots(character);
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get Quick Alchemy info for UI display
 */
export function getQuickAlchemyInfo(character: Character): {
    canUse: boolean;
    batchSize: number;
    maxSlots: number;
    usedSlots: number;
    remainingSlots: number;
} {
    return {
        canUse: canUseQuickAlchemy(character),
        batchSize: getQuickAlchemyBatchSize(character),
        maxSlots: getAdvancedAlchemyMaxSlots(character),
        usedSlots: getAdvancedAlchemyUsedSlots(character),
        remainingSlots: getAdvancedAlchemyRemainingSlots(character),
    };
}

/**
 * Advanced Alchemy: each daily item must be in the formula book, have an item level equal to or lower than
 * the character level, and have the consumable trait (the alchemical trait is implied by the formula list).
 */
export function isEligibleAdvancedAlchemyItem(
    character: Character,
    item: { id: string; level: number; traits: string[] },
): boolean {
    if (!knownCraftingFormulas(character).includes(item.id)) return false;
    // PC2 p.174: a single pool with the union of permitted types.
    if (getMunitionSlots(character) && !classViewOf(character, 'Alchemist') && !isMunition(item)
        && !(item.traits.includes('healing') && getHerbalItemBatchSize(character))
        && !getEffectiveFeats(character).some(f => featIdMatches(f.featId, 'advanced-alchemy')
            || (item.traits.includes('poison') && featIdMatches(f.featId, 'poisoner-dedication')))) return false;
    return item.level <= character.level
        && item.traits.includes('consumable')
        && item.traits.includes('alchemical');
}

/**
 * Formula Book: two common 1st-level alchemical formulas at level 1, plus two common alchemical formulas
 * each time you gain a level. Alchemical Crafting and research field formulas come on top (not counted here).
 */
export function getFormulaBookClassAllowance(character: Character): number {
    return 2 + 2 * Math.max(0, (character.level || 1) - 1);
}

// ============================================
// QUICK ALCHEMY: CREATE THE ITEM
// ============================================

/**
 * Quick Alchemy: spend Versatile Vials (1 per item) and put the item in the inventory, flagged `quickAlchemy` (it lasts
 * until the start of the creator's next turn (Player Core 2): the player discards it with `clearQuickAlchemyItems`). The formula must be
 * known and eligible (consumable alchemical, level <= character level). Double Brew (level 9) lets the same action
 * make 2 items (2 vials). Returns the character unchanged when the action is not possible.
 */
export function createQuickAlchemyItem(
    character: Character,
    item: { id: string; name: string; level: number; traits: string[]; bulk: number },
    count: number = 1,
): Character {
    if (!isEligibleAdvancedAlchemyItem(character, item)) return character;
    if (!Number.isInteger(count) || count < 1 || count > getQuickAlchemyBatchSize(character)) return character;
    const spent = spendVersatileVials(character, count);
    if (spent === character) return character;
    const equipment = spent.equipment || [];
    const existing = equipment.find(e => e.id === item.id && e.quickAlchemy);
    return {
        ...spent,
        equipment: existing
            ? equipment.map(e => e === existing ? { ...e, quantity: (e.quantity ?? 1) + count } : e)
            : [...equipment, { id: item.id, instanceId: generateInstanceId(), name: item.name, bulk: item.bulk, quantity: count, quickAlchemy: true }],
    };
}

export const QUICK_VIAL_ID = 'alchemist-quick-vial';

/**
 * Quick Alchemy: Quick Vial (Player Core 2). Creates a versatile vial usable only as a bomb or for the research field's
 * versatile vial option; it costs no vial and stays potent only until the end of the current turn (discard it with
 * `clearQuickAlchemyItems`). Abundant Vials (level 17) lets the extra action make one. Requirements (toolkit, free hand)
 * are the player's to check.
 */
export function createQuickVial(character: Character): Character {
    if (!canUseQuickAlchemy(character)) return character;
    const equipment = character.equipment || [];
    const existing = equipment.find(e => e.id === QUICK_VIAL_ID && e.quickAlchemy);
    return {
        ...character,
        equipment: existing
            ? equipment.map(e => e === existing ? { ...e, quantity: (e.quantity ?? 1) + 1 } : e)
            : [...equipment, { id: QUICK_VIAL_ID, instanceId: generateInstanceId(), name: 'Quick Vial', bulk: 0, quantity: 1, quickAlchemy: true }],
    };
}

/** Number of Quick Alchemy items currently in the inventory. */
export function countQuickAlchemyItems(character: Character): number {
    return (character.equipment || []).filter(e => e.quickAlchemy).reduce((n, e) => n + (e.quantity ?? 1), 0);
}

/** Discard the Quick Alchemy items (their time ran out). */
export function clearQuickAlchemyItems(character: Character): Character {
    return { ...character, equipment: (character.equipment || []).filter(e => !e.quickAlchemy) };
}

// ============================================
// FORMULA BOOK ITEM (GrantItem of the Alchemy class feature)
// ============================================

const FORMULA_BOOK_NAME = 'Formula Book (Blank)';

/** The blank Formula Book from the game data (null if the data lacks it). */
export function getFormulaBookGear(): { id: string; name: string; bulk: number } | null {
    return getGear().find(g => g.name === FORMULA_BOOK_NAME) ?? null;
}

/** True when a Formula Book (blank or not) is already in the inventory. */
export function hasFormulaBookItem(character: Character): boolean {
    const book = getFormulaBookGear();
    return (character.equipment || []).some(e => (book && e.id === book.id) || /^formula book/i.test(e.name));
}

/**
 * Alchemy grants a blank Formula Book. Never added during recalculation (the player may have sold or dropped it):
 * the player adds it explicitly from the Alchemist modal.
 */
export function addFormulaBookItem(character: Character): Character {
    const book = getFormulaBookGear();
    if (!book || hasFormulaBookItem(character)) return character;
    return { ...character, equipment: [...(character.equipment || []), { id: book.id, instanceId: generateInstanceId(), name: book.name, bulk: book.bulk }] };
}
