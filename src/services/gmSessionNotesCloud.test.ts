import { beforeEach, describe, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({
    setDoc: vi.fn<(...args: unknown[]) => Promise<void>>(),
    onSnapshot: vi.fn(),
}));
vi.mock('./firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
    serverTimestamp: () => 'server-time',
    setDoc: firebase.setDoc,
    onSnapshot: firebase.onSnapshot,
}));

// Import statico dopo i vi.mock (sollevati da vitest): src/testSetup.ts rivaluta i servizi prima di un file con mock (niente vi.resetModules, B558).
import { saveSessionNotes, watchSessionNotes } from './gmSessionNotesCloud';
beforeEach(() => { firebase.setDoc.mockReset().mockResolvedValue(undefined); firebase.onSnapshot.mockReset(); });

describe('F6 L15: note nel documento solo GM gmState/notes', () => {
    it('salva solo in gmState/notes, con le sole chiavi che la regola ammette (text, updatedAt)', async () => {
        await saveSessionNotes('ABCD1234', 'il ladro ha la chiave');
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/ABCD1234/gmState/notes', { text: 'il ladro ha la chiave', updatedAt: 'server-time' });
    });
    it('mai nel documento della sessione: nessuna scrittura su gmSessions/{code}', async () => {
        await saveSessionNotes('ABCD1234', 'x');
        for (const call of firebase.setDoc.mock.calls) expect(String(call[0])).toMatch(/\/gmState\/notes$/);
    });
    it('un testo oltre il massimo della regola viene troncato prima di scrivere', async () => {
        await saveSessionNotes('ABCD1234', 'a'.repeat(30000));
        const written = firebase.setDoc.mock.calls[0][1] as { text: string };
        expect(written.text).toHaveLength(20000);
    });
    it('un rifiuto delle regole raggiunge chi chiama (il campo mostra l\'errore)', async () => {
        firebase.setDoc.mockRejectedValue(Object.assign(new Error('denied'), { code: 'permission-denied' }));
        await expect(saveSessionNotes('ABCD1234', 'x')).rejects.toThrow('denied');
    });
    it('watch: documento assente = testo vuoto, presente = il testo; un testo non stringa vale vuoto', () => {
        const seen: string[] = [];
        firebase.onSnapshot.mockImplementation((_ref: string, next: (snap: unknown) => void) => {
            next({ exists: () => false });
            next({ exists: () => true, data: () => ({ text: 'nota' }) });
            next({ exists: () => true, data: () => ({ text: 5 }) });
            return () => undefined;
        });
        watchSessionNotes('ABCD1234', text => seen.push(text), () => undefined);
        expect(firebase.onSnapshot.mock.calls[0][0]).toBe('gmSessions/ABCD1234/gmState/notes');
        expect(seen).toEqual(['', 'nota', '']);
    });
});
