/**
 * «Elimina sessione» sull'emulatore Firestore: `deleteSession` vero (gmSession.ts) con le regole di firestore.rules.
 * Ogni prova prepara i propri tavoli (codici nuovi), quindi si può lanciare anche da sola e in qualsiasi ordine.
 *
 * Fuori dalla suite normale (serve l'emulatore: Java e firebase-tools):
 *   firebase emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"
 * Il progetto «demo-…» è finto: niente va nel cloud.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
    collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, writeBatch,
    type Firestore,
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
const denied = async (work: Promise<unknown>, what: string) => { await expect(work, what).rejects.toMatchObject({ code: 'permission-denied' }); };

let admin: Firestore, gm: Firestore, anna: Firestore, bruno: Firestore, carla: Firestore, dora: Firestore;

const SUBCOLLECTIONS = ['members', 'rolls', 'rollSecrets', 'gmRolls', 'gmState', 'order', 'decks'];
const GIFT_HOLDERS = ['anna', 'bruno', 'tolto', 'nascosto', 'dora'];
const at = (db: Firestore, ...path: string[]) => doc(db, 'gmSessions', ...path);
const newCode = () => Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0').toUpperCase();
const stamps = () => ({ createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

/** A table with something in every collection; `tolto` and `nascosto` are no longer members but still hold a gift. */
async function seed(extra: Record<string, unknown> = {}): Promise<string> {
    const code = newCode();
    await setDoc(at(admin, code), { gmUid: 'gm', gmless: false, closed: false, hiddenPlayers: ['nascosto'], removedUids: ['tolto'], createdAt: serverTimestamp(), ...extra });
    await setDoc(at(admin, code, 'members', 'anna'), { uid: 'anna' });
    await setDoc(at(admin, code, 'members', 'bruno'), { uid: 'bruno', left: true });
    await setDoc(at(admin, code, 'members', 'anna', 'gifts', 'coin_abcdefgh'), { copper: 5, fromUid: 'bruno' });
    await setDoc(at(admin, code, 'members', 'tolto', 'gifts', 'g1'), { item: {} });
    await setDoc(at(admin, code, 'members', 'nascosto', 'gifts', 'g2'), { item: {} });
    await setDoc(at(admin, code, 'order', 'manual'), { ids: [] });
    await setDoc(at(admin, code, 'decks', 'critical'), { hit: [], fumble: [] });
    for (const id of ['monsterSkills', 'monsterStats', 'notes']) await setDoc(at(admin, code, 'gmState', id), {});
    const batch = writeBatch(admin);
    for (let i = 0; i < 60; i++) batch.set(at(admin, code, 'rolls', `r${i}`), { uid: 'anna' });
    batch.set(at(admin, code, 'rollSecrets', 'r0'), {});
    batch.set(at(admin, code, 'gmRolls', 's0'), {});
    await batch.commit();
    return code;
}

/** Every document of a table with its content, read without rules. */
async function contents(code: string): Promise<Record<string, unknown>> {
    const found: Record<string, unknown> = {};
    const table = await getDoc(at(admin, code));
    if (table.exists()) found.sessione = table.data();
    for (const name of [...SUBCOLLECTIONS, ...GIFT_HOLDERS.map(uid => `members/${uid}/gifts`)]) {
        const [first, ...rest] = name.split('/');
        for (const entry of (await getDocs(collection(admin, 'gmSessions', code, first, ...rest))).docs) found[`${name}/${entry.id}`] = entry.data();
    }
    return found;
}

/** Everything somebody may create under a live table: each one must pass there, and be refused once the table is being deleted. */
function creations(code: string): Array<[string, () => Promise<unknown>]> {
    const roll = (uid: string, id: string) => ({ id, uid, visibility: 'public', kind: 'roll', ...stamps() });
    const coin = (uid: string, id: string) => ({ id, copper: 3, fromUid: uid, fromName: uid, ...stamps() });
    return [
        ['entrata di un giocatore nuovo', () => setDoc(at(dora, code, 'members', 'dora'), { uid: 'dora', ...stamps() })],
        ['tiro di un giocatore', () => setDoc(at(anna, code, 'rolls', 'late'), roll('anna', 'late'))],
        ['abilità di iniziativa segreta', () => setDoc(at(anna, code, 'rollSecrets', 'late'), { id: 'late', uid: 'anna', initiativeSkill: 'stealth', ...stamps() })],
        ['ordine dell\'iniziativa', () => setDoc(at(anna, code, 'order', 'manual'), { ids: ['anna'], updatedAt: serverTimestamp() })],
        ['pesca dal mazzo', () => setDoc(at(anna, code, 'decks', 'critical'), { hit: [1], fumble: [], updatedAt: serverTimestamp() })],
        ['tiro segreto del GM', () => setDoc(at(gm, code, 'gmRolls', 'late'), { id: 'late', uid: 'gm', visibility: 'gm', ...stamps() })],
        ['stato del GM', () => setDoc(at(gm, code, 'gmState', 'monsterStats'), { stats: {}, updatedAt: serverTimestamp() })],
        ['dono del GM', () => setDoc(at(gm, code, 'members', 'anna', 'gifts', 'late'), { id: 'late', item: {}, fromName: 'GM', ...stamps() })],
        ['monete del GM', () => setDoc(at(gm, code, 'members', 'anna', 'gifts', 'coin_gmlate01'), coin('gm', 'coin_gmlate01'))],
        ['monete tra giocatori', () => setDoc(at(bruno, code, 'members', 'anna', 'gifts', 'coin_brlate01'), coin('bruno', 'coin_brlate01'))],
    ];
}

