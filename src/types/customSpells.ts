/** Custom spells of the Custom Pack (Pathbuilder "Custom Spell"): converted to LoadedSpell by data/customSpellsLoaded.ts */

export const CUSTOM_ID_PREFIX_SPELL = 'custom:';

export const CUSTOM_SPELL_ACTIONS = ['none', 'free', 'reaction', '1', '2', '3', '1 to 3', '1 to 2'] as const;
export type CustomSpellAction = (typeof CUSTOM_SPELL_ACTIONS)[number];

export const CUSTOM_SPELL_TRADITIONS = ['arcane', 'divine', 'occult', 'primal'] as const;
/** Spell lists a custom spell can join: the four traditions plus the Focus list */
export type CustomSpellList = (typeof CUSTOM_SPELL_TRADITIONS)[number] | 'focus';
export const CUSTOM_SPELL_LISTS: readonly CustomSpellList[] = [...CUSTOM_SPELL_TRADITIONS, 'focus'];

export interface CustomSpellDamage {
    /** Dice / flat formula, e.g. `2d6` or `1d8+4` */
    formula: string;
    /** Damage type (fire, vitality, ...) */
    type: string;
    /** Added per `interval` ranks above the base rank, e.g. `1d6` (empty = no heightening) */
    heightenPerRank?: string;
    /** Ranks per increase (default 1) */
    heightenInterval?: number;
}

export interface CustomSpell {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    action: CustomSpellAction;
    /** 0 = cantrip, 1-10 = rank */
    level: number;
    lists: CustomSpellList[];
    traits: string[];
    range: string;
    target: string;
    /** Area text, e.g. `20-foot burst` */
    area: string;
    duration: string;
    /** `basic reflex`, `will`, ... (empty = none) */
    save: string;
    description: string;
    descriptionIt?: string;
    source?: string;
    damage?: CustomSpellDamage;
}
