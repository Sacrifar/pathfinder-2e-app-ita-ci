import { describe, expect, it } from 'vitest';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import type { GMItemLibraryEntry } from './gmItemLibrary';
import {
    applyLocalChangeToTombstones, mergeGMItemLibrary, parseCloudLibraryDocs, sanitizeTombstones,
} from './gmItemLibrarySync';

const item = (name: string) => createCustomEquippedItem({ ...emptyCustomItemForm(), name });
const entry = (id: string, updatedAt: number, name = id): GMItemLibraryEntry =>
    ({ id, item: item(name), createdAt: 1, updatedAt });
const snap = (entries: GMItemLibraryEntry[] = [], tombstones: Record<string, number> = {}) => ({ entries, tombstones });

describe('mergeGMItemLibrary', () => {
    it('downloads cloud-only entries and uploads local-only ones', () => {
        const r = mergeGMItemLibrary(snap([entry('l', 5)]), snap([entry('c', 6)]));
        expect(r.entries.map(e => e.id)).toEqual(['l', 'c']);
        expect(r.uploadEntries.map(e => e.id)).toEqual(['l']);
        expect(r.changedLocal).toBe(true);
    });

    it('newest updatedAt wins in both directions', () => {
        const r = mergeGMItemLibrary(
            snap([entry('a', 10, 'local'), entry('b', 1, 'old')]),
            snap([entry('a', 5, 'cloud'), entry('b', 9, 'new')]),
        );
        expect(r.entries.find(e => e.id === 'a')!.item.name).toBe('local');
        expect(r.entries.find(e => e.id === 'b')!.item.name).toBe('new');
        expect(r.uploadEntries.map(e => e.id)).toEqual(['a']);
    });

    it('is a no-op when equal', () => {
        const r = mergeGMItemLibrary(snap([entry('a', 5)]), snap([entry('a', 5)]));
        expect(r.changedLocal).toBe(false);
        expect(r.uploadEntries).toEqual([]);
        expect(r.uploadTombstones).toEqual([]);
    });

    it('cloud tombstone removes an older local entry and does not resurrect it', () => {
        const r = mergeGMItemLibrary(snap([entry('a', 5)]), snap([], { a: 8 }));
        expect(r.entries).toEqual([]);
        expect(r.tombstones).toEqual({ a: 8 });
        expect(r.uploadEntries).toEqual([]);
        expect(r.uploadTombstones).toEqual([]);
        expect(r.changedLocal).toBe(true);
    });

    it('entry modified after the tombstone is restored and uploaded', () => {
        const r = mergeGMItemLibrary(snap([entry('a', 9)]), snap([], { a: 8 }));
        expect(r.entries.map(e => e.id)).toEqual(['a']);
        expect(r.tombstones).toEqual({});
        expect(r.uploadEntries.map(e => e.id)).toEqual(['a']);
    });

    it('local tombstone overrides a cloud entry and is uploaded', () => {
        const r = mergeGMItemLibrary(snap([], { a: 8 }), snap([entry('a', 5)]));
        expect(r.entries).toEqual([]);
        expect(r.uploadTombstones).toEqual([{ id: 'a', deletedAt: 8 }]);
    });
});

describe('parseCloudLibraryDocs', () => {
    it('sanitizes entries, reads tombstones and skips corrupted docs', () => {
        const good = entry('a', 7);
        const r = parseCloudLibraryDocs([
            { id: 'a', data: { id: 'a', item: good.item, createdAt: 1, updatedAt: 7, deleted: false } },
            { id: 'bad', data: { id: 'bad', item: { id: 'nope' } } },
            { id: 'junk', data: 'string' },
            { id: 'x', data: null },
            { id: 'gone', data: { id: 'gone', deleted: true, deletedAt: 12 } },
            { id: 'iso', data: { deleted: true, deletedAt: '1970-01-01T00:00:01.000Z' } },
        ]);
        expect(r.entries.map(e => e.id)).toEqual(['a']);
        expect(r.entries[0].updatedAt).toBe(7);
        expect(r.tombstones).toEqual({ gone: 12, iso: 1000 });
    });

    it('legacy docs without updatedAt fall back to createdAt', () => {
        const r = parseCloudLibraryDocs([{ id: 'a', data: { item: item('x'), createdAt: 33 } }]);
        expect(r.entries[0].updatedAt).toBe(33);
    });
});

describe('tombstone helpers', () => {
    it('records removals and clears re-added ids', () => {
        const prev = [entry('a', 1), entry('b', 1)];
        expect(applyLocalChangeToTombstones(prev, [prev[0]], {}, 50)).toEqual({ b: 50 });
        expect(applyLocalChangeToTombstones([], prev, { a: 3 }, 50)).toEqual({});
    });

    it('sanitizeTombstones drops invalid values', () => {
        expect(sanitizeTombstones({ a: 1, b: 'x', c: -1, d: NaN })).toEqual({ a: 1 });
        expect(sanitizeTombstones([1])).toEqual({});
    });
});
