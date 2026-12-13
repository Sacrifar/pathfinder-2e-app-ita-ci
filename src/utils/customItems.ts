/**
 * Homebrew (custom) inventory items. The data lives on the inventory entry (`EquippedItem.custom`) and
 * therefore travels with JSON export/import.
 */

import {
    sanitizeCustomActivations, sanitizeCustomModifiers, sanitizeCustomGrantedSpells, CUSTOM_SPELL_TRADITIONS,
    type Character, type InnateSpell, type CustomItemGrantedSpell,
    type CustomItemActivation, type CustomItemData, type CustomItemModifier, type EquippedItem,
} from '../types/character';
import { getSpells } from '../data';
import type { CustomEffect } from '../types/customPack';
import { sanitizeCustomEffect } from './customPack';
import { resetCustomMaterialUsesOnRest } from './customMaterials';
import { frequencyToDailyUses } from '../data/innateSpellSources';
import { formatBulk } from './bulk';
import { getLoreLabel, getKnownLoreNames } from './knownLore';
import { getLoreNameIt } from '../data/translations';
import { generateId } from './uuid';
import { generateInstanceId, itemKey } from './equipmentInstance';

export const CUSTOM_ITEM_ID_PREFIX = 'custom-';
export const CUSTOM_ITEM_CATEGORIES: CustomItemData['category'][] = ['equipment', 'consumable', 'treasure', 'backpack'];
export const CUSTOM_ITEM_RARITIES = ['common', 'uncommon', 'rare', 'unique'] as const;

/** Raw form state (text inputs kept as strings so "L" and empty values are representable). */
export interface CustomItemFormValues {
    name: string;
    bulk: string;
    quantity: number;
    isContainer: boolean;
    capacity: number;
    description: string;
    level: number;
    priceGp: number;
    category: CustomItemData['category'];
    rarity: string;
    traits: string;
    usage: string;
    investable: boolean;
    activations: CustomActivationFormValues[];
    modifiers: CustomItemModifier[];
    grantedSpells: CustomItemGrantedSpell[];
    effects: CustomEffect[];
}

/** Activation as edited in the form: trait list and frequency kept as raw inputs. */
export interface CustomActivationFormValues {
    id: string;
    name: string;
    actions: CustomItemActivation['actions'];
    traits: string;
    trigger: string;
    requirements: string;
    /** 0 = no frequency */
    freqMax: number;
    freqPer: NonNullable<CustomItemActivation['frequency']>['per'];
    description: string;
}

export function emptyCustomActivation(): CustomActivationFormValues {
    return { id: `act-${generateId()}`, name: '', actions: '1', traits: '', trigger: '', requirements: '', freqMax: 0, freqPer: 'day', description: '' };
}

export function emptyCustomModifier(kind: CustomItemModifier['kind'] = 'bonus'): CustomItemModifier {
    const id = `mod-${generateId()}`;
    switch (kind) {
        case 'bonus': return { id, kind, selector: 'ac', bonusType: 'item', value: 1 };
        case 'resistance': case 'weakness': return { id, kind, damageType: 'fire', value: 5 };
        case 'sense': return { id, kind, sense: 'darkvision' };
        case 'speed': return { id, kind, move: 'fly', value: 20 };
    }
}

export function emptyCustomItemForm(): CustomItemFormValues {
    return {
        name: '', bulk: '-', quantity: 1, isContainer: false, capacity: 4, description: '',
        level: 0, priceGp: 0, category: 'equipment', rarity: 'common', traits: '', usage: '',
        investable: false, activations: [], modifiers: [], grantedSpells: [], effects: [],
    };
}

export function isCustomItem(item: Pick<EquippedItem, 'id' | 'custom'>): boolean {
    return !!item.custom || item.id.startsWith(CUSTOM_ITEM_ID_PREFIX);
}

/**
 * Bulk text -> number: "-", "" or "0" = negligible (0), "L" = Light (0.1), "2" = 2 Bulk,
 * "1; 3 L" = 1 Bulk and 3 Light (1.3). Undefined when the text is not a valid Bulk.
 */
export function parseBulkInput(text: string): number | undefined {
    const value = text.trim().toLowerCase();
    if (value === '' || value === '-' || value === 'negligible') return 0;
    if (value === 'l') return 0.1;
    const mixed = /^(?:(\d+)\s*;?\s*)?(\d)\s*l$/.exec(value);
    if (mixed) return (Number(mixed[1] ?? 0) * 10 + Number(mixed[2])) / 10;
    if (/^\d+(\.\d)?$/.test(value)) return Number(value);
    return undefined;
}

