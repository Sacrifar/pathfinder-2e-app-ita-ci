/**
 * The GM has no character sheet: the switch of the critical decks and the deck used without a session live on the GM's device.
 * (With a session the cards come from the deck of the table, like everyone's.)
 */
import type { CriticalDeckState } from '../types/character';
import { safeSetItem } from './safeStorage';

export const GM_DECK_STORAGE_KEY = 'pf2e-gm-critical-deck';

export interface GmCriticalDeck {
    enabled: boolean;
    /** «Deadly Variant» (card «The Rules»): every critical offers a card and the GM draws for monsters whatever their level. Per device, like the switch */
    deadly?: boolean;
    deck?: CriticalDeckState;
}

/** A missing or damaged save is a switch off with full decks (`remainingCards` and `drawCard` clean the lists) */
export function loadGmCriticalDeck(): GmCriticalDeck {
    try {
        const saved = JSON.parse(localStorage.getItem(GM_DECK_STORAGE_KEY) ?? 'null') as Partial<GmCriticalDeck> | null;
        return {
            enabled: saved?.enabled === true,
            ...(saved?.deadly === true ? { deadly: true } : {}),
            ...(saved?.deck && typeof saved.deck === 'object' ? { deck: saved.deck } : {}),
        };
    } catch {
        return { enabled: false };
    }
}

/**
 * The levels of the PCs at the table for the GM's level rule of a monster's card (utils/criticalDeck.ts `deckCardForRoll`): every member who
 * has not left the session, CONNECTED OR NOT (a player whose app dropped is still at the table and in the initiative; casi-mai-coperti
 * 2026-12-03). A member without a level (published by a version that did not write it) or with a level that is not a number is `undefined`:
 * the monster's card is then only drawn by hand.
 */
export function tablePcLevels(members: ReadonlyArray<{ left?: boolean; level?: unknown }>): Array<number | undefined> {
    return members.filter(member => !member.left).map(member => (typeof member.level === 'number' && Number.isFinite(member.level) ? member.level : undefined));
}

export function saveGmCriticalDeck(next: GmCriticalDeck): void {
    safeSetItem(GM_DECK_STORAGE_KEY, JSON.stringify(next));
}
