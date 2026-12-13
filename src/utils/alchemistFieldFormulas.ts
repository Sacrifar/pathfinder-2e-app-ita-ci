/**
 * Alchemist research field formulas (Remaster): two common 1st-level formulas of the field's type
 * (bomber: alchemical bomb; chirurgeon: elixir with the healing trait; mutagenist: mutagen; toxicologist: alchemical poison).
 * The choice is explicit (never granted during recalculation). The picked ids are kept in
 * `alchemistFieldFormulas` (so they can be told apart from other formulas and replaced) and mirrored in `formulas`.
 */
import type { Character } from '../types/character';
import { getAlchemistResearchField, type AlchemistResearchField } from './alchemistResearchField';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';

export const ALCHEMIST_FIELD_FORMULA_MAX = 2;

type FormulaItem = ReturnType<typeof getCraftingFormulaItems>[number];

const FIELD_FILTERS: Record<AlchemistResearchField, (i: FormulaItem) => boolean> = {
    bomber: i => i.traits.includes('bomb'),
    chirurgeon: i => i.traits.includes('elixir') && i.traits.includes('healing'),
    mutagenist: i => i.traits.includes('mutagen'),
    toxicologist: i => i.traits.includes('poison'),
};

export function getAlchemistFieldFormulaOptions(character: Character): FormulaItem[] {
    const field = getAlchemistResearchField(character);
    if (!field) return [];
    return getCraftingFormulaItems().filter(i =>
        i.traits.includes('alchemical') && i.level === 1 && i.rarity === 'common' && FIELD_FILTERS[field](i));
}

export function getAlchemistFieldFormulas(character: Character): string[] {
    return character.alchemistFieldFormulas || [];
}

/** Add or remove a field formula; at most 2 can be picked, and a formula already known from another source is not duplicated. */
export function toggleAlchemistFieldFormula(character: Character, formulaId: string): Character {
    const picked = getAlchemistFieldFormulas(character);
    if (picked.includes(formulaId)) {
        return {
            ...character,
            alchemistFieldFormulas: picked.filter(id => id !== formulaId),
            formulas: (character.formulas || []).filter(id => id !== formulaId),
        };
    }
    if (picked.length >= ALCHEMIST_FIELD_FORMULA_MAX) return character;
    if (!getAlchemistFieldFormulaOptions(character).some(i => i.id === formulaId)) return character;
    if ((character.formulas || []).includes(formulaId)) return character;
    return {
        ...character,
        alchemistFieldFormulas: [...picked, formulaId],
        formulas: [...(character.formulas || []), formulaId],
    };
}
