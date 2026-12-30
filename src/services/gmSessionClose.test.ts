/**
 * Fix UX GM (docs/ux-reports/UX-2026-11-26-gm-sessione.md):
 * - UX-01 «Chiudi sessione»: segna `closed` sul tavolo, il GM esce, membri e iniziativa NON vengono toccati; rientrando il GM lo riapre.
 * - UX-02 il tiro d'iniziativa del pannello GM è `quiet` (nessuna finestra dei dadi) e `manual` (condiviso subito), solo con un tavolo GM aperto.
 * - UX-07 ogni dono del GM ha il mittente «GM».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm', displayName: 'Mario Rossi' } as { uid: string; displayName?: string } | null },
    setDoc: vi.fn<(ref: unknown, data: unknown) => Promise<void>>(),
    getDoc: vi.fn<(ref: unknown) => Promise<{ exists: () => boolean; data?: () => unknown }>>(),
    updateDoc: vi.fn<(ref: unknown, data: unknown) => Promise<void>>(),
    deleteDoc: vi.fn(),
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/firestore', () => ({
    collection: (_db: unknown, ...path: string[]) => ({ collectionPath: path.join('/') }),
    deleteDoc: firebase.deleteDoc, getDoc: firebase.getDoc, getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
    runTransaction: vi.fn(), setDoc: firebase.setDoc, updateDoc: firebase.updateDoc, writeBatch: vi.fn(), FieldPath: class {},
    serverTimestamp: () => 'server-time',
    doc: (first: { collectionPath?: string }, ...path: string[]) => first?.collectionPath !== undefined
        ? { path: `${first.collectionPath}/AUTO1`, id: 'AUTO1' }
        : { path: path.join('/'), id: path[path.length - 1] },
}));

import { activateSession, activeSession, closeSession, joinSessionAsGM, rollSessionMonster, sendSessionGift } from './gmSession';
import type { DiceRoll } from '../types/dice';
import type { GMMonster } from '../utils/gmMonsterStorage';

const monster = { id: 'm1', name: 'Goblin', nameIt: 'Goblin', dex: 2, perception: 4 } as unknown as GMMonster;
const rolled = { id: 'r1', formula: '1d20+4', label: 'Goblin: Iniziativa', rolls: [], total: 15, modifier: 4, isCritSuccess: false, isCritFailure: false, timestamp: 0 } as unknown as DiceRoll;

describe('Fix UX GM: sessione', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { dispatchEvent: () => true });
        firebase.updateDoc.mockReset().mockResolvedValue(undefined);
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        firebase.deleteDoc.mockReset();
        firebase.getDoc.mockReset();
        firebase.auth.currentUser = { uid: 'gm', displayName: 'Mario Rossi' };
        activateSession(null);
    });
    afterEach(() => { activateSession(null); vi.unstubAllGlobals(); });

    it('«Chiudi sessione»: scrive closed sul tavolo, il GM esce, nessun giocatore viene rimosso', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        await closeSession();
        expect(firebase.updateDoc).toHaveBeenCalledTimes(1);
        const [ref, data] = firebase.updateDoc.mock.calls[0] as [{ path: string }, Record<string, unknown>];
        expect(ref.path).toBe('gmSessions/ABCD1234');
        expect(data).toEqual({ closed: true, updatedAt: 'server-time' });
        expect(firebase.deleteDoc).not.toHaveBeenCalled();
        expect(activeSession()).toBeNull();
    });

    it('chiudere è del GM: un giocatore non scrive nulla', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: false });
        await closeSession();
        expect(firebase.updateDoc).not.toHaveBeenCalled();
    });

    it('il GM che rientra riapre un tavolo chiuso; uno aperto non viene riscritto', async () => {
        firebase.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ gmUid: 'gm', closed: true }) });
        await joinSessionAsGM('abcd1234');
        expect(firebase.updateDoc.mock.calls[0][1]).toEqual({ closed: false, updatedAt: 'server-time' });
        firebase.updateDoc.mockClear();
        firebase.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ gmUid: 'gm' }) });
        await joinSessionAsGM('abcd1234');
        expect(firebase.updateDoc).not.toHaveBeenCalled();
    });

    it('iniziativa dal pannello GM: tiro silenzioso (niente finestra dei dadi) e condiviso subito', () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        const added: DiceRoll[] = [];
        const dice = { rollDiceWithResults: () => rolled, addRoll: (r: DiceRoll) => added.push(r) };
        rollSessionMonster(dice, monster, 'Goblin', '1d20+4', 'Goblin: Iniziativa', false, { skill: 'perception', bonus: 4 });
        expect(added[0]).toMatchObject({ quiet: true, manual: true, kind: 'initiative' });
        // un tiro dello statblock che non è un'iniziativa resta con la finestra
        rollSessionMonster(dice, monster, 'Goblin', '1d20+4', 'Goblin: Furtività', false);
        expect(added[1].quiet).toBeUndefined();
        expect(added[1].manual).toBeUndefined();
    });

    it('senza un tavolo GM aperto la finestra resta (è l\'unico posto del risultato)', () => {
        const added: DiceRoll[] = [];
        rollSessionMonster({ rollDiceWithResults: () => rolled, addRoll: (r: DiceRoll) => added.push(r) }, monster, 'Goblin', '1d20+4', 'x', false, { skill: 'perception', bonus: 4 });
        expect(added[0].quiet).toBeUndefined();
    });

    it('il dono di oggetto ha il mittente «GM», come le monete (mai il nome dell\'account)', async () => {
        await sendSessionGift('ABCD1234', 'player1', { id: 'x', name: 'Antivenom', bulk: 0 } as never);
        expect((firebase.setDoc.mock.calls[0][1] as { fromName: string }).fromName).toBe('GM');
    });
});
