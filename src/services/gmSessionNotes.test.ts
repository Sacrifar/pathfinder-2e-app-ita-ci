import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTES_MAX_LENGTH, createNotesSaver, flushNotesOnHide, normalizeNotes, type NotesStatus } from './gmSessionNotes';

describe('F6 L15: note dell\'incontro, normalizzazione del testo', () => {
    it('normalizeNotes: valori non testo diventano vuoto, il testo lungo e\' troncato al massimo della regola', () => {
        expect(normalizeNotes(undefined)).toBe('');
        expect(normalizeNotes(42)).toBe('');
        expect(normalizeNotes({ text: 'x' })).toBe('');
        expect(normalizeNotes('ciao\nmondo')).toBe('ciao\nmondo');
        expect(normalizeNotes('a'.repeat(NOTES_MAX_LENGTH + 50))).toHaveLength(NOTES_MAX_LENGTH);
    });
});

describe('F6 L15: salvataggio ritardato delle note', () => {
    beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
    afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
    const setup = (save: (text: string) => Promise<void>) => {
        const statuses: NotesStatus[] = [];
        const saver = createNotesSaver({ save, onStatus: s => statuses.push(s), delayMs: 500 });
        return { saver, statuses };
    };

    it('salva solo l\'ultimo testo, dopo la pausa: tre tasti → una scrittura', async () => {
        const save = vi.fn(async () => undefined);
        const { saver, statuses } = setup(save);
        saver.change('a'); saver.change('ab'); saver.change('abc');
        await vi.advanceTimersByTimeAsync(499);
        expect(save).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(save).toHaveBeenCalledTimes(1);
        expect(save).toHaveBeenCalledWith('abc');
        expect(statuses[statuses.length - 1]).toBe('saved');
        expect(statuses[0]).toBe('saving');
    });
    it('flush salva subito quanto e\' in attesa e il timer non scrive una seconda volta', async () => {
        const save = vi.fn(async () => undefined);
        const { saver } = setup(save);
        saver.change('x');
        await saver.flush();
        expect(save).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(2000);
        expect(save).toHaveBeenCalledTimes(1);
    });
    it('un salvataggio fallito mostra l\'errore e il testo viene riprovato dal flush successivo', async () => {
        const save = vi.fn<(text: string) => Promise<void>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
        const { saver, statuses } = setup(save);
        saver.change('nota');
        await vi.advanceTimersByTimeAsync(500);
        expect(statuses[statuses.length - 1]).toBe('error');
        await saver.flush();
        expect(save).toHaveBeenCalledTimes(2);
        expect(save).toHaveBeenLastCalledWith('nota');
        expect(statuses[statuses.length - 1]).toBe('saved');
    });
    it('una modifica durante il salvataggio viene salvata dopo, in ordine, e lo stato finale e\' salvato', async () => {
        const order: string[] = [];
        let release: () => void = () => undefined;
        const save = vi.fn((text: string) => { order.push(text); return text === 'uno' ? new Promise<void>(resolve => { release = resolve; }) : Promise.resolve(); });
        const { saver, statuses } = setup(save);
        saver.change('uno');
        await vi.advanceTimersByTimeAsync(500);
        saver.change('due');
        await vi.advanceTimersByTimeAsync(500);
        expect(order).toEqual(['uno']);
        release();
        await vi.advanceTimersByTimeAsync(0);
        await saver.flush();
        expect(order).toEqual(['uno', 'due']);
        expect(statuses[statuses.length - 1]).toBe('saved');
    });
    it('dispose ferma il timer: niente scrittura dopo lo smontaggio', async () => {
        const save = vi.fn(async () => undefined);
        const { saver } = setup(save);
        saver.change('x');
        saver.dispose();
        await vi.advanceTimersByTimeAsync(2000);
        expect(save).not.toHaveBeenCalled();
    });
    it('offline: senza conferma entro il tempo lo stato e\' «in coda», non «in salvataggio» per sempre', async () => {
        const save = vi.fn(() => new Promise<void>(() => undefined));
        const statuses: NotesStatus[] = [];
        const saver = createNotesSaver({ save, onStatus: s => statuses.push(s), delayMs: 500, ackMs: 3000 });
        saver.change('nota');
        await vi.advanceTimersByTimeAsync(500);
        expect(statuses[statuses.length - 1]).toBe('saving');
        await vi.advanceTimersByTimeAsync(2999);
        expect(statuses[statuses.length - 1]).toBe('saving');
        await vi.advanceTimersByTimeAsync(1);
        expect(statuses[statuses.length - 1]).toBe('queued');
        // Una modifica successiva non aspetta la conferma della precedente
        saver.change('nota 2');
        await vi.advanceTimersByTimeAsync(500);
        expect(save).toHaveBeenLastCalledWith('nota 2');
    });
    it('la conferma arrivata dopo l\'attesa porta lo stato da «in coda» a «salvato»', async () => {
        let confirm: () => void = () => undefined;
        const save = vi.fn(() => new Promise<void>(resolve => { confirm = resolve; }));
        const statuses: NotesStatus[] = [];
        const saver = createNotesSaver({ save, onStatus: s => statuses.push(s), delayMs: 500, ackMs: 3000 });
        saver.change('nota');
        await vi.advanceTimersByTimeAsync(3500);
        expect(statuses[statuses.length - 1]).toBe('queued');
        confirm();
        await vi.advanceTimersByTimeAsync(0);
        expect(statuses[statuses.length - 1]).toBe('saved');
    });
    it('un rifiuto arrivato dopo l\'attesa porta lo stato da «in coda» a errore', async () => {
        let reject: (e: Error) => void = () => undefined;
        const save = vi.fn(() => new Promise<void>((_, rej) => { reject = rej; }));
        const statuses: NotesStatus[] = [];
        const saver = createNotesSaver({ save, onStatus: s => statuses.push(s), delayMs: 500, ackMs: 3000 });
        saver.change('nota');
        await vi.advanceTimersByTimeAsync(3500);
        reject(new Error('denied'));
        await vi.advanceTimersByTimeAsync(0);
        expect(statuses[statuses.length - 1]).toBe('error');
    });
    it('una conferma tardiva di una scrittura vecchia non cancella lo stato di una piu\' recente', async () => {
        const confirms: Array<() => void> = [];
        const save = vi.fn(() => new Promise<void>(resolve => { confirms.push(resolve); }));
        const statuses: NotesStatus[] = [];
        const saver = createNotesSaver({ save, onStatus: s => statuses.push(s), delayMs: 500, ackMs: 3000 });
        saver.change('uno');
        await vi.advanceTimersByTimeAsync(3500);
        saver.change('due');
        await vi.advanceTimersByTimeAsync(500);
        confirms[0]();
        await vi.advanceTimersByTimeAsync(0);
        expect(statuses[statuses.length - 1]).toBe('saving');
    });
});

