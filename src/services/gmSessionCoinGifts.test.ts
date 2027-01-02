import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { COIN_GIFT_MAX_CP } from '../utils/sessionGift';

const firebase = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'seller' } as { uid: string } | null },
    batchSet: vi.fn(),
    commit: vi.fn<() => Promise<void>>(),
    txSet: vi.fn(),
    transaction: vi.fn<() => Promise<void>>(),
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), deleteDoc: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
    runTransaction: async (_db: unknown, work: (tx: { set: typeof firebase.txSet }) => Promise<void>) => {
        await work({ set: firebase.txSet });
        return firebase.transaction();
    }, setDoc: vi.fn(), updateDoc: vi.fn(),
    serverTimestamp: () => 'server-time',
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
    writeBatch: () => ({ set: firebase.batchSet, commit: firebase.commit }),
}));

// Processo a parte (`npm run test:isolated`, vitest.isolated.config.ts): con isolate:false un altro file puo' aver gia' caricato gmSession
// con il firebase reale e il vi.mock qui sopra non lo raggiungerebbe; il vecchio vi.resetModules() ricaricava un'altra copia di tutto
// il grafo nel worker (M5, memoria). In un processo fresco il mock vale sempre.
let sendSessionCoinGifts: typeof import('./gmSession').sendSessionCoinGifts;
let MAX_COIN_GIFT_RECIPIENTS: number;
beforeAll(async () => {
    ({ sendSessionCoinGifts, MAX_COIN_GIFT_RECIPIENTS } = await import('./gmSession'));
}, 120_000);

