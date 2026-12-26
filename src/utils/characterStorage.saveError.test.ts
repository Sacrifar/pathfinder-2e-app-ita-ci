import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Character } from '../types';

const ch = (id: string, name = id) => ({ id, name }) as unknown as Character;

function quotaError() {
    return new DOMException('The quota has been exceeded.', 'QuotaExceededError');
}

describe('characterStorage: errori di salvataggio', () => {
    let data: Map<string, string>;
    let failWith: unknown;
    let handlers: Record<string, (e?: unknown) => void>;
    let mod: typeof import('./characterStorage');

    beforeEach(async () => {
        vi.useFakeTimers();
        data = new Map();
        failWith = null;
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
            setItem: (k: string, v: string) => {
                if (failWith) throw failWith;
                data.set(k, v);
            },
            removeItem: (k: string) => { data.delete(k); },
        });
        handlers = {};
        vi.stubGlobal('window', { dispatchEvent: vi.fn(), addEventListener: (n: string, h: (e?: unknown) => void) => { handlers[n] = h; } });
        vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn() });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.resetModules();
        mod = await import('./characterStorage');
        mod._resetCharacterStorageForTests();
    });

    afterEach(() => {
        mod._resetCharacterStorageForTests();
        vi.restoreAllMocks();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('QuotaExceededError: riporta l\'errore tipizzato, non lancia e tiene lo stato in memoria', () => {
        failWith = quotaError();
        let result: ReturnType<typeof mod.saveCharacters> | undefined;
        expect(() => { result = mod.saveCharacters([ch('a', 'Nuovo')], { immediate: true }); }).not.toThrow();
        expect(result).toMatchObject({ ok: false, reason: 'quota' });
        expect(mod.getStorageSaveError()?.reason).toBe('quota');
        expect(mod.getCharacter('a')?.name).toBe('Nuovo');
        expect(data.has(mod.CHARACTERS_STORAGE_KEY)).toBe(false);
    });

    it('qualunque altra eccezione di setItem e\' "unavailable"', () => {
        failWith = new Error('SecurityError');
        const result = mod.saveCharacters([ch('a')], { immediate: true });
        expect(result).toMatchObject({ ok: false, reason: 'unavailable' });
    });

    it('il salvataggio con debounce che fallisce pubblica l\'errore, poi il successivo lo toglie', () => {
        const listener = vi.fn();
        mod.subscribeStorageSaveError(listener);
        failWith = quotaError();
        mod.upsertCharacter(ch('a', '1'));
        vi.advanceTimersByTime(500);
        expect(mod.getStorageSaveError()?.reason).toBe('quota');
        expect(listener).toHaveBeenCalledTimes(1);

        failWith = null;
        mod.upsertCharacter(ch('a', '2'));
        vi.advanceTimersByTime(500);
        expect(mod.getStorageSaveError()).toBeNull();
        expect(listener).toHaveBeenCalledTimes(2);
        expect(JSON.parse(data.get(mod.CHARACTERS_STORAGE_KEY)!)).toEqual([expect.objectContaining({ name: '2' })]);
    });

    it('retry con setItem di nuovo funzionante riporta OK e scrive lo stato in attesa', () => {
        failWith = quotaError();
        mod.saveCharacters([ch('a', 'Pending')], { immediate: true });
        expect(mod.flushCharacterStorage()).toMatchObject({ ok: false });

        failWith = null;
        expect(mod.flushCharacterStorage()).toEqual({ ok: true });
        expect(mod.getStorageSaveError()).toBeNull();
        expect(JSON.parse(data.get(mod.CHARACTERS_STORAGE_KEY)!)).toEqual([expect.objectContaining({ name: 'Pending' })]);
    });

    it('beforeunload con errore attivo chiede conferma al browser; senza errore no', () => {
        mod.saveCharacters([ch('a')], { immediate: true }); // registra i listener
        const ok = { preventDefault: vi.fn(), returnValue: 'x' };
        handlers.beforeunload(ok);
        expect(ok.preventDefault).not.toHaveBeenCalled();

        failWith = quotaError();
        mod.saveCharacters([ch('a', 'B')], { immediate: true });
        const blocked = { preventDefault: vi.fn(), returnValue: 'x' };
        handlers.beforeunload(blocked);
        expect(blocked.preventDefault).toHaveBeenCalled();
        expect(blocked.returnValue).toBe('');
    });

    it('evento storage con errore attivo non butta cache ne\' errore; senza errore la cache viene scartata', () => {
        failWith = quotaError();
        mod.saveCharacters([ch('a', 'Locale')], { immediate: true });
        handlers.storage({ key: mod.CHARACTERS_STORAGE_KEY });
        expect(mod.getStorageSaveError()?.reason).toBe('quota');
        expect(mod.getCharacter('a')?.name).toBe('Locale');
        // il prossimo salvataggio riscrive le modifiche locali
        failWith = null;
        expect(mod.flushCharacterStorage()).toEqual({ ok: true });
        expect(JSON.parse(data.get(mod.CHARACTERS_STORAGE_KEY)!)).toEqual([expect.objectContaining({ name: 'Locale' })]);

        // senza errore: comportamento invariato (cache scartata, riletta dallo storage)
        data.set(mod.CHARACTERS_STORAGE_KEY, JSON.stringify([ch('z', 'Altra scheda')]));
        handlers.storage({ key: mod.CHARACTERS_STORAGE_KEY });
        expect(mod.getCharacter('z')?.name).toBe('Altra scheda');
    });

    it('evento storage con errore attivo: adotta lo storage nuovo, sovrappone solo i personaggi non salvati di questa scheda', () => {
        mod.saveCharacters([ch('x', 'X0'), ch('y', 'Y0'), ch('z', 'Z0')], { immediate: true });
        failWith = quotaError();
        mod.upsertCharacter(ch('x', 'X di A'), { immediate: true });
        expect(mod.getStorageSaveError()?.reason).toBe('quota');

        // l'altra scheda: cancella Y, modifica Z, tocca X, aggiunge W
        data.set(mod.CHARACTERS_STORAGE_KEY, JSON.stringify([ch('x', 'X di B'), ch('z', 'Z nuovo'), ch('w', 'W')]));
        handlers.storage({ key: mod.CHARACTERS_STORAGE_KEY });

        expect(mod.getCharacter('y')).toBeUndefined();
        expect(mod.getCharacter('z')?.name).toBe('Z nuovo');
        expect(mod.getCharacter('w')?.name).toBe('W');
        expect(mod.getCharacter('x')?.name).toBe('X di A');
        expect(mod.getStorageSaveError()?.reason).toBe('quota');

        // il retry scrive il risultato unito e azzera l'errore
        failWith = null;
        expect(mod.flushCharacterStorage()).toEqual({ ok: true });
        const stored = JSON.parse(data.get(mod.CHARACTERS_STORAGE_KEY)!) as Character[];
        expect(stored.map((c) => c.name).sort()).toEqual(['W', 'X di A', 'Z nuovo']);
    });

    it('a salvataggio riuscito il risultato e\' ok e nessun errore e\' pubblicato', () => {
        expect(mod.saveCharacters([ch('a')], { immediate: true })).toEqual({ ok: true });
        expect(mod.getStorageSaveError()).toBeNull();
    });
});
