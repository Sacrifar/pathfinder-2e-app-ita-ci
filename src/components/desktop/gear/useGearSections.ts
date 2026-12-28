import { useEffect, useRef, useState } from 'react';
import type { InventorySection } from '../../../utils/inventoryData';
import { setItemNoRetry } from '../../../utils/safeStorage';
import { MOBILE_SHEET_TAB_MAX_ENTRIES } from '../../../utils/mobileSheetTab';

const storageKey = 'pf2e-gear-collapsed';
type Section = InventorySection | 'activations';
const sections: Section[] = ['worn', 'activations', 'ready', 'stowed'];
interface Preferences {
    collapsed: Section[];
    expanded: string[];
}

function readPreferences(): Record<string, Preferences> {
    try {
        const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
        if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch {
        // Storage blocked or malformed: the controls still work in memory.
    }
    return {};
}

function preferencesFor(entries: Record<string, Preferences>, id: string): Preferences {
    const saved = id && entries[id];
    if (saved && Array.isArray(saved.collapsed) && saved.collapsed.every(key => sections.includes(key))
        && Array.isArray(saved.expanded) && saved.expanded.every(key => typeof key === 'string')) return saved;
    return { collapsed: [], expanded: [] };
}

// Apply the action shown in this tab even if another tab already made the same change.
function setIncluded<T>(values: T[], key: T, included: boolean) {
    if (values.includes(key) === included) return values;
    return included ? [...values, key] : values.filter(value => value !== key);
}

/** GearPanel remounts this state on character change. Only explicit clicks write preferences. */
export function useGearSections(id: string, containerKeys: string[]) {
    const [prefs, setPrefs] = useState(() => preferencesFor(readPreferences(), id));
    // Include stale preferences loaded at mount and every container seen here, even when closed.
    const knownContainers = useRef(new Set(prefs.expanded));
    useEffect(() => {
        for (const key of containerKeys) knownContainers.current.add(key);
    }, [containerKeys]);

    const save = (change: (current: Preferences) => Preferences) => {
        // A key first encountered in another tab's write may belong to a newer inventory.
        const removed = new Set(knownContainers.current);
        for (const key of containerKeys) removed.delete(key);
        const apply = (current: Preferences) => {
            const next = change(current);
            const expanded = next.expanded.filter(key => !removed.has(key));
            return { ...next, expanded };
        };
        setPrefs(apply);
        if (!id) return;
        const saved = readPreferences();
        const entries = Object.entries(saved).filter(([key]) => key !== id);
        entries.push([id, apply(preferencesFor(saved, id))]);
        setItemNoRetry(storageKey, JSON.stringify(Object.fromEntries(entries.slice(-MOBILE_SHEET_TAB_MAX_ENTRIES))));
    };
    return {
        isOpen: (key: Section) => !prefs.collapsed.includes(key),
        toggleSection: (key: Section) => save(current => ({
            ...current, collapsed: setIncluded(current.collapsed, key, !prefs.collapsed.includes(key)),
        })),
        collapseAll: (collapse: boolean) => save(current => ({ ...current, collapsed: collapse ? sections : [] })),
        expandedContainers: prefs.expanded,
        toggleContainer: (key: string) => save(current => ({
            ...current, expanded: setIncluded(current.expanded, key, !prefs.expanded.includes(key)),
        })),
    };
}
