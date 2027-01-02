import { foldQuery } from './searchText';
/**
 * Pure helpers of the language picker modal (LanguagePickerModal): the alphabetical list of every language with its
 * state for the slot being edited, the search / rarity / "hide known" filters, and the value stored when a slot changes.
 * Stored values are the same English display names as ever (`Character.chosenLanguages`), no migration.
 */
import { LANGUAGE_ALIASES, LANGUAGE_REGISTRY, getLanguageInfo, languageSlug, type LanguageRarity } from '../data/languages';
import type { Character } from '../types/character';
import { chooseLanguages } from './chosenLanguages';
import { getLanguageChoices } from './recalcMovementSenses';

/** free: pickable | fixed: automatically known (ancestry, feats...) | taken: already chosen in another slot */
export type LanguageRowState = 'free' | 'fixed' | 'taken';
export type LanguageRarityFilter = LanguageRarity | 'all';

export interface LanguagePickerRow {
    /** Stored value: the English display name (or the text kept as typed for a language outside the registry) */
    value: string;
    /** Name in the current UI language */
    label: string;
    rarity: LanguageRarity | 'other';
    state: LanguageRowState;
    /** Lower-case, accent-free text matched by the search box (both names and the slug) */
    searchText: string;
}

export const LANGUAGE_RARITY_ORDER: LanguageRarity[] = ['common', 'uncommon', 'rare', 'secret'];

/** Lower-case without accents, so "ctonio" finds "Ctonio" and "lingua d'ombra" finds "Lingua d'Ombra". */
export function normalizeLanguageSearch(text: string): string {
    return foldQuery(text);
}

/**
 * Every language of the registry (plus the slot's current value when it is not a registry language, e.g. an imported
 * custom one) in alphabetical order of the name shown in `language`.
 */
export function buildLanguagePickerRows(input: { fixed: string[]; takenElsewhere: string[]; current?: string; language: string }): LanguagePickerRow[] {
    const { fixed, takenElsewhere, current, language } = input;
    const fixedSlugs = new Set(fixed.map(languageSlug));
    const takenSlugs = new Set(takenElsewhere.map(languageSlug));
    const rows: LanguagePickerRow[] = LANGUAGE_REGISTRY.map(info => {
        const slug = languageSlug(info.name);
        const state: LanguageRowState = fixedSlugs.has(slug) ? 'fixed' : takenSlugs.has(slug) ? 'taken' : 'free';
        return {
            value: info.name,
            label: language === 'it' ? info.nameIt : info.name,
            rarity: info.rarity,
            state,
            searchText: normalizeLanguageSearch(`${info.name} ${info.nameIt} ${info.slug} ${Object.keys(LANGUAGE_ALIASES).filter(key => LANGUAGE_ALIASES[key] === info.slug).join(' ')}`),
        };
    });
    if (current && !getLanguageInfo(current)) {
        rows.push({ value: current, label: current, rarity: 'other', state: 'free', searchText: normalizeLanguageSearch(current) });
    }
    const collator = new Intl.Collator(language === 'it' ? 'it' : 'en', { sensitivity: 'base' });
    return rows.sort((a, b) => collator.compare(a.label, b.label));
}

/** Rows matching the search text and the rarity chip; known (fixed / taken) rows are dropped when `hideKnown` is on. */
export function filterLanguagePickerRows(rows: LanguagePickerRow[], filter: { search: string; rarity: LanguageRarityFilter; hideKnown: boolean }): LanguagePickerRow[] {
    const query = normalizeLanguageSearch(filter.search);
    return rows.filter(row =>
        (filter.rarity === 'all' || row.rarity === filter.rarity)
        && (!filter.hideKnown || row.state === 'free')
        && (!query || row.searchText.includes(query)));
}

/**
 * New `chosenLanguages` after putting `picked` ('' empties the slot) in slot `slotIndex`; the other slots stay as they are
 * (same rule as the generic choice modal, see chosenLanguages.ts).
 */
export function applyLanguageSlot(character: Character, input: { fixedLanguages: string[]; totalSlots: number }, slotIndex: number, picked: string): string[] {
    const values: Array<string | undefined> = [];
    values[slotIndex] = picked;
    return chooseLanguages(character.chosenLanguages, input.fixedLanguages, input.totalSlots, values, getLanguageChoices(character).fixedLanguages);
}

export interface LanguageTally {
    /** Languages the character knows: automatic ones (Common included) + the free slots filled */
    known: number;
    /** Languages the character can know in total: automatic ones + every free slot */
    capacity: number;
    /** Automatic languages (ancestry, heritage, background, feats): Common is one of them and never takes a slot */
    automatic: number;
    /** Free slots filled / free slots available */
    picked: number;
    slots: number;
}

/**
 * The "known / capacity" counter shown in the language picker. Semantics (PF2e Remaster, same as Pathbuilder 2e):
 * the character knows its automatic languages (Common first) for free, and `slots` extra languages (ancestry bonus,
 * Intelligence modifier, Multilingual, heritage/background/item grants). So `known = automatic + picked` and
 * `capacity = automatic + slots`: Common counts as a known language but never as a chosen one, and a language is
 * counted once (chosen languages that duplicate an automatic one are ignored). A negative Intelligence modifier does not
 * remove languages: it just adds no slot. Pass the pending pick of the slot being edited in `chosen` to preview the result.
 */
export function tallyLanguages(input: { fixed: string[]; chosen: string[]; totalSlots: number }): LanguageTally {
    const automatic = new Set(input.fixed.filter(Boolean).map(languageSlug));
    const picked = new Set(input.chosen.filter(Boolean).map(languageSlug).filter(slug => !automatic.has(slug)));
    const slots = Math.max(0, input.totalSlots);
    const filled = Math.min(picked.size, slots);
    return { known: automatic.size + filled, capacity: automatic.size + slots, automatic: automatic.size, picked: filled, slots };
}
