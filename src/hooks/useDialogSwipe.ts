import { useEffect } from 'react';
import { SHEET_MOBILE_MEDIA_QUERY } from './useMediaQuery';

const DIALOG = '.modal-overlay, .hp-modal-overlay, .main-menu-overlay, .main-menu-sidebar, .dice-box-overlay, .gm-cheat-fulltext-overlay, .gm-tools-panel, [role="dialog"], [role="alertdialog"]';

// A drag to the right belongs to a wide table, tab strip or the HP ruler until it reaches its left edge.
function canScrollLeft(start: Element, dialog: Element) {
    for (let node: Element | null = start; node; node = node.parentElement) {
        if (node.scrollLeft > 0 && /^(auto|scroll)$/.test(getComputedStyle(node).overflowX)) return true;
        if (node === dialog) break;
    }
    return false;
}

/** Keep Chromium's horizontal history gesture out of open dialogs. Real Back still uses useBackToClose. */
export function useDialogSwipe() {
    useEffect(() => {
        let origin: Touch | undefined;
        function start(event: TouchEvent) {
            origin = undefined;
            const target = event.target;
            if (event.touches.length !== 1 || !(target instanceof Element) || !window.matchMedia(SHEET_MOBILE_MEDIA_QUERY).matches) return;
            // Legacy editors (variant rules, pets, resources) use a fixed backdrop without a class.
            const dialog = target.closest(DIALOG) ?? event.composedPath().find((node): node is HTMLElement =>
                node instanceof HTMLElement && node.style.position === 'fixed' && !!node.style.top && !!node.style.bottom);
            if (dialog && !target.closest('input[type="range"]') && !canScrollLeft(target, dialog)) {
                origin = event.touches[0];
            }
        }
        function move(event: TouchEvent) {
            const from = origin;
            if (!from || event.touches.length !== 1 || !event.cancelable) return;
            const point = event.touches[0];
            // Cancel each move of an outward drag. Chromium can navigate on the next uncanceled move.
            if (point.clientX - from.clientX > Math.abs(point.clientY - from.clientY)) event.preventDefault();
            else origin = undefined;
        }
        // Chromium decides at touchstart whether the first move is cancelable.
        document.addEventListener('touchstart', start, { capture: true, passive: true });
        document.addEventListener('touchmove', move, { capture: true, passive: false });
        return () => {
            document.removeEventListener('touchstart', start, true);
            document.removeEventListener('touchmove', move, true);
        };
    }, []);
}
