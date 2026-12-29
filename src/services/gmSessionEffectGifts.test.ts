import { beforeEach, describe, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm', displayName: 'Il GM' } as { uid: string; displayName?: string } | null },
    setDoc: vi.fn<(ref: unknown, data: unknown) => Promise<void>>(),
    getDoc: vi.fn<(ref: unknown) => Promise<{ exists: () => boolean }>>(),
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/firestore', () => ({
    collection: (_db: unknown, ...path: string[]) => ({ collectionPath: path.join('/') }),
    deleteDoc: vi.fn(), getDoc: firebase.getDoc, getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
    runTransaction: vi.fn(), setDoc: firebase.setDoc, updateDoc: vi.fn(), writeBatch: vi.fn(),
    serverTimestamp: () => 'server-time',
    // doc(collection) = reference with an automatic id; doc(db, ...path) = explicit path
    doc: (first: { collectionPath?: string }, ...path: string[]) => first?.collectionPath !== undefined
        ? { path: `${first.collectionPath}/AUTO1`, id: 'AUTO1' }
        : { path: path.join('/'), id: path[path.length - 1] },
}));

// Import statico dopo i vi.mock (sollevati da vitest): con isolate:false src/testSetup.ts rivaluta gmSession prima di un file con mock,
// quindi il mock di ./firebase arriva senza vi.resetModules() (che svuoterebbe anche il dataset di gioco: B558).
import { sendSessionEffectGift, sendSessionGift } from './gmSession';

describe('sendSessionGift con id deterministico (Tesoro del GM)', () => {
    const item = { id: 'longsword', name: 'Longsword', bulk: 1 };
    beforeEach(() => {
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        firebase.getDoc.mockReset().mockResolvedValue({ exists: () => false });
        firebase.auth.currentUser = { uid: 'gm', displayName: 'Il GM' };
    });

    it('scrive il documento con l\'id dato; un rinvio dopo un timeout (documento gia\' arrivato) non scrive di nuovo', async () => {
        firebase.setDoc.mockRejectedValueOnce(new Error('timeout'));
        await expect(sendSessionGift('1234ABCD', 'player1', item, 'gm-item-abcdefgh')).rejects.toThrow('timeout');
        const [ref, data] = firebase.setDoc.mock.calls[0] as [{ path: string }, Record<string, unknown>];
        expect(ref.path).toBe('gmSessions/1234ABCD/members/player1/gifts/gm-item-abcdefgh');
        expect(data).toMatchObject({ id: 'gm-item-abcdefgh', item, fromName: 'GM' });
        // la scrittura era arrivata davvero: al rinvio il documento esiste e non si duplica
        firebase.getDoc.mockResolvedValue({ exists: () => true });
        await sendSessionGift('1234ABCD', 'player1', item, 'gm-item-abcdefgh');
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
    });

    it('rinvio dopo che il documento non c\'e\' piu\' (il giocatore l\'ha applicato): stesso id, il giocatore lo riconosce dalla ricevuta', async () => {
        await sendSessionGift('1234ABCD', 'player1', item, 'gm-item-abcdefgh');
        await sendSessionGift('1234ABCD', 'player1', item, 'gm-item-abcdefgh');
        const ids = firebase.setDoc.mock.calls.map(call => (call[0] as { path: string }).path);
        expect(new Set(ids).size).toBe(1);
    });

    it('senza id resta automatico e non legge nulla (comportamento di prima)', async () => {
        await sendSessionGift('1234ABCD', 'player1', item);
        expect((firebase.setDoc.mock.calls[0][0] as { path: string }).path).toBe('gmSessions/1234ABCD/members/player1/gifts/AUTO1');
        expect(firebase.getDoc).not.toHaveBeenCalled();
    });
});

describe('sendSessionEffectGift (L-E5b-2)', () => {
    beforeEach(() => {
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        firebase.auth.currentUser = { uid: 'gm', displayName: 'Il GM' };
    });

    it('scrive nella coda dei regali del membro un documento con SOLO id, effect, fromName e i due timestamp', async () => {
        await sendSessionEffectGift('1234ABCD', 'player1', { effectId: 'abc', rank: 3, choices: { color: 'fire' } });
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
        const [ref, data] = firebase.setDoc.mock.calls[0] as [{ path: string }, Record<string, unknown>];
        expect(ref.path).toBe('gmSessions/1234ABCD/members/player1/gifts/AUTO1');
        expect(data).toEqual({ id: 'AUTO1', effect: { effectId: 'abc', rank: 3, choices: { color: 'fire' } }, fromName: 'GM', createdAt: 'server-time', updatedAt: 'server-time' });
        expect(data).not.toHaveProperty('item');
    });

    it('omette grado e scelte vuoti e non porta mai altri campi (le regole non viaggiano)', async () => {
        await sendSessionEffectGift('1234ABCD', 'player1', { effectId: 'abc', choices: {}, rules: [{ key: 'FlatModifier' }] } as never);
        const data = firebase.setDoc.mock.calls[0][1] as { effect: Record<string, unknown> };
        expect(data.effect).toEqual({ effectId: 'abc' });
    });

    it('senza utente autenticato non scrive e rifiuta', async () => {
        firebase.auth.currentUser = null;
        await expect(sendSessionEffectGift('1234ABCD', 'player1', { effectId: 'abc' })).rejects.toThrow('auth');
        expect(firebase.setDoc).not.toHaveBeenCalled();
    });

    it('un rifiuto delle regole o della rete arriva a chi chiama (il pulsante mostra l\'errore)', async () => {
        firebase.setDoc.mockRejectedValue(new Error('permission-denied'));
        await expect(sendSessionEffectGift('1234ABCD', 'player1', { effectId: 'abc' })).rejects.toThrow('permission-denied');
    });
});
