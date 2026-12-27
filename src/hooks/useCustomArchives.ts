import { useState, useSyncExternalStore } from 'react';
import { customArchiveRevision, subscribeCustomArchives } from '../utils/customArchive';
import { isCustomLibraryKey, refreshCustomLibraries } from '../utils/customPack';

let subscribers = 0;
function onStorage(event: StorageEvent) {
    if (isCustomLibraryKey(event.key)) refreshCustomLibraries();
}

function subscribe(listener: () => void) {
    const unsubscribe = subscribeCustomArchives(listener);
    if (++subscribers === 1) {
        window.addEventListener('storage', onStorage);
        refreshCustomLibraries();
    }
    return () => {
        unsubscribe();
        if (--subscribers === 0) window.removeEventListener('storage', onStorage);
    };
}

/** A local edit, import, Retry or another tab can change any of the lists. */
export function useCustomArchives() {
    return useSyncExternalStore(subscribe, customArchiveRevision, customArchiveRevision);
}

/** Preserve the open form and compare only its original record, never the whole library. */
export function useDraftConflict(id: string | undefined, rows: readonly { id: string }[] | undefined) {
    const current = id ? JSON.stringify(rows?.find(row => row.id === id)) : undefined;
    const [original] = useState(current);
    return original !== current ? 'customPackUi.draftConflict' : null;
}
