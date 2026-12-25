import type { Character } from '../types';
import type { LoadedSpell } from '../data/pf2e-loader';
import { polymathPreparation } from './esotericPolymath';
import { getFixedRankSpell, getSpontaneousHeightenedSpells } from './spellHeightening';
import { groupSpellsByRank, type SpellResolver } from './spellListData';
import { learnedSpellRank } from './spellRanks';

/** Panel and print share the same learned rows. A placed spell replaces its base row, unlike an additional version. */
export function mainSpellRepertoire(view: Character, ids: string[], resolve: SpellResolver) {
    const sc = view.spellcasting;
    const prep = polymathPreparation(view);
    const known = ids.map(resolve).filter((s): s is LoadedSpell => !!s);
    const byRank = groupSpellsByRank(ids, id => {
        const spell = resolve(id);
        if (!spell || !sc?.spellRanks) return spell;
        const rank = learnedSpellRank(sc, spell, prep?.id);
        return rank > spell.rank ? getFixedRankSpell(spell, rank) : spell;
    });
    // Heighten from the original spell, never from a copy whose damage was already heightened.
    const extraAtRank = (rank: number) => getSpontaneousHeightenedSpells(view, known, rank)
        .filter(spell => spell.id === prep?.id || sc?.spellRanks?.[spell.id] !== rank);
    // Today's signature spell keeps the place it was learned in, a loan has its own at the base rank. Free signature ranks take none.
    const loanId = prep?.isInRepertoire ? undefined : prep?.id;
    const placesAt = (rank: number) => known.filter(s => learnedSpellRank(sc ?? {}, s, loanId) === rank).length
        + extraAtRank(rank).filter(s => sc?.spellRanks?.[s.id] !== rank
            && sc?.heightenedSpells?.some(h => h.spellId === s.id && h.heightenedLevel === rank)).length;
    return { byRank, extraAtRank, placesAt };
}
