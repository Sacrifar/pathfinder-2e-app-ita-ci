import type { Character } from '../types/character';
import { getFeatById, getGear, getWeapons } from '../data';
import { getActiveFeats, getEffectiveFeats, isInactiveArchetypeFeat } from './featSlotUsage';
import { findItemBySavedName } from './formerItalianItemNames';

export const ALCHEMICAL_CRAFTING_FORMULA_SLOTS = 4;

const POWDER_DOSE = 'AOOQJfSkTPiSzfB9';
export const MUNITIONS_FLAGS = ['munitionsFormula1', 'munitionsFormula2', 'munitionsFormula3', 'munitionsFormula4'];

export function isMunition(item: { id: string; traits: string[]; isAmmo?: boolean }) {
    return item.id === POWDER_DOSE || (item.traits.includes('alchemical') && (item.isAmmo || item.traits.includes('bomb')));
}

export function munitionBatchSize(id: string) {
    return id === POWDER_DOSE || getGear().some(i => i.id === id && i.isAmmo && i.traits.includes('alchemical')) ? 4 : 1;
}

// The feat owns its formulas. Dropping below its level leaves both its choices and the ordinary book intact.
export function knownCraftingFormulas(character: Character): string[] {
    const entry = getEffectiveFeats(character).find(f => f.featId === 'munitions-crafter' || f.featId === 'lFVqejlf52cdYrZy');
    const known = character.formulas ?? [];
    if (!entry) return known;
    const picks = MUNITIONS_FLAGS.map(key => entry.choiceMap?.[key]).filter((id): id is string => !!id);
    return [...new Set([...known, POWDER_DOSE, ...picks])];
}

export function munitionFormulaOptions(character: Character, index: number, flag: string) {
    const map = character.feats[index]?.choiceMap;
    const taken = new Set([...(character.formulas ?? []), ...MUNITIONS_FLAGS.filter(k => k !== flag).map(k => map?.[k])]);
    return getCraftingFormulaItems().filter(i => i.level === 1 && (i.rarity === 'common' || i.rarity === 'uncommon')
        && isMunition(i) && !taken.has(i.id));
}

/** Index in the FULL `character.feats` (the confirm step rewrites that list by index) of the ACTIVE Alchemical Crafting entry:
 *  one in an inactive archetype slot (Free Archetype off) is skipped. */
export function getAlchemicalCraftingFeatIndex(character: Character): number {
    // Granted bonus feats (including Herbalist Dedication's grant) use the same slots.
    const matches = (f: Character['feats'][number]) => f.featId === 'alchemical-crafting' || f.featId === 'is3Oz9wt11lNq62K';
    const active = getEffectiveFeats(character).find(matches);
    // Future formula slots are editable in the builder.
    return active ? character.feats.indexOf(active) : character.feats.findIndex(f => matches(f) && !isInactiveArchetypeFeat(character, f));
}

/** Bombs are weapons in Foundry, but their formulas belong in the same book as other gear. */
export function getCraftingFormulaItems() {
    return [...getGear(), ...getWeapons().filter(item => item.traits.includes('alchemical'))];
}

/** The catalog item a crafting project names: the project saves the name in the interface language of the day it started */
export function findCraftingProjectItem<T extends { name: string; nameIt?: string }>(items: T[], savedName: string): T | undefined {
    return findItemBySavedName(items, savedName);
}

const FORMULA_RULES = {
    'herbalist-dedication': 'herbalist',
    'skilled-herbalist': 'skilledHerbalist',
    'wandering-chef-dedication': 'wanderingChef',
    'poisoner-dedication': 'poisoner',
} as const;

type FormulaRule = 'standard' | typeof FORMULA_RULES[keyof typeof FORMULA_RULES];
const featSlug = (id: string) => getFeatById(id)?.id ?? id;
const formulaRule = (id: string): FormulaRule | undefined => FORMULA_RULES[featSlug(id) as keyof typeof FORMULA_RULES];

/** Only formula-granting sources belong here; alternate Craft skills alone grant no formulas.
 * Keep higher-level choices available in builder mode, without changing saved choices.
 */
export function getAlchemicalCraftingFormulaRules(character: Character): FormulaRule[] {
    const rules = new Set<FormulaRule>();
    const activeFeats = getActiveFeats(character);
    for (const feat of activeFeats) {
        const rule = formulaRule(feat.featId);
        if (rule) rules.add(rule);
    }
    for (const feat of activeFeats) {
        if (featSlug(feat.featId) !== 'alchemical-crafting') continue;
        const grantRule = feat.grantedBy ? formulaRule(feat.grantedBy) : undefined;
        if (grantRule) rules.add(grantRule);
        // An independent selection (or an unrestricted grant) adds the standard options.
        // Legacy bonus entries can lack grantedBy: infer their source from owned dedications.
        else if (feat.grantedBy || feat.source !== 'bonus' || rules.size === 0) rules.add('standard');
    }
    return rules.size ? [...rules] : ['standard'];
}

const HERBALIST_FIXED_FORMULAS = ['Antidote (Lesser)', 'Antiplague (Lesser)', 'Elixir of Life (Minor)'];