export function parseTraitsInput(text: string): string[] {
    return [...new Set(text.split(',').map(trait => trait.trim().toLowerCase()).filter(Boolean))];
}

function customDataFromForm(values: CustomItemFormValues): CustomItemData {
    const usage = values.usage.trim();
    const activations = sanitizeCustomActivations(values.activations.map(a => ({
        id: a.id, name: a.name, actions: a.actions, traits: parseTraitsInput(a.traits), trigger: a.trigger,
        requirements: a.requirements, description: a.description,
        frequency: a.freqMax >= 1 ? { max: a.freqMax, per: a.freqPer } : undefined,
    })));
    const modifiers = sanitizeCustomModifiers(values.modifiers);
    const grantedSpells = sanitizeCustomGrantedSpells(values.grantedSpells);
    const effects = (values.effects ?? []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e);
    return {
        ...(effects.length ? { effects } : {}),
        description: values.description.trim(),
        level: Math.max(0, Math.min(25, Math.floor(Number(values.level) || 0))),
        priceGp: Math.max(0, Number(values.priceGp) || 0),
        category: values.isContainer ? 'backpack' : values.category,
        rarity: values.rarity || 'common',
        traits: parseTraitsInput(values.traits),
        ...(usage ? { usage } : {}),
        ...(activations.length ? { activations } : {}),
        ...(modifiers.length ? { modifiers } : {}),
        ...(grantedSpells.length ? { grantedSpells } : {}),
        ...(values.investable ? { investable: true } : {}),
    };
}

/** New inventory entry for a custom item. */
export function createCustomEquippedItem(values: CustomItemFormValues): EquippedItem {
    return applyCustomItemValues({
        id: `${CUSTOM_ITEM_ID_PREFIX}${generateId()}`,
        instanceId: generateInstanceId(),
        name: '', bulk: 0, invested: false, worn: false,
    }, values);
}

/** Same entry (id, instance, position in inventory) with the edited custom fields. */
export function applyCustomItemValues(item: EquippedItem, values: CustomItemFormValues): EquippedItem {
    const { isContainer: _c, capacity: _cap, customState, invested, ...rest } = item;
    const custom = customDataFromForm(values);
    // Spent uses only make sense for activations that still exist
    const uses = Object.fromEntries(Object.entries(customState?.uses ?? {}).filter(([id]) => custom.activations?.some(a => a.id === id)));
    const spellUses = Object.fromEntries(Object.entries(customState?.spellUses ?? {}).filter(([key]) => custom.grantedSpells?.some(g => customSpellGrantKey(g) === key)));
    return {
        ...rest,
        invested: custom.investable || !invested ? invested : false,
        ...(customState && (Object.keys(uses).length || Object.keys(spellUses).length) ? { customState: { ...customState, uses, spellUses } } : {}),
        name: values.name.trim() || item.name || 'Custom item',
        bulk: parseBulkInput(values.bulk) ?? 0,
        quantity: Math.max(1, Math.floor(Number(values.quantity) || 1)),
        ...(values.isContainer ? { isContainer: true, capacity: Math.max(0, Number(values.capacity) || 0) } : {}),
        custom,
    };
}

export function customItemToFormValues(item: EquippedItem): CustomItemFormValues {
    const custom = item.custom;
    return {
        name: item.name,
        bulk: formatBulk(item.bulk, '-'),
        quantity: item.quantity ?? 1,
        isContainer: !!item.isContainer,
        capacity: item.capacity ?? 4,
        description: custom?.description ?? '',
        level: custom?.level ?? 0,
        priceGp: custom?.priceGp ?? 0,
        category: custom?.category ?? 'equipment',
        rarity: custom?.rarity ?? 'common',
        traits: (custom?.traits ?? []).join(', '),
        usage: custom?.usage ?? '',
        investable: !!custom?.investable,
        activations: (custom?.activations ?? []).map(a => ({
            id: a.id, name: a.name, actions: a.actions, traits: a.traits.join(', '),
            trigger: a.trigger ?? '', requirements: a.requirements ?? '',
            freqMax: a.frequency?.max ?? 0, freqPer: a.frequency?.per ?? 'day', description: a.description,
        })),
        modifiers: (custom?.modifiers ?? []).map(m => ({ ...m })),
        grantedSpells: (custom?.grantedSpells ?? []).map(g => ({ ...g })),
        effects: (custom?.effects ?? []).map(e => ({ ...e })),
    };
}

