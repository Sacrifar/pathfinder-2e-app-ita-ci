import { sessionStorageSlot } from '../utils/sessionMemberStorage';

// A table already created, before its creator has joined. Separate from the GM's last code.
const prefix = 'pf2e-pending-gmless:';
const slots = new Map<string, ReturnType<typeof sessionStorageSlot>>();
const listeners = new Set<() => void>();
function slot(uid: string) {
    let value = slots.get(uid);
    if (!value) {
        value = sessionStorageSlot(prefix + uid);
        slots.set(uid, value);
    }
    return value;
}

export function pendingGmless(uid?: string) {
    const code = uid && slot(uid).read();
    return code && /^[A-F0-9]{8}$/.test(code) ? code : '';
}

export function rememberGmless(uid: string, code: string) {
    slot(uid).write(code);
    listeners.forEach(refresh => refresh());
}

export function dismissGmless(uid: string, code: string) {
    if (!code || pendingGmless(uid) !== code) return;
    slot(uid).remove();
    listeners.forEach(refresh => refresh());
}

export function watchPendingGmless(refresh: () => void) {
    const changed = (event: StorageEvent) => {
        if (event.key === null || event.key.startsWith(prefix)) refresh();
    };
    listeners.add(refresh);
    window.addEventListener('storage', changed);
    return () => {
        listeners.delete(refresh);
        window.removeEventListener('storage', changed);
    };
}