/** Union of the owned sources' permissions; slot matters for Skilled Herbalist's three fixed picks.
 * No argument retains the original common, 1st-level Alchemical Crafting list.
 */
export function getAlchemicalCraftingFormulaOptions(character?: Character, slot?: number) {
    const rules = character ? getAlchemicalCraftingFormulaRules(character) : ['standard'];
    const granted = character ? knownCraftingFormulas(character).filter(id => !character.formulas?.includes(id)) : [];
    return getCraftingFormulaItems().filter(item => {
        if (granted.includes(item.id)) return false;
        if (!item.traits.includes('alchemical')) return false;
        const standard = item.level === 1 && item.rarity === 'common';
        return rules.some(rule => {
            switch (rule) {
                case 'herbalist':
                    return item.traits.includes('consumable') && item.traits.includes('healing');
                case 'poisoner':
                    return item.traits.includes('consumable') && item.traits.includes('poison');
                case 'wanderingChef':
                    return (item.level === 1 || item.level === 2) && item.rarity === 'common'
                        && 'otherTags' in item && !!item.otherTags?.includes('alchemical-food');
                case 'skilledHerbalist':
                    return slot !== undefined && slot >= 0 && slot < 3
                        ? item.name === HERBALIST_FIXED_FORMULAS[slot]
                        : standard;
                default:
                    return standard;
            }
        });
    });
}

const choiceKey = (slot: number) => `alchemicalCraftingFormula${slot + 1}`;

export function getAlchemicalCraftingFormulaChoices(character: Character): string[] {
    const entry = character.feats[getAlchemicalCraftingFeatIndex(character)];
    return Array.from({ length: ALCHEMICAL_CRAFTING_FORMULA_SLOTS }, (_, slot) => entry?.choiceMap?.[choiceKey(slot)] || '');
}

/** A slot edit can remove or recreate the source indirectly via a Dedication. */
export function reconcileCraftingChoices(before: Character, after: Character): Character {
    // A surviving copy already has its own slots, including any blanks.
    const source = before.feats[getAlchemicalCraftingFeatIndex(before)];
    if (source?.grantedBy && before.feats.some(f => f !== source && f.grantedBy === source.grantedBy
        && getFeatById(f.featId) === getFeatById(source.featId)) && getAlchemicalCraftingFeatIndex(after) >= 0) return after;
    const previous = getAlchemicalCraftingFormulaChoices(before);
    const saved = previous.some(Boolean) ? { ...after, previousAlchemicalCraftingFormulas: previous } : after;
    return getAlchemicalCraftingFeatIndex(saved) < 0 ? saved : restoreAlchemicalCraftingChoices(saved);
}

/** Only reattach previously confirmed slots that are still legal and in the book. */
export function restoreAlchemicalCraftingChoices(character: Character): Character {
    if (!character.previousAlchemicalCraftingFormulas) return character;
    const { previousAlchemicalCraftingFormulas, ...rest } = character;
    const index = getAlchemicalCraftingFeatIndex(character);
    const choices = getAlchemicalCraftingFormulaChoices(character);
    const restored: Record<string, string> = {};
    previousAlchemicalCraftingFormulas.slice(0, choices.length).forEach((id, slot) => {
        if (choices[slot] || !id || !character.formulas?.includes(id) || choices.includes(id)) return;
        if (!getAlchemicalCraftingFormulaOptions(character, slot).some(item => item.id === id)) return;
        restored[choiceKey(slot)] = choices[slot] = id;
    });
    if (!Object.keys(restored).length) return rest;
    return { ...rest, feats: rest.feats.map((entry, i) => i === index
        ? { ...entry, choiceMap: { ...entry.choiceMap, ...restored } } : entry) };
}

/** Called only on explicit confirmation. Never grant formulas during recalculation or level changes. */
export function confirmAlchemicalCraftingFormula(character: Character, slot: number, formulaId: string): Character {
    const entryIndex = getAlchemicalCraftingFeatIndex(character);
    if (entryIndex < 0 || !Number.isInteger(slot) || slot < 0 || slot >= ALCHEMICAL_CRAFTING_FORMULA_SLOTS) return character;
    if (!getAlchemicalCraftingFormulaOptions(character, slot).some(item => item.id === formulaId)) return character;
    const choices = getAlchemicalCraftingFormulaChoices(character);
    const previous = choices[slot];
    if (choices.some((id, index) => index !== slot && id === formulaId)) return character;
    if (character.formulas?.includes(formulaId) && previous !== formulaId) return character;
    if (previous === formulaId && character.formulas?.includes(formulaId)) return character;

    return {
        ...character,
        // Replacing a confirmed slot is an explicit player action; unrelated formulas stay intact.
        formulas: [...(character.formulas || []).filter(id => id !== previous && id !== formulaId), formulaId],
        feats: character.feats.map((entry, index) => index === entryIndex ? {
            ...entry,
            choiceMap: { ...entry.choiceMap, [choiceKey(slot)]: formulaId },
        } : entry),
    };
}
