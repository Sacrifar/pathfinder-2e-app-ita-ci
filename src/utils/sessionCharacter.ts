import type { Character } from '../types';
import { activeSession } from '../services/gmSession';
import { ACTIVE_SESSION_KEY, SESSION_MEMBER_KEY, activeSessionSlot, sessionMemberSlot } from './sessionMemberStorage';

/**
 * Buff degli alleati (fase 7, N2): in una sessione da giocatore solo UN personaggio parla con gli alleati, quello con cui si e' entrati
 * (`pf2e-session-member`.characterId, lo stesso che SessionQueue pubblica con `getSessionCharacterStats`). Le altre schede aperte dallo stesso
 * giocatore non pubblicano ne' ricevono nulla: i loro comandi non farebbero effetto.
 *
 * - `none`: nessuna sessione da giocatore (fuori sessione o GM): comportamento di sempre.
 * - `self`: questo e' il personaggio della sessione.
 * - `other`: sessione da giocatore attiva, ma questo non e' il suo personaggio (membro locale assente o illeggibile: non si pubblica nulla).
 * - `pending`: c'e' una sessione salvata ma `activeSession()` non la riconosce ancora (al ricaricamento Firebase Auth non ha ripristinato
 *   l'utente): non si sa se questa scheda e' quella di sessione, quindi niente sezioni alleati e niente riconciliazione finche' non arriva `pf2e-session`.
 */
export type SessionCharacterRole = 'none' | 'self' | 'other' | 'pending';

/** Esiste una sessione salvata (qualunque utente): serve solo a distinguere «nessuna sessione» da «sessione non ancora riconosciuta» */
function hasStoredSession(): boolean {
    try {
        const stored: unknown = JSON.parse(activeSessionSlot().read() || 'null');
        return typeof stored === 'object' && stored !== null;
    } catch {
        return false;
    }
}

export function sessionCharacterRole(character: Pick<Character, 'id'> | null | undefined): SessionCharacterRole {
    let session: ReturnType<typeof activeSession> = null;
    try { session = activeSession(); } catch { session = null; }
    if (!session) return hasStoredSession() ? 'pending' : 'none';
    if (session.gm) return 'none';
    // Il membro rovinato non deve far passare ogni scheda per quella di sessione: con una sessione attiva vale `other`
    let member: { uid?: string; characterId?: string } | null;
    try { member = JSON.parse(sessionMemberSlot().read() || 'null') as typeof member; } catch { return 'other'; }
    if (!member || typeof member !== 'object' || member.uid !== session.uid || !character) return 'other';
    return member.characterId === character.id ? 'self' : 'other';
}

/** Un evento `storage` (altra scheda del browser) cambia il ruolo solo per queste chiavi, o per `null` (localStorage svuotato) */
export function isSessionStorageKey(key: string | null): boolean {
    return key === null || key === ACTIVE_SESSION_KEY || key === SESSION_MEMBER_KEY;
}
