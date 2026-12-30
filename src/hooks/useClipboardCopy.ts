import { useCallback, useEffect, useRef, useState } from 'react';

export type ClipboardCopyState = 'idle' | 'done' | 'failed';

/** How long the confirmation stays; the failure stays a little longer, so it can be read */
const DONE_MS = 2000;
const FAILED_MS = 4000;

/**
 * Copies a text to the clipboard and keeps the outcome for a few seconds. Denied permission (browser pane, phone without permission)
 * and a page without the clipboard API both end in 'failed', never in an unhandled error (QA ondata 3 giro 3, FL-G3-1).
 */
export function useClipboardCopy(): [ClipboardCopyState, (text: string) => void] {
    const [state, setState] = useState<ClipboardCopyState>('idle');
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const copy = useCallback((text: string) => {
        const show = (next: Exclude<ClipboardCopyState, 'idle'>) => {
            setState(next);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setState('idle'), next === 'failed' ? FAILED_MS : DONE_MS);
        };
        let pending: Promise<void>;
        try {
            pending = navigator.clipboard.writeText(text);
        } catch (err) {
            pending = Promise.reject(err);
        }
        pending.then(() => show('done'), err => {
            console.error('Failed to copy:', err);
            show('failed');
        });
    }, []);
    return [state, copy];
}
