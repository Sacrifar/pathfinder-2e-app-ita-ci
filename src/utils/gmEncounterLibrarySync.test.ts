import { describe, expect, it } from 'vitest';
import type { GMEncounter } from './gmEncounterLibrary';
import {
    applyLocalEncounterChangeToTombstones, mergeEncounterLibrary, parseCloudEncounterDocs, sanitizeEncounterTombstones, type GMEncounterSnapshot,
} from './gmEncounterLibrarySync';

const enc = (id: string, updatedAt: number, name = id): GMEncounter => ({ id, name, creatures: [], hazards: [], createdAt: 1, updatedAt });
const snap = (encounters: GMEncounter[] = [], tombstones: Record<string, number> = {}): GMEncounterSnapshot => ({ encounters, tombstones });

describe('id non validi come id di documento', () => {
    it('le lapidi con id non valido si scartano; quelle valide restano', () => {
        expect(sanitizeEncounterTombstones({ ok: 5, 'a/b': 5, '..': 5, '': 5, __x__: 5, [`${'a'.repeat(129)}`]: 5 })).toEqual({ ok: 5 });
    });
    it('un documento cloud con un id interno non valido usa l\'id del documento', () => {
        const parsed = parseCloudEncounterDocs([{ id: 'doc1', data: { id: 'a/b', deleted: true, deletedAt: 9 } }]);
        expect(parsed.tombstones).toEqual({ doc1: 9 });
    });
});

describe('fusione degli incontri locale/cloud', () => {
    it('un altro computer: gli incontri solo nel cloud si scaricano, quelli solo qui salgono', () => {
        const result = mergeEncounterLibrary(snap([enc('a', 5)]), snap([enc('b', 9), enc('c', 7)]));
        expect(result.encounters.map(e => e.id).sort()).toEqual(['a', 'b', 'c']);
        expect(result.encounters[0].id).toBe('a');
        expect(result.changedLocal).toBe(true);
        expect(result.uploadEncounters.map(e => e.id)).toEqual(['a']);
    });

    it('vince la copia piu\' recente, da entrambe le parti; a parita\' resta la locale', () => {
        const local = mergeEncounterLibrary(snap([enc('a', 10, 'locale')]), snap([enc('a', 5, 'cloud')]));
        expect(local.encounters[0].name).toBe('locale');
        expect(local.uploadEncounters.map(e => e.id)).toEqual(['a']);
        const cloud = mergeEncounterLibrary(snap([enc('a', 5, 'locale')]), snap([enc('a', 10, 'cloud')]));
        expect(cloud.encounters[0].name).toBe('cloud');
        expect(cloud.uploadEncounters).toEqual([]);
        expect(cloud.changedLocal).toBe(true);
        const tie = mergeEncounterLibrary(snap([enc('a', 7, 'locale')]), snap([enc('a', 7, 'cloud')]));
        expect(tie.encounters[0].name).toBe('locale');
        expect(tie.changedLocal).toBe(false);
    });

    it('la lapide di un incontro eliminato vince su una copia piu\' vecchia; una modifica successiva alla lapide la batte', () => {
        const removed = mergeEncounterLibrary(snap([enc('a', 5), enc('b', 5)]), snap([], { a: 8 }));
        expect(removed.encounters.map(e => e.id)).toEqual(['b']);
        expect(removed.tombstones).toEqual({ a: 8 });
        expect(removed.uploadTombstones).toEqual([]);
        expect(removed.changedLocal).toBe(true);
        const kept = mergeEncounterLibrary(snap([enc('a', 9)]), snap([], { a: 8 }));
        expect(kept.encounters.map(e => e.id)).toEqual(['a']);
        expect(kept.uploadEncounters.map(e => e.id)).toEqual(['a']);
        // eliminato qui (offline) mentre il cloud ha ancora la copia: la lapide sale
        const offline = mergeEncounterLibrary(snap([], { a: 20 }), snap([enc('a', 10)]));
        expect(offline.encounters).toEqual([]);
        expect(offline.uploadTombstones).toEqual([{ id: 'a', deletedAt: 20 }]);
    });

    it('tra due lapidi vale la piu\' recente e senza cambiamenti non c\'e\' nulla da caricare', () => {
        const same = snap([enc('a', 5)], { z: 4 });
        const result = mergeEncounterLibrary(same, same);
        expect(result.changedLocal).toBe(false);
        expect(result.uploadEncounters).toEqual([]);
        expect(result.uploadTombstones).toEqual([]);
        expect(mergeEncounterLibrary(snap([], { z: 4 }), snap([], { z: 9 })).tombstones).toEqual({ z: 9 });
    });

    it('lapidi dopo una modifica locale: l\'id tolto ne riceve una, quello tornato la perde', () => {
        expect(applyLocalEncounterChangeToTombstones([enc('a', 1), enc('b', 1)], [enc('b', 2)], {}, 77)).toEqual({ a: 77 });
        expect(applyLocalEncounterChangeToTombstones([], [enc('a', 2)], { a: 5, z: 1 }, 77)).toEqual({ z: 1 });
    });
});

describe('documenti del cloud', () => {
    it('legge incontri e lapidi (data in ms o testo ISO); i documenti rovinati si saltano', () => {
        const docs = [
            { id: 'a', data: { id: 'a', encounter: { id: 'a', name: 'A', creatures: [], hazards: [], createdAt: 1 }, updatedAt: 50, deleted: false } },
            { id: 'b', data: { id: 'b', deleted: true, deletedAt: 90 } },
            { id: 'c', data: { id: 'c', deleted: true, deletedAt: '1970-01-01T00:00:01.000Z' } },
            { id: 'd', data: 'rotto' }, { id: 'e', data: { id: 'e', encounter: { name: '' } } }, { id: 'f', data: null },
        ];
        const parsed = parseCloudEncounterDocs(docs);
        expect(parsed.encounters.map(e => [e.id, e.name, e.updatedAt])).toEqual([['a', 'A', 50]]);
        expect(parsed.tombstones).toEqual({ b: 90, c: 1000 });
    });

    it('lapidi locali non valide si scartano', () => {
        expect(sanitizeEncounterTombstones({ a: 1, b: -1, c: 'x', '': 5 })).toEqual({ a: 1 });
        expect(sanitizeEncounterTombstones([1, 2])).toEqual({});
    });
});
