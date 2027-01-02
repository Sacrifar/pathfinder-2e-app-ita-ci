import { useEffect, useSyncExternalStore } from 'react';
import { ACTION_NOTICE_MS, clearActionNotice, getActionNotice, subscribeActionNotice } from '../../utils/actionNotice';
import '../../styles/action-notice.css';

/**
 * Live region (role="status", polite) that shows the outcome of a key action for 3 seconds (`showActionNotice`).
 * Mount it once per sheet. The region is always in the DOM (a screen reader announces text added to an existing live
 * region); with no notice it is empty and hidden only visually by CSS (`:empty`: clipped, not `display: none`, which would
 * remove the region from the accessibility tree). The timer is cleaned up on unmount.
 */
export function ActionNotice() {
    const notice = useSyncExternalStore(subscribeActionNotice, getActionNotice, getActionNotice);
    const id = notice?.id;
    const at = notice?.at;

    useEffect(() => {
        if (id === undefined || at === undefined) return;
        const remaining = ACTION_NOTICE_MS - (Date.now() - at);
        if (remaining <= 0) {
            clearActionNotice();
            return;
        }
        // Only its own notice: a newer one has its own effect run (this cleanup cancels the old timer first)
        const timer = setTimeout(() => {
            if (getActionNotice()?.id !== id) return;
            // A phone dialog must not move under the user's finger when the live region empties.
            // Keep the space on these nodes only. The next dialog starts with a fresh backdrop.
            document.querySelectorAll('.modal-overlay, .hp-modal-overlay').forEach(overlay => {
                overlay.setAttribute('data-notice-space', '');
            });
            clearActionNotice();
        }, remaining);
        return () => clearTimeout(timer);
    }, [id, at]);

    // The message sits in a span keyed by the notice id: an identical text raised twice in a row replaces the node, so a
    // screen reader announces it again (a text node that keeps the same value is not an update).
    return <div className="action-notice" role="status" aria-live="polite">{notice && <span key={notice.id}>{notice.message}</span>}</div>;
}