export interface ItemDisplayData {
    name: string;
    level: number;
    priceGp: number;
    bulk: number;
    rarity: string;
    traits: string[];
    description: string;
    usage?: string;
    isCustom: boolean;
}

/**
 * Display data of an inventory entry: `item.custom` for homebrew items, the game-data gear
 * (via `lookup`) otherwise. Null when neither exists.
 */
export function resolveItemDisplay(
    item: EquippedItem,
    lookup: (id: string) => { name: string; level: number; priceGp: number; bulk: number; rarity: string; traits: string[]; description: string } | undefined,
): ItemDisplayData | null {
    if (item.custom) {
        return {
            name: item.name, level: item.custom.level, priceGp: item.custom.priceGp, bulk: item.bulk,
            rarity: item.custom.rarity, traits: item.custom.traits, description: item.custom.description,
            usage: item.custom.usage, isCustom: true,
        };
    }
    const gear = lookup(item.id);
    if (!gear) return null;
    return {
        name: gear.name, level: gear.level, priceGp: gear.priceGp, bulk: gear.bulk, rarity: gear.rarity,
        traits: gear.traits, description: gear.description, isCustom: false,
    };
}

// ============ Mechanics ============

/** Traits the rule pipeline sees: an investable custom item carries the logical `invested` trait. */
export function customItemRuleTraits(custom: CustomItemData): string[] {
    return custom.investable ? [...custom.traits, 'invested'] : custom.traits;
}

/**
 * Foundry-format rule elements equivalent to the item's structured modifiers, so the existing rule
 * pipeline (getActiveRules, equipment buffs, speed, senses, resistances) treats them like official ones.
 * Untyped bonuses are flagged `customItem` (the equipment buffs store them as the stacking `penalty` type).
 */
export function customItemRules(custom: Pick<CustomItemData, 'modifiers'>): Array<Record<string, unknown>> {
    const rules: Array<Record<string, unknown>> = [];
    for (const m of sanitizeCustomModifiers(custom.modifiers)) {
        switch (m.kind) {
            case 'bonus':
                rules.push({ key: 'FlatModifier', selector: m.selector, type: m.bonusType, value: m.value, customItem: true });
                break;
            case 'resistance':
                rules.push({ key: 'Resistance', type: m.damageType, value: m.value });
                break;
            case 'weakness':
                rules.push({ key: 'Weakness', type: m.damageType, value: m.value });
                break;
            case 'sense':
                rules.push({ key: 'Sense', selector: m.sense, ...(m.acuity ? { acuity: m.acuity } : {}), ...(m.range ? { range: m.range } : {}) });
                break;
            case 'speed':
                rules.push({ key: 'BaseSpeed', selector: m.move, value: m.value });
                break;
        }
    }
    return rules;
}

export function activationUsesSpent(item: Pick<EquippedItem, 'customState'>, activationId: string): number {
    return item.customState?.uses?.[activationId] ?? 0;
}

/** Uses left of a frequency-limited activation; undefined when it has no frequency. */
export function activationUsesLeft(item: Pick<EquippedItem, 'customState'>, activation: CustomItemActivation): number | undefined {
    if (!activation.frequency) return undefined;
    return Math.max(0, activation.frequency.max - activationUsesSpent(item, activation.id));
}

/** Spends one use (no-op when none is left). Activations without frequency are unlimited. */
export function spendCustomActivation(item: EquippedItem, activationId: string): EquippedItem {
    const activation = item.custom?.activations?.find(a => a.id === activationId);
    if (!activation?.frequency) return item;
    if ((activationUsesLeft(item, activation) ?? 0) <= 0) return item;
    const uses = { ...(item.customState?.uses ?? {}), [activationId]: activationUsesSpent(item, activationId) + 1 };
    return { ...item, customState: { ...item.customState, uses } };
}

/** Restores the uses of one activation (the hour or week has passed at the table, or undo). */
export function resetCustomActivation(item: EquippedItem, activationId: string, now = Date.now()): EquippedItem {
    if (!item.customState?.uses?.[activationId]) return item;
    const { [activationId]: _spent, ...uses } = item.customState.uses;
    return { ...item, customState: { ...item.customState, uses, lastReset: now } };
}

