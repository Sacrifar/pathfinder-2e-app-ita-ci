import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { normalizeNotes } from './gmSessionNotes';

/**
 * F6 L15. Le note dell'incontro stanno in `gmSessions/{code}/gmState/notes` ({ text, updatedAt }): un documento a parte, mai nel documento
 * della sessione che ogni giocatore legge. La regola di firestore.rules lo lascia leggere e scrivere solo al GM.
 * Le scritture sono sostituzioni complete del testo: il SDK le tiene in coda e le applica in ordine anche senza rete.
 * Limite accettato: con due dispositivi GM sulla stessa sessione vince l'ultimo che scrive (nessuna fusione dei testi).
 */
const notesRef = (code: string) => doc(db, 'gmSessions', code, 'gmState', 'notes');

/** Il testo delle note ora e a ogni cambio (anche di un altro dispositivo); documento assente = nessuna nota. Solo il GM puo' leggerlo. */
export function watchSessionNotes(code: string, next: (text: string) => void, error: (e: Error) => void): () => void {
    return onSnapshot(notesRef(code), snap => next(snap.exists() ? normalizeNotes((snap.data() as { text?: unknown }).text) : ''), error);
}

/** Sostituisce il testo delle note. Rifiuta se le regole non lo permettono (es. sessione senza GM) o se la scrittura fallisce. */
export function saveSessionNotes(code: string, text: string): Promise<void> {
    return setDoc(notesRef(code), { text: normalizeNotes(text), updatedAt: serverTimestamp() });
}
