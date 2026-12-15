import { useEffect, useRef } from 'react';
import type { Character } from '../types';
import { reconcileAllyEffects } from '../utils/allyEffects';
import { hasMinionAllyEffects, reconcileMinionAllyEffects } from '../utils/minionAllyOffers';
import type { ReceivedOffersResult } from '../services/allyOffersValidation';
import { useAllyOffers, useAllyOffersReady } from './useAllyOffers';
import { useSessionCharacterRole } from './useSessionCharacterRole';

/**
 * Buff degli alleati (fase 7, L5): allinea gli effetti `fromAlly` del personaggio con le offerte correnti.
 * Ritiro da un concedente fresco = effetto tolto; concedente non fresco = «non confermato» (D3).
 * Stesso oggetto se non cambia nulla. Il personaggio restituito NON e' ricalcolato: chi lo riceve
 * (`handleCharacterUpdate` della pagina scheda) ricalcola gia' a ogni aggiornamento.
 */
export function reconcileCharacterWithOffers(character: Character, result: ReceivedOffersResult): Character {
    if (!character.activeEffects?.some(e => e.fromAlly) && !hasMinionAllyEffects(character)) return character;
    const offersByUid: Record<string, { key: string; rounds?: number; rank?: number; choices?: Record<string, string> }[]> = {};
    for (const offer of result.offers) (offersByUid[offer.fromUid] ??= []).push({ key: offer.key, rounds: offer.rounds, rank: offer.rank, choices: offer.choices });
    // What the minions took from the allies follows the same offers
    const fresh = [...result.freshUids];
    return reconcileMinionAllyEffects(reconcileAllyEffects(character, offersByUid, fresh), offersByUid, fresh);
}

/**
 * Collega la riconciliazione al personaggio aperto (montato una volta sola, nella pagina scheda): a ogni cambio di offerte
 * o di effetti la esegue e, solo se qualcosa cambia, aggiorna la scheda. Non fa nulla finche' c'e' una sessione il cui
 * primo snapshot non e' arrivato (lo store e' ancora vuoto: non vuol dire che nessun alleato offra). Dopo l'aggiornamento
 * `reconcileAllyEffects` restituisce lo stesso oggetto: niente loop.
 */
export function useAllyEffectsReconcile(character: Character | null, onCharacterUpdate: (character: Character) => void): void {
    const result = useAllyOffers();
    const ready = useAllyOffersReady();
    // N2: in una sessione da giocatore le offerte riguardano solo il personaggio con cui si e' entrati; gli altri personaggi
    // aperti dallo stesso giocatore non si toccano (non verrebbero mai confermati e perderebbero gli effetti accettati altrove).
    const role = useSessionCharacterRole(character);
    const updateRef = useRef(onCharacterUpdate);
    updateRef.current = onCharacterUpdate;
    useEffect(() => {
        // `pending`: sessione salvata non ancora riconosciuta (Firebase Auth non ha ripristinato l'utente): non si sa se e' questo il personaggio
        if (!character || !ready || role === 'other' || role === 'pending') return;
        const next = reconcileCharacterWithOffers(character, result);
        if (next !== character) updateRef.current(next);
    }, [character, result, ready, role]);
}
