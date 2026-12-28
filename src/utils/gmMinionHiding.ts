/**
 * «Nascondi (è già tra i mostri)» sulle righe dei tirapiedi: solo al GM di una sessione col GM. I giocatori vedono tutte le righe, e le
 * sessioni senza GM non hanno il comando (le regole Firestore non ammettono il campo).
 */
import { setSessionMinionsHidden, type Session } from '../services/gmSession';
import type { MinionHiding } from './sessionMinionsRead';

export function gmMinionHiding(
    gm: boolean, code: string, session: Pick<Session, 'gmless' | 'hiddenMinions'>, run: (work: Promise<unknown>) => void,
): MinionHiding | undefined {
    if (!gm || session.gmless) return undefined;
    const keys = Array.isArray(session.hiddenMinions) ? session.hiddenMinions : [];
    return { keys, set: (changed, hidden) => run(setSessionMinionsHidden(code, changed, hidden)) };
}
