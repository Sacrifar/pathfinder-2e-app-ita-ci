/**
 * The attacker of a creature's attack roll for the critical decks (`DiceRoll.deckAttacker`): its level (the GM's level rule, utils/criticalDeck.ts)
 * and the DC of the card's effects, a hard DC for its level (card «The Rules»: «For creatures and hazards, use a hard DC for their level»;
 * GM Core «DCs by Level» + 2). The table starts at level 0: a level −1 creature uses row 0, one above 25 row 25.
 * Used by the monsters and summons of a stat block and by the companions of a sheet (animal companion, eidolon, Inventor's construct), whose
 * level is the character's (Player Core: «Your animal companion's level is equal to yours»).
 */
import type { DiceRoll } from '../types/dice';
import { DC_ADJUSTMENTS, dcByLevel } from '../data/gmCheatSheet';

export function creatureDeckAttacker(level: number): NonNullable<DiceRoll['deckAttacker']> {
    // a level that is not a number (hand-made monster with an empty field): a creature with no DC known, never a thrown error
    if (!Number.isFinite(level)) return {};
    return { level, dc: dcByLevel(Math.max(0, Math.min(25, Math.trunc(level)))) + DC_ADJUSTMENTS.hard };
}
