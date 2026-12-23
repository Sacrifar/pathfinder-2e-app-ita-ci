import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    BOOTSTRAP_RELOAD_KEY,
    BOOTSTRAP_RELOAD_WINDOW_MS,
    clearBootstrapReloadMark,
    handleBootstrapFailure,
} from './bootstrapRetry';

describe('bootstrapRetry', () => {
    let data: Map<string, string>;
    let storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
    let reload: ReturnType<typeof vi.fn>;
    let showMessage: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        data = new Map();
        storage = {
            getItem: (k) => data.get(k) ?? null,
            setItem: (k, v) => { data.set(k, v); },
            removeItem: (k) => { data.delete(k); },
        };
        reload = vi.fn();
        showMessage = vi.fn();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('first failure: writes the key and reloads', () => {
        const result = handleBootstrapFailure({ getStorage: () => storage, now: () => 1000, reload, showMessage });
        expect(result).toBe(true);
        expect(data.get(BOOTSTRAP_RELOAD_KEY)).toBe('1000');
        expect(reload).toHaveBeenCalledTimes(1);
        expect(showMessage).not.toHaveBeenCalled();
    });

    it('second failure within the window: no reload, message shown', () => {
        data.set(BOOTSTRAP_RELOAD_KEY, '1000');
        const result = handleBootstrapFailure({ getStorage: () => storage, now: () => 1000 + BOOTSTRAP_RELOAD_WINDOW_MS - 1, reload, showMessage });
        expect(result).toBe(false);
        expect(reload).not.toHaveBeenCalled();
        expect(showMessage).toHaveBeenCalledTimes(1);
    });

    it('failure after the window: reloads again', () => {
        data.set(BOOTSTRAP_RELOAD_KEY, '1000');
        handleBootstrapFailure({ getStorage: () => storage, now: () => 1000 + BOOTSTRAP_RELOAD_WINDOW_MS, reload, showMessage });
        expect(reload).toHaveBeenCalledTimes(1);
        expect(showMessage).not.toHaveBeenCalled();
    });

    it('storage that throws: message, no reload', () => {
        const result = handleBootstrapFailure({
            getStorage: () => { throw new Error('blocked'); },
            now: () => 1000,
            reload,
            showMessage,
        });
        expect(result).toBe(false);
        expect(reload).not.toHaveBeenCalled();
        expect(showMessage).toHaveBeenCalledTimes(1);
    });

    it('setItem that throws: message, no reload', () => {
        storage.setItem = () => { throw new Error('quota'); };
        handleBootstrapFailure({ getStorage: () => storage, now: () => 1000, reload, showMessage });
        expect(reload).not.toHaveBeenCalled();
        expect(showMessage).toHaveBeenCalledTimes(1);
    });

    it('waits for the service worker update before reloading, with a timeout', () => {
        vi.useFakeTimers();
        handleBootstrapFailure({
            getStorage: () => storage,
            now: () => 1000,
            reload,
            showMessage,
            requestUpdate: () => new Promise(() => {}),
        });
        expect(reload).not.toHaveBeenCalled();
        vi.advanceTimersByTime(2500);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('success: removes the key; throwing storage is ignored', () => {
        data.set(BOOTSTRAP_RELOAD_KEY, '1000');
        clearBootstrapReloadMark(() => storage);
        expect(data.has(BOOTSTRAP_RELOAD_KEY)).toBe(false);
        expect(() => clearBootstrapReloadMark(() => { throw new Error('blocked'); })).not.toThrow();
    });
});
