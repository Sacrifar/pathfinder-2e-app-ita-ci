import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loadGameData = vi.hoisted(() => vi.fn<() => Promise<void>>());
vi.mock('./gameDataLoader', () => ({ loadGameData }));

import { PREFETCH_FALLBACK_DELAY_MS, PREFETCH_START_DELAY_MS, scheduleGameDataPrefetch, shouldPrefetchGameData } from './gameDataPrefetch';

/** requestIdleCallback finto: i callback si eseguono a mano con `runIdle()`. */
function stubIdle() {
    const queue = new Map<number, () => void>();
    let next = 1;
    vi.stubGlobal('requestIdleCallback', (cb: () => void) => { const id = next++; queue.set(id, cb); return id; });
    vi.stubGlobal('cancelIdleCallback', (id: number) => { queue.delete(id); });
    return { runIdle: () => { for (const [id, cb] of [...queue]) { queue.delete(id); cb(); } }, pending: () => queue.size };
}

const stubConnection = (connection: { saveData?: boolean; effectiveType?: string } | undefined) => {
    vi.stubGlobal('navigator', { connection });
};

/** Programma e lascia passare l'attesa iniziale: da qui `runIdle()` e' il momento in cui il browser e' libero. */
function scheduleAndWait() {
    const cancel = scheduleGameDataPrefetch();
    vi.advanceTimersByTime(PREFETCH_START_DELAY_MS);
    return cancel;
}

describe('prefetch a idle dei dati di gioco', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        loadGameData.mockReset();
        loadGameData.mockResolvedValue(undefined);
        stubConnection(undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('senza risparmio dati: nessuna chiamata subito ne\' durante l\'attesa, una sola dopo l\'idle', () => {
        const idle = stubIdle();
        scheduleGameDataPrefetch();
        vi.advanceTimersByTime(PREFETCH_START_DELAY_MS - 1);
        expect(idle.pending()).toBe(0); // ancora nessuna richiesta di idle: il primo paint non viene disturbato
        vi.advanceTimersByTime(1);
        expect(idle.pending()).toBe(1);
        expect(loadGameData).not.toHaveBeenCalled();
        idle.runIdle();
        expect(loadGameData).toHaveBeenCalledTimes(1);
    });

    it('con saveData non programma nulla', () => {
        const idle = stubIdle();
        stubConnection({ saveData: true });
        expect(shouldPrefetchGameData()).toBe(false);
        scheduleAndWait();
        expect(idle.pending()).toBe(0);
        idle.runIdle();
        vi.runAllTimers();
        expect(loadGameData).not.toHaveBeenCalled();
    });

    it.each(['slow-2g', '2g'])('connessione %s: nessun prefetch', (effectiveType) => {
        const idle = stubIdle();
        stubConnection({ effectiveType });
        scheduleAndWait();
        idle.runIdle();
        vi.runAllTimers();
        expect(loadGameData).not.toHaveBeenCalled();
    });

    it('saveData attivo anche con connessione 4g: nessun prefetch', () => {
        const idle = stubIdle();
        stubConnection({ saveData: true, effectiveType: '4g' });
        scheduleAndWait();
        idle.runIdle();
        vi.runAllTimers();
        expect(loadGameData).not.toHaveBeenCalled();
    });

    it.each(['3g', '4g', undefined])('connessione %s: prefetch', (effectiveType) => {
        const idle = stubIdle();
        stubConnection({ effectiveType });
        scheduleAndWait();
        idle.runIdle();
        expect(loadGameData).toHaveBeenCalledTimes(1);
    });

    it('se saveData si attiva mentre si aspetta, al momento di partire non carica', () => {
        const idle = stubIdle();
        scheduleAndWait();
        stubConnection({ saveData: true });
        idle.runIdle();
        expect(loadGameData).not.toHaveBeenCalled();
    });

    it('un errore del prefetch e\' silenzioso (nessuna promessa rifiutata non gestita)', async () => {
        vi.useRealTimers();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const idle = stubIdle();
        const unhandled = vi.fn();
        process.on('unhandledRejection', unhandled);
        try {
            loadGameData.mockRejectedValue(new Error('rete caduta'));
            scheduleAndWait();
            idle.runIdle();
            vi.useRealTimers();
            await new Promise((r) => setTimeout(r, 20));
            expect(loadGameData).toHaveBeenCalledTimes(1);
            expect(unhandled).not.toHaveBeenCalled();
        } finally {
            process.off('unhandledRejection', unhandled);
        }
    });

    it('annullato durante l\'attesa o prima dell\'idle (la home si chiude): non carica', () => {
        const idle = stubIdle();
        const cancelEarly = scheduleGameDataPrefetch();
        cancelEarly(); // durante l'attesa
        vi.advanceTimersByTime(PREFETCH_START_DELAY_MS * 2);
        expect(idle.pending()).toBe(0);

        const cancel = scheduleAndWait(); // gia' in coda come idle
        expect(idle.pending()).toBe(1);
        cancel();
        expect(idle.pending()).toBe(0);
        idle.runIdle();
        expect(loadGameData).not.toHaveBeenCalled();
    });

    it('senza requestIdleCallback usa un timer e si puo\' annullare', () => {
        vi.stubGlobal('requestIdleCallback', undefined);
        scheduleGameDataPrefetch();
        vi.advanceTimersByTime(PREFETCH_FALLBACK_DELAY_MS - 1);
        expect(loadGameData).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(loadGameData).toHaveBeenCalledTimes(1);

        loadGameData.mockClear();
        const cancel = scheduleGameDataPrefetch();
        cancel();
        vi.advanceTimersByTime(PREFETCH_FALLBACK_DELAY_MS * 2);
        expect(loadGameData).not.toHaveBeenCalled();
    });
});
