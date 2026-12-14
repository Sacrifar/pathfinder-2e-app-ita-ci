/**
 * «Elimina sessione»: che cosa si cancella e in quale ordine. Questo file è la parte pura (le operazioni Firestore sono iniettate);
 * l'adattatore e gli effetti sul dispositivo stanno in `gmSession.ts` (`deleteSession`).
 *
 * Il client non può chiedere «cancella tutto quello che sta sotto»: ogni sottoraccolta si elenca e si cancella a lotti (niente Cloud
 * Functions sul piano Spark). Due vincoli di firestore.rules decidono l'ordine:
 *  - le cancellazioni sotto la sessione passano da `gm(code)`, che legge il documento della sessione: va tolto PER ULTIMO, così un
 *    errore a metà si riprova (senza di lui i resti non sarebbero più cancellabili);
 *  - il tavolo si segna chiuso PRIMA di tutto: i giocatori vedono «sessione chiusa» e non mandano più tiri né pescano carte.
 * I membri spariscono nello stesso lotto del documento della sessione: un giocatore che vede sparire il proprio documento trova la
 * sessione già eliminata, e non legge «il GM ti ha rimosso».
 */
import { SESSION_MISSING } from './gmSessionBatch';

/** Scritture di un lotto Firestore tenute sotto il limite storico di 500. */
export const DELETE_BATCH_SIZE = 400;
/** Errore di `deleteSessionData` quando chi chiede non è il GM che ha creato la sessione (anche: sessione senza GM). */
export const SESSION_NOT_GM = 'not-gm';

export interface SessionDeletionStore {
    /** Il documento della sessione come lo ha il server, `null` se non c'è. Rifiuta senza rete. */
    read(): Promise<Record<string, unknown> | null>;
    /** Segna il tavolo chiuso. */
    close(): Promise<void>;
    /** I documenti di una sottoraccolta (percorso relativo alla sessione, es. `rolls`, `members/u1/gifts`). */
    list(path: string): Promise<{ id: string; data: Record<string, unknown> }[]>;
    /** Cancella in un solo lotto atomico. Percorsi relativi alla sessione; `''` è il documento della sessione. */
    remove(paths: string[]): Promise<void>;
}

/** Sottoraccolte che le regole lasciavano già cancellare al GM. */
const GM_COLLECTIONS = ['rolls', 'rollSecrets', 'gmRolls', 'gmState'] as const;
/** Sottoraccolte che il GM cancella solo con le regole di questo lotto (insieme ai doni dei membri). */
const NEW_RULE_COLLECTIONS = ['order', 'decks'] as const;

const keysOf = (value: unknown): string[] => (value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : []);

async function removeInBatches(store: SessionDeletionStore, paths: string[]) {
    for (let at = 0; at < paths.length; at += DELETE_BATCH_SIZE) await store.remove(paths.slice(at, at + DELETE_BATCH_SIZE));
}

/**
 * Cancellazione che le regole online potrebbero non permettere ancora: un rifiuto lascia quei documenti (orfani, non più leggibili dal
 * tavolo) e non blocca l'eliminazione della sessione. Ogni altro errore (rete) la ferma.
 */
async function removeIfRulesAllow(store: SessionDeletionStore, paths: string[]) {
    try { await removeInBatches(store, paths); } catch (e) {
        if ((e as { code?: string } | null)?.code !== 'permission-denied') throw e;
        console.warn('Session documents left behind (Firestore rules not updated yet):', paths.length, e);
    }
}

/**
 * Elimina per sempre la sessione e tutto quello che le sta sotto. Solo il GM proprietario (`uid`). Ripetibile: dopo un errore a metà la
 * sessione c'è ancora (chiusa) e un secondo tentativo finisce il lavoro. Le schede dei giocatori non sono nella sessione e non si toccano.
 */
export async function deleteSessionData(uid: string, store: SessionDeletionStore): Promise<void> {
    const session = await store.read();
    if (!session) throw new Error(SESSION_MISSING);
    if (!uid || session.gmUid !== uid) throw new Error(SESSION_NOT_GM);
    if (session.closed !== true) await store.close();

    // Chi può avere doni: i membri (anche usciti) e chi è stato tolto ma ha lasciato traccia nel tavolo (un membro tolto non si elenca più)
    const holders = new Set<string>([
        ...(await store.list('members')).map(member => member.id),
        ...(Array.isArray(session.hiddenPlayers) ? session.hiddenPlayers.filter((id): id is string => typeof id === 'string') : []),
        ...keysOf(session.manualPlayerInitiatives),
        ...keysOf(session.playerConditions),
    ]);
    const owned: string[] = [];
    for (const name of GM_COLLECTIONS) {
        for (const entry of await store.list(name)) {
            owned.push(`${name}/${entry.id}`);
            if (name === 'rolls' && typeof entry.data.uid === 'string') holders.add(entry.data.uid);
        }
    }
    holders.delete(uid);
    const gifts: string[] = [];
    for (const holder of holders) {
        if (!holder || holder.includes('/')) continue;
        for (const gift of await store.list(`members/${holder}/gifts`)) gifts.push(`members/${holder}/gifts/${gift.id}`);
    }
    // Prima i doni, poi il registro: a un secondo tentativo il registro dice ancora chi può averne
    await removeIfRulesAllow(store, gifts);
    await removeInBatches(store, owned);
    for (const name of NEW_RULE_COLLECTIONS) await removeIfRulesAllow(store, (await store.list(name)).map(entry => `${name}/${entry.id}`));

    // Riletti adesso: chi è entrato nel frattempo non resta orfano. Membri e sessione nell'ultimo lotto, insieme
    const members = (await store.list('members')).map(member => `members/${member.id}`);
    while (members.length >= DELETE_BATCH_SIZE) await store.remove(members.splice(0, DELETE_BATCH_SIZE));
    await store.remove([...members, '']);
}
