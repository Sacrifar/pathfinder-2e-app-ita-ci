/**
 * The two spell rank formulas of the sheet, in one place. No imports on purpose, like abilityModifier.ts: the modules that `spellHeightening.ts`
 * pulls in read them from here without an import cycle; `spellHeightening.ts` re-exports both.
 */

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
