import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';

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
    getDocFromServer: vi.fn(async (ref: string) => {
        if (h.failGet) throw new Error('offline');
        const data = h.docs.get(ref);
        return { exists: () => data !== undefined, data: () => data };
    }),
    getDocsFromServer: vi.fn(async (coll: string) => {
        if (h.failGet) throw new Error('offline');
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        return { forEach: (cb: (d: { id: string; data: () => unknown }) => void) => entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => v })) };
    }),
}));
vi.mock('./firebase', () => ({ auth: h.auth, db: {} }));

import {
    _resetGMMonstersSyncForTests, clearLocalGMMonsters, flushGMMonstersCloud, notifyGMMonstersChanged,
    syncGMMonstersThrottled, syncGMMonstersWithCloud,
} from './gmMonstersCloud';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import { applyImport } from '../utils/gmEncounterLibraryBackup';
import { dismissSheetConflict, getSheetConflict } from '../utils/characterStorage';
import { _resetSafeStorageForTests, retryCustomSaves } from '../utils/safeStorage';
import { GM_MONSTER_TOMBSTONES_KEY, GM_MONSTERS_SYNCED_EVENT, loadMonsterTombstones } from '../utils/gmMonsterSync';

const monster = (id: string, updatedAt?: number, name = id): GMMonster => ({ ...createGMMonster(), id, name, ...(updatedAt === undefined ? {} : { updatedAt }) });
const cloudDoc = (m: GMMonster) => ({ id: m.id, monster: m, updatedAt: m.updatedAt ?? 0, deleted: false });
const path = (uid: string, id: string) => `users/${uid}/gmMonsters/${id}`;
const localIds = () => loadGMMonsters().monsters.map(m => m.id);

