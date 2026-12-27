/**
 * The battle forms the character can take from an item (fix-oggetti-forme), read by the Form tab (battleFormTab.ts: source
 * 'item', its ranks and limits) and by BattleFormTab.tsx (which item, what it narrows, consumables used up on activation).
 *
 * Three producers, one shape:
 * - items that cast a form spell (data/spellGrantingItemsForms.ts), generic and named wands, scrolls: the rows of
 *   utils/itemGrantedSpellList.ts (custom items are not read here: their spells are innate spells, the 'spell' source);
 * - staves: the rows of utils/staves.ts, only for who can cast from the staff;
 * - an item's own activation that is a battle form, not a spell (ITEM_ACTIVATION_FORMS: Monolith Mantle's Lithic Carapace).
 * A spent use or an empty staff does not take the form away: the cast is marked first (Spells tab), the form switched on after.
 */

import type { Character } from '../types/character';
import { getBattleForms, getItemBattleForms, type BattleFormDef } from '../data/battleForms';
import { ruleEquipment } from './grantedItemsActive';
import { itemKey } from './equipmentInstance';
import type { ItemFormLimit } from '../data/spellGrantingItems';
import { getSpellById } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { getStaffViews, staffQualifierText, type StaffRowStatus } from './staves';

export interface ItemFormGrant {
    /** Stable id of the pick (item copy + spell + limit) */
    key: string;
    castItemKey: string;
    /** The form spell the item casts; empty for an item's own activation (ITEM_ACTIVATION_FORMS) */
    spellId: string;
    itemName: string;
    itemNameIt?: string;
    /** Catalog family (the polymorph spell's name) */
    family: string;
    /** The ranks the item casts it at */
    ranks: number[];
    variants?: string[];
    choices?: Record<string, string[]>;
    tempHp?: number;
    roll?: string;
    /** Scroll or consumable: switching the form on uses one up */
    consumed?: boolean;
    /** The day's use is already marked */
    spent?: boolean;
    /** An activation usable once per day (the tab shows it as a reminder, no counter) */
    oncePerDay?: boolean;
    note?: string;
    noteIt?: string;
}

/** Staff notes that narrow a battle form (utils/staves.ts reads them from the description) */
export const STAFF_FORM_LIMITS: Record<string, ItemFormLimit> = {
    'air only': { choices: { spellEffectElementalForm: ['air'] } },
    'air or fire only': { choices: { spellEffectElementalForm: ['air', 'fire'] } },
    'resemble giant fungus instead of plant, gain fungus trait instead of plant trait; arboreal type only': { variants: ['Arboreal'] },
};

/**
 * Items whose own activation (not a spell) is a battle form of data/itemBattleFormDefs.ts, by Foundry `_id`: invested, once per day.
 * Monolith Mantle: «Activate—Lithic Carapace … Frequency once per day».
 */
export const ITEM_ACTIVATION_FORMS: Record<string, { name: string; family: string }> = {
    TDDdCLR4XAfPdGZ0: { name: 'Monolith Mantle', family: 'Lithic Carapace' },
    '02tDGgtZMH2zmmJ0': { name: 'Monolith Mantle (Greater)', family: 'Greater Lithic Carapace' },
};

/** Rows of a staff its holder can cast from (preparing it and having the charges are done on the staff itself) */
const STAFF_USABLE: readonly StaffRowStatus[] = ['ok', 'not-prepared', 'no-charges'];

const limitOf = (form: ItemFormLimit | undefined) => ({
    ...(form?.variants ? { variants: form.variants } : {}),
    ...(form?.choices ? { choices: form.choices } : {}),
    ...(form?.tempHp ? { tempHp: form.tempHp } : {}),
    ...(form?.roll ? { roll: form.roll } : {}),
});

