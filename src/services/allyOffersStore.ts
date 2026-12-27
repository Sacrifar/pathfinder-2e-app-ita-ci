/**
 * Buff degli alleati (fase 7, lotto L3): store condiviso delle offerte ricevute.
 *
 * Un solo ascolto di `watchMembers` per tutta l'app (oggi e' sottoscritto in 4-5 punti): attivo solo per un giocatore
 * non GM con una sessione attiva. Il GM non e' un giocatore e non riceve nulla. Convalida e filtri sono in
 * `allyOffersValidation.ts` (puri); qui c'e' solo il ciclo di vita dell'ascolto e la notifica ai consumatori.
 * Il risultato e' lo stesso oggetto finche' non cambia davvero (compatibile con `useSyncExternalStore`).
 * Architettura: docs/buff-alleati/architettura.md (§4.2, §4.6, §5 L3).
 */

import { activeSession, watchMembers, type Member } from './gmSession';
import { reportSessionListenerFailure } from './sessionFeedback';
import { receiveAllyOffers, receivedOffersSignature, type ReceivedOffersResult } from './allyOffersValidation';
import { collectTacticSignals, type TacticSignalNotice } from '../utils/tacticSignal';

/** Un membro puo' diventare «non fresco» senza che arrivi alcuno snapshot (smette di battere): si rivaluta a tempo */
const REEVALUATE_MS = 15_000;

const EMPTY: ReceivedOffersResult = { offers: [], unconfirmed: [], freshUids: [] };

let snapshot: ReceivedOffersResult = EMPTY;
let snapshotSignature = receivedOffersSignature(EMPTY);
let members: Member[] = [];
let selfUid = '';
let watchedKey = '';
let unwatch: (() => void) | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let sessionListening = false;
/** E' arrivato il primo snapshot dei membri per la `watchedKey` corrente */
let received = false;
let lastReady = true;
const listeners = new Set<() => void>();
/** Avvisi di tattica non ancora chiusi (tacticSignal.ts): stesso ascolto dei membri delle offerte */
let signalNotices: TacticSignalNotice[] = [];
const seenSignals = new Map<string, string>();

/**
 * Le offerte sono affidabili: nessuna sessione da giocatore (nulla da aspettare) oppure il primo snapshot della sessione
 * attiva e' arrivato. Calcolato da `activeSession()` a ogni lettura, non da stato dell'ascolto: anche al primo render, prima
 * che lo store abbia sottoscritto, una sessione attiva dà `false` e la riconciliazione non scambia «store vuoto» per «nessun alleato fresco».
 */
function computeReady(): boolean {
    const active = activeSession();
    if (!active || active.gm) return true;
    return received && watchedKey === `${active.code}|${active.uid}`;
}

function emitReadyChange() {
    const ready = computeReady();
    if (ready === lastReady) return;
    lastReady = ready;
    listeners.forEach(listener => listener());
}

function recompute() {
    const next = selfUid && members.length > 0 ? receiveAllyOffers(members, selfUid, Date.now()) : EMPTY;
    const signature = receivedOffersSignature(next);
    const signals = selfUid ? collectTacticSignals(members, selfUid, Date.now(), seenSignals) : [];
    // Un nuovo segnale dello stesso Comandante sostituisce il suo avviso ancora aperto
    if (signals.length) signalNotices = [...signalNotices.filter(n => !signals.some(s => s.fromUid === n.fromUid)), ...signals];
    if (signature === snapshotSignature) {
        emitReadyChange();
        if (signals.length) listeners.forEach(listener => listener());
        return;
    }
    snapshot = next;
    snapshotSignature = signature;
    lastReady = computeReady();
    listeners.forEach(listener => listener());
}

function stopWatching() {
    unwatch?.();
    unwatch = null;
    if (timer) clearInterval(timer);
    timer = null;
    watchedKey = '';
    selfUid = '';
    members = [];
    received = false;
    signalNotices = [];
    seenSignals.clear();
}

/** Allinea l'ascolto alla sessione attiva: nessuna sessione o GM → niente ascolto e niente offerte */
function sync() {
    const active = activeSession();
    if (!active || active.gm) {
        stopWatching();
        recompute();
        return;
    }
    const key = `${active.code}|${active.uid}`;
    if (key === watchedKey) return;
    stopWatching();
    watchedKey = key;
    selfUid = active.uid;
    unwatch = watchMembers(
        active.code,
        next => { if (watchedKey === key) { members = next; received = true; recompute(); } },
        error => {
            if (watchedKey !== key) return;
            void reportSessionListenerFailure(active.code, error, 'Session members unavailable for ally offers');
            // L'ascolto e' morto (es. permission-denied prima che l'autenticazione sia pronta): si chiude tutto,
            // cosi' il prossimo `pf2e-session` con la stessa chiave lo riaggancia
            stopWatching();
            recompute();
        },
    );
    if (watchedKey !== key) {
        // L'errore e' arrivato in modo sincrono, prima che `unwatch` fosse assegnato: chiudi l'ascolto appena aperto
        unwatch?.();
        unwatch = null;
        return;
    }
    timer = setInterval(recompute, REEVALUATE_MS);
    recompute();
}

function start() {
    if (typeof window !== 'undefined' && !sessionListening) {
        window.addEventListener('pf2e-session', sync);
        sessionListening = true;
    }
    sync();
}

function stop() {
    if (typeof window !== 'undefined' && sessionListening) window.removeEventListener('pf2e-session', sync);
    sessionListening = false;
    stopWatching();
    recompute();
}

/** Si ascolta solo finche' c'e' almeno un consumatore; l'ultimo che esce chiude l'ascolto */
export function subscribeAllyOffers(listener: () => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) start();
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
    };
}

export function getAllyOffersSnapshot(): ReceivedOffersResult {
    return snapshot;
}

/**
 * `true` quando le offerte sono affidabili per decidere ritiri e «non confermato»: nessuna sessione da giocatore, oppure
 * il primo snapshot dei membri della sessione attiva e' gia' arrivato. Finche' e' `false` lo snapshot vuoto non va letto come «nessuno offre».
 */
export function getAllyOffersReady(): boolean {
    return computeReady();
}

export function getTacticSignalNotices(): TacticSignalNotice[] {
    return signalNotices;
}

export function dismissTacticSignal(id: string) {
    const next = signalNotices.filter(n => n.id !== id);
    if (next.length === signalNotices.length) return;
    signalNotices = next;
    listeners.forEach(listener => listener());
}

/** Solo per l'audit dei testi: mostra un avviso senza sessione (si chiama a componente montato) */
export function _showTacticSignalForTests(notice: TacticSignalNotice) {
    signalNotices = [notice];
    listeners.forEach(listener => listener());
}

/** Solo per i test (isolate:false): azzera ogni stato di modulo */
export function resetAllyOffersStore() {
    listeners.clear();
    stop();
    snapshot = EMPTY;
    snapshotSignature = receivedOffersSignature(EMPTY);
    received = false;
    lastReady = true;
}