/**
 * Long rest: per-day, per-encounter and hourly activations are restored (a night is longer than an hour; during the day the row has
 * its own «Available again»). Weekly ones are restored only when the rest dialog says a week has passed (`weekPassed`).
 */
export function resetCustomItemUsesOnRest(equipment: EquippedItem[], now = Date.now(), weekPassed = false): EquippedItem[] {
    return equipment.map(item => {
        const spent = item.customState?.uses;
        // Official weapon / armor / shield made of a homebrew material: its activations keep their uses in customState too
        if (!item.custom) return resetCustomMaterialUsesOnRest(item, now, weekPassed);
        if (!item.customState) return item;
        const kept: Record<string, number> = {};
        for (const [id, count] of Object.entries(spent ?? {})) {
            const per = item.custom.activations?.find(a => a.id === id)?.frequency?.per;
            if (per === 'week' && !weekPassed) kept[id] = count;
        }
        const spellUses = Object.fromEntries(Object.entries(item.customState.spellUses ?? {}).filter(([key]) => {
            const grant = item.custom?.grantedSpells?.find(g => customSpellGrantKey(g) === key);
            // A night is longer than an hour: hourly spells come back with the rest, as those of official items
            return grant && grant.frequency.endsWith('-week') && !weekPassed;
        }));
        return { ...item, customState: { uses: kept, ...(Object.keys(spellUses).length ? { spellUses } : {}), lastReset: now } };
    });
}

let italianLoreIndex: Map<string, string> | undefined;
/** Italian Lore names the app knows ("navigazione", "conoscenza (navigazione)") -> English subject ("Sailing"). */
function getItalianLoreIndex(): Map<string, string> {
    if (italianLoreIndex) return italianLoreIndex;
    const index = new Map<string, string>();
    for (const lore of getKnownLoreNames()) {
        const subject = lore.replace(/\s*lore$/i, '').trim();
        const label = getLoreNameIt(lore);
        const inner = label?.match(/^Conoscenza\s*\((.*)\)$/i)?.[1]?.trim();
        for (const key of [label, inner]) {
            if (key && !index.has(key.toLowerCase())) index.set(key.toLowerCase(), subject);
        }
    }
    italianLoreIndex = index;
    return index;
}

/**
 * The Lore name the skill table is matched with: a known Italian name ("Navigazione", "Conoscenza (Navigazione)") becomes its
 * English subject ("Sailing"), anything else (English or free text) is kept. The bonus is matched on `skill-<english slug>-lore`.
 */
export function canonicalLoreSubject(name: string): string {
    const raw = name.trim();
    const lower = raw.toLowerCase();
    const englishKnown = getKnownLoreNames().some(n => n.replace(/\s*lore$/i, '').trim().toLowerCase() === lower.replace(/\s*lore$/i, ''));
    return (!englishKnown && getItalianLoreIndex().get(lower)) || raw;
}

/** True when a Lore bonus has no Lore name yet (`skill-lore` matches no skill): such an item can't be saved. */
export function hasEmptyLoreBonus(modifiers: CustomItemModifier[]): boolean {
    return modifiers.some(m => m.kind === 'bonus' && loreNameFromSelector(m.selector) === '');
}

/**
 * Bonus selector of a specific Lore skill: `Arcana` or `Arcana Lore` -> `skill-arcana-lore`, the form the skill table matches
 * (it compares `skill-<slug of the skill name>`). An empty name gives `skill-lore` (no Lore skill is named just "Lore", so it matches nothing).
 */
export function loreBonusSelector(name: string): string {
    const slug = canonicalLoreSubject(name).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/(^|-)lore$/, '');
    return slug ? `skill-${slug.slice(0, 50 - 'skill--lore'.length)}-lore` : 'skill-lore';
}

/** Lore name (slug, without the word Lore) of a Lore bonus selector; undefined when the selector isn't a Lore one. */
export function loreNameFromSelector(selector: string | undefined): string | undefined {
    if (selector === 'skill-lore') return '';
    const m = selector?.match(/^skill-([a-z0-9]+(?:-[a-z0-9]+)*)-lore$/);
    return m ? m[1].replace(/-/g, ' ') : undefined;
}

/**
 * Readable target of a custom item bonus: a specific Lore shows its localised name ("Warfare Lore" / "Conoscenza (Guerra)"),
 * another skill its translated name (the slug when there is no translation), any other selector its `customItem.selector.*` label.
 */
