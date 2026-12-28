/**
 * A library effect that is one of the activations of an item shares its use with the spell row of that item: Cloak of the Bat,
 * «once per day … either wings … or … Pest Form» (utils/itemGrantedSpellList.ts keeps the use on the cloak).
 */
import type { ActiveEffect, Character } from '../types/character';
import { activateLibraryEffect } from './compositionDuration';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from './itemGrantedSpellList';

const ITEM_EFFECTS: Record<string, { itemIds: string[]; spellId: string }> = {
    // Effect: Cloak of the Bat (the wings) → the cloaks and their Pest Form
    ioGzmVSmMGXWWBYb: { itemIds: ['dipcMOtBFxtmsjkS', 'ifAp8wHKBZltgHG0'], spellId: 'gfPjmG6Fe6D3MFjl' },
};

/** The row whose use the effect spends: none when nothing limits it, `spent` when the use of the day is gone */
function itemEffectRow(character: Character, effectId: string): { castItemKey: string; spellId: string } | 'spent' | undefined {
    const link = ITEM_EFFECTS[effectId];
    if (!link) return undefined;
    const rows = getItemGrantedSpellEntries(character).filter(e => link.itemIds.includes(e.itemId) && e.spellId === link.spellId);
    // no invested cloak (the effect switched on by hand) or one without limit
    if (rows.length === 0 || rows.some(e => (e.maxCasts ?? 999) >= 999)) return undefined;
    const row = rows.find(e => (e.castsLeft ?? 0) > 0);
    return row ? { castItemKey: row.castItemKey!, spellId: row.spellId } : 'spent';
}

/** The effect cannot be switched on: the item that gives it has no use left */
export const isItemEffectSpent = (character: Character, effectId: string): boolean => itemEffectRow(character, effectId) === 'spent';

/** `activateLibraryEffect` (rounds of the compositions) that also spends the use of the item; with no use left nothing changes */
export function activateEffectFromItem(character: Character, effect: ActiveEffect): Character {
    const row = itemEffectRow(character, effect.effectId);
    if (row === 'spent') return character;
    return activateLibraryEffect(row ? spendItemGrantedSpell(character, row.castItemKey, row.spellId) : character, effect);
}
