/**
 * Mazzo del tavolo sull'emulatore Firestore, con il codice vero di services/tableDeck.ts e le regole di firestore.rules:
 * chi può leggere e pescare, che cosa si può scrivere, e pesche contemporanee di più dispositivi senza carte doppie.
 *
 * Fuori dalla suite normale (serve l'emulatore: Java e firebase-tools):
 *   firebase emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"
 * Il progetto «demo-…» è finto: niente va nel cloud.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
    collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, type Firestore,
} from 'firebase/firestore';

// `services/firebase` (l'app vera) è sostituito da un proxy sul client dell'emulatore scelto di volta in volta: un client per «dispositivo»
const current: { db?: Firestore } = {};
vi.mock('./firebase', () => ({ get db() { return current.db; } }));

import { drawTableCard, shuffleTableDeck, watchTableDeck } from './tableDeck';
import { DECK_SIZE, TABLE_CLOSED } from '../utils/criticalDeck';

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const apps: FirebaseApp[] = [];
/** Un dispositivo con il suo account finto dell'emulatore (`owner` = scrive senza regole, solo per preparare le prove) */
function device(uid: string): Firestore {
    const app = initializeApp({ projectId: 'demo-pf2e-mazzo' }, `${uid}-${apps.length}`);
    apps.push(app);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, host, Number(port), { mockUserToken: uid === 'owner' ? 'owner' : { sub: uid, user_id: uid } });
    return db;
}
/** Esegue `work` come quel dispositivo: il codice vero legge `db` nel momento in cui lavora */
const as = <T>(db: Firestore, work: () => T): T => { current.db = db; return work(); };

const CODE = 'ABCDEF12';
const GMLESS = 'ABCDEF34';
let admin: Firestore, gm: Firestore, anna: Firestore, bruno: Firestore, outsider: Firestore;

