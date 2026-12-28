/**
 * A che punto è «Elimina sessione», per codice. Sta fuori dai componenti: il comando vive in pannelli che si smontano (o si nascondono)
 * mentre la cancellazione corre, e l'esito non deve andare perso né restare a metà su un secondo comando per lo stesso codice.
 * La riuscita la annuncia il servizio (`pf2e-session-delete-done`, anche se la conferma arriva tardi): la mostra `SessionRemovedNotice`.
 */
import { useSyncExternalStore } from 'react';
import { deleteSession, DELETION_UNCONFIRMED } from './gmSession';
import { SESSION_MISSING } from './gmSessionBatch';
import { SESSION_NOT_GM } from './gmSessionDelete';

export type DeletionStatus = { running: true } | { running: false; errorKey: string; resume: boolean };

/** Read only when a deletion fails: pages that import this module are tested with partial mocks of the services. */
const errorKey = (message: string) => (message === SESSION_NOT_GM ? 'gm.deleteSessionNotGm'
    : message === SESSION_MISSING ? 'gm.deleteSessionMissing'
        : message === DELETION_UNCONFIRMED ? 'gm.deleteSessionUnconfirmed' : 'gm.deleteSessionFailed');
const states = new Map<string, DeletionStatus>();
const listeners = new Set<() => void>();
function set(code: string, status: DeletionStatus | undefined) {
    if (status) states.set(code, status); else states.delete(code);
    listeners.forEach(listener => listener());
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pf2e-session-delete-done', e => set((e as CustomEvent<{ code: string }>).detail.code, undefined));
}
/** Never rejects. True when the session is deleted. */
export function startDeletion(code: string): Promise<boolean> {
    const previous = states.get(code);
    set(code, { running: true });
    return deleteSession(code).then(() => { set(code, undefined); return true; }, e => {
        console.error('Session deletion failed', e);
        const key = errorKey((e as Error).message);
        // A failed initial read tells us nothing about the previous attempt.
        const keepPrevious = !e.confirmedIntact && !!previous && !previous.running && previous.resume;
        const resume = key === 'gm.deleteSessionUnconfirmed'
            || (key === 'gm.deleteSessionFailed' && (e.deletionStarted !== false || keepPrevious));
        set(code, { running: false, errorKey: key, resume });
        return false;
    });
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function useDeletionStatus(code: string | undefined): DeletionStatus | undefined {
    const snapshot = () => (code ? states.get(code) : undefined);
    // the third argument is for `react-dom/server`, which refuses the hook without it
    return useSyncExternalStore(subscribe, snapshot, snapshot);
}
/** Only for the tests (`isolate: false`): nothing of one test reaches the next. */
export function clearDeletionStatuses() { states.clear(); }
