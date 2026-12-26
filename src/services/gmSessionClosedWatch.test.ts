/** Revisione di #303: `watchSessionClosed` apre UN solo ascolto (il documento della sessione) e riporta solo `closed`. */
import { describe, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({ onSnapshot: vi.fn(), auth: { currentUser: { uid: 'gm' } } }));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), deleteDoc: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: firebase.onSnapshot, query: vi.fn(), orderBy: vi.fn(),
    runTransaction: vi.fn(), setDoc: vi.fn(), updateDoc: vi.fn(), writeBatch: vi.fn(), FieldPath: class {}, serverTimestamp: () => 'server-time',
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
}));

import { watchSessionClosed } from './gmSession';

describe('watchSessionClosed', () => {
    it('un solo ascolto sul documento della sessione, anche per il GM, e il solo valore di closed', () => {
        // the listeners of the session document pass their options before the callbacks
        firebase.onSnapshot.mockReset().mockImplementation((_ref: string, ...args: unknown[]) => {
            const next = args.find(a => typeof a === 'function') as (s: unknown) => void;
            next({ exists: () => true, data: () => ({ gmUid: 'gm', closed: true }) });
            next({ exists: () => false, data: () => undefined });
            next({ exists: () => true, data: () => ({ gmUid: 'gm' }) });
            return () => undefined;
        });
        const seen: boolean[] = [];
        watchSessionClosed('ABCD1234', c => seen.push(c), () => undefined)();
        expect(firebase.onSnapshot).toHaveBeenCalledTimes(1);
        expect(firebase.onSnapshot.mock.calls[0][0]).toBe('gmSessions/ABCD1234');
        expect(seen).toEqual([true, false]);
    });
});
