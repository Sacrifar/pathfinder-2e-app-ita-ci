import { describe, expect, it } from 'vitest';
import { shouldAdoptStoredCopy } from './storedCopyAdoption';

const copy = (id: string, updatedAt?: string) => ({ id, updatedAt: updatedAt as string });

describe('shouldAdoptStoredCopy', () => {
    it('copia in archivio piu\' nuova (sync cloud / altra scheda): va adottata', () => {
        expect(shouldAdoptStoredCopy(copy('a', '2026-11-17T10:00:00.000Z'), copy('a', '2026-11-17T09:00:00.000Z'), 'a')).toBe(true);
    });

    it('stessa data (modifica fatta qui, timbrata in archivio e in stato): non si adotta', () => {
        const t = '2026-11-17T10:00:00.000Z';
        expect(shouldAdoptStoredCopy(copy('a', t), copy('a', t), 'a')).toBe(false);
    });

    it('copia in archivio piu\' vecchia: non si adotta', () => {
        expect(shouldAdoptStoredCopy(copy('a', '2026-11-17T08:00:00.000Z'), copy('a', '2026-11-17T09:00:00.000Z'), 'a')).toBe(false);
    });

    it('scheda aperta senza updatedAt: qualunque data in archivio e\' piu\' nuova', () => {
        expect(shouldAdoptStoredCopy(copy('a', '2026-11-17T08:00:00.000Z'), copy('a'), 'a')).toBe(true);
    });

    it('copia in archivio senza updatedAt: non si adotta', () => {
        expect(shouldAdoptStoredCopy(copy('a'), copy('a', '2026-11-17T08:00:00.000Z'), 'a')).toBe(false);
    });

    it('personaggio assente o diverso da quello della scheda: non si adotta', () => {
        const newer = copy('a', '2026-11-17T10:00:00.000Z');
        const older = copy('a', '2026-11-17T09:00:00.000Z');
        expect(shouldAdoptStoredCopy(null, older, 'a')).toBe(false);
        expect(shouldAdoptStoredCopy(newer, null, 'a')).toBe(false);
        expect(shouldAdoptStoredCopy(newer, copy('b', '2026-11-17T09:00:00.000Z'), 'a')).toBe(false);
    });
});