export function getItemFormGrants(character: Character): ItemFormGrant[] {
    if (!character.equipment?.length) return [];
    const families = new Set(getBattleForms().map(f => f.family));
    const itemForms = getItemBattleForms();
    const out = new Map<string, ItemFormGrant>();
    // One pick per item copy, spell and limit: the same staff at two ranks is one pick with two ranks
    const add = (grant: Omit<ItemFormGrant, 'key' | 'ranks'>, rank: number) => {
        const key = [grant.castItemKey, grant.spellId, grant.variants?.join(','), JSON.stringify(grant.choices ?? {})].join('|');
        const held = out.get(key);
        if (!held) out.set(key, { ...grant, key, ranks: [rank] });
        else if (!held.ranks.includes(rank)) held.ranks = [...held.ranks, rank].sort((a, b) => a - b);
    };

    for (const entry of getItemGrantedSpellEntries(character)) {
        if (entry.itemGrantKey || !entry.castItemKey || (entry.access && !entry.access.canCast)) continue;
        const spell = getSpellById(entry.spellId);
        if (!spell || !families.has(spell.name)) continue;
        add({
            castItemKey: entry.castItemKey, spellId: entry.spellId, family: spell.name,
            itemName: entry.itemName, ...(entry.itemNameIt ? { itemNameIt: entry.itemNameIt } : {}),
            ...limitOf(entry.form),
            ...(entry.consumed || entry.scroll ? { consumed: true } : {}),
            ...(!entry.consumed && !entry.scroll && (entry.maxCasts ?? 999) < 999 && entry.castsLeft === 0 ? { spent: true } : {}),
            ...(entry.note ? { note: entry.note } : {}), ...(entry.noteIt ? { noteIt: entry.noteIt } : {}),
        }, entry.rank ?? spell.rank);
    }

    for (const view of getStaffViews(character, name => getContentNameIt('equipment', name))) {
        for (const row of view.rows) {
            if (row.rank < 1 || !families.has(row.spell.name) || !STAFF_USABLE.includes(row.status)) continue;
            const en = staffQualifierText(row.qualifier, 'en');
            const it = staffQualifierText(row.qualifier, 'it');
            add({
                castItemKey: view.castItemKey, spellId: row.spellId, family: row.spell.name,
                itemName: view.name, ...(view.nameIt ? { itemNameIt: view.nameIt } : {}),
                ...limitOf(row.qualifier ? STAFF_FORM_LIMITS[row.qualifier] : undefined),
                ...(en ? { note: en } : {}), ...(it ? { noteIt: it } : {}),
            }, row.rank);
        }
    }

    // An item's own activation: the item invested (not a custom item), the form at its own rank
    for (const item of ruleEquipment(character.equipment)) {
        const activation = !item.custom && item.invested ? ITEM_ACTIVATION_FORMS[item.id] : undefined;
        const form = activation ? itemForms.find(f => f.family === activation.family) : undefined;
        if (!activation || !form) continue;
        const nameIt = getContentNameIt('equipment', activation.name);
        add({
            castItemKey: itemKey(item), spellId: '', family: form.family,
            itemName: activation.name, ...(nameIt ? { itemNameIt: nameIt } : {}), oncePerDay: true,
        }, form.rank);
    }
    return [...out.values()];
}

/** The grant gives this form: its family and, when the item names variants, its variant */
export function itemGrantCovers(grant: Pick<ItemFormGrant, 'family' | 'variants'>, def: Pick<BattleFormDef, 'family' | 'variant'>): boolean {
    return grant.family === def.family && (!grant.variants || (!!def.variant && grant.variants.includes(def.variant)));
}

/** The items that give this form, with the ranks that reach the form's own */
export function getItemFormGrantsFor(character: Character, def: Pick<BattleFormDef, 'family' | 'variant' | 'rank'>): ItemFormGrant[] {
    return getItemFormGrants(character)
        .filter(g => itemGrantCovers(g, def))
        .map(g => ({ ...g, ranks: g.ranks.filter(r => r >= def.rank) }))
        .filter(g => g.ranks.length > 0);
}
