/**
 * «Elimina sessione»: che cosa si cancella e in quale ordine. Questo file è la parte pura (le operazioni Firestore sono iniettate);
 * l'adattatore e gli effetti sul dispositivo stanno in `gmSession.ts` (`deleteSession`).
 *
 * Il client non può chiedere «cancella tutto quello che sta sotto»: ogni sottoraccolta si elenca e si cancella a lotti (niente Cloud
 * Functions sul piano Spark). L'ordine lo decide firestore.rules:
 *  - PRIMA la sessione si segna «in eliminazione» (`deleting`): da lì non si riapre e sotto non si scrive più niente di nuovo, quindi gli
 *    elenchi fatti dopo sono completi. I giocatori la trattano già come eliminata;
 *  - le cancellazioni sotto la sessione passano da `gm(code)`, che legge il documento della sessione: va tolto PER ULTIMO, così dopo un
 *    errore a metà si riprende da dove si era (la sessione resta «in eliminazione»).
 * Un rifiuto ferma tutto: senza il documento i resti non sarebbero più cancellabili.
 */
import { SESSION_MISSING } from './gmSessionBatch';

/** Scritture di un lotto Firestore tenute sotto il limite storico di 500. */
export const DELETE_BATCH_SIZE = 400;
/** Errore di `deleteSessionData` quando chi chiede non è il GM che ha creato la sessione (anche: sessione senza GM). */
export const SESSION_NOT_GM = 'not-gm';

export interface SessionDeletionStore {
    /** Il documento della sessione come lo ha il server, `null` se non c'è. Rifiuta senza rete. */
    read(): Promise<Record<string, unknown> | null>;
    /** Segna la sessione chiusa e «in eliminazione». */
    mark(): Promise<void>;
    /** I documenti di una sottoraccolta (percorso relativo alla sessione, es. `rolls`, `members/u1/gifts`). */
    list(path: string): Promise<{ id: string; data: Record<string, unknown> }[]>;
    /** Cancella in un solo lotto atomico. Percorsi relativi alla sessione; `''` è il documento della sessione. */
    remove(paths: string[]): Promise<void>;
}

/** Per prime le sottoraccolte che il GM cancella solo con le regole di «Elimina sessione»: con regole vecchie ci si ferma qui. */
const SHARED_COLLECTIONS = ['order', 'decks'] as const;
const GM_COLLECTIONS = ['rolls', 'rollSecrets', 'gmRolls', 'gmState'] as const;

const keysOf = (value: unknown): string[] => (value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : []);
const stringsOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []);

async function removeInBatches(store: SessionDeletionStore, paths: string[]) {
    for (let at = 0; at < paths.length; at += DELETE_BATCH_SIZE) await store.remove(paths.slice(at, at + DELETE_BATCH_SIZE));
}

/**
 * Elimina per sempre la sessione e tutto quello che le sta sotto. Solo il GM proprietario (`uid`). Ripetibile: dopo un errore a metà la
 * sessione c'è ancora e un secondo tentativo finisce il lavoro. Le schede dei giocatori non sono nella sessione e non si toccano.
 */
export async function deleteSessionData(uid: string, store: SessionDeletionStore): Promise<void> {
    const session = await store.read();
    if (!session) throw new Error(SESSION_MISSING);
    if (!uid || session.gmUid !== uid) throw new Error(SESSION_NOT_GM);
    if (session.deleting !== true) await store.mark();

    // Chi può avere doni: i membri (anche usciti) e chi è stato tolto ma ha lasciato traccia nel tavolo (un membro tolto non si elenca più)
    const holders = new Set<string>([
        ...(await store.list('members')).map(member => member.id),
        ...stringsOf(session.removedUids),
        ...stringsOf(session.hiddenPlayers),
        ...keysOf(session.manualPlayerInitiatives),
        ...keysOf(session.playerConditions),
        // `minionKey`: `uid:kind:id`
        ...stringsOf(session.hiddenMinions).map(key => key.split(':')[0]),
    ]);
    const shared: string[] = [], owned: string[] = [];
    for (const name of SHARED_COLLECTIONS) shared.push(...(await store.list(name)).map(entry => `${name}/${entry.id}`));
    for (const name of GM_COLLECTIONS) {
        for (const entry of await store.list(name)) {
            owned.push(`${name}/${entry.id}`);
            if ((name === 'rolls' || name === 'rollSecrets') && typeof entry.data.uid === 'string') holders.add(entry.data.uid);
        }
    }
    holders.delete(uid);
    const gifts: string[] = [];
    for (const holder of holders) {
        if (!holder || holder.includes('/')) continue;
        for (const gift of await store.list(`members/${holder}/gifts`)) gifts.push(`members/${holder}/gifts/${gift.id}`);
    }
    // Prima i doni, poi il registro: a un secondo tentativo il registro dice ancora chi può averne
    await removeInBatches(store, gifts);
    await removeInBatches(store, shared);
    await removeInBatches(store, owned);

    // Membri e sessione nell'ultimo lotto, insieme
    const members = (await store.list('members')).map(member => `members/${member.id}`);
    while (members.length >= DELETE_BATCH_SIZE) await store.remove(members.splice(0, DELETE_BATCH_SIZE));
    await store.remove([...members, '']);
}
