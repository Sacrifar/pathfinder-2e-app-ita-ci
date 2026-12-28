/**
 * Fisarmoniche dello statblock GM (F6 L16-8): «Strumenti», «Abilità e linguaggi», «Descrizione».
 * Partono chiuse; lo stato di ciascuna si ricorda in `localStorage` (valido per tutte le creature).
 * Tutto l'accesso allo storage è in try/catch: il browser può bloccarlo (finestra privata, dati del sito disattivati).
 */

export const STAT_SECTIONS_KEY = 'pf2e-gm-statblock-sections';

export const STAT_SECTION_IDS = ['tools', 'skills', 'description'] as const;
export type StatSectionId = (typeof STAT_SECTION_IDS)[number];
export type StatSectionState = Record<StatSectionId, boolean>;

export const CLOSED_STAT_SECTIONS: StatSectionState = { tools: false, skills: false, description: false };

/** `{"tools":true}` -> solo «Strumenti» aperta. JSON rotto o tipi sbagliati: tutto chiuso. */
export function parseStatSections(raw: string | null | undefined): StatSectionState {
    const state = { ...CLOSED_STAT_SECTIONS };
    if (!raw) return state;
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return state;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return state;
    const record = value as Record<string, unknown>;
    for (const id of STAT_SECTION_IDS) if (record[id] === true) state[id] = true;
    return state;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        return null;
    }
}

export function readStatSections(storage: StorageLike | null = defaultStorage()): StatSectionState {
    if (!storage) return { ...CLOSED_STAT_SECTIONS };
    try {
        return parseStatSections(storage.getItem(STAT_SECTIONS_KEY));
    } catch {
        return { ...CLOSED_STAT_SECTIONS };
    }
}

export function writeStatSections(state: StatSectionState, storage: StorageLike | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.setItem(STAT_SECTIONS_KEY, JSON.stringify(state));
    } catch {
        // spazio esaurito o storage bloccato: la scelta vale per questa visita, non si ricorda
    }
}
