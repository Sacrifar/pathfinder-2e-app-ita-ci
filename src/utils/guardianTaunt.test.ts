import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { addTaunt, getMaxTaunts } from './guardianTaunt';

afterEach(() => { vi.useRealTimers(); });

function group(featId: string): Character {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const guardian: Character = { ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Guardian')!,
        feats: [{ featId, level: 8, source: 'class' }] };
    return ['a', 'b', 'c'].reduce((c, id) => addTaunt(c, id), guardian);
}
const ids = (c: Character) => c.guardianTaunt!.activeTaunts!.map(t => t.targetId);

for (const featId of ['group-taunt', 'i991vEx2T7y5L6Ke']) {
    it(`${featId} conserva la scheda iniziale anche riprovocando a elenco pieno`, () => {
        const c = group(featId);
        const original = structuredClone(c.guardianTaunt);
        vi.setSystemTime(1000);
        const again = addTaunt(c, 'b', 'altro nome');
        expect.soft(c.guardianTaunt).toEqual(original);
        expect(again.guardianTaunt!.activeTaunts).toEqual(original!.activeTaunts!.map(t =>
            t.targetId === 'b' ? { ...t, startedAt: new Date(1000).toISOString() } : t));
    });

    it(`${featId} scarta il primo a parità di data, contando il rinnovo`, () => {
        const c = group(featId);
        vi.setSystemTime(1000);
        const refreshed = addTaunt(c, 'a');
        expect.soft(ids(refreshed)).toEqual(['a', 'b', 'c']);
        const next = addTaunt(refreshed, 'd');
        expect(ids(next)).toEqual(['a', 'c', 'd']);
        expect(ids(refreshed)).toEqual(['a', 'b', 'c']);
        expect(ids(addTaunt(next, 'e'))).toEqual(['a', 'd', 'e']);
    });

    it(`${featId} sotto soglia riduce solo alla provocazione successiva e conserva il bersaglio scelto`, () => {
        const low = { ...group(featId), level: 7 };
        expect(getMaxTaunts(low)).toBe(1);
        for (const id of ['d', 'b']) {
            const next = addTaunt(low, id);
            expect.soft(ids(next)).toEqual([id]);
            expect.soft(next.guardianTaunt!.maxTaunts).toBe(1);
        }
        expect(ids(low)).toEqual(['a', 'b', 'c']);
        expect(getMaxTaunts({ ...low, level: 8 })).toBe(3);
    });
}
