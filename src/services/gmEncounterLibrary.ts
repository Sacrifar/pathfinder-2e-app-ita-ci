import { collection, doc, getDocsFromServer, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase';
import { archiveIsCurrent, gmConfirmed, gmReceipt } from '../utils/archiveSession';
import { reportConflictCopy } from '../utils/characterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY, readGMEncounters, saveGMEncounters, type GMEncounter } from '../utils/gmEncounterLibrary';
import {
    applyLocalEncounterChangeToTombstones, GM_ENCOUNTER_OWNER_KEY, GM_ENCOUNTER_TOMBSTONES_KEY, GM_ENCOUNTERS_SYNCED_EVENT,
    loadEncounterTombstones, mergeEncounterLibrary, parseCloudEncounterDocs, saveEncounterTombstones,
} from '../utils/gmEncounterLibrarySync';
import { forgetFailedCustomKey } from '../utils/safeStorage';
import { boundedWrite, CloudWriteTimeoutError, createCloudSync } from './cloudSyncEngine';
import { confirmGMRows, gmSyncFields } from './gmSyncFields';
import { clearSyncBases, rememberGMOriginals, saveSyncBases } from '../utils/syncBases';

/**
 * Gli incontri preparati di un account GM stanno in users/{uid}/gmEncounters/{encounterId}, un documento per incontro
 * (coperto dalla regola gia' presente users/{uid}/**, solo il proprietario). localStorage resta la copia di lavoro e il ripiego
 * senza account o senza rete. Stesso schema del bestiario (`gmMonstersCloud`): fusione per id con lapidi.
 */
const COLLECTION = 'gmEncounters';

export interface GMEncountersSyncResult {
    uploaded: number;
    downloaded: boolean;
}

function clean<T>(data: T): T {
    return JSON.parse(JSON.stringify(data)) as T;
}

function readOwner(): string | null {
    try { return localStorage.getItem(GM_ENCOUNTER_OWNER_KEY); } catch { return null; }
}

function writeOwner(uid: string): void {
    try { localStorage.setItem(GM_ENCOUNTER_OWNER_KEY, uid); } catch { /* senza archivio resta solo la sessione */ }
}

/** Scarta gli incontri locali (senza caricare cancellazioni) e avvisa la schermata. */
function discardLocal(): void {
    clearSyncBases('encounters');
    // B607: see clearLocalGMMonsters (a retry must not bring back what the previous account had).
    forgetFailedCustomKey(GM_ENCOUNTER_LIBRARY_KEY);
    forgetFailedCustomKey(GM_ENCOUNTER_TOMBSTONES_KEY);
    try {
        localStorage.removeItem(GM_ENCOUNTER_LIBRARY_KEY);
        localStorage.removeItem(GM_ENCOUNTER_TOMBSTONES_KEY);
    } catch { /* niente da scartare */ }
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_ENCOUNTERS_SYNCED_EVENT));
}

async function downloadEncounters(uid: string) {
    const snapshot = await getDocsFromServer(collection(db, 'users', uid, COLLECTION));
    const docs: Array<{ id: string; data: unknown }> = [];
    snapshot.forEach(d => docs.push({ id: d.id, data: d.data() }));
    return parseCloudEncounterDocs(docs);
}

export const encounterRecovery = {
    key: GM_ENCOUNTER_LIBRARY_KEY, tombstones: GM_ENCOUNTER_TOMBSTONES_KEY, event: GM_ENCOUNTERS_SYNCED_EVENT,
    readable: () => readGMEncounters().ok,
    async download(uid: string) {
        const { encounters, tombstones } = await downloadEncounters(uid);
        return { rows: encounters, tombstones };
    },
};

/**
 * Sincronizzazione in due sensi, prima il locale. L'archivio locale si rilegge subito dopo la lettura del cloud, cosi' le modifiche
 * fatte durante la richiesta si fondono e non si perdono. Incontri solo qui (primo accesso, modifiche offline) vanno su; incontri solo
 * nel cloud (un altro computer) si scaricano. Senza utente non fa nulla.
 * Gli incontri locali appartengono all'ultimo account che li ha sincronizzati: se ora c'e' un altro account non si caricano sul suo.
 */
