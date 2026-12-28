/**
 * Stato della barra laterale principale (desktop): chiusa a rail di sole icone o aperta.
 *
 * Regola (analisi layout GM, §4.1): chiusa di default sotto `/gm`, aperta altrove; la scelta esplicita
 * dell'utente vince e si ricorda per sezione (`gm` / `other`), così chiuderla fuori da `/gm` non la chiude
 * anche nel pannello GM e viceversa. Tutto il codice che tocca `localStorage` è in try/catch: il browser
 * può bloccarlo (finestra privata, dati del sito disattivati).
 */

export const SIDEBAR_COLLAPSED_KEY = 'pf2e-sidebar-collapsed';

export type SidebarSection = 'gm' | 'other';

/** Scelte esplicite dell'utente: una sezione assente non ha ancora una preferenza. */
export type SidebarPreferences = Partial<Record<SidebarSection, boolean>>;

/** `/gm` e tutto ciò che sta sotto (`/gm/monsters`, …); `/gmx` non conta. */
export function sidebarSectionOf(pathname: string): SidebarSection {
    return pathname === '/gm' || pathname.startsWith('/gm/') ? 'gm' : 'other';
}

/** Stato di partenza di una sezione senza preferenza salvata. */
export function defaultSidebarCollapsed(section: SidebarSection): boolean {
    return section === 'gm';
}

/**
 * Legge il valore grezzo salvato: `{"gm":true,"other":false}`. Un booleano semplice (`"true"` / `"false"`)
 * vale per entrambe le sezioni; qualunque altra cosa (JSON rotto, tipi sbagliati) è ignorata.
 */
export function parseSidebarPreferences(raw: string | null | undefined): SidebarPreferences {
    if (!raw) return {};
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return {};
    }
    if (typeof value === 'boolean') return { gm: value, other: value };
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const record = value as Record<string, unknown>;
    const prefs: SidebarPreferences = {};
    if (typeof record.gm === 'boolean') prefs.gm = record.gm;
    if (typeof record.other === 'boolean') prefs.other = record.other;
    return prefs;
}

/** La funzione che decide: preferenza della sezione se c'è, altrimenti il default della rotta. */
export function resolveSidebarCollapsed(pathname: string, prefs: SidebarPreferences): boolean {
    const section = sidebarSectionOf(pathname);
    return prefs[section] ?? defaultSidebarCollapsed(section);
}

/** Preferenze dopo che l'utente ha scelto `collapsed` per la sezione di `pathname`. */
export function withSidebarChoice(pathname: string, prefs: SidebarPreferences, collapsed: boolean): SidebarPreferences {
    return { ...prefs, [sidebarSectionOf(pathname)]: collapsed };
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        return null;
    }
}

export function readSidebarPreferences(storage: StorageLike | null = defaultStorage()): SidebarPreferences {
    if (!storage) return {};
    try {
        return parseSidebarPreferences(storage.getItem(SIDEBAR_COLLAPSED_KEY));
    } catch {
        return {};
    }
}

export function writeSidebarPreferences(prefs: SidebarPreferences, storage: StorageLike | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.setItem(SIDEBAR_COLLAPSED_KEY, JSON.stringify(prefs));
    } catch {
        // spazio esaurito o storage bloccato: la scelta vale per questa visita, non si ricorda
    }
}
