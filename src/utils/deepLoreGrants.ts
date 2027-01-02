import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';

/** Shared by recalculation and the book, independently of today's preparation. */
export function hasDeepLore(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === 'deep-lore' || f.featId === 'iTtnN49D8ZJ2Ilur');
}

export function getDeepLoreExtraSpells(character: Character): Record<number, string> {
    return character.spellbook?.deepLore?.extraSpells ?? {};
}

export function getDeepLoreSpellsForRepertoire(character: Character): string[] {
    if (!hasDeepLore(character)) return [];
    const max = getAutoHeightenRank(character.level);
    return Object.entries(getDeepLoreExtraSpells(character))
        .filter(([rank, id]) => Number(rank) <= max && !!id).map(([, id]) => id);
}
