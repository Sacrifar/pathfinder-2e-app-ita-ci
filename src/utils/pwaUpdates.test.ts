import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerSW } from 'virtual:pwa-register';
import type { Character } from '../types';
import { _resetCharacterStorageForTests, setCloudSynchronizer, upsertCharacter } from './characterStorage';
import { createPwaUpdates } from './pwaUpdates';

vi.mock('virtual:pwa-register', () => ({ registerSW: vi.fn() }));

describe('PWA updates', () => {
    let updates: ReturnType<typeof createPwaUpdates>;
    let options: NonNullable<Parameters<typeof registerSW>[0]>;
    let data: Map<string, string>;
    let storage: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn>; clear: ReturnType<typeof vi.fn> };
    let page: EventTarget & { visibilityState: string };
    let browser: EventTarget & { location: { reload: ReturnType<typeof vi.fn> }; setInterval: typeof setInterval };
    let serviceWorkers: EventTarget & { controller: ServiceWorker | null };
    let network: { onLine: boolean; serviceWorker?: typeof serviceWorkers };
    let registration: { update: ReturnType<typeof vi.fn>; waiting: ServiceWorker | null; active: ServiceWorker | null };
    let updateSW: ReturnType<typeof vi.fn>;

    function worker(state: ServiceWorkerState = 'installed') {
        return Object.assign(new EventTarget(), { state }) as ServiceWorker;
    }

    function takeControl(next: ServiceWorker) {
        Object.assign(next, { state: 'activated' });
        registration.waiting = null;
        registration.active = next;
        serviceWorkers.controller = next;
        serviceWorkers.dispatchEvent(new Event('controllerchange'));
        options.onNeedReload?.();
    }

    function updateReady() {
        registration.waiting = worker();
        options.onNeedRefresh?.();
        return registration.waiting;
    }

    beforeEach(() => {
        vi.useFakeTimers();
        updateSW = vi.fn().mockResolvedValue(undefined);
        vi.mocked(registerSW).mockReset();
        vi.mocked(registerSW).mockImplementation(value => {
            options = value ?? {};
            return updateSW;
        });
        data = new Map([
            ['pf2e-characters', '[{"id":"saved","name":"Saved"}]'],
            ['pf2e-language', 'it'],
            ['unrelated-setting', 'keep'],
        ]);
        storage = {
            getItem: vi.fn((key: string) => data.get(key) ?? null),
            setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
            removeItem: vi.fn(),
            clear: vi.fn(),
        };
        page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
        browser = Object.assign(new EventTarget(), { location: { reload: vi.fn() }, setInterval });
        serviceWorkers = Object.assign(new EventTarget(), { controller: worker('activated') as ServiceWorker | null });
        network = { onLine: true, serviceWorker: serviceWorkers };
        registration = { update: vi.fn().mockResolvedValue(undefined), waiting: null, active: serviceWorkers.controller };
        vi.stubGlobal('window', browser);
        vi.stubGlobal('document', page);
        vi.stubGlobal('navigator', network);
        vi.stubGlobal('localStorage', storage);
        _resetCharacterStorageForTests();
        updates = createPwaUpdates();
    });

    afterEach(() => {
        _resetCharacterStorageForTests();
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    function registered(update = vi.fn().mockResolvedValue(undefined)) {
        updates.start();
        registration.update = update;
        options.onRegisteredSW?.('/sw.js', registration as unknown as ServiceWorkerRegistration);
        return update;
    }

    it('registers only once, without showing an update on first installation', () => {
        registered();
        updates.start();
        options.onOfflineReady?.();
        expect(registerSW).toHaveBeenCalledTimes(1);
        expect(options.immediate).toBe(true);
        expect(updates.getSnapshot()).toBe(false);
        expect(browser.location.reload).not.toHaveBeenCalled();
    });

    it('does nothing when service workers are unsupported', () => {
        delete network.serviceWorker;
        updates.start();
        expect(registerSW).not.toHaveBeenCalled();
    });

    it('notifies about a waiting update without activating, reloading or touching persisted data', () => {
        const listener = vi.fn();
        const unsubscribe = updates.subscribe(listener);
        updates.start();
        updateReady();
        expect(listener).toHaveBeenCalledTimes(1);
        expect(updates.getSnapshot()).toBe(true);
        expect(browser.location.reload).not.toHaveBeenCalled();
        expect(updateSW).not.toHaveBeenCalled();
        expect(storage.setItem).not.toHaveBeenCalled();
        expect(storage.removeItem).not.toHaveBeenCalled();
        expect(storage.clear).not.toHaveBeenCalled();
        unsubscribe();
        options.onNeedRefresh?.();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('keeps an update detected before the UI subscribes', () => {
        updates.start();
        updateReady();
        updates.subscribe(vi.fn());
        expect(updates.getSnapshot()).toBe(true);
    });

    it('activates once, waits for control, then flushes pending characters before one reload', async () => {
        await updates.reload();
        expect(browser.location.reload).not.toHaveBeenCalled();
        registered();
        const next = updateReady();
        upsertCharacter({ id: 'pending', name: 'Pending edit' } as Character);
        expect(storage.setItem).not.toHaveBeenCalled();
        browser.location.reload.mockImplementation(() => {
            expect(JSON.parse(data.get('pf2e-characters')!)).toEqual([
                { id: 'saved', name: 'Saved' },
                { id: 'pending', name: 'Pending edit' },
            ]);
        });
        const reload = updates.reload();
        await updates.reload();
        expect(updateSW).toHaveBeenCalledTimes(1);
        expect(browser.location.reload).not.toHaveBeenCalled();
        // activated isn't sufficient: clients.claim() / controllerchange can arrive later.
        Object.assign(next, { state: 'activated' });
        next.dispatchEvent(new Event('statechange'));
        await Promise.resolve();
        expect(browser.location.reload).not.toHaveBeenCalled();
        takeControl(next);
        await reload;
        options.onNeedRefresh?.();
        await updates.reload();
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
        expect(data.get('pf2e-language')).toBe('it');
        expect(data.get('unrelated-setting')).toBe('keep');
        expect(storage.clear).not.toHaveBeenCalled();
        expect(storage.removeItem).not.toHaveBeenCalled();
    });

    it('does not reload while the local save is failing, and can retry once it works again', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        registered();
        const next = updateReady();
        storage.setItem.mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        upsertCharacter({ id: 'pending', name: 'Pending edit' } as Character, { immediate: true });
        const first = updates.reload();
        takeControl(next);
        await first;
        expect(browser.location.reload).not.toHaveBeenCalled();

        storage.setItem.mockImplementation((key: string, value: string) => { data.set(key, value); });
        await updates.reload();
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
        expect(JSON.parse(data.get('pf2e-characters')!)).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'pending' })]));
        vi.restoreAllMocks();
    });

    it('checks at registration and every 15 minutes while visible and online', async () => {
        const update = registered();
        expect(update).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
        expect(update).toHaveBeenCalledTimes(2);
    });

    it('checks on focus, reconnection and visibility, coalescing concurrent requests', async () => {
        let resolve!: () => void;
        const update = registered(vi.fn(() => new Promise<void>(done => { resolve = done; })));
        browser.dispatchEvent(new Event('focus'));
        browser.dispatchEvent(new Event('online'));
        page.dispatchEvent(new Event('visibilitychange'));
        expect(update).toHaveBeenCalledTimes(1);
        resolve();
        await Promise.resolve();
        browser.dispatchEvent(new Event('focus'));
        expect(update).toHaveBeenCalledTimes(2);
        resolve();
        await Promise.resolve();
        browser.dispatchEvent(new Event('online'));
        expect(update).toHaveBeenCalledTimes(3);
        resolve();
        await Promise.resolve();
        page.dispatchEvent(new Event('visibilitychange'));
        expect(update).toHaveBeenCalledTimes(4);
        resolve();
        await Promise.resolve();
    });

    it('skips hidden/offline checks and retries when returning online', async () => {
        network.onLine = false;
        const update = registered();
        await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
        expect(update).not.toHaveBeenCalled();
        network.onLine = true;
        page.visibilityState = 'hidden';
        browser.dispatchEvent(new Event('online'));
        expect(update).not.toHaveBeenCalled();
        page.visibilityState = 'visible';
        page.dispatchEvent(new Event('visibilitychange'));
        expect(update).toHaveBeenCalledTimes(1);
    });

    it('recovers from a failed network check without an unhandled rejection', async () => {
        const update = registered(vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined));
        await Promise.resolve();
        browser.dispatchEvent(new Event('online'));
        expect(update).toHaveBeenCalledTimes(2);
        expect(updates.getSnapshot()).toBe(false);
    });

    it('tolerates an unavailable registration', () => {
        updates.start();
        options.onRegisteredSW?.('/sw.js', undefined);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('lets another tab keep its edits when one tab accepts an update', async () => {
        registered();
        const firstTabOptions = options;
        const otherTab = createPwaUpdates();
        otherTab.start();
        options.onRegisteredSW?.('/sw.js', registration as unknown as ServiceWorkerRegistration);
        const next = updateReady();
        firstTabOptions.onNeedRefresh?.();
        const reload = updates.reload();
        takeControl(next);
        await reload;
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
        expect(otherTab.getSnapshot()).toBe(true);
        // Activation notifications never invoke the other tab's reload action.
        options.onNeedReload?.();
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
        await otherTab.reload();
        expect(browser.location.reload).toHaveBeenCalledTimes(2);
        expect(updateSW).toHaveBeenCalledTimes(2);
    });

    it('detects another tab taking control even without plugin callbacks', async () => {
        registered();
        serviceWorkers.controller = worker('activated');
        serviceWorkers.dispatchEvent(new Event('controllerchange'));
        expect(updates.getSnapshot()).toBe(true);
        expect(browser.location.reload).not.toHaveBeenCalled();
        await updates.reload();
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
        expect(updateSW).toHaveBeenCalledTimes(1);
    });

    it('does not offer a reload for first install or for the controller the page already runs', () => {
        serviceWorkers.controller = null;
        registered();
        takeControl(worker('activated'));
        expect(updates.getSnapshot()).toBe(false);
        // Simulate the document loaded by the accepted reload: no persistent reload loop.
        const freshPage = createPwaUpdates();
        freshPage.start();
        options.onNeedReload?.();
        serviceWorkers.dispatchEvent(new Event('controllerchange'));
        expect(freshPage.getSnapshot()).toBe(false);
        expect(browser.location.reload).not.toHaveBeenCalled();
    });

    it('does not navigate with the old controller if a notification precedes registration/readiness', async () => {
        updates.start();
        options.onNeedRefresh?.();
        await updates.reload();
        expect(browser.location.reload).not.toHaveBeenCalled();
        options.onRegisteredSW?.('/sw.js', registration as unknown as ServiceWorkerRegistration);
        const next = updateReady();
        const reload = updates.reload();
        takeControl(next);
        await reload;
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
    });

    it('handles a worker activated by another tab between notification and acceptance', async () => {
        registered();
        const next = updateReady();
        takeControl(next);
        await updates.reload();
        expect(updateSW).toHaveBeenCalledTimes(1);
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
    });

    it('waits for clients.claim after the autoUpdate activated callback, even if updateSW has resolved', async () => {
        registered();
        const next = worker('activated');
        registration.active = next;
        options.onNeedReload?.();
        expect(updates.getSnapshot()).toBe(true);
        const reload = updates.reload();
        await Promise.resolve();
        expect(updateSW).toHaveBeenCalledTimes(1);
        expect(browser.location.reload).not.toHaveBeenCalled();
        takeControl(next);
        await reload;
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
    });

    it('waits for pending cloud saves and preserves edits made during activation and cloud writes', async () => {
        registered();
        const next = updateReady();
        let finishSave!: () => void;
        const save = vi.fn().mockImplementationOnce(() => new Promise<void>(resolve => { finishSave = resolve; }))
            .mockResolvedValue(undefined);
        setCloudSynchronizer({ save, delete: vi.fn().mockResolvedValue(undefined) });
        const reload = updates.reload();
        upsertCharacter({ id: 'pending', name: 'During activation' } as Character);
        takeControl(next);
        await Promise.resolve();
        expect(save).toHaveBeenCalledTimes(1);
        expect(browser.location.reload).not.toHaveBeenCalled();
        upsertCharacter({ id: 'pending', name: 'During cloud save' } as Character);
        finishSave();
        await reload;
        expect(JSON.parse(data.get('pf2e-characters')!)[1].name).toBe('During cloud save');
        expect(browser.location.reload).toHaveBeenCalledTimes(1);
    });

    it.each(['message failure', 'timeout', 'redundant'] as const)('allows retry after %s without navigating through the old worker', async failure => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            registered();
            const next = updateReady();
            if (failure === 'message failure') updateSW.mockRejectedValueOnce(new Error('message failed'));
            const reload = updates.reload();
            if (failure === 'timeout') await vi.advanceTimersByTimeAsync(30_000);
            if (failure === 'redundant') {
                Object.assign(next, { state: 'redundant' });
                next.dispatchEvent(new Event('statechange'));
            }
            await reload;
            expect(browser.location.reload).not.toHaveBeenCalled();
            expect(updates.getSnapshot()).toBe(true);
            const retryWorker = updateReady();
            const retry = updates.reload();
            takeControl(retryWorker);
            await retry;
            expect(updateSW).toHaveBeenCalledTimes(2);
            expect(browser.location.reload).toHaveBeenCalledTimes(1);
            expect(log).toHaveBeenCalledTimes(1);
        } finally {
            log.mockRestore();
        }
    });
});
