/**
 * True when the primary pointer is coarse (phones/tablets). Used to skip
 * autoFocus on search inputs so the on-screen keyboard doesn't cover the list.
 */
export function isTouchDevice(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false;
    }
    return window.matchMedia('(pointer: coarse)').matches;
}
