import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Character } from '../types';

const KEY = 'pf2e-characters';
const ch = (id: string, name = id) => ({ id, name }) as unknown as Character;

function makeStorage() {
    const data = new Map<string, string>();
    return {
        data,
        getItem: vi.fn((k: string) => (data.has(k) ? data.get(k)! : null)),
        setItem: vi.fn((k: string, v: string) => { data.set(k, v); }),
    };
}

describe('characterStorage', () => {
    let storage: ReturnType<typeof makeStorage>;
    let handlers: Record<string, () => void>;
    let mod: typeof import('./characterStorage');

    beforeEach(async () => {
        vi.useFakeTimers();
        storage = makeStorage();
        handlers = {};
        vi.stubGlobal('localStorage', storage);
        vi.stubGlobal('window', {
            dispatchEvent: vi.fn(),
            addEventListener: (n: string, h: () => void) => { handlers[n] = h; },
        });
        vi.stubGlobal('document', {
            visibilityState: 'visible',
            addEventListener: (n: string, h: () => void) => { handlers[n] = h; },
        });
        vi.resetModules();
        mod = await import('./characterStorage');
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('notifies session consumers after replacing the cached character', () => {
        mod.upsertCharacter(ch('a', 'Updated'));
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'pf2e-characters-changed' }));
        expect(mod.getCharacter('a')?.name).toBe('Updated');
    });

    it('reads its own writes before persisting', () => {
        mod.upsertCharacter(ch('a'));
        expect(mod.getCharacter('a')?.id).toBe('a');
        expect(storage.setItem).not.toHaveBeenCalled();
    });

    it('debounce coalesces writes', () => {
        mod.upsertCharacter(ch('a', '1'));
        mod.upsertCharacter(ch('a', '2'));
        mod.upsertCharacter(ch('a', '3'));
        vi.advanceTimersByTime(500);
        expect(storage.setItem).toHaveBeenCalledTimes(1);
        // edits of a stored character are timestamped (updatedAt), the rest is what was written last
        expect(JSON.parse(storage.data.get(KEY)!)).toEqual([expect.objectContaining({ id: 'a', name: '3', updatedAt: expect.any(String) })]);
    });

    it('immediate and flush write synchronously', () => {
        mod.upsertCharacter(ch('a'), { immediate: true });
        expect(storage.setItem).toHaveBeenCalledTimes(1);
        mod.upsertCharacter(ch('b'));
        mod.flushCharacterStorage();
        expect(storage.setItem).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(1000);
        expect(storage.setItem).toHaveBeenCalledTimes(2);
    });

    it('flushes on pagehide and when hidden', () => {
        mod.upsertCharacter(ch('a'));
        handlers.pagehide();
        expect(storage.setItem).toHaveBeenCalledTimes(1);
        mod.upsertCharacter(ch('b'));
        (document as unknown as { visibilityState: string }).visibilityState = 'hidden';
        handlers.visibilitychange();
        expect(storage.setItem).toHaveBeenCalledTimes(2);
    });

    it('deleteCharacter persists immediately', () => {
        mod.saveCharacters([ch('a'), ch('b')], { immediate: true });
        mod.deleteCharacter('a');
        expect(JSON.parse(storage.data.get(KEY)!)).toEqual([{ id: 'b', name: 'b' }]);
    });

    it('corrupt JSON yields []', () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        storage.data.set(KEY, '{not json');
        expect(mod.loadCharacters()).toEqual([]);
        err.mockRestore();
    });

    it('storage event invalidates the cache', () => {
        storage.data.set(KEY, JSON.stringify([ch('a')]));
        expect(mod.loadCharacters()).toHaveLength(1);
        storage.data.set(KEY, JSON.stringify([ch('a'), ch('b')]));
        (handlers.storage as unknown as (e: unknown) => void)({ key: KEY });
        expect(mod.loadCharacters()).toHaveLength(2);
    });

    it('triggers cloudSynchronizer save and delete automatically', () => {
        const cloudSave = vi.fn().mockResolvedValue(undefined);
        const cloudDelete = vi.fn().mockResolvedValue(undefined);
        mod.setCloudSynchronizer({ save: cloudSave, delete: cloudDelete });

        mod.upsertCharacter(ch('hero1'));
        expect(cloudSave).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1100);
        expect(cloudSave).toHaveBeenCalledTimes(1);
        expect(cloudSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'hero1' }));

        mod.deleteCharacter('hero1');
        expect(cloudDelete).toHaveBeenCalledTimes(1);
        expect(cloudDelete).toHaveBeenCalledWith('hero1');
    });

    describe('updatedAt follows real content changes', () => {
        const T0 = '2026-11-01T10:00:00.000Z';
        const full = (over: Record<string, unknown> = {}) => ({ id: 'a', name: 'A', updatedAt: T0, feats: [{ featId: 'x', level: 1 }], ...over }) as unknown as Character;

        it('a real edit bumps updatedAt past the stored copy and returns the stored character', () => {
            mod.saveCharacters([full()], { immediate: true });
            const stored = mod.upsertCharacter(full({ feats: [{ featId: 'x', level: 1 }, { featId: 'swift', level: 5 }] }), { immediate: true });
            expect(new Date(stored.updatedAt).getTime()).toBeGreaterThan(new Date(T0).getTime());
            expect(mod.getCharacter('a')?.updatedAt).toBe(stored.updatedAt);
        });

        it('same content (key order, undefined fields, other updatedAt) writes nothing and keeps updatedAt', () => {
            mod.saveCharacters([full()], { immediate: true });
            storage.setItem.mockClear();
            const cloudSave = vi.fn().mockResolvedValue(undefined);
            mod.setCloudSynchronizer({ save: cloudSave, delete: vi.fn() });
            const reordered = { feats: [{ level: 1, featId: 'x' }], name: 'A', extra: undefined, id: 'a', updatedAt: '2030-01-01T00:00:00.000Z' } as unknown as Character;
            const stored = mod.upsertCharacter(reordered, { immediate: true });
            expect(stored.updatedAt).toBe(T0);
            expect(storage.setItem).not.toHaveBeenCalled();
            vi.advanceTimersByTime(2000);
            expect(cloudSave).not.toHaveBeenCalled();
        });

        it('a silent normalization is saved locally but keeps updatedAt and never reaches the cloud', () => {
            mod.saveCharacters([full()], { immediate: true });
            const cloudSave = vi.fn().mockResolvedValue(undefined);
            mod.setCloudSynchronizer({ save: cloudSave, delete: vi.fn() });
            const stored = mod.upsertCharacter(full({ feats: [{ featId: 'swift', level: 1 }] }), { immediate: true, silent: true });
            expect(stored.updatedAt).toBe(T0);
            expect(JSON.parse(storage.data.get(KEY)!)[0].feats[0].featId).toBe('swift');
            vi.advanceTimersByTime(2000);
            expect(cloudSave).not.toHaveBeenCalled();
        });

        it('a cloud copy keeps its own updatedAt and is not uploaded back', () => {
            mod.saveCharacters([full()], { immediate: true });
            const cloudSave = vi.fn().mockResolvedValue(undefined);
            mod.setCloudSynchronizer({ save: cloudSave, delete: vi.fn() });
            const cloudCopy = full({ updatedAt: '2026-11-05T00:00:00.000Z', name: 'B' });
            mod.upsertCharacter(cloudCopy, { immediate: true, fromCloud: true });
            expect(mod.getCharacter('a')?.updatedAt).toBe('2026-11-05T00:00:00.000Z');
            vi.advanceTimersByTime(2000);
            expect(cloudSave).not.toHaveBeenCalled();
        });

        it('an in-place mutation of the stored object followed by upsert is still saved', () => {
            mod.saveCharacters([full()], { immediate: true });
            const same = mod.upsertCharacter(full({ name: 'A' }), { immediate: true });
            (same as unknown as { name: string }).name = 'mutated';
            const stored = mod.upsertCharacter(same, { immediate: true });
            expect(JSON.parse(storage.data.get(KEY)!)[0].name).toBe('mutated');
            expect(new Date(stored.updatedAt).getTime()).toBeGreaterThan(new Date(T0).getTime());
        });
    });
});
