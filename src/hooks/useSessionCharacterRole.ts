import { useSyncExternalStore } from 'react';
import type { Character } from '../types';
import { isSessionStorageKey, sessionCharacterRole, type SessionCharacterRole } from '../utils/sessionCharacter';
import { refreshSessionSlotsFromStorage } from '../utils/sessionMemberStorage';

interface ChangeTarget {
    addEventListener: (type: string, listener: (e: never) => void) => void;
    removeEventListener: (type: string, listener: (e: never) => void) => void;
}

/** Ascolta `pf2e-session` (stessa scheda) e `storage` sulle chiavi di sessione (altra scheda del browser). `target` solo per i test. */
export function subscribeSessionChange(listener: () => void, target: ChangeTarget = window as unknown as ChangeTarget): () => void {
    const onStorage = (e: { key: string | null }) => {
        // Prima si buttano le copie in memoria vecchie: il listener `storage` dello slot potrebbe non essere ancora scattato (ordine di registrazione).
        refreshSessionSlotsFromStorage(e.key);
        if (isSessionStorageKey(e.key)) listener();
    };
    target.addEventListener('pf2e-session', listener);
    target.addEventListener('storage', onStorage as (e: never) => void);
    return () => {
        target.removeEventListener('pf2e-session', listener);
        target.removeEventListener('storage', onStorage as (e: never) => void);
    };
}

/** Ruolo del personaggio nella sessione da giocatore attiva (vedi `sessionCharacterRole`); si aggiorna a ogni `pf2e-session` e `storage` rilevante. */
export function useSessionCharacterRole(character: Pick<Character, 'id'> | null | undefined): SessionCharacterRole {
    return useSyncExternalStore(subscribeSessionChange, () => sessionCharacterRole(character), () => sessionCharacterRole(character));
}