describe('sendSessionCoinGifts (common fund)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        firebase.auth.currentUser = { uid: 'seller' };
        firebase.commit.mockReset().mockResolvedValue(undefined);
        firebase.transaction.mockReset().mockResolvedValue(undefined);
    });
    afterEach(() => vi.useRealTimers());

    it('writes one deterministic coin_<saleId> document per recipient in a single write-only transaction', async () => {
        await sendSessionCoinGifts('1234ABCD', 'sale-0001', 'Seller PG', [{ uid: 'a', copper: 250 }, { uid: 'b', copper: 250 }]);
        expect(firebase.txSet).toHaveBeenCalledTimes(2);
        expect(firebase.txSet).toHaveBeenNthCalledWith(1, 'gmSessions/1234ABCD/members/a/gifts/coin_sale-0001', {
            id: 'coin_sale-0001', copper: 250, fromUid: 'seller', fromName: 'Seller PG', createdAt: 'server-time', updatedAt: 'server-time',
        });
        expect(firebase.txSet).toHaveBeenNthCalledWith(2, 'gmSessions/1234ABCD/members/b/gifts/coin_sale-0001', expect.objectContaining({ copper: 250 }));
        expect(firebase.transaction).toHaveBeenCalledTimes(1);
        expect(firebase.commit).not.toHaveBeenCalled();
    });

    it('B2007: la quota conserva la firma del personaggio anche con la chiocciola', async () => {
        await sendSessionCoinGifts('1234ABCD', 'sale-0001', ' K@ra ', [{ uid: 'a', copper: 10 }]);
        expect(firebase.txSet.mock.calls[0][1]).toMatchObject({ fromName: 'K@ra', fromUid: 'seller' });
    });

    it('re-sending the same sale addresses the same documents (never a second delivery)', async () => {
        await sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', [{ uid: 'a', copper: 10 }]);
        await sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', [{ uid: 'a', copper: 10 }]);
        const paths = firebase.txSet.mock.calls.map(call => call[0]);
        expect(paths).toHaveLength(2);
        expect(new Set(paths).size).toBe(1);
    });

    it('rejects when the transaction is rejected (rules/network) so the caller keeps the sale unchanged', async () => {
        firebase.transaction.mockRejectedValue(new Error('permission-denied'));
        await expect(sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', [{ uid: 'a', copper: 10 }])).rejects.toThrow('permission-denied');
    });

    it('rejects when the server does not confirm in time', async () => {
        const { withCoinGiftTimeout } = await import('./gmSession');
        vi.useFakeTimers();
        firebase.transaction.mockReturnValue(new Promise(() => undefined));
        const pending = expect(withCoinGiftTimeout(sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', [{ uid: 'a', copper: 10 }]))).rejects.toThrow('timeout');
        await vi.advanceTimersByTimeAsync(20001);
        await pending;
    });

    it('refuses invalid input before writing anything', async () => {
        const send = (shares: { uid: string; copper: number }[]) => sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', shares);
        await expect(send([{ uid: 'a', copper: 0 }])).rejects.toThrow('invalid-coin-share');
        await expect(send([{ uid: 'a', copper: 1.5 }])).rejects.toThrow('invalid-coin-share');
        await expect(send([{ uid: 'a', copper: COIN_GIFT_MAX_CP + 1 }])).rejects.toThrow('invalid-coin-share');
        await expect(send([{ uid: 'seller', copper: 5 }])).rejects.toThrow('invalid-coin-share');
        await expect(send([{ uid: 'a', copper: 5 }, { uid: 'a', copper: 5 }])).rejects.toThrow('duplicate-recipient');
        const many = Array.from({ length: MAX_COIN_GIFT_RECIPIENTS + 1 }, (_, i) => ({ uid: `u${i}`, copper: 5 }));
        await expect(send(many)).rejects.toThrow('too-many-recipients');
        firebase.auth.currentUser = null;
        await expect(send([{ uid: 'a', copper: 5 }])).rejects.toThrow('auth');
        expect(firebase.transaction).not.toHaveBeenCalled();
        expect(firebase.commit).not.toHaveBeenCalled();
    });

    it('Tesoro del GM: il GM (senza documento membro) manda lo stesso documento coin_<id> con fromUid = il proprio uid e una consegna per giocatore', async () => {
        firebase.auth.currentUser = { uid: 'the-gm' };
        const { sendSessionCoinGiftsWithIds } = await import('./gmSession');
        await sendSessionCoinGiftsWithIds('1234ABCD', 'GM', [{ uid: 'p1', copper: 333, saleId: 'dist-0001-aa' }, { uid: 'p2', copper: 333, saleId: 'dist-0001-aa' }]);
        expect(firebase.transaction).toHaveBeenCalledTimes(1);
        expect(firebase.txSet).toHaveBeenCalledTimes(2);
        expect(firebase.txSet).toHaveBeenNthCalledWith(1, 'gmSessions/1234ABCD/members/p1/gifts/coin_dist-0001-aa', expect.objectContaining({
            id: 'coin_dist-0001-aa', copper: 333, fromUid: 'the-gm', fromName: 'GM',
        }));
        expect(firebase.commit).not.toHaveBeenCalled();
    });

    it('Tesoro: ogni destinatario ha il proprio id coin_<id>, stabile tra un ritentativo e l\'altro', async () => {
        const { sendSessionCoinGiftsWithIds } = await import('./gmSession');
        firebase.auth.currentUser = { uid: 'the-gm' };
        await sendSessionCoinGiftsWithIds('1234ABCD', 'GM', [{ uid: 'p1', copper: 100, saleId: 'aaaaaaaa-1' }, { uid: 'p2', copper: 100, saleId: 'bbbbbbbb-2' }]);
        expect(firebase.txSet).toHaveBeenNthCalledWith(1, 'gmSessions/1234ABCD/members/p1/gifts/coin_aaaaaaaa-1', expect.objectContaining({ id: 'coin_aaaaaaaa-1', fromUid: 'the-gm' }));
        expect(firebase.txSet).toHaveBeenNthCalledWith(2, 'gmSessions/1234ABCD/members/p2/gifts/coin_bbbbbbbb-2', expect.objectContaining({ id: 'coin_bbbbbbbb-2' }));
    });

    it('Tesoro: dopo 20 secondi avvisa e attende ancora la conferma reale', async () => {
        const { sendSessionCoinGiftsWithIds } = await import('./gmSession');
        vi.useFakeTimers();
        firebase.auth.currentUser = { uid: 'the-gm' };
        let conferma!: () => void;
        firebase.transaction.mockReturnValue(new Promise(resolve => { conferma = resolve; }));
        const avviso = vi.fn();
        const invio = sendSessionCoinGiftsWithIds('1234ABCD', 'GM', [{ uid: 'p1', copper: 100, saleId: 'aaaaaaaa-1' }], avviso);
        await vi.advanceTimersByTimeAsync(19999);
        expect(firebase.transaction).toHaveBeenCalledTimes(1);
        expect(avviso).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(avviso).toHaveBeenCalledTimes(1);
        conferma();
        await expect(invio).resolves.toBeUndefined();
    });

    it('does nothing for an empty recipient list', async () => {
        await sendSessionCoinGifts('1234ABCD', 'sale-0001', 'S', []);
        expect(firebase.transaction).not.toHaveBeenCalled();
        expect(firebase.commit).not.toHaveBeenCalled();
    });
});
