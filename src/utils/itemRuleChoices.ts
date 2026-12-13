/**
 * Choices an item's rule elements ask for, and the selections they produce.
 *
 * Foundry items let the player pick something when the item is set up: Druid's Crown (antlers, flowers or
 * leaves), Stage Magician's Cloak (black or blue), Essence Charm / Helm of Zeal (a skill), Broadleaf Shield
 * (an energy type). Two rule shapes carry the options:
 *   - `ChoiceSet` with a `flag` and `choices` (an array, or `{ config: 'skills' }`),
 *   - `RollOption` with `suboptions` (the flag is the camelCased option slug: `druid-crown-type` -> `druidCrownType`).
 * Rule values then read the pick as `{item|flags.system.rulesSelections.<flag>}` (see activeRules.resolveSelectionRef).
 * The picks live on the inventory entry (`EquippedItem.ruleChoices`, flag -> value).
 */

export const ITEM_CHOICE_SKILLS = [
    'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
    'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery',
];

export interface ItemRuleChoice {
    /** rulesSelections flag */
    flag: string;
    /** Values the player can pick (lowercase) */
    options: string[];
}

/** `druid-crown-type` -> `druidCrownType` (Foundry's default flag of a RollOption). */
export function camelFlag(option: string): string {
    return option.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/** The choices an item's rules ask for (empty when it has none). */
export function getItemRuleChoices(rules: unknown): ItemRuleChoice[] {
    if (!Array.isArray(rules)) return [];
    const out: ItemRuleChoice[] = [];
    for (const r of rules as Array<Record<string, unknown>>) {
        let flag: string | undefined;
        let options: string[] = [];
        if (r?.key === 'ChoiceSet' && typeof r.flag === 'string') {
            flag = r.flag;
            const choices = r.choices as { config?: string } | Array<{ value?: unknown }> | undefined;
            if (Array.isArray(choices)) options = choices.map(c => (typeof c?.value === 'string' ? c.value.toLowerCase() : ''));
            else if (choices?.config === 'skills') options = ITEM_CHOICE_SKILLS;
        } else if (r?.key === 'RollOption' && typeof r.option === 'string' && Array.isArray(r.suboptions)) {
            flag = camelFlag(r.option);
            options = (r.suboptions as Array<{ value?: unknown }>).map(c => (typeof c?.value === 'string' ? c.value.toLowerCase() : ''));
        }
        options = [...new Set(options.filter(Boolean))];
        if (flag && options.length > 0 && !out.some(c => c.flag === flag)) out.push({ flag, options });
    }
    return out;
}

/**
 * The picks an item starts with: an `alwaysActive` RollOption names its own `selection` (The Brass Dwarf: «When you invest The Brass Dwarf,
 * you gain resistance to fire equal to your level»). Not saved: the player's pick wins over it.
 */
export function getItemDefaultPicks(rules: unknown): Record<string, string> {
    const out: Record<string, string> = {};
    if (!Array.isArray(rules)) return out;
    for (const r of rules as Array<Record<string, unknown>>) {
        if (r?.key !== 'RollOption' || r.alwaysActive !== true || typeof r.option !== 'string' || typeof r.selection !== 'string') continue;
        out[camelFlag(r.option)] = r.selection.toLowerCase();
    }
    return out;
}

/** Selections (flag -> value) for the picks that are among the item's options (the starting pick where the player made none). */
export function getItemSelections(rules: unknown, saved: Record<string, string> | undefined): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    const picked: Record<string, string> = { ...getItemDefaultPicks(rules), ...saved };
    // The shield an adjustment (Shield Augmentation) is designated for: the instanceId of an inventory entry, not one of the rule's static options
    if (picked.designatedShield) out.designatedShield = picked.designatedShield;
    for (const c of getItemRuleChoices(rules)) {
        const v = picked[c.flag]?.toLowerCase();
        if (v && c.options.includes(v)) out[c.flag] = v;
    }
    return out;
}
