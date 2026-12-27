/**
 * Bridge between the open character sheet and the dice window (which is global and does not know the character): while a sheet with the
 * «critical deck» option is open it registers here how to read and save the deck. No host = the option is off: the window shows no deck.
 */
import type { CriticalDeckState } from '../types/character';

export interface CriticalDeckHost {
    characterId: string;
    /** The deck as saved on the sheet now (read at the moment of the draw, never from a stale render) */
    read: () => CriticalDeckState | undefined;
    write: (next: CriticalDeckState) => void;
    /** «Deadly Variant» on (table option): every critical / critical fumble offers a card, and the GM draws for monsters whatever their level */
    deadly?: boolean;
    /** The class DC of the sheet's character, read when a card is shown: the DC of the saves on its cards (hit and fumble). The GM has none */
    attackerDc?: () => number | undefined;
    /** GM only: the levels of the PCs at the table now (undefined = a member without a level), for the level rule of a monster's card (deckCardForRoll) */
    targetLevels?: () => ReadonlyArray<number | undefined>;
}

let current: CriticalDeckHost | null = null;
let version = 0;
const listeners = new Set<() => void>();
const notify = () => { version++; for (const listener of [...listeners]) listener(); };

export const getCriticalDeckHost = (): CriticalDeckHost | null => current;
/** Changes whenever the host or its saved deck changes (snapshot for `useSyncExternalStore`) */
export const getCriticalDeckVersion = (): number => version;
export function subscribeCriticalDeck(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

/** Registers the sheet that owns the deck; the returned function removes it (only if it is still the registered one) */
export function setCriticalDeckHost(host: CriticalDeckHost): () => void {
    const wrapped: CriticalDeckHost = { ...host, write: next => { host.write(next); notify(); } };
    current = wrapped;
    notify();
    return () => {
        if (current !== wrapped) return;
        current = null;
        notify();
    };
}
