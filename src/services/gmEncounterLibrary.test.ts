import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GMEncounter } from '../utils/gmEncounterLibrary';

const h = vi.hoisted(() => ({
    docs: new Map<string, Record<string, unknown>>(),
    failSet: false,
    failGet: false,
    auth: { currentUser: null as null | { uid: string } },
}));

vi.mock('firebase/firestore', () => ({
    collection: (_db: unknown, ...p: string[]) => p.join('/'),
    doc: (_db: unknown, ...p: string[]) => p.join('/'),
    setDoc: vi.fn(async (ref: string, data: Record<string, unknown>) => {
        if (h.failSet) throw new Error('offline');
        h.docs.set(ref, data);
    }),
    getDocsFromServer: vi.fn(async (coll: string) => {
        if (h.failGet) throw new Error('offline');
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        return { forEach: (cb: (d: { id: string; data: () => unknown }) => void) => entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => v })) };
    }),
}));
vi.mock('./firebase', () => ({ auth: h.auth, db: {} }));

// Import statici dopo i vi.mock (sollevati da vitest): con isolate:false src/testSetup.ts rivaluta il servizio prima di un file con mock,
// quindi vede il finto ./firebase senza vi.resetModules() (che svuoterebbe anche il dataset di gioco: B558). Le utils non importano
// firebase e restano in cache: servizio e test ne condividono la stessa istanza.
import {
    _resetGMEncountersSyncForTests, clearLocalGMEncounters, flushGMEncountersCloud, notifyGMEncountersChanged,
    syncGMEncountersThrottled, syncGMEncountersWithCloud,
} from './gmEncounterLibrary';
import { GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters, saveGMEncounters, updateEncounter } from '../utils/gmEncounterLibrary';
import { dismissSheetConflict, getSheetConflict } from '../utils/characterStorage';
import { GM_ENCOUNTER_OWNER_KEY, GM_ENCOUNTERS_SYNCED_EVENT, loadEncounterTombstones } from '../utils/gmEncounterLibrarySync';

const enc = (id: string, updatedAt: number, name = id): GMEncounter => ({ id, name, creatures: [], hazards: [], createdAt: 1, updatedAt });
const cloudDoc = (e: GMEncounter) => ({ id: e.id, encounter: e, createdAt: e.createdAt, updatedAt: e.updatedAt, deleted: false });
const path = (uid: string, id: string) => `users/${uid}/gmEncounters/${id}`;
const localIds = () => loadGMEncounters().map(e => e.id);