const member = (db: Firestore, code: string, uid: string) => setDoc(doc(db, 'gmSessions', code, 'members', uid), { uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
const deckDoc = (db: Firestore, code = CODE) => doc(db, 'gmSessions', code, 'decks', 'critical');
const denied = async (work: Promise<unknown>) => { await expect(work).rejects.toMatchObject({ code: 'permission-denied' }); };

beforeAll(async () => {
    admin = device('owner');
    for (const code of [CODE, GMLESS]) await fetch(`http://${host}:${port}/emulator/v1/projects/demo-pf2e-mazzo/databases/(default)/documents/gmSessions/${code}/decks/critical`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
    await setDoc(doc(admin, 'gmSessions', CODE), { gmUid: 'gm', gmless: false, closed: false });
    await setDoc(doc(admin, 'gmSessions', GMLESS), { gmUid: '', gmless: true });
    gm = device('gm'); anna = device('anna'); bruno = device('bruno'); outsider = device('outsider');
    await member(anna, CODE, 'anna');
    await member(bruno, CODE, 'bruno');
    await member(anna, GMLESS, 'anna');
});
afterAll(async () => { await Promise.all(apps.map(app => deleteApp(app))); });

describe('mazzo del tavolo: chi può pescare', () => {
    it('un giocatore, il GM e un membro di una sessione senza GM pescano e leggono', async () => {
        const first = await as(anna, () => drawTableCard(CODE, 'hit'));
        expect(first.deck.hit).toEqual([first.number]);
        const second = await as(gm, () => drawTableCard(CODE, 'hit'));
        expect(second.deck.hit).toEqual([first.number, second.number]);
        expect(second.number).not.toBe(first.number);
        expect((await getDoc(deckDoc(bruno))).data()!.hit).toEqual([first.number, second.number]);
        expect((await as(anna, () => drawTableCard(GMLESS, 'fumble'))).deck.fumble).toHaveLength(1);
    });

    it('chi non è al tavolo non legge, non pesca, non rimescola', async () => {
        await denied(getDoc(deckDoc(outsider)));
        await denied(as(outsider, () => drawTableCard(CODE, 'hit')));
        await denied(as(outsider, () => shuffleTableDeck(CODE)));
        await denied(as(gm, () => drawTableCard(GMLESS, 'hit')));
    });

    it('forme sbagliate, altri documenti, elenco e cancellazione sono rifiutati', async () => {
        const good = { hit: [1], fumble: [], updatedAt: serverTimestamp() };
        await denied(setDoc(deckDoc(anna), { ...good, note: 'x' }));
        await denied(setDoc(deckDoc(anna), { hit: [1], updatedAt: serverTimestamp() }));
        await denied(setDoc(deckDoc(anna), { ...good, hit: 'tutte' }));
        await denied(setDoc(deckDoc(anna), { ...good, fumble: Array.from({ length: DECK_SIZE + 1 }, (_, i) => i + 1) }));
        await denied(setDoc(deckDoc(anna), { ...good, updatedAt: new Date(0) }));
        await denied(updateDoc(deckDoc(anna), { hit: [] }));
        await denied(setDoc(doc(anna, 'gmSessions', CODE, 'decks', 'altro'), good));
        await denied(deleteDoc(deckDoc(anna)));
        await denied(deleteDoc(deckDoc(gm)));
        await denied(getDocs(collection(outsider, 'gmSessions', CODE, 'decks')));
    });

    it('il giocatore tolto dal GM non pesca più', async () => {
        const carla = device('carla');
        await member(carla, CODE, 'carla');
        await as(carla, () => drawTableCard(CODE, 'fumble'));
        await deleteDoc(doc(gm, 'gmSessions', CODE, 'members', 'carla'));
        await denied(as(carla, () => drawTableCard(CODE, 'fumble')));
    });

    it('tavolo chiuso: non si pesca', async () => {
        await updateDoc(doc(admin, 'gmSessions', CODE), { closed: true });
        await expect(as(anna, () => drawTableCard(CODE, 'hit'))).rejects.toThrow(TABLE_CLOSED);
        await updateDoc(doc(admin, 'gmSessions', CODE), { closed: false });
    });
});

/** Prepara lo stato di partenza senza passare dalle regole (l'account `owner` dell'emulatore le scavalca) */
const seed = (hit: number[], fumble: number[] = []) => setDoc(deckDoc(admin), { hit, fumble, updatedAt: serverTimestamp() });
const forged = (db: Firestore, hit: number[], fumble: number[]) => setDoc(deckDoc(db), { hit, fumble, updatedAt: serverTimestamp() });
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const stored = async () => { const { hit, fumble } = (await getDoc(deckDoc(admin))).data() as { hit: number[]; fumble: number[] }; return { hit, fumble }; };

describe('mazzo del tavolo: solo i passi di un mazzo vero', () => {
    it('i passi buoni passano: pesca, due pesche una dopo l\'altra, rimescolo a mano, rimescolo con pesca, nessuna modifica', async () => {
        await seed([1, 2, 3], [9]);
        await forged(anna, [1, 2, 3, 4], [9]);
        await forged(bruno, [1, 2, 3, 4], [9, 10]);
        await forged(anna, [1, 2, 3, 4], [9, 10]);
        await forged(gm, [], []);
        await seed(upTo(53), upTo(10));
        await forged(anna, [7], upTo(10));
        await seed(upTo(53), upTo(53));
        await forged(bruno, [7], [8]);
        expect(await stored()).toEqual({ hit: [7], fumble: [8] });
    });

    it('un documento nuovo parte da un mazzo vuoto o con una carta sola', async () => {
        await deleteDoc(deckDoc(admin));
        await forged(anna, [4], []);
        await deleteDoc(deckDoc(admin));
        await forged(bruno, [], []);
        await deleteDoc(deckDoc(admin));
        await denied(forged(anna, [1, 2], []));
        await denied(forged(anna, [], upTo(52)));
        await denied(forged(anna, upTo(53), upTo(53)));
        expect(await getDoc(deckDoc(admin)).then(snapshot => snapshot.exists())).toBe(false);
    });

    it('due carte insieme, cinquantadue carte inventate, carte tolte senza rimescolare, una carta cambiata: rifiutati', async () => {
        await seed([1, 2, 3], [9]);
        await denied(forged(anna, [1, 2, 3, 4, 5], [9]));
        await denied(forged(anna, upTo(52), [9]));
        await denied(forged(anna, [1, 2], [9]));
        await denied(forged(anna, [1, 2, 4], [9]));
        await denied(forged(anna, [1, 2, 3, 4], [9, 10, 11]));
        await denied(forged(anna, [1, 2, 3, 4], upTo(40)));
        expect(await stored()).toEqual({ hit: [1, 2, 3], fumble: [9] });
    });

    it('i due mazzi si controllano ognuno: uno buono non salva l\'altro cattivo', async () => {
        await seed([1, 2, 3], [9]);
        await denied(forged(gm, [1, 2, 3, 4], [9, 10, 11]));
        await denied(forged(gm, upTo(30), [9, 10]));
        expect(await stored()).toEqual({ hit: [1, 2, 3], fumble: [9] });
    });
});

describe('mazzo del tavolo: unico per tutti', () => {
    it('pesche contemporanee di tre dispositivi: tutte le 53 carte una volta sola, la 54ª rimescola', async () => {
        await as(anna, () => shuffleTableDeck(CODE));
        const table = [anna, bruno, gm];
        const numbers: number[] = [];
        // A gruppi di tre pesche partite nello stesso istante, una per dispositivo (come tre critici insieme al tavolo). Il caso è fisso
        // (sempre la prima carta rimasta): due pesche che leggessero lo stesso mazzo darebbero di sicuro la stessa carta
        while (numbers.length < DECK_SIZE) {
            const batch = table.slice(0, Math.min(3, DECK_SIZE - numbers.length)).map(db => as(db, () => drawTableCard(CODE, 'hit', () => 0)));
            numbers.push(...(await Promise.all(batch)).map(draw => draw.number));
        }
        expect(new Set(numbers).size).toBe(DECK_SIZE);
        const next = await as(bruno, () => drawTableCard(CODE, 'hit'));
        expect(next.reshuffled).toBe(true);
        expect(next.deck.hit).toEqual([next.number]);
    }, 120_000);

    it('una pesca o un rimescolo dati per falliti (attesa scaduta) non arrivano dopo: il mazzo del tavolo resta com\'era', async () => {
        await as(anna, () => shuffleTableDeck(CODE));
        const first = await as(anna, () => drawTableCard(CODE, 'hit'));
        await expect(as(bruno, () => shuffleTableDeck(CODE, 1))).rejects.toThrow('timeout');
        await expect(as(bruno, () => drawTableCard(CODE, 'hit', () => 0, 1))).rejects.toThrow('timeout');
        await new Promise(resolve => setTimeout(resolve, 2500));
        expect((await getDoc(deckDoc(anna))).data()!.hit).toEqual([first.number]);
    }, 60_000);

    it('chi guarda il tavolo vede le pesche degli altri, il rimescolo vale per tutti e il mazzo dei fallimenti è a parte', async () => {
        await as(anna, () => shuffleTableDeck(CODE));
        const seen: number[] = [];
        let stop: () => void = () => undefined;
        const untilLength = (length: number) => vi.waitFor(() => expect(seen.at(-1)).toBe(length), { timeout: 10_000 });
        stop = as(bruno, () => watchTableDeck(CODE, ({ deck }) => seen.push(deck.hit?.length ?? 0), error => { throw error; }));
        await untilLength(0);
        await as(anna, () => drawTableCard(CODE, 'hit'));
        await untilLength(1);
        const fumble = await as(anna, () => drawTableCard(CODE, 'fumble'));
        expect(fumble.deck.hit).toHaveLength(1);
        await as(gm, () => shuffleTableDeck(CODE));
        await untilLength(0);
        expect((await getDoc(deckDoc(anna))).data()!.fumble).toEqual([]);
        stop();
    }, 60_000);
});
