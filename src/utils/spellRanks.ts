/**
 * The two spell rank formulas of the sheet, in one place. No imports on purpose, like abilityModifier.ts: the modules that `spellHeightening.ts`
 * pulls in read them from here without an import cycle; `spellHeightening.ts` re-exports both.
 */

/**
 * A dedication may have learned this spell only at a higher rank. Never lower the spell's base rank.
 * `preparedId`: today's spell from the Esoteric Polymath book, cast from its base rank (a loan only there, a signature spell also above).
 */
export function learnedSpellRank(entry: { spellRanks?: Record<string, number> }, spell: { id: string; rank: number }, preparedId?: string): number {
    return spell.rank > 0 && spell.id !== preparedId ? Math.max(spell.rank, entry.spellRanks?.[spell.id] ?? spell.rank) : spell.rank;
}

/** Highest spell rank the character has slots for (0 if none). */
export function getMaxSlotRank(character: { spellcasting?: { spellSlots?: Record<number, { max: number } | undefined> } }): number {
    const slots = character.spellcasting?.spellSlots || {};
    return Object.entries(slots).reduce(
        (max, [rank, s]) => (s && s.max > 0 && Number(rank) > max ? Number(rank) : max), 0);
}

/**
 * Half the level rounded up (minimum 1): the rank cantrips and focus spells are automatically heightened to,
 * and the highest rank a full spellcaster of that level can cast.
 */
export function getAutoHeightenRank(characterLevel: number): number {
    return Math.max(1, Math.ceil((characterLevel || 1) / 2));
}