describe('gmMonstersCloud', () => {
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
        _resetGMMonstersSyncForTests();
    });
    afterEach(() => {
        while (getSheetConflict()) dismissSheetConflict();
        _resetGMMonstersSyncForTests();
        vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
    });

    it.each([2, 6])('QA29 ter quota, ricarica e modifica di un’altra voce con data remota %i', async time => {
        const start = [monster('a', 1), monster('b', 1)];
        saveGMMonsters(start);
        await syncGMMonstersWithCloud();
        h.docs.set(path('gm1', 'a'), cloudDoc({ ...start[0], updatedAt: time, name: 'Remoto' }));
        const first = [{ ...start[0], updatedAt: 3, name: 'Locale' }, start[1]];
        const write = localStorage.setItem;
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === GM_MONSTERS_KEY && storage.has('pf2e-sync-base-monsters') || key === 'pf2e-sync-mark-monsters') {
                throw new DOMException('pieno', 'QuotaExceededError');
            }
            write(key, value);
        });
        expect(saveGMMonsters(first)).toBe(true);
        notifyGMMonstersChanged(start, first);
        expect(storage.has('pf2e-sync-mark-monsters')).toBe(false);
        expect(storage.has('pf2e-sync-base-monsters')).toBe(false);
        vi.stubGlobal('localStorage', { ...localStorage, setItem: write });
        const next = [first[0], { ...start[1], updatedAt: 4, name: 'Secondo' }];
        saveGMMonsters(next);
        notifyGMMonstersChanged(first, next);
        await syncGMMonstersWithCloud();
        expect(getSheetConflict()?.copies?.map(c => c.row.name)).toEqual([time === 6 ? 'Locale' : 'Remoto']);
    });

    it('QA29 ter una seconda modifica della stessa voce non promuove la prima a originale', async () => {
        const start = [monster('a', 1)];
        saveGMMonsters(start);
        await syncGMMonstersWithCloud();
        const first = [{ ...start[0], updatedAt: 2, name: 'Mai inviata' }];
        saveGMMonsters(first);
        notifyGMMonstersChanged(start, first);
        storage.delete('pf2e-sync-mark-monsters');
        storage.delete('pf2e-sync-base-monsters');
        vi.stubGlobal('localStorage', { ...localStorage });
        const next = [{ ...first[0], updatedAt: 3, name: 'Seconda' }];
        saveGMMonsters(next);
        notifyGMMonstersChanged(first, next);
        expect(storage.get('pf2e-sync-mark-monsters')).toBeUndefined();
    });

    it('QA29 bis eliminazione di un mostro già visto con data futura', async () => {
        const row = monster('a', Date.now() + 600000);
        saveGMMonsters([row]);
        await syncGMMonstersWithCloud();
        saveGMMonsters([]);
        notifyGMMonstersChanged([row], []);
        await syncGMMonstersWithCloud();
        expect(localIds()).toEqual([]);
        expect(h.docs.get(path('gm1', 'a'))?.deleted).toBe(true);
    });

    it('QA29 bis mostro modificato prima del primo giro', async () => {
        const row = monster('a', 1);
        h.docs.set(path('gm1', 'a'), cloudDoc(row));
        const next = [monster('a', 2, 'Orco')];
        saveGMMonsters(next);
        notifyGMMonstersChanged([row], next);
        await syncGMMonstersWithCloud();
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 bis modifica locale di un mostro escluso dalla base senza avviso', async () => {
        const rows = Array.from({ length: 200 }, (_, i) => ({ ...monster(String(i), 5), hpNote: 'resistenza '.repeat(50) }));
        saveGMMonsters(rows);
        await syncGMMonstersWithCloud();
        const kept = JSON.parse(storage.get('pf2e-sync-base-monsters')!).rows as GMMonster[];
        const excluded = rows.find(m => !kept.some(k => k.id === m.id))!;
        expect(excluded).toBeDefined();
        saveGMMonsters(rows.map(m => m === excluded ? { ...m, name: 'Orco', updatedAt: 6 } : m));
        await syncGMMonstersWithCloud();
        expect(h.docs.get(path('gm1', excluded.id))?.monster).toMatchObject({ name: 'Orco' });
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 bis modifica durante la risposta del bestiario, da Orco a Lupo e di nuovo Orco', async () => {
        saveGMMonsters([monster('a', 1, 'Orco')]);
        await syncGMMonstersWithCloud();
        const { setDoc } = await import('firebase/firestore');
        vi.mocked(setDoc).mockImplementationOnce(async (ref, data) => {
            h.docs.set(String(ref), data as Record<string, unknown>);
            saveGMMonsters([monster('a', 3, 'Orco')]);
        });
        saveGMMonsters([monster('a', 2, 'Lupo')]);
        await syncGMMonstersWithCloud();
        await syncGMMonstersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))?.monster).toMatchObject({ name: 'Orco' });
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29 chiavi riordinate dal server, nessun conflitto senza base', async () => {
        const rows = Array.from({ length: 30 }, (_, i) => ({
            ...monster(String(i), 5), attacks: [{ name: 'Ascia', bonus: 9, damage: '1d8', traits: '' }],
        }));
        saveGMMonsters(rows);
        for (const row of loadGMMonsters().monsters) {
            const reversed = JSON.parse(JSON.stringify(row, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
                ? Object.fromEntries(Object.entries(v).reverse()) : v));
            h.docs.set(path('gm1', row.id), cloudDoc(reversed));
        }
        await syncGMMonstersWithCloud();
        expect(getSheetConflict()).toBeNull();
    });

    it('QA29: nome e PF modificati su dispositivi diversi sopravvivono insieme', async () => {
        const initial = monster('a', 1);
        saveGMMonsters([initial]);
        await syncGMMonstersWithCloud();
        h.docs.set(path('gm1', 'a'), cloudDoc({ ...initial, hp: 18, updatedAt: 2 }));
        saveGMMonsters([monster('a', 3, 'Orco')]);
        await syncGMMonstersWithCloud();
        expect(loadGMMonsters().monsters[0]).toMatchObject({ name: 'Orco', hp: 18 });
        expect(h.docs.get(path('gm1', 'a'))?.monster).toMatchObject({ name: 'Orco', hp: 18 });
        expect(await syncGMMonstersWithCloud()).toEqual({ uploaded: 0, downloaded: false });
    });

    it('does nothing without a user: the local Bestiary keeps working', async () => {
        h.auth.currentUser = null;
        saveGMMonsters([monster('a')]);
        expect(await syncGMMonstersWithCloud()).toBeNull();
        expect(syncGMMonstersThrottled({ force: true })).toBeNull();
        notifyGMMonstersChanged([], [monster('a')]);
        expect(localIds()).toEqual(['a']);
        expect(h.docs.size).toBe(0);
    });

    it('first login migrates every local monster to the cloud, keeping them all (no duplicates on a second sync)', async () => {
        const local = ['Unnamed monster', 'Unnamed monster', 'Unnamed monster', 'Goblin A', 'Orco B'].map((name, i) => monster(`m${i}`, undefined, name));
        saveGMMonsters(local);
        const first = await syncGMMonstersWithCloud();
        expect(first).toEqual({ uploaded: 5, downloaded: false });
        expect([...h.docs.keys()].sort()).toEqual(local.map(m => path('gm1', m.id)).sort());
        expect(loadGMMonsters().monsters).toEqual(local);
        const second = await syncGMMonstersWithCloud();
        expect(second).toEqual({ uploaded: 0, downloaded: false });
        expect(h.docs.size).toBe(5);
    });

    it('campi aggiuntivi nel vecchio archivio locale non mandano elenchi annidati al server', async () => {
        const vecchio = { ...monster('a', 5), extra: { righe: [[1], []] } };
        saveGMMonsters([vecchio]);
        await syncGMMonstersWithCloud();
        expect(h.docs.get(path('gm1', 'a'))!.monster).not.toHaveProperty('extra.righe', [[1], []]);
        storage.clear();
        await syncGMMonstersWithCloud();
        expect(loadGMMonsters().monsters).toEqual([vecchio]);
    });

    it('another browser of the same account sees the cloud monsters and notifies the page', async () => {
        h.docs.set(path('gm1', 'goblin'), cloudDoc(monster('goblin', 10, 'Goblin A')));
        h.docs.set(path('gm1', 'orc'), cloudDoc(monster('orc', 20, 'Orco B')));
        const res = await syncGMMonstersWithCloud();
        expect(res).toEqual({ uploaded: 0, downloaded: true });
        expect(loadGMMonsters().monsters.map(m => [m.id, m.name, m.updatedAt])).toEqual([['goblin', 'Goblin A', 10], ['orc', 'Orco B', 20]]);
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: GM_MONSTERS_SYNCED_EVENT }));
    });

    it('merges by id when both sides have data: nothing is lost, the newest edit wins', async () => {
        saveGMMonsters([monster('both', 5, 'local-old'), monster('only-local', 1), monster('newer-local', 30, 'local-new')]);
        h.docs.set(path('gm1', 'both'), cloudDoc(monster('both', 9, 'cloud-new')));
        h.docs.set(path('gm1', 'only-cloud'), cloudDoc(monster('only-cloud', 2)));
        h.docs.set(path('gm1', 'newer-local'), cloudDoc(monster('newer-local', 7, 'cloud-old')));
        await syncGMMonstersWithCloud();
        const byId = new Map(loadGMMonsters().monsters.map(m => [m.id, m.name]));
        expect(Object.fromEntries(byId)).toEqual({ both: 'cloud-new', 'only-local': 'only-local', 'newer-local': 'local-new', 'only-cloud': 'only-cloud' });
        expect(h.docs.has(path('gm1', 'only-local'))).toBe(true);
        expect((h.docs.get(path('gm1', 'newer-local'))!.monster as GMMonster).name).toBe('local-new');
    });

    it('imports the old single-document cloud copy once, without overriding newer data', async () => {
        h.docs.set('users/gm1/data/gmMonsters', { monsters: [monster('old-a', undefined, 'legacy-a'), monster('shared', undefined, 'legacy-shared')] });
        saveGMMonsters([monster('shared', 4, 'local-shared')]);
        await syncGMMonstersWithCloud();
        expect(Object.fromEntries(loadGMMonsters().monsters.map(m => [m.id, m.name]))).toEqual({ shared: 'local-shared', 'old-a': 'legacy-a' });
        expect(h.docs.has(path('gm1', 'old-a'))).toBe(true);
        expect(h.docs.get('users/gm1/data/gmMonsters')).toBeDefined(); // never written nor deleted
    });

    it('a deletion made here becomes a cloud tombstone, and an old copy elsewhere does not bring the monster back', async () => {
        saveGMMonsters([monster('a', 5), monster('b', 5)]);
        await syncGMMonstersWithCloud();
        const before = [monster('a', 5), monster('b', 5)];
        saveGMMonsters([monster('a', 5)]);
        notifyGMMonstersChanged(before, [monster('a', 5)]);
        expect(loadMonsterTombstones().b).toBeGreaterThan(0);
        await flushGMMonstersCloud();
        expect(h.docs.get(path('gm1', 'b'))).toMatchObject({ deleted: true });
        // another browser still has b locally with its old stamp
        saveGMMonsters([monster('a', 5), monster('b', 5)]);
        storage.delete(GM_MONSTER_TOMBSTONES_KEY);
        await syncGMMonstersWithCloud();
        expect(localIds()).toEqual(['a']);
    });

    it('never overwrites unreadable local data', async () => {
        storage.set(GM_MONSTERS_KEY, '{broken');
        h.docs.set(path('gm1', 'x'), cloudDoc(monster('x', 3)));
        expect(await syncGMMonstersWithCloud()).toBeNull();
        expect(storage.get(GM_MONSTERS_KEY)).toBe('{broken');
    });

    it('a failed read or upload rejects and leaves local monsters intact; the next sync completes the upload', async () => {
        saveGMMonsters([monster('a'), monster('b')]);
        h.failGet = true;
        await expect(syncGMMonstersWithCloud()).rejects.toThrow('offline');
        h.failGet = false; h.failSet = true;
        await expect(syncGMMonstersWithCloud()).rejects.toThrow('offline');
        expect(localIds()).toEqual(['a', 'b']);
        h.failSet = false;
        await syncGMMonstersWithCloud();
        expect(h.docs.size).toBe(2);
    });

    it('notify pushes local edits after the debounce', async () => {
        vi.useFakeTimers();
        const a = monster('a', 1);
        saveGMMonsters([a]);
        notifyGMMonstersChanged([], [a]);
        await vi.advanceTimersByTimeAsync(600);
        expect(h.docs.has(path('gm1', 'a'))).toBe(true);
    });

    it('flush drains pending changes and rejects when the final upload fails', async () => {
        saveGMMonsters([monster('a')]);
        await flushGMMonstersCloud();
        expect(h.docs.has(path('gm1', 'a'))).toBe(true);
        saveGMMonsters([monster('a'), monster('b')]);
        h.failSet = true;
        await expect(flushGMMonstersCloud()).rejects.toThrow('offline');
        expect(localIds()).toEqual(['a', 'b']);
    });

    it('clearLocalGMMonsters wipes the local copy and tombstones without writing deletions, and cancels in-flight syncs', async () => {
        saveGMMonsters([monster('a')]);
        storage.set(GM_MONSTER_TOMBSTONES_KEY, JSON.stringify({ z: 1 }));
        const running = syncGMMonstersWithCloud();
        clearLocalGMMonsters();
        await running;
        expect(storage.has(GM_MONSTERS_KEY)).toBe(false);
        expect(storage.has(GM_MONSTER_TOMBSTONES_KEY)).toBe(false);
        expect(window.dispatchEvent).toHaveBeenLastCalledWith(expect.objectContaining({ type: GM_MONSTERS_SYNCED_EVENT }));
        expect([...h.docs.values()].some(d => d.deleted === true)).toBe(false);
    });

    // B607 correttivo 3: con lo storage pieno l'ultima modifica sta solo nel valore in attesa della riprova; sync e import devono partire da quello.
    describe('storage pieno: il valore in attesa e\' l\'elenco piu\' nuovo', () => {
        let full: boolean;
        beforeEach(() => {
            full = false;
            vi.stubGlobal('localStorage', {
                getItem: (k: string) => storage.get(k) ?? null,
                setItem: (k: string, v: string) => {
                    if (full) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
                    storage.set(k, v);
                },
                removeItem: (k: string) => { storage.delete(k); },
            });
            vi.spyOn(console, 'error').mockImplementation(() => {});
            _resetSafeStorageForTests();
        });
        afterEach(() => { _resetSafeStorageForTests(); });

        it('la modifica di m1 in attesa sopravvive a un sync che scarica m3: lo storage finale ha la modifica E m3, e la riprova non la riporta indietro', async () => {
            saveGMMonsters([monster('m1', 5, 'vecchio')]);
            full = true;
            expect(saveGMMonsters([monster('m1', 50, 'modificato')])).toBe(false);
            expect(JSON.parse(storage.get(GM_MONSTERS_KEY)!)[0].name).toBe('vecchio');
            h.docs.set(path('gm1', 'm3'), cloudDoc(monster('m3', 20)));
            full = false;
            const res = await syncGMMonstersWithCloud();
            expect(res).toEqual({ uploaded: 1, downloaded: true });
            const stored = (JSON.parse(storage.get(GM_MONSTERS_KEY)!) as GMMonster[]).map(m => [m.id, m.name]);
            expect(stored).toEqual([['m1', 'modificato'], ['m3', 'm3']]);
            expect((h.docs.get(path('gm1', 'm1'))!.monster as GMMonster).name).toBe('modificato');
            retryCustomSaves();
            expect((JSON.parse(storage.get(GM_MONSTERS_KEY)!) as GMMonster[]).map(m => m.name)).toEqual(['modificato', 'm3']);
        });

        it('import dopo una cancellazione in attesa: m1 non torna nell\'elenco e la sua lapide resta (non risorge nel cloud)', async () => {
            const m1 = monster('m1', 5);
            saveGMMonsters([m1]);
            full = true;
            // il GM cancella m1: elenco vuoto e lapide restano in attesa
            expect(saveGMMonsters([])).toBe(false);
            notifyGMMonstersChanged([m1], []);
            expect(loadMonsterTombstones()).toHaveProperty('m1');
            full = false;
            // la sequenza del confirm di GMEncounterLibraryBackup: loadGMMonsters, applyImport, saveGMMonsters(false), notifyGMMonstersChanged
            const loaded = loadGMMonsters();
            expect(loaded.monsters.map(m => m.id)).toEqual([]);
            const next = applyImport({ monsters: loaded.monsters, encounters: [] }, { monsters: [monster('m5')], encounters: [] }, false, 1000);
            expect(saveGMMonsters(next.monsters, false)).toBe(true);
            notifyGMMonstersChanged(loaded.monsters, next.monsters);
            expect(localIds()).toEqual(['m5']);
            expect(loadMonsterTombstones()).toHaveProperty('m1');
            // il sync che segue non rimette m1 nel cloud ne' nell'elenco locale
            await syncGMMonstersWithCloud();
            expect(localIds()).toEqual(['m5']);
            expect(h.docs.get(path('gm1', 'm1'))?.deleted).toBe(true);
        });
    });
});