describe('F6 L15: salvataggio quando la pagina si nasconde', () => {
    const fakeTarget = () => {
        const handlers = new Map<string, Set<() => void>>();
        return {
            handlers,
            addEventListener: (type: string, fn: () => void) => { (handlers.get(type) ?? handlers.set(type, new Set()).get(type)!).add(fn); },
            removeEventListener: (type: string, fn: () => void) => { handlers.get(type)?.delete(fn); },
            fire: (type: string) => handlers.get(type)?.forEach(fn => fn()),
        };
    };
    it('pagehide e visibilitychange (nascosta) salvano subito; visibilitychange con pagina visibile no', () => {
        const flush = vi.fn(async () => undefined);
        const win = fakeTarget();
        const doc = Object.assign(fakeTarget(), { visibilityState: 'visible' });
        flushNotesOnHide({ flush }, win, doc);
        win.fire('pagehide');
        expect(flush).toHaveBeenCalledTimes(1);
        doc.fire('visibilitychange');
        expect(flush).toHaveBeenCalledTimes(1);
        doc.visibilityState = 'hidden';
        doc.fire('visibilitychange');
        expect(flush).toHaveBeenCalledTimes(2);
    });
    it('la funzione restituita toglie gli ascoltatori', () => {
        const flush = vi.fn(async () => undefined);
        const win = fakeTarget();
        const doc = Object.assign(fakeTarget(), { visibilityState: 'hidden' });
        const stop = flushNotesOnHide({ flush }, win, doc);
        stop();
        win.fire('pagehide'); doc.fire('visibilitychange');
        expect(flush).not.toHaveBeenCalled();
    });
});
