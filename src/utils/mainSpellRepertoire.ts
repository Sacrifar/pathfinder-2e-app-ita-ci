import type { Character } from '../types';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getFixedRankSpell, getSpontaneousHeightenedSpells } from './spellHeightening';
import { groupSpellsByRank, type SpellResolver } from './spellListData';
import { learnedSpellRank } from './spellRanks';

/** Panel and print share the same learned rows. A placed spell replaces its base row, unlike an additional version. */
export function mainSpellRepertoire(view: Character, ids: string[], resolve: SpellResolver) {
    const sc = view.spellcasting;
    const known = ids.map(resolve).filter((s): s is LoadedSpell => !!s);
    const byRank = groupSpellsByRank(ids, id => {
        const spell = resolve(id);
        if (!spell || !sc?.spellRanks) return spell;
        const rank = learnedSpellRank(sc, spell);
        return rank > spell.rank ? getFixedRankSpell(spell, rank) : spell;
    });
    // Heighten from the original spell, never from a copy whose damage was already heightened.
    const extraAtRank = (rank: number) => getSpontaneousHeightenedSpells(view, known, rank)
        .filter(spell => sc?.spellRanks?.[spell.id] !== rank);
    return { byRank, extraAtRank };
}
