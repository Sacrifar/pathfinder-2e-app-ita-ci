import type { SpellGrantingItem } from '../spellGrantingItems';
import { ARTIFACTS } from './artifacts';
import { CATALYSTS } from './catalysts';
import { CONSUMABLES } from './consumables';
import { buildCastItem, type ItemSpellCategory } from './define';
import { DEFENSES } from './defenses';
import { HELD } from './held';
import { INVESTED } from './invested';
import { TALISMANS } from './talismans';
import { WEAPONS } from './weapons';

/** The keys are the file names, of the registrations here and of the to-do lists in pending/ */
export const ITEM_SPELL_CATEGORIES = {
    catalysts: CATALYSTS,
    talismans: TALISMANS,
    artifacts: ARTIFACTS,
    consumables: CONSUMABLES,
    invested: INVESTED,
    weapons: WEAPONS,
    defenses: DEFENSES,
    held: HELD,
} satisfies Record<string, ItemSpellCategory>;

export type ItemSpellCategoryName = keyof typeof ITEM_SPELL_CATEGORIES;

export const CATEGORY_SPELL_ITEMS: Record<string, SpellGrantingItem> = Object.fromEntries(
    Object.values(ITEM_SPELL_CATEGORIES).flatMap(category => category.items).map(item => [item.id, buildCastItem(item)]),
);
