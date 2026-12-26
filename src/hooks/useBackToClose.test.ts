import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backToCloseCore } from './useBackToClose';

/** Minimal window.history + popstate simulation (no DOM environment is installed in this project). */
function createFakeWindow() {
    const entries: unknown[] = [{ page: 'base' }];
    let index = 0;
    const listeners = new Set<() => void>();
    const fire = () => listeners.forEach(listener => listener());
    const history = {
        get state() { return entries[index]; },
        get length() { return entries.length; },
        pushState(state: unknown) { entries.splice(index + 1); entries.push(state); index += 1; },
        back() { if (index > 0) { index -= 1; queueMicrotask(fire); } },
        forward() { if (index < entries.length - 1) { index += 1; queueMicrotask(fire); } },
    };
    return { history, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn), listeners, index: () => index };
}

const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe('useBackToClose core', () => {
    let win: ReturnType<typeof createFakeWindow>;
    beforeEach(() => { win = createFakeWindow(); vi.stubGlobal('window', win); backToCloseCore.reset(); });
    afterEach(() => { backToCloseCore.reset(); vi.unstubAllGlobals(); });

    it('pushes one marked entry on open and keeps the existing state', () => {
        backToCloseCore.register(() => {});
        expect(win.history.length).toBe(2);
        expect((win.history.state as Record<string, unknown>).page).toBe('base');
        expect((win.history.state as Record<string, unknown>).__backToClose).toBeTypeOf('number');
    });

    it('popstate (phone back) closes the view and stays on the base entry', async () => {
        const close = vi.fn();
        backToCloseCore.register(close);
        win.history.back();
        await flush();
        expect(close).toHaveBeenCalledTimes(1);
        expect(win.index()).toBe(0);
        expect(backToCloseCore.depth()).toBe(0);
    });

    it('closing from the UI pops the entry once, without calling close again or going back further', async () => {
        const close = vi.fn();
        const entry = backToCloseCore.register(close);
        backToCloseCore.release(entry);
        await flush();
        expect(close).not.toHaveBeenCalled();
        expect(win.index()).toBe(0);
        backToCloseCore.release(entry); // second release is a no-op: no double back
        await flush();
        expect(win.index()).toBe(0);
    });

    it('a release after the popstate already closed the view does not go back again', async () => {
        const entry = backToCloseCore.register(() => {});
        win.history.back();
        await flush();
        backToCloseCore.release(entry);
        await flush();
        expect(win.index()).toBe(0);
    });

    it('reopening many times leaves no leftover entries', async () => {
        for (let i = 0; i < 4; i += 1) {
            const entry = backToCloseCore.register(() => {});
            backToCloseCore.release(entry);
            await flush();
            expect(win.index()).toBe(0);
        }
    });

    it('stacked views close one at a time, topmost first', async () => {
        const closeA = vi.fn();
        const closeB = vi.fn();
        backToCloseCore.register(closeA);
        backToCloseCore.register(closeB);
        win.history.back();
        await flush();
        expect(closeB).toHaveBeenCalledTimes(1);
        expect(closeA).not.toHaveBeenCalled();
        win.history.back();
        await flush();
        expect(closeA).toHaveBeenCalledTimes(1);
        expect(win.index()).toBe(0);
    });

    it('closing a lower view from the UI while a higher one is open does not pop the higher entry', async () => {
        const closeB = vi.fn();
        const a = backToCloseCore.register(() => {});
        backToCloseCore.register(closeB);
        backToCloseCore.release(a);
        await flush();
        expect(closeB).not.toHaveBeenCalled();
        expect(win.index()).toBe(2);
        win.history.back();
        await flush();
        expect(closeB).toHaveBeenCalledTimes(1);
    });

    it('forward navigation onto an orphaned marked entry steps back out of it', async () => {
        const entry = backToCloseCore.register(() => {});
        backToCloseCore.release(entry);
        await flush();
        win.history.forward();
        await flush();
        await flush();
        expect(win.index()).toBe(0);
    });
});
