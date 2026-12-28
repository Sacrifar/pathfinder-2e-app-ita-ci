/**
 * With an active session the two decks of critical cards belong to the TABLE (services/tableDeck.ts); without one, to the device (the
 * sheet, or the GM panel). Here the app asks which it is, without loading Firebase unless a session is saved in this browser.
 * A table that does not answer never stops the game: the card comes from the deck of the device and the player is told («paper sheet at
 * the table»).
 */
import { hasStoredSession, loadGmSession, peekGmSession } from '../services/sessionLazy';
import { TABLE_CLOSED, type DeckKind } from './criticalDeck';
import type { CriticalDeckState } from '../types/character';
import type { TableDraw } from '../services/tableDeck';

export type TableDeckService = Pick<typeof import('../services/tableDeck'), 'drawTableCard' | 'watchTableDeck' | 'shuffleTableDeck'>;

export interface TableDeckDeps {
    /** A session is saved in this browser (cheap: no Firebase) */
    hasSession: () => boolean;
    /** The active session of the signed-in account; loads the session module */
    session: () => Promise<{ code: string } | null>;
    service: () => Promise<TableDeckService>;
    online: () => boolean;
}

const defaults: TableDeckDeps = {
    hasSession: hasStoredSession,
    session: async () => (await loadGmSession()).activeSession(),
    service: () => import('../services/tableDeck'),
    online: () => typeof navigator === 'undefined' || navigator.onLine !== false,
};
let deps = defaults;

/** Tests: replace the session and the Firestore service; no argument puts the real ones back */
export function setTableDeckDepsForTests(over?: Partial<TableDeckDeps>): void {
    deps = { ...defaults, ...over };
}

export const hasTableSession = (): boolean => deps.hasSession();

/** How long each step may stay silent (loading the session, loading the deck, an answer of the live deck) before the table counts as
 *  unreachable: offline with nothing cached, some of them never answer. The draw itself has its own limit (tableDeck.ts) */
export const TABLE_ANSWER_MS = 6000;

function answered<T>(work: Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout')), TABLE_ANSWER_MS);
        work.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
    });
}

export type TableResult =
    | ({ status: 'drawn' } & TableDraw)
    /** `none`: no session for this account. `closed`: the GM closed the table. `unreachable`: no network, no answer or refused */
    | { status: 'none' | 'closed' | 'unreachable' };

export async function drawFromTable(kind: DeckKind): Promise<TableResult> {
    if (!deps.hasSession()) return { status: 'none' };
    try {
        const session = await answered(deps.session());
        if (!session) return { status: 'none' };
        if (!deps.online()) return { status: 'unreachable' };
        const table = await answered(deps.service());
        return { status: 'drawn', ...await table.drawTableCard(session.code, kind) };
    } catch (error) {
        if (error instanceof Error && error.message === TABLE_CLOSED) return { status: 'closed' };
        console.warn('Table deck unreachable', error);
        return { status: 'unreachable' };
    }
}

/** Shuffles the deck of the table, for everyone. Rejects when there is no session or the table cannot be reached */
export async function shuffleTable(): Promise<void> {
    const session = deps.hasSession() ? await answered(deps.session()) : null;
    if (!session) throw new Error('no-session');
    if (!deps.online()) throw new Error('offline');
    await (await answered(deps.service())).shuffleTableDeck(session.code);
}

export type TableView =
    | { status: 'none' }
    | { status: 'loading' | 'closed' | 'unreachable'; code: string }
    | { status: 'ok'; code: string; deck: CriticalDeckState };

/** Calls `next` with the state of the table deck, following the session the app is in (`pf2e-session`). Returns the unsubscribe */
export function watchTable(next: (view: TableView) => void): () => void {
    let stopped = false;
    let watching: string | null = null;
    let stop: (() => void) | null = null;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let turn = 0;
    const leave = () => { clearTimeout(silence); stop?.(); stop = null; watching = null; };
    const follow = async () => {
        const mine = ++turn;
        let code: string | undefined;
        try {
            code = deps.hasSession() ? (await answered(deps.session()))?.code : undefined;
        } catch (error) {
            // there is a saved session but it cannot be read now: say so, as a draw would
            console.warn('Table deck: session not loaded', error);
            if (!stopped && mine === turn) { leave(); next({ status: 'unreachable', code: '' }); }
            return;
        }
        if (stopped || mine !== turn) return;
        if (!code) { leave(); next({ status: 'none' }); return; }
        if (code === watching) return;
        leave();
        watching = code;
        const table = code;
        next({ status: 'loading', code: table });
        const unreachable = (error: unknown) => {
            clearTimeout(silence);
            console.warn('Table deck unreachable', error);
            if (!stopped && watching === table) next({ status: 'unreachable', code: table });
        };
        // The listener stays: an answer that comes later replaces the «unreachable»
        silence = setTimeout(() => unreachable(new Error('timeout')), TABLE_ANSWER_MS);
        try {
            const service = await deps.service();
            if (stopped || watching !== table) return;
            stop = service.watchTableDeck(table, ({ deck, closed }) => {
                clearTimeout(silence);
                if (!stopped && watching === table) next(closed ? { status: 'closed', code: table } : { status: 'ok', code: table, deck });
            }, error => {
                const session = peekGmSession();
                if (session) session.unlessSessionRemoved(table, error, () => unreachable(error));
                else unreachable(error);
            });
        } catch (error) {
            unreachable(error);
        }
    };
    const onSession = () => { void follow(); };
    if (typeof window !== 'undefined') window.addEventListener('pf2e-session', onSession);
    onSession();
    return () => {
        stopped = true;
        if (typeof window !== 'undefined') window.removeEventListener('pf2e-session', onSession);
        leave();
    };
}
