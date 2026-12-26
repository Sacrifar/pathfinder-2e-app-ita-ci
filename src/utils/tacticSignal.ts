/**
 * Avviso in sessione per le tattiche del Comandante che danno a un alleato una reazione. Il Comandante scrive `tacticSignal` nel PROPRIO
 * documento membro ({ tactic, n }); gli altri giocatori lo leggono dall'ascolto dei membri. E' un evento, non uno stato del personaggio:
 * non si salva sulla scheda. Qui solo la parte pura: il campo arriva dal client di un altro, quindi si legge come dato non fidato e dalla rete
 * si prende solo l'id (nome e testo della tattica vengono dai dati locali).
 */
import { isMemberFresh, type OfferMemberLike } from '../services/allyOffersValidation';

/** Id Foundry delle tattiche dove un alleato deve agire subito, con una reazione o un'azione gratuita (tacticSignal.test.ts ha l'elenco dei nomi) */
export const SIGNAL_TACTIC_IDS: ReadonlySet<string> = new Set([
    'EZcykqDJzQyZmJ7E', // shadows-in-the-moonlight
    'UJi0VYnhVSdnl9II', // defensive-retreat
    'lI4JCQcqvrZE2U5n', // end-it
    'ut0jFv67YpvHBzD9', // insta-ballista
    'BfC5pWAns8PNewW3', // passage-of-lines
    'Z0HyZyvCe3Y1Chaa', // alley-oop
    'zt5fgBBOQpr84CGE', // bloody-guillotine
    '3sNSr6NEVkUZ0dIr', // buckle-cut-blitz
    'Kp325Qf0qpF6RCDE', // coordinating-maneuvers
    'yT2A0CxSA5nJ8e7n', // corpse-crenellation
    'k50ynPhpPSPZ4Akg', // cry-havoc
    'q1dvlKJI2Kfegc4Y', // demoralizing-charge
    'c5jVVnNYlP5HB6Ob', // double-team
    'GkcfzMAJVX159ua7', // executioners-volley
    'URxnrN8ji84AoVup', // gather-to-me
    'EKEZGfOBKTNWTFDe', // mirrored-wall
    'zLFfwNmmPTND6OMO', // pincer-attack
    '6YIG6eVGTplWubGb', // pop-drop-and-lock
    '5yBBgZ7OCWWJsnLo', // protective-screen
    'iuFPNbfhVXvbCPRO', // ready-aim-fire
    'NjS64g60oV74XZjq', // reload
    'ILwYke30PIAr2CVX', // roaring-charge
    'ZI7TLmmUu7fYLrP0', // sanguine-revitalization
    'h3NqgU6MEEF7mgzH', // seek-and-destroy
    'LAo3ERyiaHx3E8qg', // shields-up
    'OULAoPQYFoiRhjXP', // slip-and-sizzle
    '73W3mBLXRPfeVl3G', // strike-hard
    '7HRhXh46dJVb241Y', // stupefying-raid
    'KtxzyElOleyy74Lg', // tactical-takedown
    'HUJBYqs2vTTBeZgO', // take-the-high-ground
    'Czcdh3pPzQ7y1cV7', // the-bigger-they-are
    'DGmzeAr4IfCnKN0R', // valkyries-charge
]);

export interface TacticSignal {
    tactic: string;
    /** Cambia a ogni invio: la stessa tattica segnalata due volte sono due avvisi */
    n: string;
    /** `round|currentTurn` della sessione quando e' partito (manca se chi invia non lo conosceva): l'avviso si chiude quando lo si lascia */
    turn?: string;
}

export interface TacticSignalNotice {
    turn?: string;
    id: string;
    fromUid: string;
    /** '' = scheda senza nome: chi legge mostra `character.unnamed` */
    fromName: string;
    tactic: string;
}

export interface SignalMemberLike extends OfferMemberLike {
    tacticSignal?: unknown;
}

export function readTacticSignal(raw: unknown): TacticSignal | undefined {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
    const { tactic, n, turn } = raw as { tactic?: unknown; n?: unknown; turn?: unknown };
    if (typeof tactic !== 'string' || !SIGNAL_TACTIC_IDS.has(tactic)) return undefined;
    if (typeof n !== 'string' || !n || n.length > 40) return undefined;
    return { tactic, n, ...(typeof turn === 'string' && /^\d{1,4}\|.{0,128}$/.test(turn) ? { turn } : {}) };
}

/**
 * L'avviso e' superato: la sessione ha lasciato il turno di invio (lo si e' visto e ora e' un altro) oppure e' gia' a un round successivo.
 * Un primo dato diverso ma piu' vecchio (la copia in cache di Firestore) non basta.
 * Senza turno di invio conta il turno in cui lo si vede: si chiude quando cambia, ma solo a dati assestati (`settled`: nei primi secondi
 * dall'ascolto arrivano la cache e poi il server, che sono la stessa partenza).
 */
export function isSignalTurnOver(sent: string | undefined, previous: string | undefined, current: string, settled: boolean): boolean {
    if (!sent) return settled && previous !== undefined && current !== previous;
    if (current === sent) return false;
    return previous === sent || parseInt(current, 10) > parseInt(sent, 10);
}

/**
 * Gli avvisi nuovi rispetto a quanto gia' visto. `seen` (uid -> ultimo `n`, '' se nessuno) si aggiorna qui: la prima volta che si vede un
 * membro il suo segnale fa da punto di partenza e non avvisa (ricarica della pagina, ingresso a sessione iniziata), senza confrontare orologi.
 */
export function collectTacticSignals(members: readonly SignalMemberLike[], selfUid: string, now: number, seen: Map<string, string>): TacticSignalNotice[] {
    const notices: TacticSignalNotice[] = [];
    for (const member of members) {
        const uid = member?.uid;
        if (typeof uid !== 'string' || !uid || uid === selfUid) continue;
        const signal = readTacticSignal(member.tacticSignal);
        const previous = seen.get(uid);
        seen.set(uid, signal?.n ?? previous ?? '');
        if (previous === undefined || !signal || signal.n === previous || !isMemberFresh(member, now)) continue;
        const name = typeof member.characterName === 'string' ? member.characterName.trim().slice(0, 80) : '';
        notices.push({ id: `${uid}:${signal.n}`, fromUid: uid, fromName: name, tactic: signal.tactic, ...(signal.turn ? { turn: signal.turn } : {}) });
    }
    return notices;
}
