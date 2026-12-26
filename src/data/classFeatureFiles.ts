/**
 * The raw class-feature JSON files (`src/data/pf2e/class-features/**`), read from the game-data blob instead of eager `import.meta.glob`s.
 *
 * Six modules used to glob the folder eagerly (classFeatures, embedResolver, witchSpells, wizardArcaneSchool, archetypeChoiceOptions,
 * sorcererBloodlineSpells), which put ~1.9 MB of JSON into the startup chunk of every page (the Home included). The files are now in the
 * blob that `loadGameData()` loads after the start, like every other category, and these readers call this accessor INSIDE their functions
 * (never at module level): before the data is loaded it throws `GameDataNotReadyError`, it never returns an empty map.
 *
 * Keys keep the form the globs had (`../data/pf2e/class-features/<path>.json`) and the order of the blob (sorted paths). Leaf module:
 * it imports only the game-data store (it is used by modules the startup closure reaches).
 */
import { GameDataNotReadyError, getGameData } from './gameDataStore';

export type ClassFeatureFiles<T = unknown> = Record<string, { default: T }>;

const BLOB_PREFIX = './pf2e/class-features/';
const GLOB_PREFIX = '../data/pf2e/class-features/';

/** Which files a reader wants, by the path under `class-features/` (`wizard/x.json`, `bloodline-aberrant.json`). Default: all of them. */
export type ClassFeatureFilter = (relativePath: string) => boolean;

/** Only the files directly in `class-features/` (the glob `class-features/*.json`). */
export const topLevelFiles: ClassFeatureFilter = rel => !rel.includes('/');
/** The files directly in `class-features/<folder>/` (the glob `class-features/<folder>/*.json`). */
export const filesInFolder = (folder: string): ClassFeatureFilter => rel => rel.startsWith(`${folder}/`) && !rel.slice(folder.length + 1).includes('/');
/** An explicit list of files (a glob with several literal paths). */
export const filesNamed = (...names: string[]): ClassFeatureFilter => {
    const wanted = new Set(names);
    return rel => wanted.has(rel);
};
/** Any of the filters (a glob with several patterns). */
export const anyOf = (...filters: ClassFeatureFilter[]): ClassFeatureFilter => rel => filters.some(f => f(rel));

/**
 * The class-feature files that pass `filter`, keyed as the old globs were. `caller` names the getter for the not-ready error.
 * Results are cached per blob and `cacheKey` (readers that call this often pass a key naming their filter).
 */
const cache = new Map<string, ClassFeatureFiles>();
let cachedBlob: unknown;

export function getClassFeatureFiles<T = unknown>(caller: string, filter?: ClassFeatureFilter, cacheKey?: string): ClassFeatureFiles<T> {
    const blob = getGameData(caller)['class-features'];
    // A blob without the category is an old or broken one: never answer with an empty folder
    if (!blob) throw new GameDataNotReadyError(caller);
    if (cachedBlob !== blob) { cache.clear(); cachedBlob = blob; }
    if (cacheKey) {
        const hit = cache.get(cacheKey);
        if (hit) return hit as ClassFeatureFiles<T>;
    }
    const out: ClassFeatureFiles = {};
    for (const [key, value] of Object.entries(blob)) {
        if (!key.startsWith(BLOB_PREFIX)) continue;
        const rel = key.slice(BLOB_PREFIX.length);
        if (filter && !filter(rel)) continue;
        out[GLOB_PREFIX + rel] = value;
    }
    if (cacheKey) cache.set(cacheKey, out);
    return out as ClassFeatureFiles<T>;
}
