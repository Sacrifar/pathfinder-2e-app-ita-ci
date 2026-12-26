import { archiveGuard } from './archiveSession';

/** Compare the form fields, including optional fields cleared in the editor.
 * Lists are single fields, even if the form rebuilt their objects. */
export function mergeGMFields<T extends object>(opened: T, edited: T, latest: T): T {
    const result = { ...latest };
    for (const key of Object.keys({ ...opened, ...edited }) as (keyof T)[]) {
        if (JSON.stringify(opened[key]) === JSON.stringify(edited[key])) continue;
        if (edited[key] === undefined) delete result[key];
        else result[key] = edited[key];
    }
    return result;
}

export function listenGMArchive(key: string, synced: string, reload: () => void) {
    const current = archiveGuard();
    const onStorage = (event: StorageEvent) => {
        if ((event.key === key || event.key === null) && current()) reload();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(synced, reload);
    return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(synced, reload);
    };
}