export function customBonusSelectorLabel(selector: string, language: string, t: (key: string) => string): string {
    const lore = loreNameFromSelector(selector);
    if (lore !== undefined) {
        const name = lore.split(' ').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        return getLoreLabel(name ? `${name} Lore` : 'Lore', language);
    }
    if (selector.startsWith('skill-')) {
        const slug = selector.slice(6);
        const key = `customPackUi.opt.${slug}`;
        const label = t(key);
        return label === key ? slug : label;
    }
    return t(`customItem.selector.${selector}`);
}

/** Spent weekly uses (activations and granted spells) that a long rest gives back only when a week has passed. */
export function countWeeklyCustomUses(equipment: EquippedItem[] | undefined): number {
    const spent = (items: EquippedItem[]) => items.reduce((sum, item) =>
        sum + Object.values(item.customState?.uses ?? {}).reduce((a, n) => a + n, 0)
            + Object.values(item.customState?.spellUses ?? {}).reduce((a, n) => a + n, 0), 0);
    const list = equipment ?? [];
    return spent(resetCustomItemUsesOnRest(list, 0, false)) - spent(resetCustomItemUsesOnRest(list, 0, true));
}

/** Stable across reordering and edits to the item's name; a different grant gets its own counter. */
export function customSpellGrantKey(grant: CustomItemGrantedSpell): string {
    const baseRank = getSpells().find(sp => sp.id === grant.spellId)?.rank;
    return JSON.stringify([grant.spellId, grant.rank ?? baseRank, grant.frequency, grant.tradition ?? null, grant.needsInvestment !== false]);
}

export function customItemSpellIsActive(item: EquippedItem, grant: CustomItemGrantedSpell): boolean {
    return !!(item.worn || item.invested || item.wielded)
        && !(item.custom?.investable && grant.needsInvestment !== false && !item.invested);
}

export function customItemSpellMaxUses(grant: CustomItemGrantedSpell): number {
    if (grant.frequency === 'constant') return 999;
    // Hourly/weekly grants are never converted to a daily allowance.
    return grant.frequency === 'once-per-hour' ? 1 : frequencyToDailyUses(grant.frequency);
}

export function customItemSpellUsesLeft(item: EquippedItem, grant: CustomItemGrantedSpell): number {
    const max = customItemSpellMaxUses(grant);
    return max >= 999 ? max : Math.max(0, max - (item.customState?.spellUses?.[customSpellGrantKey(grant)] ?? 0));
}

/** Rebuilt from equipment, with spent uses retained on the item even while it is inactive. */
export function getCustomItemInnateSpells(character: Pick<Character, 'equipment'>): InnateSpell[] {
    return (character.equipment ?? []).flatMap(item => sanitizeCustomGrantedSpells(item.custom?.grantedSpells)
        .filter(grant => customItemSpellIsActive(item, grant))
        .map(grant => {
            const spell = getSpells().find(sp => sp.id === grant.spellId)!;
            return {
                spellId: grant.spellId, uses: customItemSpellUsesLeft(item, grant), maxUses: customItemSpellMaxUses(grant),
                source: item.name, sourceType: 'item' as const,
                itemGrantKey: JSON.stringify([itemKey(item), customSpellGrantKey(grant)]),
                itemFrequency: grant.frequency,
                tradition: grant.tradition ?? CUSTOM_SPELL_TRADITIONS.find(trad => trad === spell.traditions[0]) ?? 'arcane',
                ...(grant.rank !== undefined ? { heightenedRank: grant.rank } : {}),
            };
        }));
}

/** Cast a specific item grant, never spending the same spell from another source or copy. */
export function spendCustomItemSpell(character: Character, grantKey: string): Character {
    const innate = getCustomItemInnateSpells(character).find(sp => sp.itemGrantKey === grantKey);
    if (!innate || innate.uses <= 0 || innate.maxUses >= 999 || innate.itemFrequency === 'constant') return character;
    const equipment = character.equipment.map(item => {
        const grant = item.custom?.grantedSpells?.find(g => JSON.stringify([itemKey(item), customSpellGrantKey(g)]) === grantKey);
        if (!grant) return item;
        const key = customSpellGrantKey(grant);
        const spellUses = { ...item.customState?.spellUses, [key]: (item.customState?.spellUses?.[key] ?? 0) + 1 };
        return { ...item, customState: { ...item.customState, uses: item.customState?.uses ?? {}, spellUses } };
    });
    return refreshCustomItemInnateSpells({ ...character, equipment });
}

