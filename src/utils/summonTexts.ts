/**
 * Testi italiani (non ufficiali) delle azioni/capacita' delle creature (evocabili, bestiario, Monster Core): `summonTextIt`, `summonAbilityNameIt`.
 *
 * Dati: le cartelle `src/data/i18n/creatures-*-texts/` (una per insieme di creature; un file per traduttore o sessione) e, per le descrizioni,
 * `creatures-descriptions/` (vedi `creatureDescriptions.ts`). Ogni file di testi ha:
 * - `entries`: voci `{ name, creatures, en, it }`; chiave di ricerca = `en` normalizzato (`normalizeSummonText`), cioe' il testo come esce da
 *   `foundryCreatureToGMMonster(...).actions[].text` (annotazioni Foundry gia' appiattite: dadi, CD, tipi di danno in chiaro).
 *   `it` vuoto = non ancora tradotto: la resa torna all'inglese.
 * - `names` (opzionale): nomi italiani delle capacita' (`name` inglese -> italiano) che `abilityNameIt` non conosce ancora, cosi' il titolo
 *   della carta e il testo usano lo stesso nome senza toccare un file condiviso tra traduttori.
 *
 * Caricamento in due tempi (solo in italiano):
 * - `loadSummonNames()`: i soli `names`; e' nel gate di avvio (`loadContentTranslations`, src/data/i18n/index.ts) perche' i nomi servono subito e in
 *   modo sincrono, anche a chi SCRIVE etichette (registro dei tiri).
 * - `loadSummonTexts()`: nomi + testi + descrizioni, A RICHIESTA: lo chiama `useCreatureTexts` quando si apre una scheda di creatura e, a
 *   riposo dopo l'avvio, `preloadCreatureTextsAtIdle` (cosi' al tavolo servono anche senza rete). Fino al caricamento `summonTextIt` risponde `undefined`
 *   (resta l'inglese) e `getCreatureTextsVersion()` cambia a ogni caricamento, per far rifare la resa.
 * Le chiavi dei file spediti sono impronte (`creatureTextKey`): lo stesso `normalizeSummonText` e le stesse impronte usano il plugin di Vite,
 * gli script di estrazione e il loader. Il loader accetta anche il file sorgente intero (senza plugin).
 */
import { creatureTextKey, normalizeSummonText } from './creatureTextKey';
import { setCreatureDescriptionKeys } from './creatureDescriptions';

export { normalizeSummonText } from './creatureTextKey';

export interface SummonTextEntry {
    /** Nome inglese della capacita' (contesto per il traduttore). */
    name: string;
    /** Creature in cui compare (contesto; l'elenco puo' essere troncato). */
    creatures: string[];
    /** Testo inglese esatto (chiave). */
    en: string;
    /** Traduzione italiana; stringa vuota = da tradurre. */
    it: string;
}

export interface SummonTextBatch {
    lotto: number;
    entries: SummonTextEntry[];
    /** Nomi italiani di capacita' (inglese -> italiano) per questo lotto. */
    names?: Record<string, string>;
}

/** Mappa en normalizzato -> italiano, unendo i lotti; le voci non tradotte (it vuoto) non entrano. */
export function buildSummonTextTable(batches: readonly SummonTextBatch[]): Map<string, string> {
    const table = new Map<string, string>();
    for (const batch of batches) {
        for (const entry of batch.entries) {
            const it = entry.it?.trim();
            if (it) table.set(normalizeSummonText(entry.en), it);
        }
    }
    return table;
}

/** Mappa nome inglese di capacita' -> italiano, unendo i `names` dei lotti. */
export function buildSummonNameTable(batches: readonly SummonTextBatch[]): Map<string, string> {
    const names = new Map<string, string>();
    for (const batch of batches) {
        for (const [en, it] of Object.entries(batch.names ?? {})) if (it.trim()) names.set(en, it.trim());
    }
    return names;
}

let textTable = new Map<string, string>();
let nameTable = new Map<string, string>();
let namesPromise: Promise<void> | null = null;
let textsPromise: Promise<void> | null = null;
let version = 0;
const listeners = new Set<() => void>();

/** Cambia a ogni caricamento: chi disegna testi di creature lo legge (`useCreatureTexts`) per rifare la resa. */
export function getCreatureTextsVersion(): number {
    return version;
}

