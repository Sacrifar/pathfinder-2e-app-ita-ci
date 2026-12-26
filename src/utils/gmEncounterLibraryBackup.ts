import type { GMMonster } from '../data/gmMonsters';
import { GM_ENCOUNTER_LIBRARY_KEY, MAX_ENCOUNTERS, readGMEncounters, sanitizeEncounter, sanitizeEncounterLibrary, type GMEncounter } from './gmEncounterLibrary';
import { isValidCloudId } from './gmEncounterLibraryId';
import { cleanGMMonster, GM_MONSTERS_KEY, isGMMonster, loadGMMonsters, MAX_MONSTER_BYTES, monsterByteSize } from './gmMonsterStorage';
import { archiveIsCurrent, invalidateGMReceipt } from './archiveSession';
import { savePairNoRetry } from './safeStorage';

/**
 * Copia di sicurezza della libreria del GM (F6 L11): bestiario + incontri preparati in un solo file JSON nostro.
 * Solo il formato dell'app: nessun altro file si importa. L'importazione non sovrascrive mai senza che il GM lo confermi:
 * `planImport` conta cio' che e' nuovo e cio' che e' in conflitto, `applyImport` applica la scelta.
 */
export const LIBRARY_BACKUP_KIND = 'pf2e-gm-library';
export const LIBRARY_BACKUP_VERSION = 1;
/** Oltre questa lunghezza il file non e' una nostra copia (il bestiario intero sta ben sotto). */
export const MAX_BACKUP_CHARS = 25_000_000;

export interface LibraryContent {
    monsters: GMMonster[];
    encounters: GMEncounter[];
}

/** Called immediately after reading both libraries and applying the plan, before any cloud notification. */
export function saveLibraryPair(next: LibraryContent): boolean {
    if (!archiveIsCurrent() || !loadGMMonsters().ok || !readGMEncounters().ok) return false;
    if (!savePairNoRetry(
        [GM_MONSTERS_KEY, JSON.stringify(next.monsters)],
        [GM_ENCOUNTER_LIBRARY_KEY, JSON.stringify(sanitizeEncounterLibrary(next.encounters))],
    )) return false;
    invalidateGMReceipt(GM_MONSTERS_KEY);
    invalidateGMReceipt(GM_ENCOUNTER_LIBRARY_KEY);
    return true;
}

export type LibraryImportError = 'too-large' | 'invalid-json' | 'wrong-file' | 'newer-version' | 'empty';

export type LibraryImportResult =
    | { ok: false; error: LibraryImportError }
    /** `skipped` conta tutte le voci saltate; `oversized` (solo se > 0) quelle saltate perche' troppo grandi per il cloud. */
    | { ok: true; monsters: GMMonster[]; encounters: GMEncounter[]; skipped: number; oversized?: number };

export function exportLibrary(content: LibraryContent, now = Date.now()): string {
    return JSON.stringify({
        kind: LIBRARY_BACKUP_KIND, version: LIBRARY_BACKUP_VERSION, exportedAt: new Date(now).toISOString(),
        monsters: content.monsters, encounters: content.encounters,
    }, null, 2);
}

/** Legge il testo di un file: un file che non e' una nostra copia si rifiuta con il motivo; le voci rovinate si saltano e si contano. */
export function importLibrary(text: string): LibraryImportResult {
    if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) return { ok: false, error: 'too-large' };
    let data: unknown;
    try { data = JSON.parse(text); } catch { return { ok: false, error: 'invalid-json' }; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'wrong-file' };
    const file = data as Record<string, unknown>;
    if (file.kind !== LIBRARY_BACKUP_KIND || !Array.isArray(file.monsters) || !Array.isArray(file.encounters)) return { ok: false, error: 'wrong-file' };
    if (typeof file.version !== 'number' || file.version > LIBRARY_BACKUP_VERSION) return { ok: false, error: 'newer-version' };

    let skipped = 0;
    let oversized = 0;
    const monsterIds = new Set<string>();
    const monsters: GMMonster[] = [];
    for (const raw of file.monsters) {
        // L'id diventa id di documento nel cloud: uno non valido ("a/b") bloccherebbe la sincronizzazione, quindi la voce si salta.
        if (!isGMMonster(raw) || !isValidCloudId(raw.id) || monsterIds.has(raw.id)) { skipped++; continue; }
        // Solo i campi noti: le chiavi in piu' del file non arrivano ne' nell'archivio ne' nel cloud.
        const monster = cleanGMMonster(raw);
        if (monsterByteSize(monster) > MAX_MONSTER_BYTES) { skipped++; oversized++; continue; }
        monsterIds.add(monster.id);
        monsters.push(monster);
    }
    const encounterIds = new Set<string>();
    const encounters: GMEncounter[] = [];
    for (const raw of file.encounters) {
        const encounter = sanitizeEncounter(raw);
        if (!encounter || encounterIds.has(encounter.id)) { skipped++; continue; }
        encounterIds.add(encounter.id);
        encounters.push(encounter);
    }
    if (monsters.length === 0 && encounters.length === 0) return { ok: false, error: 'empty' };
    return { ok: true, monsters, encounters, skipped, ...(oversized > 0 ? { oversized } : {}) };
}

