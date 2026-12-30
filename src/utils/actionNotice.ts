/**
 * Notice for the outcome of a key action (level changed, slots restored, spell cast, character imported).
 * One notice at a time: a new one replaces the old one. The state lives here (not in a component) so a notice raised just
 * before the sheet re-mounts (import → navigate to the new sheet) is still shown by the `ActionNotice` that mounts next,
 * for the time it has left.
 */
export const ACTION_NOTICE_MS = 3000;

export interface ActionNoticeState {
    id: number;
    message: string;
    /** Date.now() when it was raised */
    at: number;
}

let current: ActionNoticeState | null = null;
let counter = 0;
const listeners = new Set<() => void>();

function emit(): void {
    listeners.forEach(listener => listener());
}

/** Shows `message` for ACTION_NOTICE_MS, replacing the notice on screen (if any). */
export function showActionNotice(message: string): void {
    counter += 1;
    current = { id: counter, message, at: Date.now() };
    emit();
}

export function clearActionNotice(): void {
    if (!current) return;
    current = null;
    emit();
}

export function getActionNotice(): ActionNoticeState | null {
    return current;
}

export function subscribeActionNotice(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

/**
 * Tests only: no notice left over from a previous test (the dataset and modules are shared between files). The listeners stay:
 * an `ActionNotice` still mounted keeps its subscription (and is told, so it empties) and shows the next notice.
 * The counter is NOT reset: ids keep growing, so an `ActionNotice` that remembers the last id it showed never mistakes a new notice
 * for an old one (and never skips it) after a reset.
 */
export function _resetActionNoticeForTests(): void {
    current = null;
    emit();
}
