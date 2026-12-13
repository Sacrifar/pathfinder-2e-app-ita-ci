import { useSyncExternalStore } from 'react';
import { getAllyOffersReady, getAllyOffersSnapshot, subscribeAllyOffers } from '../services/allyOffersStore';
import type { ReceivedOffersResult } from '../services/allyOffersValidation';

/**
 * Offerte di buff ricevute dagli alleati della sessione attiva (fase 7, L3).
 * `offers`: da accettare; `unconfirmed` e `freshUids`: servono al ritiro delle offerte gia' accettate (L4).
 * Vuoto per il GM e senza sessione.
 */
export function useAllyOffers(): ReceivedOffersResult {
    return useSyncExternalStore(subscribeAllyOffers, getAllyOffersSnapshot, getAllyOffersSnapshot);
}

/** `false` finche' c'e' una sessione da giocatore il cui primo snapshot dei membri non e' ancora arrivato (vedi `getAllyOffersReady`) */
export function useAllyOffersReady(): boolean {
    return useSyncExternalStore(subscribeAllyOffers, getAllyOffersReady, getAllyOffersReady);
}