/** Gifts, shared order and card deck: what the new rules let the GM delete, and only while deleting. */
const guarded = (db: Firestore, code: string): Array<[string, () => Promise<unknown>]> => [
    ['ordine', () => deleteDoc(at(db, code, 'order', 'manual'))],
    ['mazzo', () => deleteDoc(at(db, code, 'decks', 'critical'))],
    ['dono di un altro', () => deleteDoc(at(db, code, 'members', 'tolto', 'gifts', 'g1'))],
];

/** The events the app's own code sends to the page (node has no `window`): stubbed after the imports, so no listener of the app starts. */
const events: string[] = [];

beforeAll(() => {
    vi.stubGlobal('window', { dispatchEvent: (e: Event) => { events.push(e.type); return true; } });
    admin = device('owner'); gm = device('gm'); anna = device('anna'); bruno = device('bruno'); carla = device('carla'); dora = device('dora');
});

afterAll(async () => { vi.unstubAllGlobals(); await Promise.all(apps.map(app => deleteApp(app))); });

describe('eliminazione della sessione: regole', () => {
    it.each([['aperto', false], ['chiuso', true]])('tavolo %s (non in eliminazione): nessuno elimina ordine, mazzo e doni altrui', async (_name, closed) => {
        const code = await seed({ closed });
        const before = await contents(code);
        for (const [who, db] of [['giocatore', anna], ['un altro account', carla], ['il GM', gm]] as const)
            for (const [what, work] of guarded(db, code)) await denied(work(), `${who}: ${what}`);
        await denied(deleteDoc(at(anna, code)), 'giocatore: sessione');
        await denied(deleteDoc(at(carla, code)), 'un altro account: sessione');
        await expect(as(anna, 'anna', () => deleteSession(code))).rejects.toThrow('not-gm');
        expect(await contents(code)).toEqual(before);
    });

    it('il GM riapre un tavolo solo chiuso, come prima', async () => {
        const code = await seed({ closed: true });
        await updateDoc(at(gm, code), { closed: false, updatedAt: serverTimestamp() });
        expect((await getDoc(at(admin, code))).data()?.closed).toBe(false);
    });

    it('a tavolo aperto ogni creazione passa (il controllo del divieto qui sotto non è a vuoto)', async () => {
        const code = await seed();
        for (const [what, work] of creations(code)) await expect(work(), what).resolves.toBeUndefined();
    });

    it('tavolo in eliminazione: nessuna creazione, nessuna riapertura, e svuota solo il suo GM', async () => {
        const code = await seed({ closed: true, deleting: true });
        const before = await contents(code);
        for (const [what, work] of creations(code)) await denied(work(), what);
        await denied(updateDoc(at(gm, code), { closed: false, updatedAt: serverTimestamp() }), 'riapertura');
        await denied(updateDoc(at(gm, code), { deleting: false, closed: false, updatedAt: serverTimestamp() }), 'togliere la marcatura');
        await denied(updateDoc(at(gm, code), { monsters: [], updatedAt: serverTimestamp() }), 'scrittura del tavolo');
        for (const [who, db] of [['giocatore', anna], ['un altro account', carla]] as const) {
            for (const [what, work] of guarded(db, code)) await denied(work(), `${who}: ${what}`);
            await denied(deleteDoc(at(db, code)), `${who}: sessione`);
        }
        expect(await contents(code)).toEqual(before);
        for (const [what, work] of guarded(gm, code)) await expect(work(), `il GM: ${what}`).resolves.toBeUndefined();
    });

    it('il GM proprietario elimina tutto, anche i doni di chi non è più membro; l\'altro tavolo resta identico', async () => {
        const [code, other] = [await seed(), await seed()];
        const before = await contents(other);
        expect(Object.keys(await contents(code)).length).toBeGreaterThan(60);
        events.length = 0;
        await as(gm, 'gm', () => deleteSession(code.toLowerCase()));
        expect(events.filter(type => type === 'pf2e-session-delete-done')).toHaveLength(1);
        expect(await contents(code)).toEqual({});
        expect(await contents(other)).toEqual(before);
        // e nessuno può più scriverci sotto
        for (const [what, work] of creations(code)) await denied(work(), what);
        await expect(as(gm, 'gm', () => deleteSession(code))).rejects.toThrow('session-missing');
    });

    it('una sessione già chiusa si elimina', async () => {
        const code = await seed({ closed: true });
        await as(gm, 'gm', () => deleteSession(code));
        expect(await contents(code)).toEqual({});
    });

    it('un\'eliminazione rimasta a metà si riprende', async () => {
        const code = await seed({ closed: true, deleting: true });
        await deleteDoc(at(admin, code, 'order', 'manual'));
        await deleteDoc(at(admin, code, 'members', 'tolto', 'gifts', 'g1'));
        await as(gm, 'gm', () => deleteSession(code));
        expect(await contents(code)).toEqual({});
    });

    it('le monete a quindici compagni in un solo lotto restano permesse (limite delle letture nelle regole)', async () => {
        const code = await seed();
        const mates = Array.from({ length: 15 }, (_, i) => `mate${i}`);
        for (const uid of mates) await setDoc(at(admin, code, 'members', uid), { uid });
        const batch = writeBatch(bruno);
        for (const uid of mates) batch.set(at(bruno, code, 'members', uid, 'gifts', 'coin_batch001'), { id: 'coin_batch001', copper: 1, fromUid: 'bruno', fromName: 'Bruno', ...stamps() });
        await expect(batch.commit()).resolves.toBeUndefined();
    });
});
