import { registerSW } from 'virtual:pwa-register';
import { flushCharacterStorage, waitForCloudOps } from './characterStorage';

const UPDATE_INTERVAL_MS = 15 * 60 * 1000;
const ACTIVATION_TIMEOUT_MS = 30 * 1000;

/** updateSW() does NOT wait for controllerchange (and is a no-op in autoUpdate mode). */
function activateUpdate(worker: ServiceWorker, updateSW: () => Promise<void>): Promise<void> {
    return new Promise((resolve, reject) => {
        const container = navigator.serviceWorker;
        let settled = false;
        const finish = (error?: Error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            container.removeEventListener('controllerchange', check);
            worker.removeEventListener('statechange', check);
            if (error) reject(error);
            else resolve();
        };
        const check = () => {
            if (container.controller === worker) finish();
            else if (worker.state === 'redundant') finish(new Error('Updated service worker became redundant'));
        };
        const timeout = setTimeout(() => finish(new Error('Updated service worker did not take control')), ACTIVATION_TIMEOUT_MS);
        // Subscribe before sending the message: another tab can activate this worker too.
        container.addEventListener('controllerchange', check);
        worker.addEventListener('statechange', check);
        void updateSW().then(check, error => finish(error));
        check();
    });
}

export function createPwaUpdates() {
    let started = false;
    let available = false;
    let reloading = false;
    let registration: ServiceWorkerRegistration | undefined;
    let updateSW: ReturnType<typeof registerSW> | undefined;
    let pageController: ServiceWorker | null = null;
    const listeners = new Set<() => void>();
    const notify = () => {
        if (available) return;
        available = true;
        listeners.forEach(listener => listener());
    };
    const controllerChanged = () => {
        const controller = navigator.serviceWorker.controller;
        // First installation isn't an update. Comparing worker identities also
        // ignores repeated notifications for the version this page already runs.
        if (!pageController) pageController = controller;
        else if (controller && controller !== pageController) notify();
    };

    return {
        getSnapshot: () => available,
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        start: () => {
            if (started || !('serviceWorker' in navigator)) return;
            started = true;
            pageController = navigator.serviceWorker.controller;
            // Native event also covers activations from other tabs, independently
            // of Workbox's isUpdate/isExternal heuristics.
            navigator.serviceWorker.addEventListener('controllerchange', controllerChanged);

            updateSW = registerSW({
                immediate: true,
                onNeedRefresh: notify,
                // In plugin v2 autoUpdate this fires on 'activated', potentially
                // BEFORE clients.claim()/controllerchange. Never reload here.
                onNeedReload: () => {
                    if (pageController && registration?.active && registration.active !== pageController) notify();
                    controllerChanged();
                },
                onRegisteredSW: (_url, registered) => {
                    if (!registered) return;
                    registration = registered;
                    let checking = false;
                    const checkForUpdate = async () => {
                        if (checking || !navigator.onLine || document.visibilityState !== 'visible') return;
                        checking = true;
                        try {
                            await registered.update();
                        } catch {
                            // Transient network failures must not interrupt the app; retry on return/online.
                        } finally {
                            checking = false;
                        }
                    };
                    // These live for the page lifetime; start() is idempotent, including in StrictMode.
                    window.setInterval(checkForUpdate, UPDATE_INTERVAL_MS);
                    window.addEventListener('focus', checkForUpdate);
                    window.addEventListener('online', checkForUpdate);
                    document.addEventListener('visibilitychange', checkForUpdate);
                    void checkForUpdate();
                },
                onRegisterError: error => console.error('Service worker registration failed', error),
            });
        },
        reload: async () => {
            if (!available || reloading) return;
            reloading = true;
            try {
                const controller = navigator.serviceWorker.controller;
                const target = registration?.waiting
                    ?? (registration?.active !== pageController ? registration?.active : null)
                    ?? (controller !== pageController ? controller : null);
                if (!target || !updateSW) {
                    // Never navigate through the old worker while an update is still
                    // installing (or registration hasn't completed). Allow a retry.
                    reloading = false;
                    return;
                }
                // Supports both a waiting worker and an automatically activated
                // worker that has not yet claimed this client. The plugin's promise
                // alone cannot guarantee that the next navigation uses the new shell.
                await activateUpdate(target, updateSW);
                // Activation alone is insufficient: the new worker must control the
                // navigation so navigateFallback serves its new precached index.html.
                flushCharacterStorage();
                await waitForCloudOps();
                // Include edits made while activation/cloud writes were pending.
                const flushed = flushCharacterStorage();
                if (!flushed.ok) {
                    // Reloading would lose the unsaved changes: the storage-error notice stays, retry is possible
                    reloading = false;
                    return;
                }
                window.location.reload();
                // Keep the guard set until navigation, even on duplicate events/clicks.
            } catch (error) {
                reloading = false;
                console.error('Service worker update failed; reload can be retried', error);
            }
        },
    };
}

// One registration/store, independent of React mounts and route changes.
export const pwaUpdates = createPwaUpdates();
