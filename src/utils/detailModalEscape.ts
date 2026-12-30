/**
 * Esc closes the topmost open detail modal. Pure helpers (no DOM needed) so the rule is testable:
 * only the last registered modal reacts, a key already handled elsewhere is ignored, and a dialog opened on top of the
 * modal (a selection modal that handles Esc itself) keeps the key to itself.
 */

/** Open detail modals, oldest first. */
const stack: symbol[] = [];

/** Registers an open modal; call the returned function when it closes. */
export function registerDetailModal(id: symbol): () => void {
    stack.push(id);
    return () => {
        const at = stack.indexOf(id);
        if (at !== -1) stack.splice(at, 1);
    };
}

export interface EscapeKeyLike {
    key: string;
    defaultPrevented: boolean;
    /** Closest `[role="dialog"]` ancestor of the event target, if any. */
    dialogTarget: unknown;
}

/** True when the modal `id` must close for this key event. `ownsDialog` says whether a dialog element belongs to the modal itself. */
export function shouldCloseOnEscape(event: EscapeKeyLike, id: symbol, ownsDialog: (dialog: unknown) => boolean): boolean {
    if (event.key !== 'Escape' || event.defaultPrevented) return false;
    if (stack[stack.length - 1] !== id) return false;
    return !event.dialogTarget || ownsDialog(event.dialogTarget);
}

/** Test helper. */
export const detailModalDepth = (): number => stack.length;
