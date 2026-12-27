import type { Character } from '../types';
import { searchWithFormerNames, type FormerNameFinder } from '../data/formerItalianNames';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';

type Catalog = ReturnType<typeof getCraftingFormulaItems>;
const PAGE_SIZE = 50;
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** One-based pages of the whole book. Filter before slicing so a search reaches every formula. */
export function getFormulaBookPage(
    character: Character, search = '', requestedPage = 1, catalog: Catalog = getCraftingFormulaItems(), findFormer?: FormerNameFinder,
) {
    const known = new Set(character.formulas);
    const query = normalize(search.trim());
    const available = searchWithFormerNames(catalog.filter(item => !known.has(item.id)), query,
        item => !query || normalize(item.name).includes(query) || normalize(item.nameIt ?? '').includes(query), 'equipment', findFormer);
    const pages = Math.max(1, Math.ceil(available.length / PAGE_SIZE));
    const page = Math.max(1, Math.min(pages, Math.trunc(requestedPage) || 1));
    return { items: available.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, pages };
}

export function confirmFormulaBookChoice(character: Character, id: string, catalog: Catalog = getCraftingFormulaItems()): Character {
    if (character.formulas?.includes(id) || !catalog.some(item => item.id === id)) return character;
    return { ...character, formulas: [...(character.formulas ?? []), id] };
}
