import { useRef, useState } from 'react';

type Entry = 'create' | 'join' | 'createGM' | 'joinGM';

/** Lock before starting the request, even for two clicks before React disables the button. */
export function useSessionEntry() {
    const locked = useRef(false);
    const [pending, setPending] = useState<Entry | null>(null);
    const [lastAction, setLastAction] = useState<Entry | null>(null);
    const start = async (action: Entry, work: () => Promise<unknown>) => {
        if (locked.current) return;
        locked.current = true;
        setLastAction(action);
        setPending(action);
        try { await work(); }
        finally {
            locked.current = false;
            setPending(null);
        }
    };
    return { start, pending, lastAction, busy: pending !== null };
}