describe('gmEncounterLibrary (cloud)', () => {
    let storage: Map<string, string>;
    beforeEach(() => {
        h.docs.clear(); h.failSet = false; h.failGet = false; h.auth.currentUser = { uid: 'gm1' };
        vi.clearAllMocks();
        storage = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => { storage.set(k, v); },
            removeItem: (k: string) => { storage.delete(k); },
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn() });
        _resetGMEncountersSyncForTests();
    });
    afterEach(() => {
        while (getSheetConflict()) dismissSheetConflict();
        _resetGMEncountersSyncForTests();
        vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
    });

    it.each([2, 6])('QA29 ter quota, ricarica e modifica di un’altra voce con data remota %i', async time => {
        const start = [enc('a', 1), enc('b', 1)];
        saveGMEncounters(start);
        await syncGMEncountersWithCloud();
        h.docs.set(path('gm1', 'a'), cloudDoc({ ...start[0], updatedAt: time, name: 'Remoto' }));
        const first = [{ ...start[0], updatedAt: 3, name: 'Locale' }, start[1]];
        const write = localStorage.setItem;
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === GM_ENCOUNTER_LIBRARY_KEY && storage.has('pf2e-sync-base-encounters') || key === 'pf2e-sync-mark-encounters') {
                throw new DOMException('pieno', 'QuotaExceededError');
            }
            write(key, value);
        });
        expect(saveGMEncounters(first)).toBe(true);
        notifyGMEncountersChanged(start, first);
        expect(storage.has('pf2e-sync-mark-encounters')).toBe(false);
        expect(storage.has('pf2e-sync-base-encounters')).toBe(false);
        vi.stubGlobal('localStorage', { ...localStorage, setItem: write });
        const next = [first[0], { ...start[1], updatedAt: 4, name: 'Secondo' }];
        saveGMEncounters(next);
        notifyGMEncountersChanged(first, next);
        await syncGMEncountersWithCloud();
        expect(getSheetConflict()?.copies?.map(c => c.row.name)).toEqual([time === 6 ? 'Locale' : 'Remoto']);
    });

    it('QA29 ter una seconda modifica della stessa voce non promuove la prima a originale', async () => {
        const start = [enc('a', 1)];
        saveGMEncounters(start);
        await syncGMEncountersWithCloud();
        const first = [{ ...start[0], updatedAt: 2, name: 'Mai inviata' }];
        saveGMEncounters(first);
        notifyGMEncountersChanged(start, first);
        storage.delete('pf2e-sync-mark-encounters');
        storage.delete('pf2e-sync-base-encounters');
        vi.stubGlobal('localStorage', { ...localStorage });
        const next = [{ ...first[0], updatedAt: 3, name: 'Seconda' }];
        saveGMEncounters(next);
        notifyGMEncountersChanged(first, next);
        expect(storage.get('pf2e-sync-mark-encounters')).toBeUndefined();
    });

    it('QA29 bis eliminazione di un incontro già visto con data futura', async () => {
        const row = enc('a', Date.now() + 600000);
        saveGMEncounters([row]);
        await syncGMEncountersWithCloud();
        saveGMEncounters([]);
        notifyGMEncountersChanged([row], []);
        await syncGMEncountersWithCloud();
        expect(localIds()).toEqual([]);
        expect(h.docs.get(path('gm1', 'a'))?.deleted).toBe(true);
    });

    it('QA29 bis incontro modificato prima del primo giro', async () => {
        const row = enc('a', 1);
        h.docs.set(path('gm1', 'a'), cloudDoc(row));
        const next = [enc('a', 2, 'Ponte')];
        saveGMEncounters(next);
        notifyGMEncountersChanged([row], next);
        await syncGMEncountersWithCloud();
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 bis modifica locale di un incontro dopo lo scarto della base', async () => {
        saveGMEncounters([enc('a', 1)]);
        await syncGMEncountersWithCloud();
        storage.delete('pf2e-sync-base-encounters');
        saveGMEncounters([enc('a', 2, 'Ponte')]);
        await syncGMEncountersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))?.encounter).toMatchObject({ name: 'Ponte' });
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 bis incontro rinominato mentre il primo invio attende la risposta', async () => {
        saveGMEncounters([enc('a', 1, 'Guado')]);
        await syncGMEncountersWithCloud();
        const { setDoc } = await import('firebase/firestore');
        vi.mocked(setDoc).mockImplementationOnce(async (ref, data) => {
            h.docs.set(String(ref), data as Record<string, unknown>);
            saveGMEncounters([enc('a', 3, 'Guado')]);
        });
        saveGMEncounters([enc('a', 2, 'Ponte')]);
        await syncGMEncountersWithCloud();
        await syncGMEncountersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))?.encounter).toMatchObject({ name: 'Guado' });
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 a pari data resta Ponte', async () => {
        saveGMEncounters([enc('a', 50, 'Ponte')]);
        h.docs.set(path('gm1', 'a'), cloudDoc(enc('a', 50, 'Imboscata')));
        await syncGMEncountersWithCloud();
        expect(loadGMEncounters()[0].name).toBe('Ponte');
    });

    it('QA29 ter a pari data non conferma Ponte come base prima di averlo inviato', async () => {
        saveGMEncounters([enc('a', 50, 'Ponte')]);
        h.docs.set(path('gm1', 'a'), cloudDoc(enc('a', 50, 'Imboscata')));
        await syncGMEncountersWithCloud();
        const saved = JSON.parse(storage.get('pf2e-sync-base-encounters') ?? '{"rows":[]}');
        if (saved.rows.length) expect(saved.rows[0]).toEqual(h.docs.get(path('gm1', 'a'))?.encounter);
        expect(loadGMEncounters()[0].name).toBe('Ponte');
    });

    it('QA29 con orologio indietro la rinomina arriva sul server', async () => {
        const row = enc('a', 50, 'Imboscata');
        h.docs.set(path('gm1', 'a'), cloudDoc(row));
        saveGMEncounters(updateEncounter([row], 'a', { ...row, name: 'Ponte' }, 10)!);
        await syncGMEncountersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))?.encounter).toMatchObject({ name: 'Ponte', updatedAt: 51 });
    });

    it('QA29 più conflitti GM hanno un solo avviso con entrambe le copie recuperabili', async () => {
        saveGMEncounters(['a', 'b'].map(id => enc(id, 50, 'Ponte')));
        for (const id of ['a', 'b']) h.docs.set(path('gm1', id), cloudDoc(enc(id, 40, 'Imboscata')));
        await syncGMEncountersWithCloud();
        expect(getSheetConflict()).toMatchObject({ copies: [
            { group: 'encounters', row: { id: 'a', name: 'Imboscata' } },
            { group: 'encounters', row: { id: 'b', name: 'Imboscata' } },
        ] });
        dismissSheetConflict();
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29: nome e note modificati su dispositivi diversi sopravvivono insieme', async () => {
        saveGMEncounters([enc('a', 1)]);
        await syncGMEncountersWithCloud();
        h.docs.set(path('gm1', 'a'), cloudDoc(enc('a', 3, 'Ponte')));
        saveGMEncounters([{ ...enc('a', 2), notes: 'agguato' }]);
        await syncGMEncountersWithCloud();
        expect(loadGMEncounters()[0]).toMatchObject({ name: 'Ponte', notes: 'agguato' });
        expect(h.docs.get(path('gm1', 'a'))?.encounter).toMatchObject({ name: 'Ponte', notes: 'agguato' });
        expect(await syncGMEncountersWithCloud()).toEqual({ uploaded: 0, downloaded: false });
    });

    it('senza account non fa nulla', async () => {
        h.auth.currentUser = null;
        saveGMEncounters([enc('a', 5)]);
        expect(await syncGMEncountersWithCloud()).toBeNull();
        expect(h.docs.size).toBe(0);
        expect(syncGMEncountersThrottled()).toBeNull();
    });

    it('un incontro preparato su un computer si trova sull\'altro: il locale sale, il cloud scende', async () => {
        saveGMEncounters([enc('a', 5, 'Imboscata')]);
        expect(await syncGMEncountersWithCloud()).toEqual({ uploaded: 1, downloaded: false });
        expect(h.docs.get(path('gm1', 'a'))).toMatchObject({ id: 'a', deleted: false, updatedAt: 5 });

        // secondo computer: archivio vuoto, stesso account
        storage.clear();
        const result = await syncGMEncountersWithCloud();
        expect(result).toEqual({ uploaded: 0, downloaded: true });
        expect(loadGMEncounters().map(e => [e.id, e.name])).toEqual([['a', 'Imboscata']]);
        expect(window.dispatchEvent).toHaveBeenCalled();
        expect((vi.mocked(window.dispatchEvent).mock.calls[0][0] as Event).type).toBe(GM_ENCOUNTERS_SYNCED_EVENT);
    });

    it('un incontro eliminato qui diventa una lapide nel cloud e sparisce dall\'altro computer', async () => {
        h.docs.set(path('gm1', 'a'), cloudDoc(enc('a', 5)));
        h.docs.set(path('gm1', 'b'), cloudDoc(enc('b', 5)));
        saveGMEncounters([enc('a', 5), enc('b', 5)]);
        notifyGMEncountersChanged([enc('a', 5), enc('b', 5)], [enc('b', 5)]);
        saveGMEncounters([enc('b', 5)]);
        expect(Object.keys(loadEncounterTombstones())).toEqual(['a']);
        await syncGMEncountersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))).toMatchObject({ deleted: true });

        storage.clear();
        saveGMEncounters([enc('a', 5)]); // l'altro computer aveva ancora la vecchia copia
        await syncGMEncountersWithCloud();
        expect(localIds()).toEqual(['b']);
    });

    it('un account diverso non eredita gli incontri locali di quello di prima', async () => {
        saveGMEncounters([enc('a', 5)]);
        await syncGMEncountersWithCloud();
        expect(storage.get(GM_ENCOUNTER_OWNER_KEY)).toBe('gm1');
        h.auth.currentUser = { uid: 'gm2' };
        await syncGMEncountersWithCloud();
        expect(localIds()).toEqual([]);
        expect(h.docs.has(path('gm2', 'a'))).toBe(false);
        expect(h.docs.has(path('gm1', 'a'))).toBe(true);
    });

    it('un documento rovinato nel cloud viene saltato senza fermare il resto', async () => {
        h.docs.set(path('gm1', 'bad'), { id: 'bad', encounter: { name: '' }, deleted: false });
        h.docs.set(path('gm1', 'ok'), cloudDoc(enc('ok', 3)));
        await syncGMEncountersWithCloud();
        expect(localIds()).toEqual(['ok']);
    });

    it('rete assente: la lettura fallisce e il locale resta intatto; il flush finale rifiuta', async () => {
        saveGMEncounters([enc('a', 5)]);
        h.failGet = true;
        await expect(syncGMEncountersWithCloud()).rejects.toThrow('offline');
        expect(localIds()).toEqual(['a']);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        await expect(flushGMEncountersCloud()).rejects.toThrow('offline');
        expect(localIds()).toEqual(['a']);
    });

    it('un archivio vuoto senza lapidi salta il flush (nessuna richiesta)', async () => {
        await flushGMEncountersCloud();
        expect(h.docs.size).toBe(0);
    });

    it('un archivio locale illeggibile non si sovrascrive: la sincronizzazione non fa nulla', async () => {
        storage.set(GM_ENCOUNTER_LIBRARY_KEY, 'not json');
        h.docs.set(path('gm1', 'a'), cloudDoc(enc('a', 5)));
        expect(await syncGMEncountersWithCloud()).toBeNull();
        expect(storage.get(GM_ENCOUNTER_LIBRARY_KEY)).toBe('not json');
        expect(h.docs.get(path('gm1', 'a'))).toMatchObject({ deleted: false });
    });

    it('il primo salvataggio con un account scrive il proprietario: un altro account non eredita gli incontri anche se la prima sincronizzazione non e\' riuscita', async () => {
        saveGMEncounters([enc('a', 5)]);
        notifyGMEncountersChanged([], [enc('a', 5)]);
        expect(storage.get(GM_ENCOUNTER_OWNER_KEY)).toBe('gm1');
        h.auth.currentUser = { uid: 'gm2' };
        await syncGMEncountersWithCloud();
        expect(localIds()).toEqual([]);
        expect(h.docs.has(path('gm2', 'a'))).toBe(false);
    });

    it('incontri preparati senza account (nessun proprietario): il primo account che accede li riceve, come il bestiario', async () => {
        h.auth.currentUser = null;
        saveGMEncounters([enc('a', 5)]);
        notifyGMEncountersChanged([], [enc('a', 5)]);
        expect(storage.has(GM_ENCOUNTER_OWNER_KEY)).toBe(false);
        h.auth.currentUser = { uid: 'gm2' };
        await syncGMEncountersWithCloud();
        expect(h.docs.get(path('gm2', 'a'))).toMatchObject({ deleted: false });
        expect(storage.get(GM_ENCOUNTER_OWNER_KEY)).toBe('gm2');
    });

    it('un errore su un incontro non impedisce l\'invio delle lapidi; l\'errore si rilancia per riprovare', async () => {
        saveGMEncounters([enc('a', 5), enc('b', 5)]);
        notifyGMEncountersChanged([enc('gone', 1), enc('a', 5), enc('b', 5)], [enc('a', 5), enc('b', 5)]);
        const { setDoc } = await import('firebase/firestore');
        vi.mocked(setDoc).mockImplementationOnce(async () => { throw new Error('rifiutato'); });
        await expect(syncGMEncountersWithCloud()).rejects.toThrow('rifiutato');
        expect(h.docs.get(path('gm1', 'gone'))).toMatchObject({ deleted: true });
        expect(h.docs.get(path('gm1', 'b'))).toMatchObject({ deleted: false });
        expect(h.docs.has(path('gm1', 'a'))).toBe(false);
    });

    it('clearLocal scarta incontri, lapidi e proprietario senza caricare cancellazioni', async () => {
        saveGMEncounters([enc('a', 5)]);
        await syncGMEncountersWithCloud();
        clearLocalGMEncounters();
        expect(localIds()).toEqual([]);
        expect(storage.has(GM_ENCOUNTER_OWNER_KEY)).toBe(false);
        expect(h.docs.get(path('gm1', 'a'))).toMatchObject({ deleted: false });
    });
});