function refreshCustomItemInnateSpells(character: Character): Character {
    if (!character.spellcasting) return character;
    return { ...character, spellcasting: { ...character.spellcasting, innateSpells: [
        ...(character.spellcasting.innateSpells ?? []).filter(sp => !sp.itemGrantKey),
        ...getCustomItemInnateSpells(character),
    ] } };
}

/** «Available again» on the spell row (the time of an hourly grant has passed): that grant only. */
export function restoreCustomItemSpell(character: Character, grantKey: string): Character {
    for (const item of character.equipment) {
        const grant = item.custom?.grantedSpells?.find(g => JSON.stringify([itemKey(item), customSpellGrantKey(g)]) === grantKey);
        if (grant) return resetCustomItemSpell(character, item, grant);
    }
    return character;
}

/** Long rest restores daily and hourly counters, including those on inactive items. */
export function resetCustomItemSpellsOnRest(character: Character, now = Date.now(), weekPassed = false): Character {
    return refreshCustomItemInnateSpells({ ...character, equipment: resetCustomItemUsesOnRest(character.equipment ?? [], now, weekPassed) });
}

export function resetCustomItemSpell(character: Character, item: EquippedItem, grant: CustomItemGrantedSpell): Character {
    const equipment = character.equipment.map(entry => {
        if (itemKey(entry) !== itemKey(item) || !entry.customState?.spellUses) return entry;
        const { [customSpellGrantKey(grant)]: _spent, ...spellUses } = entry.customState.spellUses;
        return { ...entry, customState: { ...entry.customState, spellUses } };
    });
    return refreshCustomItemInnateSpells({ ...character, equipment });
}

// ============ Scrolls ============

/** Standard scroll price (gp) and item level by spell rank (GM Core: Scrolls). Rank 0 = cantrip scroll (level 1). */
const SCROLL_PRICE_GP = [3, 4, 12, 30, 70, 150, 300, 600, 1300, 3000, 8000];

export function scrollLevelForRank(rank: number): number {
    return rank <= 1 ? 1 : Math.min(19, rank * 2 - 1);
}

/**
 * Form values of a custom Scroll of <spell> at <rank>: name, traits (consumable, magical, scroll + the spell's own),
 * description and a "Cast a Spell" activation composed from the spell; level / price / bulk stay editable in the form.
 */
export function buildScrollFormValues(
    spell: { name: string; nameIt?: string; rank: number; traits: string[]; description: string; descriptionIt?: string; castTime?: string },
    rank: number,
    language: 'en' | 'it' = 'en',
): CustomItemFormValues {
    const effective = Math.max(spell.rank, Math.min(10, Math.trunc(rank)));
    const spellName = language === 'it' && spell.nameIt ? spell.nameIt : spell.name;
    const traits = [...new Set(['consumable', 'magical', 'scroll', ...spell.traits.map(tr => tr.toLowerCase())])];
    const intro = language === 'it'
        ? `Una pergamena contiene un incantesimo di rango ${effective}: ${spellName}.`
        : `This scroll contains a rank ${effective} spell: ${spellName}.`;
    const activation: CustomActivationFormValues = {
        ...emptyCustomActivation(), name: language === 'it' ? 'Lancia un incantesimo' : 'Cast a Spell',
        actions: spell.castTime && /^[123]$/.test(spell.castTime.trim()) ? (spell.castTime.trim() as '1' | '2' | '3') : '2',
        traits: 'concentrate, manipulate',
        description: language === 'it'
            ? `Lanci l'incantesimo della pergamena al rango ${effective}; la pergamena viene consumata.`
            : `You cast the scroll's spell at rank ${effective}; the scroll is consumed.`,
    };
    return {
        ...emptyCustomItemForm(),
        name: language === 'it' ? `Pergamena di ${spellName}` : `Scroll of ${spell.name}`,
        bulk: 'L', level: scrollLevelForRank(effective), priceGp: SCROLL_PRICE_GP[Math.min(10, effective)] ?? 0,
        category: 'consumable', traits: traits.join(', '),
        description: `${intro}

${language === 'it' && spell.descriptionIt ? spell.descriptionIt : spell.description}`.trim(),
        activations: [activation],
    };
}
