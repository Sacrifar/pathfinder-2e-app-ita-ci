import type { GMMonster } from '../data/gmMonsters';
import { MAX_HAZARD_LEVEL, MIN_HAZARD_LEVEL } from './encounterBudget';
import { isValidCloudId } from './gmEncounterLibraryId';
import { safeSetItem, setItemNoRetry } from './safeStorage';
import { generateId } from './uuid';
import { archiveIsCurrent, invalidateGMReceipt } from './archiveSession';
import { beginGMWrite } from './syncBases';

/**
 * Libreria degli incontri preparati del GM (F6 L11): ogni incontro e' un elenco di creature del bestiario (con numero e nota)
 * piu' i pericoli del riquadro della difficolta' (L10). Locale per primo; la copia su Firestore e la fusione stanno in
 * `gmEncounterLibrarySync.ts` e `services/gmEncounterLibrary.ts` (stesso schema del bestiario).
 */
export const GM_ENCOUNTER_LIBRARY_KEY = 'pf2e-gm-encounters';

export const MAX_ENCOUNTERS = 200;
export const MAX_ENCOUNTER_CREATURES = 40;
export const MAX_ENCOUNTER_HAZARDS = 30;
/** Stesso tetto delle copie aggiunte alla tabella in un colpo (`MAX_MONSTER_COPIES`). */
export const MAX_ENCOUNTER_COUNT = 20;
export const MAX_ENCOUNTER_NAME = 80;
export const MAX_CREATURE_NOTE = 200;
export const MAX_ENCOUNTER_NOTES = 2000;

export interface EncounterCreature {
    /** Id della creatura nel bestiario del GM. */
    monsterId: string;
    /** Nome al momento del salvataggio: serve a riconoscere la riga se la creatura non c'e' piu'. */
    name: string;
    /** Livello al momento del salvataggio. */
    level?: number;
    count: number;
    note?: string;
}

export interface EncounterHazard {
    level: number;
    complex: boolean;
    name?: string;
}

export interface GMEncounter {
    id: string;
    name: string;
    creatures: EncounterCreature[];
    hazards: EncounterHazard[];
    notes?: string;
    createdAt: number;
    /** Ultima modifica (ms): decide la fusione con la copia su Firestore. */
    updatedAt: number;
}

/** Cio' che il GM modifica; id e date le gestiscono le funzioni sotto. */
export interface EncounterDraft {
    name: string;
    creatures: EncounterCreature[];
    hazards: EncounterHazard[];
    notes?: string;
}

