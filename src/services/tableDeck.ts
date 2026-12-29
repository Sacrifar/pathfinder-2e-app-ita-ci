/**
 * The deck of critical cards of a session: ONE for the whole table (`gmSessions/{code}/decks/critical`, the numbers already out of the two
 * decks). GM and players draw from it in a transaction, so two draws at the same moment never give the same card (Firestore runs the work
 * again when the document changed in between). Rules: `decks` in firestore.rules; nothing here ever deletes.
 * Loaded on demand (Firebase must stay out of the startup chunks): reach it through utils/criticalDeckTable.ts.
 */
import { doc, onSnapshot, runTransaction, serverTimestamp, type Transaction } from 'firebase/firestore';
import { db } from './firebase';
import { TABLE_CLOSED, drawCard, type DeckKind } from '../utils/criticalDeck';
import type { CriticalDeckState } from '../types/character';

/** How long a draw or a shuffle may wait for the server before the table counts as unreachable */
export const TABLE_DECK_TIMEOUT_MS = 6000;

const deckRef = (code: string) => doc(db, 'gmSessions', code, 'decks', 'critical');

/** The two lists of the document (`drawCard` and `remainingCards` clean whatever they hold) */
const deckOf = (data: Record<string, unknown> | undefined): CriticalDeckState => ({
    hit: Array.isArray(data?.hit) ? data.hit as number[] : [],
    fumble: Array.isArray(data?.fumble) ? data.fumble as number[] : [],
});

const stored = (deck: CriticalDeckState) => ({ hit: deck.hit ?? [], fumble: deck.fumble ?? [], updatedAt: serverTimestamp() });

export interface TableDraw {
    number: number;
    /** The table deck was empty: it was shuffled again before this draw */
    reshuffled: boolean;
    /** The table deck after this draw */
    deck: CriticalDeckState;
}

/**
 * A transaction on the table deck that gives up after `ms`: nothing is queued (unlike a plain write, which would land later, when whoever
 * asked was already told it had failed), and after the timeout the work stops at its next step. Only a commit already on its way can
 * still land. `work` reads first and calls `stillWanted()` before writing.
 */
function onTableDeck<T>(work: (tx: Transaction, stillWanted: () => void) => Promise<T>, ms: number): Promise<T> {
    let abandoned = false;
    const stillWanted = () => { if (abandoned) throw new Error('timeout'); };
    const running = runTransaction(db, tx => work(tx, stillWanted), { maxAttempts: 10 });
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { abandoned = true; reject(new Error('timeout')); }, ms);
        running.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
    });
}

/**
 * Draws a card for the whole table. Rejects with `TABLE_CLOSED` when the GM has closed the session, and with any other error when the table
 * cannot be reached (network, rules, no answer in time). A commit already on its way at the timeout can still land: one card leaves the
 * table deck unseen, never a card twice.
 */
export function drawTableCard(code: string, kind: DeckKind, rng: () => number = Math.random, timeoutMs = TABLE_DECK_TIMEOUT_MS): Promise<TableDraw> {
    const reference = deckRef(code);
    const session = doc(db, 'gmSessions', code);
    return onTableDeck(async (tx, stillWanted) => {
        const table = await tx.get(session);
        if (table.data()?.closed === true) throw new Error(TABLE_CLOSED);
        const snapshot = await tx.get(reference);
        stillWanted();
        const draw = drawCard(deckOf(snapshot.data()), kind, rng);
        tx.set(reference, stored(draw.state));
        return { number: draw.number, reshuffled: draw.reshuffled, deck: { hit: draw.state.hit ?? [], fumble: draw.state.fumble ?? [] } };
    }, timeoutMs);
}

/** Puts all the cards back, for the whole table. A shuffle reported as failed must not empty the deck later: a transaction too */
export function shuffleTableDeck(code: string, timeoutMs = TABLE_DECK_TIMEOUT_MS): Promise<void> {
    const reference = deckRef(code);
    return onTableDeck(async (tx, stillWanted) => {
        await tx.get(reference);
        stillWanted();
        tx.set(reference, stored({ hit: [], fumble: [] }));
    }, timeoutMs);
}

/**
 * The table deck and whether the GM has closed the table, live. Nothing is told while the answer only comes from an empty cache (offline,
 * still loading): a full deck would be a guess.
 */
export function watchTableDeck(code: string, next: (table: { deck: CriticalDeckState; closed: boolean }) => void, error: (e: Error) => void): () => void {
    let deck: CriticalDeckState | null = null;
    let closed: boolean | null = null;
    const emit = () => { if (deck && closed !== null) next({ deck, closed }); };
    const stopDeck = onSnapshot(deckRef(code), snapshot => {
        if (!snapshot.exists() && snapshot.metadata.fromCache) return;
        deck = deckOf(snapshot.data());
        emit();
    }, error);
    const stopSession = onSnapshot(doc(db, 'gmSessions', code), snapshot => {
        if (!snapshot.exists() && snapshot.metadata.fromCache) return;
        closed = snapshot.data()?.closed === true;
        emit();
    }, error);
    return () => { stopDeck(); stopSession(); };
}
