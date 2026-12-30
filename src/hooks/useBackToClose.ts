import { useEffect, useRef } from 'react';

/**
 * Lets the browser/phone "back" button close a modal or detail view instead of leaving the page.
 *
 * Opening pushes one marked history entry; `popstate` closes the view; closing from the UI
 * (or unmounting) pops that entry again with `history.back()` so entries never pile up.
 * Views can be stacked: each back closes only the topmost one.
 */
const MARKER = '__backToClose';

interface Entry {
    id: number;
    close: () => void;
    released: boolean;
    timer?: ReturnType<typeof setTimeout>;
}

const stack: Entry[] = [];
let nextId = 1;
/** Number of programmatic history.back() calls whose popstate must be ignored. */
let skipPops = 0;
let listening = false;

const currentMarker = (): number | undefined => {
    const state = window.history.state as Record<string, unknown> | null;
    const value = state?.[MARKER];
    return typeof value === 'number' ? value : undefined;
};

const onPopState = () => {
    if (skipPops > 0) { skipPops -= 1; return; }
    const landed = currentMarker();
    // Close every view above the entry we landed on (all of them when we landed on an unmarked entry). Ids grow with depth.
    const closing = stack.filter(entry => entry.id > (landed ?? 0));
    for (const entry of closing.reverse()) {
        stack.splice(stack.indexOf(entry), 1);
        entry.released = true;
        entry.close();
    }
    if (landed !== undefined && !stack.some(entry => entry.id === landed)) {
        // Landed on a marked entry that no longer has a view (orphan or forward navigation): step back out of it.
        skipPops += 1;
        window.history.back();
    }
};

const register = (close: () => void): Entry => {
    const entry: Entry = { id: nextId++, close, released: false };
    const state = window.history.state as Record<string, unknown> | null;
    window.history.pushState({ ...(state && typeof state === 'object' ? state : {}), [MARKER]: entry.id }, '');
    stack.push(entry);
    if (!listening) { window.addEventListener('popstate', onPopState); listening = true; }
    return entry;
};

const release = (entry: Entry) => {
    if (entry.released) return;
    entry.released = true;
    const index = stack.indexOf(entry);
    if (index !== -1) stack.splice(index, 1);
    // Only pop the history entry when it is the current one; otherwise it would remove someone else's.
    if (currentMarker() === entry.id) { skipPops += 1; window.history.back(); }
    // The listener stays attached: it must still swallow the popstate of the history.back() issued above.
};

/** Internals exposed for tests (the hook is a thin effect wrapper around them). */
export const backToCloseCore = {
    register,
    release,
    reset: () => { stack.splice(0); skipPops = 0; if (listening) { window.removeEventListener('popstate', onPopState); listening = false; } },
    depth: () => stack.length,
};

export function useBackToClose(isOpen: boolean, onClose: () => void): void {
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const pending = useRef<Entry | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        // Re-run right after a cleanup (React StrictMode, effect re-subscription): keep the same history entry.
        let entry = pending.current;
        if (entry && !entry.released) clearTimeout(entry.timer);
        else entry = register(() => closeRef.current());
        pending.current = entry;
        const mine = entry;
        return () => {
            // Deferred so an immediate re-run of this effect can reuse the entry instead of back()-ing and re-pushing.
            mine.timer = setTimeout(() => { if (pending.current === mine) pending.current = null; release(mine); }, 0);
        };
    }, [isOpen]);
}