export function subscribeCreatureTexts(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

function bump(): void {
    version++;
    listeners.forEach(listener => listener());
}

/** Imposta le tabelle da lotti sorgente gia' in memoria (test): sostituisce testi e nomi. */
export function setSummonTextBatches(batches: readonly SummonTextBatch[]): void {
    textTable = new Map([...buildSummonTextTable(batches)].map(([en, it]) => [creatureTextKey(en), it]));
    nameTable = buildSummonNameTable(batches);
    bump();
}

interface LoadedFile { texts?: Record<string, string>; entries?: Array<{ en?: string; it?: string }>; names?: Record<string, string> }

/** Un file dei testi come arriva dal loader: compatto (`texts`, impronta -> italiano) oppure sorgente (`entries` con `en`). */
function textsOf(file: unknown): Array<[string, string]> {
    const loaded = (file ?? {}) as LoadedFile;
    if (Array.isArray(loaded.entries)) {
        return loaded.entries.filter(entry => entry.en && entry.it?.trim()).map(entry => [creatureTextKey(entry.en as string), (entry.it as string).trim()]);
    }
    return Object.entries(loaded.texts ?? {});
}

/** I nomi come arrivano dal loader: solo la mappa (`?names`) oppure il file sorgente intero. */
function namesOf(file: unknown): Array<[string, string]> {
    const loaded = (file ?? {}) as LoadedFile;
    const names = Array.isArray(loaded.entries) ? loaded.names ?? {} : (file as Record<string, string>) ?? {};
    return Object.entries(names).filter(([, it]) => typeof it === 'string' && it.trim()).map(([en, it]) => [en, it.trim()]);
}

const inOrder = <T>(files: Record<string, () => Promise<T>>): Array<() => Promise<T>> => Object.keys(files).sort().map(key => files[key]);

/** Idempotente: importa i `names` di tutti i lotti (solo in italiano, via `loadContentTranslations`). */
export function loadSummonNames(): Promise<void> {
    if (!namesPromise) {
        namesPromise = import('./creatureTextLoaders').then(async ({ abilityNameFiles }) => {
            const files = await Promise.all(inOrder(abilityNameFiles).map(load => load()));
            const names = new Map<string, string>();
            for (const file of files) for (const [en, it] of namesOf(file)) names.set(en, it);
            nameTable = names;
            bump();
        }).catch(error => {
            namesPromise = null; // permette un nuovo tentativo
            throw error;
        });
    }
    return namesPromise;
}

/** Idempotente: nomi + testi delle capacita' + descrizioni di tutte le cartelle delle creature (solo in italiano, A RICHIESTA). */
export function loadSummonTexts(): Promise<void> {
    if (!textsPromise) {
        textsPromise = loadSummonNames().then(() => import('./creatureTextLoaders')).then(async ({ abilityTextFiles, descriptionFiles }) => {
            const [abilityFiles, descFiles] = await Promise.all([
                Promise.all(inOrder(abilityTextFiles).map(load => load())),
                Promise.all(inOrder(descriptionFiles).map(load => load())),
            ]);
            const texts = new Map<string, string>();
            for (const file of abilityFiles) for (const [key, it] of textsOf(file)) texts.set(key, it);
            const descriptions = new Map<string, string>();
            for (const file of descFiles) for (const [key, it] of textsOf(file)) descriptions.set(key, it);
            textTable = texts;
            setCreatureDescriptionKeys(descriptions);
            bump();
        }).catch(error => {
            textsPromise = null; // permette un nuovo tentativo
            throw error;
        });
    }
    return textsPromise;
}

/** Ricarica tutti i file dai sorgenti: per i test che le tabelle le sostituiscono con `setSummonTextBatches` (con `isolate: false` lo stato resterebbe agli altri file del worker). */
export function reloadSummonTexts(): Promise<void> {
    namesPromise = null;
    textsPromise = null;
    return loadSummonTexts();
}

/** A riposo dopo l'avvio in italiano: porta in memoria (e nella cache del service worker) i testi delle creature, cosi' al tavolo servono anche senza rete. */
export function preloadCreatureTextsAtIdle(): void {
    if (typeof window === 'undefined') return;
    const run = () => { loadSummonTexts().catch(() => undefined); };
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(run, { timeout: 10_000 });
    else window.setTimeout(run, 3_000);
}

/** Traduzione italiana del testo di un'azione di una creatura, o `undefined` se manca (o i testi non sono ancora caricati). */
export function summonTextIt(text: string): string | undefined {
    return textTable.get(creatureTextKey(text));
}

/** Nome italiano di una capacita' dai `names` dei lotti, o `undefined`. */
export function summonAbilityNameIt(name: string): string | undefined {
    return nameTable.get(name);
}