/** JSON con le chiavi in ordine: due copie uguali hanno lo stesso testo anche se costruite in ordine diverso. */
function stable(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
    if (value && typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b));
        return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
    }
    return JSON.stringify(value);
}
/** Le date di modifica non contano nel confronto: lo stesso contenuto non e' un conflitto. */
function contentKey<T extends { updatedAt?: number }>(item: T): string {
    const { updatedAt: _updated, ...rest } = item as T & { createdAt?: number };
    delete (rest as { createdAt?: number }).createdAt;
    return stable(rest);
}

export interface ImportCounts {
    /** Id che qui non esistono. */
    added: number;
    /** Id presenti con un contenuto diverso: si sovrascrivono solo con la conferma del GM. */
    conflicts: number;
    /** Id presenti con lo stesso contenuto: non cambiano. */
    same: number;
}

export interface ImportPlan {
    monsters: ImportCounts;
    encounters: ImportCounts;
}

function count<T extends { id: string; updatedAt?: number }>(current: readonly T[], imported: readonly T[]): ImportCounts {
    const byId = new Map(current.map(item => [item.id, item]));
    const out: ImportCounts = { added: 0, conflicts: 0, same: 0 };
    for (const item of imported) {
        const existing = byId.get(item.id);
        if (!existing) out.added++;
        else if (contentKey(existing) === contentKey(item)) out.same++;
        else out.conflicts++;
    }
    return out;
}

/** Anteprima: quanti nuovi, quanti in conflitto, quanti identici. Non cambia nulla. */
export function planImport(current: LibraryContent, imported: LibraryContent): ImportPlan {
    return { monsters: count(current.monsters, imported.monsters), encounters: count(current.encounters, imported.encounters) };
}

function applyList<T extends { id: string; updatedAt?: number }>(
    current: readonly T[], imported: readonly T[], overwrite: boolean, now: number, stamp: (item: T, now: number) => T, limit = Infinity,
): { list: T[]; dropped: number } {
    const importedById = new Map(imported.map(item => [item.id, item]));
    const currentIds = new Set(current.map(item => item.id));
    const merged = current.map(existing => {
        const incoming = importedById.get(existing.id);
        if (!incoming || !overwrite || contentKey(existing) === contentKey(incoming)) return existing;
        return stamp(incoming, now);
    });
    // I nuovi si aggiungono in coda, fino al tetto; la data di modifica e' "adesso" perche' una lapide di una cancellazione vecchia non li faccia sparire alla sincronizzazione.
    const fresh = imported.filter(item => !currentIds.has(item.id));
    const room = Math.max(0, limit - merged.length);
    return { list: [...merged, ...fresh.slice(0, room).map(item => stamp(item, now))], dropped: Math.max(0, fresh.length - room) };
}

/** Quanti incontri nuovi del file non entrano perche' la libreria arriverebbe oltre `MAX_ENCOUNTERS` (per l'anteprima). */
export function encountersOverLimit(current: LibraryContent, imported: LibraryContent): number {
    const currentIds = new Set(current.encounters.map(e => e.id));
    const fresh = imported.encounters.filter(e => !currentIds.has(e.id)).length;
    return Math.max(0, fresh - Math.max(0, MAX_ENCOUNTERS - current.encounters.length));
}

/**
 * Applica l'importazione. I nuovi si aggiungono sempre (gli incontri fino al tetto di `MAX_ENCOUNTERS`: gli altri si scartano e `droppedEncounters`
 * dice quanti); i conflitti sostituiscono la copia locale solo con `overwrite`.
 * Gli elementi toccati prendono la data di modifica di adesso, cosi' la sincronizzazione col cloud li considera i piu' recenti.
 */
export function applyImport(current: LibraryContent, imported: LibraryContent, overwrite: boolean, now = Date.now()): LibraryContent & { droppedEncounters: number } {
    const monsters = applyList(current.monsters, imported.monsters, overwrite, now, (m, at) => ({ ...m, updatedAt: at }));
    const encounters = applyList(current.encounters, imported.encounters, overwrite, now, (e, at) => ({ ...e, updatedAt: at }), MAX_ENCOUNTERS);
    return { monsters: monsters.list, encounters: encounters.list, droppedEncounters: encounters.dropped };
}
