/**
 * Lotto H9: dopo un deploy, una pagina della build vecchia chiede un chunk che non esiste più (il rewrite SPA risponde index.html: «Failed to load module script … MIME type text/html»).
 * Logica di recupero (dipendenze iniettate): un solo ricaricamento automatico, nessun ciclo, avviso (con «Ricarica») al secondo errore, a scheda già in uso, offline o con lo storage bloccato.
 */
import { describe, expect, it, vi } from 'vitest';
import { CHUNK_RELOAD_KEY, CHUNK_RELOAD_WINDOW_MS, STARTUP_WINDOW_MS, createChunkRecovery, isChunkLoadError } from './chunkRecovery';

const memoryStorage = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); }, data };
};

const make = (over: Partial<Parameters<typeof createChunkRecovery>[0]> = {}) => {
    const storage = memoryStorage();
    const clock = { t: 1_000_000 };
    const reload = vi.fn();
    const waitForNewVersion = vi.fn(() => Promise.resolve());
    const recovery = createChunkRecovery({
        getStorage: () => storage, now: () => clock.t, reload, isOnline: () => true, pageStartedAt: clock.t, waitForNewVersion, ...over,
    });
    return { recovery, storage, clock, reload, waitForNewVersion };
};
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('isChunkLoadError', () => {
    it.each([
        'Failed to fetch dynamically imported module: https://x/assets/js/feats.it-CWrjrNr6.js',
        'error loading dynamically imported module',
        'Importing a module script failed.',
        'Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html"',
        'Unable to preload CSS for /assets/x.css',
    ])('%s', message => expect(isChunkLoadError(new Error(message))).toBe(true));
    it('un altro errore no', () => {
        expect(isChunkLoadError(new Error('x is not a function'))).toBe(false);
        expect(isChunkLoadError(undefined)).toBe(false);
    });
});

describe('un solo ricaricamento, nessun ciclo', () => {
    it('al primo errore all\'avvio: attende la build nuova, poi ricarica una volta; segno scritto', async () => {
        const { recovery, reload, storage, waitForNewVersion } = make();
        expect(recovery.report()).toBe('reloading');
        expect(storage.data.has(CHUNK_RELOAD_KEY)).toBe(true);
        await flush();
        expect(waitForNewVersion).toHaveBeenCalledTimes(1);
        expect(reload).toHaveBeenCalledTimes(1);
        expect(recovery.getNotice()).toBeNull();
    });
    it('più errori insieme (più chunk, evento e catch): un solo ricaricamento, un solo attesa', async () => {
        const { recovery, reload, waitForNewVersion } = make();
        expect(recovery.report()).toBe('reloading');
        expect(recovery.report()).toBe('reloading');
        expect(recovery.report()).toBe('reloading');
        await flush();
        expect(waitForNewVersion).toHaveBeenCalledTimes(1);
        expect(reload).toHaveBeenCalledTimes(1);
    });
    it('non ricarica prima che la build nuova abbia preso il controllo', async () => {
        let resolveNew: () => void = () => undefined;
        const waitForNewVersion = vi.fn(() => new Promise<void>(resolve => { resolveNew = resolve; }));
        const { recovery, reload } = make({ waitForNewVersion });
        recovery.report();
        await flush();
        expect(reload).not.toHaveBeenCalled();
        resolveNew();
        await flush();
        expect(reload).toHaveBeenCalledTimes(1);
    });
    it('secondo errore dopo il ricaricamento (entro la finestra): nessun nuovo ricaricamento, avviso con «Ricarica»', () => {
        const { recovery, reload, storage, clock } = make();
        storage.setItem(CHUNK_RELOAD_KEY, String(clock.t - 5_000));
        expect(recovery.report()).toBe('notice');
        expect(recovery.getNotice()).toBe('repeated');
        expect(reload).not.toHaveBeenCalled();
    });
    it('passata la finestra il segno non conta più: ricarica di nuovo una volta', async () => {
        const { recovery, reload, storage, clock } = make();
        storage.setItem(CHUNK_RELOAD_KEY, String(clock.t - CHUNK_RELOAD_WINDOW_MS - 1));
        expect(recovery.report()).toBe('reloading');
        await flush();
        expect(reload).toHaveBeenCalledTimes(1);
    });
});

// Revisione di #193
describe('il ciclo è impossibile per costruzione', () => {
    it('il segno si confronta con l\'APERTURA della pagina nuova, non con l\'ora dell\'errore: segno 10 s prima dell\'apertura, secondo errore a 20 s dall\'apertura (30 s dal segno) → avviso, non un altro ricaricamento', () => {
        const { recovery, reload, storage, clock } = make();
        storage.setItem(CHUNK_RELOAD_KEY, String(clock.t - 10_000));
        clock.t += STARTUP_WINDOW_MS;
        expect(recovery.report()).toBe('notice');
        expect(recovery.getNotice()).toBe('repeated');
        expect(reload).not.toHaveBeenCalled();
    });
});

describe('un recupero già in corso: «reloading» finché non c\'è un avviso', () => {
    it('evento poi catch (stesso errore): il secondo vede ancora «reloading» (non si scarica il blob della build vecchia); con un avviso già mostrato resta «pending»', () => {
        const a = make();
        expect(a.recovery.report()).toBe('reloading');
        expect(a.recovery.report()).toBe('reloading');
        const b = make({ isOnline: () => false });
        expect(b.recovery.report()).toBe('notice');
        expect(b.recovery.report()).toBe('pending');
    });
});

describe('un errore che non è di un chunk: avviso generico, mai un ricaricamento che non serve', () => {
    it('`report({ chunk: false })`: avviso «failed» subito, nessun ricaricamento', () => {
        const { recovery, reload } = make();
        expect(recovery.report({ chunk: false })).toBe('notice');
        expect(recovery.getNotice()).toBe('failed');
        expect(reload).not.toHaveBeenCalled();
    });
});

describe('quando non si ricarica da soli: avviso', () => {
    it('scheda già in uso (oltre la finestra d\'avvio): solo l\'avviso, il ricaricamento perderebbe lo stato in memoria', () => {
        const { recovery, reload, clock } = make();
        clock.t += STARTUP_WINDOW_MS + 1;
        expect(recovery.report()).toBe('notice');
        expect(recovery.getNotice()).toBe('in-use');
        expect(reload).not.toHaveBeenCalled();
    });
    it('offline: avviso subito, nessun ricaricamento (la build nuova non si può scaricare)', () => {
        const { recovery, reload } = make({ isOnline: () => false });
        expect(recovery.report()).toBe('notice');
        expect(recovery.getNotice()).toBe('offline');
        expect(reload).not.toHaveBeenCalled();
    });
    it('storage bloccato (lancia): avviso, mai un ciclo', () => {
        const { recovery, reload } = make({ getStorage: () => { throw new Error('blocked'); } });
        expect(recovery.report()).toBe('notice');
        expect(recovery.getNotice()).toBe('storage');
        expect(reload).not.toHaveBeenCalled();
    });
    it('l\'avviso si segue con subscribe, e dopo l\'avviso gli errori successivi non lo ripetono né ricaricano', () => {
        const { recovery, reload } = make({ isOnline: () => false });
        const listener = vi.fn();
        recovery.subscribe(listener);
        recovery.report();
        expect(listener).toHaveBeenCalledTimes(1);
        expect(recovery.report()).toBe('pending');
        expect(listener).toHaveBeenCalledTimes(1);
        expect(reload).not.toHaveBeenCalled();
    });
});
