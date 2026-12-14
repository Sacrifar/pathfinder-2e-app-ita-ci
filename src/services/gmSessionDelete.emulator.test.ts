/**
 * «Elimina sessione» sull'emulatore Firestore: `deleteSession` vero (gmSession.ts) con le regole di firestore.rules.
 *
 * Fuori dalla suite normale (serve l'emulatore: Java e firebase-tools):
 *   firebase emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"
 * Il progetto «demo-…» è finto: niente va nel cloud.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
    collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore';

const current: { db?: Firestore; uid?: string } = {};
vi.mock('./firebase', () => ({ get db() { return current.db; }, auth: { get currentUser() { return current.uid ? { uid: current.uid } : null; } } }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: () => () => {} }));

import { deleteSession } from './gmSession';

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const apps: FirebaseApp[] = [];
function device(uid: string): Firestore {
    const app = initializeApp({ projectId: 'demo-pf2e-mazzo' }, `del-${uid}-${apps.length}`);
    apps.push(app);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, host, Number(port), { mockUserToken: uid === 'owner' ? 'owner' : { sub: uid, user_id: uid } });
    return db;
}
const as = <T>(db: Firestore, uid: string, work: () => T): T => { current.db = db; current.uid = uid; return work(); };
const denied = async (work: Promise<unknown>) => { await expect(work).rejects.toMatchObject({ code: 'permission-denied' }); };

const CODE = 'DE1E7E01';
const OTHER = 'DE1E7E02';
let admin: Firestore, gm: Firestore, anna: Firestore, bruno: Firestore;

const SUBCOLLECTIONS = ['members', 'rolls', 'rollSecrets', 'gmRolls', 'gmState', 'order', 'decks'];
const at = (db: Firestore, ...path: string[]) => doc(db, 'gmSessions', ...path);

async function seed(code: string, extra: Record<string, unknown> = {}) {
    await setDoc(at(admin, code), { gmUid: 'gm', gmless: false, closed: false, hiddenPlayers: ['tolto'], createdAt: serverTimestamp(), ...extra });
    await setDoc(at(admin, code, 'members', 'anna'), { uid: 'anna' });
    await setDoc(at(admin, code, 'members', 'bruno'), { uid: 'bruno', left: true });
    await setDoc(at(admin, code, 'members', 'anna', 'gifts', 'coin_abcdefgh'), { copper: 5 });
    await setDoc(at(admin, code, 'members', 'tolto', 'gifts', 'g1'), { item: {} });
    await setDoc(at(admin, code, 'order', 'manual'), { ids: [] });
    await setDoc(at(admin, code, 'decks', 'critical'), { hit: [], fumble: [] });
    for (const id of ['monsterSkills', 'monsterStats', 'notes']) await setDoc(at(admin, code, 'gmState', id), {});
    const batch = writeBatch(admin);
    for (let i = 0; i < 60; i++) batch.set(at(admin, code, 'rolls', `r${i}`), { uid: 'anna' });
    batch.set(at(admin, code, 'rollSecrets', 'r0'), {});
    batch.set(at(admin, code, 'gmRolls', 's0'), {});
    await batch.commit();
}

/** Quanti documenti restano, contati senza regole. */
async function left(code: string): Promise<string[]> {
    const found: string[] = [];
    if ((await getDoc(at(admin, code))).exists()) found.push('sessione');
    for (const name of [...SUBCOLLECTIONS, 'members/anna/gifts', 'members/bruno/gifts', 'members/tolto/gifts']) {
        const [first, ...rest] = name.split('/');
        const snap = await getDocs(collection(admin, 'gmSessions', code, first, ...rest));
        if (snap.size) found.push(`${name}: ${snap.size}`);
    }
    return found;
}

beforeAll(async () => {
    admin = device('owner'); gm = device('gm'); anna = device('anna'); bruno = device('bruno');
    for (const code of [CODE, OTHER]) await fetch(`http://${host}:${port}/emulator/v1/projects/demo-pf2e-mazzo/databases/(default)/documents/gmSessions/${code}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
    await seed(CODE);
    await seed(OTHER);
});

afterAll(async () => { await Promise.all(apps.map(app => deleteApp(app))); });

describe('eliminazione della sessione: regole', () => {
    it('un giocatore non può eliminarla e non resta nulla di cambiato', async () => {
        await expect(as(anna, 'anna', () => deleteSession(OTHER))).rejects.toThrow('not-gm');
        await denied(deleteDoc(at(anna, OTHER)));
        await denied(deleteDoc(at(anna, OTHER, 'order', 'manual')));
        await denied(deleteDoc(at(anna, OTHER, 'decks', 'critical')));
        await denied(deleteDoc(at(bruno, OTHER, 'members', 'anna', 'gifts', 'coin_abcdefgh')));
        expect((await getDoc(at(admin, OTHER))).data()?.closed).toBe(false);
    });

    it('a tavolo aperto il GM non tocca mazzo, ordine e doni (come prima)', async () => {
        await denied(deleteDoc(at(gm, OTHER, 'order', 'manual')));
        await denied(deleteDoc(at(gm, OTHER, 'decks', 'critical')));
        await denied(deleteDoc(at(gm, OTHER, 'members', 'anna', 'gifts', 'coin_abcdefgh')));
    });

    it('il GM proprietario elimina tutto: documento, sottoraccolte, doni anche di un giocatore tolto', async () => {
        expect((await left(CODE)).length).toBeGreaterThan(8);
        await as(gm, 'gm', () => deleteSession(CODE.toLowerCase()));
        expect(await left(CODE)).toEqual([]);
        // l'altra sessione è intatta
        expect((await left(OTHER)).length).toBeGreaterThan(8);
    });

    it('dopo l\'eliminazione nessuno può più scriverci sotto', async () => {
        await denied(setDoc(at(anna, CODE, 'rolls', 'late'), { id: 'late', uid: 'anna', visibility: 'public', kind: 'roll', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
        await denied(setDoc(at(anna, CODE, 'order', 'manual'), { ids: [], updatedAt: serverTimestamp() }));
        await expect(as(gm, 'gm', () => deleteSession(CODE))).rejects.toThrow('session-missing');
    });

    it('una sessione già chiusa si elimina', async () => {
        await setDoc(at(admin, OTHER), { closed: true }, { merge: true });
        await as(gm, 'gm', () => deleteSession(OTHER));
        expect(await left(OTHER)).toEqual([]);
    });
});
