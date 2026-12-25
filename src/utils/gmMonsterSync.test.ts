import { describe, expect, it } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import {
    applyLocalMonsterChangeToTombstones, mergeGMMonsters, parseCloudMonsterDocs, sanitizeMonsterTombstones, type GMMonsterSnapshot,
} from './gmMonsterSync';

const monster = (id: string, updatedAt?: number, name = id): GMMonster => ({ ...createGMMonster(), id, name, ...(updatedAt === undefined ? {} : { updatedAt }) });
const snap = (monsters: GMMonster[] = [], tombstones: Record<string, number> = {}): GMMonsterSnapshot => ({ monsters, tombstones });

describe('GM monster sync merge', () => {
    it('first login: local-only monsters (no stamp) are all uploaded and kept, none duplicated', () => {
        const local = ['Unnamed monster', 'Unnamed monster', 'Unnamed monster', 'Goblin A', 'Orco B'].map((name, i) => monster(`id-${i}`, undefined, name));
        const result = mergeGMMonsters(snap(local), snap());
        expect(result.monsters).toEqual(local);
        expect(result.uploadMonsters.map(m => m.id)).toEqual(local.map(m => m.id));
        expect(result.changedLocal).toBe(false);
        expect(result.uploadTombstones).toEqual([]);
    });

    it('another browser: cloud-only monsters are downloaded, local ones stay and upload', () => {
        const result = mergeGMMonsters(snap([monster('a', 5)]), snap([monster('b', 9), monster('c', 7)]));
        expect(result.monsters.map(m => m.id)).toEqual(['a', 'c', 'b']);
        expect(result.changedLocal).toBe(true);
        expect(result.uploadMonsters.map(m => m.id)).toEqual(['a']);
    });

    it('by id: the newest edit wins on either side; a tie keeps the local copy', () => {
        const newerLocal = mergeGMMonsters(snap([monster('a', 10, 'local')]), snap([monster('a', 5, 'cloud')]));
        expect(newerLocal.monsters[0].name).toBe('local');
        expect(newerLocal.uploadMonsters.map(m => m.id)).toEqual(['a']);
        const newerCloud = mergeGMMonsters(snap([monster('a', 5, 'local')]), snap([monster('a', 10, 'cloud')]));
        expect(newerCloud.monsters[0].name).toBe('cloud');
        expect(newerCloud.uploadMonsters).toEqual([]);
        expect(newerCloud.changedLocal).toBe(true);
        const tie = mergeGMMonsters(snap([monster('a', undefined, 'local')]), snap([monster('a', undefined, 'cloud')]));
        expect(tie.monsters[0].name).toBe('local');
        expect(tie.uploadMonsters).toEqual([]);
    });

    it('a deletion propagates only when it is newer than the last edit; nothing else is dropped', () => {
        // deleted on the other browser after our last edit: removed here too
        const removed = mergeGMMonsters(snap([monster('a', 5), monster('b', 5)]), snap([], { a: 8 }));
        expect(removed.monsters.map(m => m.id)).toEqual(['b']);
        expect(removed.tombstones).toEqual({ a: 8 });
        expect(removed.uploadTombstones).toEqual([]);
        // edited here after the deletion: the monster survives and is uploaded again
        const kept = mergeGMMonsters(snap([monster('a', 9)]), snap([], { a: 8 }));
        expect(kept.monsters.map(m => m.id)).toEqual(['a']);
        expect(kept.uploadMonsters.map(m => m.id)).toEqual(['a']);
        // deleted here (offline): the cloud copy gets the tombstone
        const deletedHere = mergeGMMonsters(snap([], { a: 8 }), snap([monster('a', 5)]));
        expect(deletedHere.monsters).toEqual([]);
        expect(deletedHere.uploadTombstones).toEqual([{ id: 'a', deletedAt: 8 }]);
    });

    it('legacy single-document cloud copy fills only unknown, undeleted ids and never overrides', () => {
        const legacy = [monster('old-1', undefined, 'legacy-1'), monster('old-2', undefined, 'legacy-2'), monster('same', undefined, 'legacy-same'), monster('gone', undefined, 'gone')];
        const result = mergeGMMonsters(snap([monster('same', 3, 'local')]), snap([monster('old-2', 4, 'cloud-2')], { gone: 9 }), legacy);
        expect(result.monsters.map(m => `${m.id}:${m.name}`)).toEqual(['same:local', 'old-1:legacy-1', 'old-2:cloud-2']);
        expect(result.uploadMonsters.map(m => m.id).sort()).toEqual(['old-1', 'same']);
    });

    it('is idempotent: merging the merged state with itself changes and uploads nothing', () => {
        const first = mergeGMMonsters(snap([monster('a', 5)]), snap([monster('b', 6)], { c: 7 }));
        const again = mergeGMMonsters(snap(first.monsters, first.tombstones), snap([monster('a', 5), monster('b', 6)], { c: 7 }));
        expect(again.changedLocal).toBe(false);
        expect(again.uploadMonsters).toEqual([]);
        expect(again.uploadTombstones).toEqual([]);
    });
});

describe('GM monster sync helpers', () => {
    it('parses cloud documents: stamps come from the document, corrupted ones and id mismatches are skipped', () => {
        const parsed = parseCloudMonsterDocs([
            { id: 'a', data: { id: 'a', monster: monster('a'), updatedAt: 12, deleted: false } },
            { id: 'b', data: { id: 'b', monster: monster('b'), updatedAt: 0 } },
            { id: 'x', data: { id: 'x', monster: { id: 'x', name: 5 } } },
            { id: 'y', data: { id: 'y', monster: monster('other') } },
            { id: 'd', data: { id: 'd', deleted: true, deletedAt: 30 } },
            { id: 'n', data: null },
        ]);
        expect(parsed.monsters.map(m => [m.id, m.updatedAt])).toEqual([['a', 12], ['b', undefined]]);
        expect(parsed.tombstones).toEqual({ d: 30 });
    });
    it('cloud monster with a damaged spellcasting is kept without it; a good one is untouched', () => {
        const good = [{ tradition: 'arcane', kind: 'innate' as const, groups: [{ kind: 'rank' as const, rank: 1, spells: [{ name: 'Charm' }] }] }];
        const parsed = parseCloudMonsterDocs([
            { id: 'a', data: { id: 'a', monster: { ...monster('a'), spellcasting: { foo: 1 } }, updatedAt: 5 } },
            { id: 'b', data: { id: 'b', monster: { ...monster('b'), spellcasting: good }, updatedAt: 5 } },
        ]);
        expect(parsed.monsters.map(m => m.id)).toEqual(['a', 'b']);
        expect('spellcasting' in parsed.monsters[0]).toBe(false);
        expect(parsed.monsters[1].spellcasting).toEqual(good);
    });
    it('records tombstones for removed monsters and clears them when an id returns', () => {
        const a = monster('a', 1); const b = monster('b', 1);
        expect(applyLocalMonsterChangeToTombstones([a, b], [a], {}, 50)).toEqual({ b: 50 });
        expect(applyLocalMonsterChangeToTombstones([a], [a, b], { b: 50 }, 60)).toEqual({});
        expect(sanitizeMonsterTombstones({ a: 5, b: 'x', c: -1, d: Number.NaN })).toEqual({ a: 5 });
    });
});