function record(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

function nonnegative(value: unknown, fallback = 0): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

function text(value: unknown, max: number): string {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function sanitizeCreature(value: unknown): EncounterCreature | undefined {
    if (!record(value)) return undefined;
    const monsterId = typeof value.monsterId === 'string' ? value.monsterId : '';
    const name = text(value.name, MAX_ENCOUNTER_NAME);
    if (!monsterId || !name) return undefined;
    const count = typeof value.count === 'number' && Number.isFinite(value.count) ? Math.min(MAX_ENCOUNTER_COUNT, Math.max(1, Math.floor(value.count))) : 1;
    const note = text(value.note, MAX_CREATURE_NOTE);
    return {
        monsterId, name, count,
        ...(typeof value.level === 'number' && Number.isFinite(value.level) ? { level: value.level } : {}),
        ...(note ? { note } : {}),
    };
}

function sanitizeHazard(value: unknown): EncounterHazard | undefined {
    if (!record(value)) return undefined;
    const { level, complex } = value;
    if (typeof level !== 'number' || !Number.isInteger(level) || level < MIN_HAZARD_LEVEL || level > MAX_HAZARD_LEVEL) return undefined;
    if (typeof complex !== 'boolean') return undefined;
    const name = text(value.name, 60);
    return { level, complex, ...(name ? { name } : {}) };
}

/** Un incontro ben formato, oppure `undefined`. Le righe e i pericoli rovinati si scartano da soli: l'incontro resta. */
export function sanitizeEncounter(value: unknown): GMEncounter | undefined {
    if (!record(value) || !isValidCloudId(value.id)) return undefined;
    const name = text(value.name, MAX_ENCOUNTER_NAME);
    if (!name) return undefined;
    const creatures = (Array.isArray(value.creatures) ? value.creatures : []).flatMap(c => sanitizeCreature(c) ?? []).slice(0, MAX_ENCOUNTER_CREATURES);
    const hazards = (Array.isArray(value.hazards) ? value.hazards : []).flatMap(h => sanitizeHazard(h) ?? []).slice(0, MAX_ENCOUNTER_HAZARDS);
    const notes = text(value.notes, MAX_ENCOUNTER_NOTES);
    const createdAt = nonnegative(value.createdAt);
    return {
        id: value.id, name, creatures, hazards, ...(notes ? { notes } : {}),
        createdAt, updatedAt: nonnegative(value.updatedAt, createdAt),
    };
}

/** Gli incontri rovinati si saltano uno per uno; gli id doppi tengono il primo. */
export function sanitizeEncounterLibrary(value: unknown): GMEncounter[] {
    if (!Array.isArray(value)) return [];
    const ids = new Set<string>();
    const out: GMEncounter[] = [];
    for (const raw of value) {
        const encounter = sanitizeEncounter(raw);
        if (!encounter || ids.has(encounter.id)) continue;
        ids.add(encounter.id);
        out.push(encounter);
        if (out.length >= MAX_ENCOUNTERS) break;
    }
    return out;
}

/**
 * Come `loadGMEncounters`, ma dice se l'archivio e' leggibile: `ok: false` quando il testo salvato non e' un JSON o non e' una lista.
 * La sincronizzazione non deve mai sovrascrivere un archivio che non riesce a leggere (come il bestiario).
 */
export function readGMEncounters(): { encounters: GMEncounter[]; ok: boolean } {
    try {
        const raw = localStorage.getItem(GM_ENCOUNTER_LIBRARY_KEY);
        if (raw === null) return { encounters: [], ok: true };
        const data: unknown = JSON.parse(raw);
        if (!Array.isArray(data)) return { encounters: [], ok: false };
        return { encounters: sanitizeEncounterLibrary(data), ok: true };
    } catch { return { encounters: [], ok: false }; }
}

export function loadGMEncounters(): GMEncounter[] {
    return readGMEncounters().encounters;
}

/**
 * `false` se l'archivio del browser non e' disponibile o e' pieno: chi chiama tiene lo stato di prima. La scrittura passa da
 * `safeSetItem` (B607): il fallimento arriva anche all'avviso comune di salvataggio (con riprova dell'ultimo valore). Chi torna allo
 * stato di prima in caso di errore (pannello incontri, sincronizzazione) passa `retry: false`: la riprova riscriverebbe il valore rifiutato.
 */
const canSave = () => archiveIsCurrent() && readGMEncounters().ok;

export function saveGMEncounters(encounters: readonly GMEncounter[], retry = true): boolean {
    if (!canSave()) return false;
    beginGMWrite(GM_ENCOUNTER_LIBRARY_KEY, encounters);
    invalidateGMReceipt(GM_ENCOUNTER_LIBRARY_KEY);
    const json = JSON.stringify(sanitizeEncounterLibrary(encounters));
    return retry ? safeSetItem(GM_ENCOUNTER_LIBRARY_KEY, json, undefined, canSave) : setItemNoRetry(GM_ENCOUNTER_LIBRARY_KEY, json);
}

/** Una riga di creatura dal bestiario: il nome e' quello da mostrare al GM. */
export function creatureLine(monster: Pick<GMMonster, 'id' | 'level'>, name: string, count = 1, note = ''): EncounterCreature {
    const clean = text(note, MAX_CREATURE_NOTE);
    return {
        monsterId: monster.id, name: text(name, MAX_ENCOUNTER_NAME) || monster.id, level: monster.level,
        count: Math.min(MAX_ENCOUNTER_COUNT, Math.max(1, Math.floor(count) || 1)),
        ...(clean ? { note: clean } : {}),
    };
}

/** Immutabili: solo load/save toccano lo storage. `undefined` se la bozza non e' valida (nome vuoto). */
export function addEncounter(encounters: readonly GMEncounter[], draft: EncounterDraft, now = Date.now(), id = generateId()): GMEncounter[] | undefined {
    const created = sanitizeEncounter({ ...draft, id, createdAt: now, updatedAt: now });
    if (!created || encounters.length >= MAX_ENCOUNTERS) return undefined;
    return [...encounters, created];
}

export function updateEncounter(encounters: readonly GMEncounter[], id: string, draft: EncounterDraft, now = Date.now()): GMEncounter[] | undefined {
    const current = encounters.find(e => e.id === id);
    if (!current) return undefined;
    const updated = sanitizeEncounter({ ...draft, id, createdAt: current.createdAt, updatedAt: Math.max(nonnegative(now), current.updatedAt + 1) });
    return updated ? encounters.map(e => (e.id === id ? updated : e)) : undefined;
}

export function renameEncounter(encounters: readonly GMEncounter[], id: string, name: string, now = Date.now()): GMEncounter[] | undefined {
    const current = encounters.find(e => e.id === id);
    if (!current) return undefined;
    const { id: _id, createdAt: _created, updatedAt: _updated, ...draft } = current;
    return updateEncounter(encounters, id, { ...draft, name }, now);
}

/** Copia con un id nuovo, subito dopo l'originale. */
export function duplicateEncounter(encounters: readonly GMEncounter[], id: string, copyName: string, now = Date.now(), newId = generateId()): GMEncounter[] | undefined {
    const index = encounters.findIndex(e => e.id === id);
    if (index < 0 || encounters.length >= MAX_ENCOUNTERS) return undefined;
    const { id: _id, createdAt: _created, updatedAt: _updated, ...draft } = encounters[index];
    const copy = sanitizeEncounter({ ...draft, name: copyName, id: newId, createdAt: now, updatedAt: now });
    if (!copy) return undefined;
    return [...encounters.slice(0, index + 1), copy, ...encounters.slice(index + 1)];
}

export function removeEncounter(encounters: readonly GMEncounter[], id: string): GMEncounter[] {
    return encounters.filter(e => e.id !== id);
}

export interface StartCopy {
    monster: GMMonster;
    count: number;
    note?: string;
}

export interface StartHazard {
    id: string;
    level: number;
    complex: boolean;
    name?: string;
}

export interface EncounterStartPlan {
    /** Creature ancora nel bestiario, nell'ordine dell'incontro. */
    copies: StartCopy[];
    /** Righe la cui creatura non c'e' piu' nel bestiario: non si aggiungono, si avvisa. */
    missing: EncounterCreature[];
    /** Pericoli da aggiungere a quelli gia' presenti (id nuovi), senza superare il tetto. */
    hazards: StartHazard[];
    /** Pericoli lasciati fuori perche' la sessione ne ha gia' troppi. */
    droppedHazards: number;
}

/**
 * Cosa succede avviando un incontro nella sessione (puro): le creature trovate nel bestiario diventano copie numerate nella tabella,
 * quelle mancanti sono segnalate, i pericoli si sommano a quelli gia' inseriti. `existingHazards` = quanti ce ne sono.
 */
export function planEncounterStart(
    encounter: GMEncounter, monsters: readonly GMMonster[], existingHazards: number, makeId: () => string = generateId,
): EncounterStartPlan {
    const byId = new Map(monsters.map(m => [m.id, m]));
    const copies: StartCopy[] = [];
    const missing: EncounterCreature[] = [];
    for (const line of encounter.creatures) {
        const monster = byId.get(line.monsterId);
        if (!monster) missing.push(line);
        else copies.push({ monster, count: line.count, ...(line.note ? { note: line.note } : {}) });
    }
    const room = Math.max(0, MAX_ENCOUNTER_HAZARDS - existingHazards);
    const hazards = encounter.hazards.slice(0, room).map(h => ({ id: makeId(), level: h.level, complex: h.complex, ...(h.name ? { name: h.name } : {}) }));
    return { copies, missing, hazards, droppedHazards: encounter.hazards.length - hazards.length };
}
