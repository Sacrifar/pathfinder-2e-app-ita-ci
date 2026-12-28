/**
 * Bulk Italian translations of Foundry game content (unofficial; see docs/GLOSSARIO-IT.md).
 * - names: English name -> Italian name
 * - descriptions: Foundry `_id` -> Italian description HTML (same markup and @-annotations as the source)
 * Hand-written maps in ../translations.ts take precedence over these.
 *
 * The JSON files (~3.9 MB) are loaded lazily and only when the language is Italian:
 * call `await loadContentTranslations()` BEFORE the game-data loaders build their caches
 * (see src/main.tsx). Until then the maps are empty.
 */

export type ContentCategory = 'feat' | 'spell' | 'equipment' | 'action' | 'condition' | 'background';

export interface ContentTranslationFile {
    names: Record<string, string>;
    descriptions: Record<string, string>;
}

const emptyFile = (): ContentTranslationFile => ({ names: {}, descriptions: {} });

// Le mappe stanno su globalThis (Symbol.for), come i dati di gioco (gameDataStore.ts) e i dizionari (i18n/dictionaries.ts): una copia
// rivalutata del modulo (`vi.resetModules()` nei test, HMR in dev) le trova gia' piene, quindi un loader rivalutato non costruisce cache
// solo inglesi. `loaded`/`loadPromise` restano di modulo: la copia nuova rifa' il giro (serve a `loadSummonNames` sulla nuova summonTexts).
const FILES_KEY = Symbol.for('pf2e-app.contentTranslations');
const filesHolder = globalThis as unknown as Record<symbol, Record<ContentCategory, ContentTranslationFile> | undefined>;

export const contentTranslationFiles: Record<ContentCategory, ContentTranslationFile> = filesHolder[FILES_KEY] ??= {
    feat: emptyFile(),
    spell: emptyFile(),
    equipment: emptyFile(),
    action: emptyFile(),
    condition: emptyFile(),
    background: emptyFile(),
};

type Importer = () => Promise<{ default: ContentTranslationFile }>;

// Extra files per category are merged BEFORE the main one, so the main file wins on conflicts.
const extraImporters: Partial<Record<ContentCategory, Importer[]>> = {
    equipment: [() => import('./equipment-combat.it.json')],
};

const importers: Record<ContentCategory, Importer> = {
    feat: () => import('./feats.it.json'),
    spell: () => import('./spells.it.json'),
    equipment: () => import('./equipment.it.json'),
    action: () => import('./actions.it.json'),
    condition: () => import('./conditions.it.json'),
    background: () => import('./backgrounds.it.json'),
};

let loaded = false;
let loadPromise: Promise<void> | null = null;

export function areContentTranslationsLoaded(): boolean {
    return loaded;
}

let translationsVersion = 0;
/** Changes whenever the bulk names/descriptions are filled in: lets the indexes built on them (translations.ts) know when to rebuild without scanning the keys. */
export function getContentTranslationsVersion(): number { return translationsVersion; }
/** To call after filling `contentTranslationFiles` by hand (tests). */
export function bumpContentTranslationsVersion(): void { translationsVersion++; }

/** Old custom backgrounds can store a translated feat name even when the UI starts in English. */
export async function loadFeatNamesForBackgrounds(): Promise<void> {
    if (loaded) return;
    const mod = await importers.feat();
    Object.assign(contentTranslationFiles.feat.names, mod.default.names);
    translationsVersion++;
}

/** Idempotent: fetches the Italian bulk JSONs once and fills `contentTranslationFiles` in place. */
export function loadContentTranslations(): Promise<void> {
    if (!loadPromise) {
        loadPromise = Promise.all(
            (Object.keys(importers) as ContentCategory[]).map(async (category) => {
                for (const loadExtra of extraImporters[category] ?? []) {
                    const extra = await loadExtra();
                    Object.assign(contentTranslationFiles[category].names, extra.default.names);
                    Object.assign(contentTranslationFiles[category].descriptions, extra.default.descriptions);
                    translationsVersion++;
                }
                const mod = await importers[category]();
                Object.assign(contentTranslationFiles[category].names, mod.default.names);
                Object.assign(contentTranslationFiles[category].descriptions, mod.default.descriptions);
                translationsVersion++;
            }),
        ).then(() =>
            // Nomi delle capacita' delle creature (src/utils/summonTexts.ts): solo in italiano, come il resto. I testi e le descrizioni NON sono
            // nel gate: si caricano a richiesta (useCreatureTexts) e a riposo dopo l'avvio (preloadCreatureTextsAtIdle, src/bootstrap.tsx).
            // Un errore qui non deve far fallire tutto l'italiano: i nomi restano in inglese.
            import('../../utils/summonTexts').then(({ loadSummonNames }) => loadSummonNames()).catch(() => undefined),
        ).then(() => {
            loaded = true;
        }).catch((err) => {
            loadPromise = null; // allow retry
            throw err;
        });
    }
    return loadPromise;
}
