/**
 * F6 L15. Note dell'incontro del GM: testo libero salvato nel documento `gmSessions/{code}/gmState/notes` (solo GM, vedi firestore.rules).
 * Funzioni pure e controllore del salvataggio ritardato; la parte Firestore sta in gmSessionNotesCloud.ts.
 */

/** Lunghezza massima del testo: la stessa cifra e' nella regola `gmState/notes` di firestore.rules. */
export const NOTES_MAX_LENGTH = 20000;
/** Attesa dopo l'ultimo tasto prima di salvare. */
export const NOTES_SAVE_DELAY_MS = 800;

/** Il testo come si salva: solo stringhe, al massimo `NOTES_MAX_LENGTH` caratteri (un valore non testo vale "nessuna nota"). */
export function normalizeNotes(value: unknown): string {
    return typeof value === 'string' ? value.slice(0, NOTES_MAX_LENGTH) : '';
}

/** Dopo questo tempo senza conferma (offline) la scrittura e' in coda locale: lo stato diventa `queued` e le modifiche successive non aspettano. */
export const NOTES_ACK_TIMEOUT_MS = 5000;

/**
 * Limite accettato: le note sono un solo documento e ogni salvataggio lo sostituisce per intero. Con due dispositivi GM aperti sulla stessa
 * sessione vince l'ultimo che scrive (l'altro vede il testo cambiare alla prossima istantanea); non c'e' fusione dei due testi.
 */

/**
 * Stato mostrato accanto al campo: `idle` = niente di modificato, `saving` = modifica in attesa o in corso, `queued` = scritta in coda su questo
 * dispositivo e in attesa di rete (nessuna conferma del server), `saved`, `error` = ultimo salvataggio fallito.
 */
export type NotesStatus = 'idle' | 'saving' | 'queued' | 'saved' | 'error';

export interface NotesSaver {
    /** Nuovo testo digitato: il salvataggio parte dopo `delayMs` dall'ultima modifica. */
    change(text: string): void;
    /** Salva subito quanto e' in attesa (o riprova dopo un errore). Risolve anche se il salvataggio fallisce: lo stato dice com'e' andata. */
    flush(): Promise<void>;
    /** Ferma il timer senza salvare (il chiamante ha gia' fatto `flush` se serviva). */
    dispose(): void;
}

/**
 * Salvataggio ritardato: salva solo l'ultimo testo, un salvataggio alla volta e in ordine. Un testo che non e' stato salvato (errore) resta in attesa
 * e viene riprovato dal `flush` successivo o dalla modifica successiva; una modifica arrivata mentre si salva viene salvata subito dopo.
 */
export function createNotesSaver(options: { save: (text: string) => Promise<void>; onStatus: (status: NotesStatus) => void; delayMs?: number; ackMs?: number }): NotesSaver {
    const { save, onStatus, delayMs = NOTES_SAVE_DELAY_MS, ackMs = NOTES_ACK_TIMEOUT_MS } = options;
    let pending: string | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let running: Promise<void> | null = null;
    // Numero dell'ultima scrittura avviata e stato mostrato: una conferma tardiva vale solo se nessuna scrittura piu' recente e' partita
    let writeSeq = 0;
    let shown: NotesStatus = 'idle';
    const report = (status: NotesStatus) => { shown = status; onStatus(status); };
    const clearTimer = () => { if (timer !== null) { clearTimeout(timer); timer = null; } };
    /** Scrive il testo: `acknowledged` se il server ha risposto, `queued` se dopo `ackMs` la scrittura aspetta ancora (offline: sta nella coda dell'SDK). */
    const write = (text: string, seq: number) => new Promise<'acknowledged' | 'queued'>((resolve, reject) => {
        let settled = false;
        const ackTimer = setTimeout(() => { settled = true; resolve('queued'); }, ackMs);
        save(text).then(() => {
            clearTimeout(ackTimer);
            if (settled) { if (seq === writeSeq && shown === 'queued' && pending === null) report('saved'); } else resolve('acknowledged');
        }, e => {
            clearTimeout(ackTimer);
            if (settled) { console.warn('Encounter notes not saved', e); if (seq === writeSeq && shown === 'queued' && pending === null) report('error'); } else reject(e);
        });
    });
    const drain = async () => {
        while (pending !== null) {
            const text = pending;
            pending = null;
            report('saving');
            let outcome: 'acknowledged' | 'queued';
            try { outcome = await write(text, ++writeSeq); } catch (e) {
                console.warn('Encounter notes not saved', e);
                // Un testo piu' recente digitato nel frattempo prevale su quello fallito
                if (pending === null) pending = text;
                report('error');
                return;
            }
            if (pending === null) report(outcome === 'queued' ? 'queued' : 'saved');
        }
    };
    const flush = () => {
        clearTimer();
        // Un salvataggio in corso termina il suo giro (compreso il testo arrivato nel frattempo); un flush successivo lo aspetta
        const mine = (running ?? Promise.resolve()).then(drain);
        running = mine;
        void mine.then(() => { if (running === mine) running = null; });
        return mine;
    };
    return {
        change(text) {
            pending = text;
            report('saving');
            clearTimer();
            timer = setTimeout(() => { timer = null; void flush(); }, delayMs);
        },
        flush,
        dispose: clearTimer,
    };
}

interface HideTarget { addEventListener(type: string, fn: () => void): void; removeEventListener(type: string, fn: () => void): void }

/**
 * Salva subito il testo in attesa quando la pagina sta per nascondersi o chiudersi (`pagehide`, o `visibilitychange` con la pagina nascosta):
 * chiudere la scheda entro il ritardo del salvataggio non fa perdere le ultime righe. Restituisce la funzione che toglie gli ascoltatori.
 */
export function flushNotesOnHide(saver: Pick<NotesSaver, 'flush'>, win: HideTarget, doc: HideTarget & { visibilityState?: string }): () => void {
    const onPageHide = () => { void saver.flush(); };
    const onVisibility = () => { if (doc.visibilityState === 'hidden') void saver.flush(); };
    win.addEventListener('pagehide', onPageHide);
    doc.addEventListener('visibilitychange', onVisibility);
    return () => { win.removeEventListener('pagehide', onPageHide); doc.removeEventListener('visibilitychange', onVisibility); };
}