async function syncEncounters(isStale: () => boolean, user?: User | null): Promise<GMEncountersSyncResult | null> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) return null;
    const owner = readOwner();
    if (owner && owner !== activeUser.uid) discardLocal();
    const cloud = await downloadEncounters(activeUser.uid);
    if (isStale()) return null;

    const loaded = readGMEncounters();
    if (!loaded.ok) return null; // mai sovrascrivere un archivio che non si riesce a leggere
    const merged = mergeEncounterLibrary({ encounters: loaded.encounters, tombstones: loadEncounterTombstones() }, cloud,
        gmSyncFields<GMEncounter>('encounters', activeUser.uid, gmConfirmed(GM_ENCOUNTER_LIBRARY_KEY, activeUser.uid),
            (name, row) => reportConflictCopy(name, { group: 'encounters', row })));
    writeOwner(activeUser.uid);

    let downloaded = false;
    if (merged.changedLocal && saveGMEncounters(merged.encounters, false) && saveEncounterTombstones(merged.tombstones, false)) downloaded = true;

    // Un errore su una voce non ferma le altre (le lapidi partono comunque); alla fine il primo errore si rilancia, cosi' si riprova.
    const { confirm, unchanged } = gmReceipt(GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTER_TOMBSTONES_KEY, activeUser.uid);
    let uploaded = 0;
    const sent: GMEncounter[] = [];
    // Una scrittura che non si chiude in tempo (offline) ferma anche le successive: aspetterebbero tutte il loro timeout, una dopo l'altra.
    let firstError: unknown;
    let timedOut = false;
    const attempt = async (path: string, data: unknown, write: () => Promise<void>): Promise<void> => {
        if (timedOut) return;
        try {
            await boundedWrite(`users/${activeUser.uid}/${COLLECTION}/${path}`, data, write);
            uploaded++;
        } catch (error) {
            if (error instanceof CloudWriteTimeoutError) timedOut = true;
            if (firstError === undefined) firstError = error ?? new Error('upload failed');
        }
    };
    for (const encounter of merged.uploadEncounters) {
        if (isStale() || !unchanged()) return null;
        const data = clean({ id: encounter.id, encounter, createdAt: encounter.createdAt, updatedAt: encounter.updatedAt, deleted: false });
        const before = uploaded;
        await attempt(encounter.id, data, () => setDoc(doc(db, 'users', activeUser.uid, COLLECTION, encounter.id), data));
        if (uploaded > before) sent.push(encounter);
        if (!isStale() && !unchanged()) {
            saveSyncBases('encounters', activeUser.uid, sent, true);
            if (firstError !== undefined) throw firstError;
            return null;
        }
    }
    for (const { id, deletedAt } of merged.uploadTombstones) {
        if (isStale() || !unchanged()) return null;
        const data = { id, deleted: true, deletedAt, updatedAt: deletedAt };
        await attempt(id, data, () => setDoc(doc(db, 'users', activeUser.uid, COLLECTION, id), data));
    }
    if (isStale()) return null;
    if (downloaded && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_ENCOUNTERS_SYNCED_EVENT));
    if (firstError !== undefined) throw firstError;
    if ((!merged.changedLocal || downloaded) && unchanged()) {
        confirmGMRows('encounters', activeUser.uid, merged.encounters, cloud.encounters, confirm);
    }
    return { uploaded, downloaded };
}

const engine = createCloudSync<GMEncountersSyncResult>(syncEncounters);

export const syncGMEncountersWithCloud = engine.sync;
/** Apertura della scheda / accesso / ritorno in primo piano: salta se dentro la finestra di attesa, salvo `force`. */
export const syncGMEncountersThrottled = engine.throttled;
/** Svuota il lavoro in sospeso prima dell'uscita dall'account; un ultimo invio fallito rifiuta, cosi' chi chiama tiene account e dati locali. */
export async function flushGMEncountersCloud(): Promise<void> {
    const loaded = readGMEncounters();
    if (!loaded.ok || (loaded.encounters.length === 0 && Object.keys(loadEncounterTombstones()).length === 0)) return;
    await engine.flush();
}

/**
 * Da chiamare dopo ogni modifica locale (nuovo, modifica, eliminazione, importazione): registra le lapidi e poi invia (con attesa e nuovi tentativi).
 * Con un account collegato e nessun proprietario ancora scritto, il proprietario e' scritto qui (al primo salvataggio), cosi' gli incontri
 * di un account non passano a un altro anche se la prima sincronizzazione non e' mai riuscita. Senza account (incontri preparati offline)
 * il proprietario resta vuoto e il primo account che accede li riceve, come il bestiario.
 */
export function notifyGMEncountersChanged(previous: readonly GMEncounter[], next: readonly GMEncounter[]): void {
    if (!archiveIsCurrent()) return;
    saveEncounterTombstones(applyLocalEncounterChangeToTombstones(previous, next, loadEncounterTombstones()));
    const signedIn = auth.currentUser;
    if (signedIn) rememberGMOriginals('encounters', signedIn.uid, previous, next);
    if (signedIn && !readOwner()) writeOwner(signedIn.uid);
    engine.notifyChanged();
}

/** Scarta gli incontri locali dell'account precedente senza caricare le cancellazioni. */
export function clearLocalGMEncounters(memoryOnly = false): void {
    engine.reset();
    if (memoryOnly) {
        forgetFailedCustomKey(GM_ENCOUNTER_LIBRARY_KEY);
        forgetFailedCustomKey(GM_ENCOUNTER_TOMBSTONES_KEY);
        return;
    }
    discardLocal();
    try { localStorage.removeItem(GM_ENCOUNTER_OWNER_KEY); } catch { /* niente da togliere */ }
}

/** Aiuto per i test. */
export function _resetGMEncountersSyncForTests(): void {
    engine.reset();
}
