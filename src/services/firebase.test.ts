import { afterAll, describe, expect, it, vi } from 'vitest';

/* B477. Con isolate:false i pacchetti firebase restano nel worker anche dopo vi.resetModules(): rivalutare services/firebase.ts
 * chiamava initializeFirestore() una seconda volta con opzioni nuove e lanciava «has already been called with different options»
 * a livello di file, a seconda dell'ordine in cui il worker eseguiva i file. L'init deve essere idempotente. */
afterAll(() => { vi.resetModules(); });

describe('services/firebase: init di Firestore idempotente', () => {
    it('rivalutare il modulo dopo vi.resetModules() non lancia e restituisce lo stesso Firestore', async () => {
        vi.resetModules();
        const first = await import('./firebase');
        vi.resetModules();
        const second = await import('./firebase');
        expect(second).not.toBe(first);
        expect(second.db).toBe(first.db);
        expect(second.app).toBe(first.app);
    });
});
