/**
 * Data barrel - exports all data with translations
 */

// Export raw loader functions (excluding duplicates from pets.ts)
export {
    getWeapons,
    getActions,
    getSpells,
    getFeats,
    getFeatById,
    getSpellById,
    getConditions,
    getAncestries,
    getAncestryFeatures,
    getHeritages,
    getClasses,
    getArmor,
    getShields,
    getGear,
    type LoadedWeapon,
    type LoadedAction,
    type LoadedSpell,
    type LoadedFeat,
    type LoadedCondition,
    type LoadedAncestry,
    type LoadedHeritage,
    type LoadedClass,
    type LoadedArmor,
    type LoadedShield,
    type LoadedGear,
    type FamiliarAbility,
} from './pf2e-loader';

// Export translations
export * from './translations';

// Export backgrounds (now loaded from JSON)
export * from './backgrounds';

// Also import for compatibility wrapper
import { getCustomHeritages, getCustomAncestryById, getCustomClassById, getCustomSpecialById, getCustomSpecials, isCustomId, onCustomPackChange } from '../utils/customPack';
import { customHeritageToLoaded } from './customPackLoaded';
import { syncCustomClassProgressions } from './customClassRegistry';

const getCustomSpecialByName = (name: string) => getCustomSpecials().find(s => s.name === name);
import { getBackgrounds as getBackgroundsRaw } from './backgrounds';

// Export as array for backward compatibility.
// Live array, empty until the game data are loaded (phase 8): filled in place by populateGameDataArrays() at the end of this file.
export const backgrounds: ReturnType<typeof getBackgroundsRaw> = [];

// Export skills
export * from './skills';

// Export pets (includes getFamiliarAbilities and getEidolonEvolutions)
export * from './pets';

// Export tactics
export * from './tactics';

// Export spell-granting items database
export * from './spellGrantingItems';

// Export class-granted spells database
export * from './classGrantedSpells';

// Export class-granted feats database
export * from './classGrantedFeats';

// Export class progressions
export * from './classProgressions';

// Export spell slot progression
export * from './spellSlotProgression';
import { getSpellcasterConfig } from './spellSlotProgression';

// ============ Compatibility wrappers ============
// These provide nameIt/descriptionIt for components that expect them

import {
    getAncestries as getAncestriesRaw,
    getAncestryFeatures,
    getClasses as getClassesRaw,
    getHeritages as getHeritagesRaw,
    type LoadedAncestry,
    type LoadedClass,
    type LoadedHeritage,
} from './pf2e-loader';

import {
    ancestryTranslations,
    ancestryFeatureTranslations,
    classTranslations,
    getContentNameIt,
    heritageTranslations
} from './translations';
import { heritageDescriptionsIt } from './heritageDescriptionsIt';
import { foundrySlug } from '../utils/foundrySlug';
import { ancestryDescriptionsIt } from './ancestryDescriptionsIt';
import { ancestryFeatureDescriptionsIt } from './ancestryFeatureDescriptionsIt';
import { convertFeetInItalianText } from '../utils/formatDistance';
import { getClassFeatureNameIt } from './classFeatureNamesIt';
import { isGameDataReady, onGameDataSet } from './gameDataStore';

// Ancestry with translations
export interface TranslatedAncestry extends LoadedAncestry {
    nameIt?: string;
    descriptionIt?: string;
    hitPoints: number; // Alias for hp
    abilityBoosts: string[];
    abilityFlaws: string[];
    features: Array<{ name: string; nameIt?: string; description: string; descriptionIt?: string }>;
    /** Ancestry features by level (Plan panel, read-only rows) */
    levelFeatures: Array<{ name: string; nameIt?: string; level: number; description?: string; descriptionIt?: string }>;
}

const ancestryFeaturesBySlug = new Map<string, TranslatedAncestry['levelFeatures']>();
/** Needs the game data: called by populateGameDataArrays() (end of this file), not at module evaluation */
function buildAncestryFeaturesIndex(): void {
    ancestryFeaturesBySlug.clear();
    for (const f of getAncestryFeatures()) {
        const list = ancestryFeaturesBySlug.get(f.ancestrySlug) ?? [];
        // nameIt is resolved lazily: the bulk Italian files are loaded asynchronously (see ./i18n), possibly after this module runs
        list.push({
            name: f.name,
            get nameIt() { return ancestryFeatureTranslations[f.name]?.nameIt ?? getContentNameIt('feat', f.name); },
            level: f.level,
            description: f.description,
            descriptionIt: ancestryFeatureDescriptionsIt[f.name],
        });
        ancestryFeaturesBySlug.set(f.ancestrySlug, list);
    }
}

function buildAncestries(): TranslatedAncestry[] {
    return getAncestriesRaw().map(a => {
        const custom = isCustomId(a.id) ? getCustomAncestryById(a.id) : undefined;
        return {
            ...a,
            nameIt: custom ? custom.nameIt : ancestryTranslations[a.name]?.nameIt,
            descriptionIt: custom ? custom.descriptionIt : ancestryTranslations[a.name]?.descriptionIt ?? convertFeetInItalianText(ancestryDescriptionsIt[a.name]),
            hitPoints: a.hp,
            abilityBoosts: a.boosts,
            abilityFlaws: a.flaws,
            features: [], // Will be loaded separately if needed
            levelFeatures: custom
                ? custom.specialIds.flatMap(id => {
                    const s = getCustomSpecialById(id);
                    return s ? [{ name: s.name, nameIt: s.nameIt, level: s.level, description: s.description, descriptionIt: s.descriptionIt }] : [];
                })
                : ancestryFeaturesBySlug.get(a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) ?? [],
        };
    });
}

/** Live array: filled in place when the game data are loaded and refreshed when the Custom Pack changes (see the end of this file) */
export const ancestries: TranslatedAncestry[] = [];

// Class with translations
export interface TranslatedClass extends LoadedClass {
    nameIt?: string;
    descriptionIt?: string;
    hitPoints: number;
    spellcasting?: { tradition: string; type: string; ability: string } | null;
    features: Array<{ level: number; name: string; sourceName?: string; nameIt?: string; description: string; descriptionIt?: string }>;
}

function buildClasses(): TranslatedClass[] {
    return getClassesRaw().map(c => {
        const custom = isCustomId(c.id) ? getCustomClassById(c.id) : undefined;
        const casting = custom ? undefined : getSpellcasterConfig(c.id);
        const customFeature = (name: string) => custom?.features.find(f => f.name === name) ?? getCustomSpecialByName(name);
        return {
            ...c,
            nameIt: custom ? custom.nameIt : classTranslations[c.name]?.nameIt,
            descriptionIt: custom ? custom.descriptionIt : classTranslations[c.name]?.descriptionIt,
            hitPoints: c.hp,
            spellcasting: custom?.spellcasting
                ? { tradition: custom.spellcasting.tradition, type: custom.spellcasting.type, ability: custom.keyAbilities[0] }
                : casting ? {
                    tradition: ['Witch', 'Sorcerer', 'Summoner'].includes(casting.className) ? 'variable' : casting.tradition,
                    type: casting.type, ability: casting.keyAbility,
                } : null,
            features: c.classFeatures.map(f => {
                const def = custom ? customFeature(f.name) : undefined;
                return {
                    level: f.level,
                    name: f.name,
                    sourceName: f.sourceName,
                    nameIt: custom ? def?.nameIt : getClassFeatureNameIt(f.name),
                    description: custom ? (def?.description ?? '') : '',
                    descriptionIt: custom ? def?.descriptionIt : undefined,
                };
            }),
        };
    });
}

/** Live array: filled in place when the game data are loaded and refreshed when the Custom Pack changes (see the end of this file) */
export const classes: TranslatedClass[] = [];

// Heritage with translations
export interface TranslatedHeritage extends LoadedHeritage {
    nameIt?: string;
    descriptionIt?: string;
    ancestryId: string;
    features: Array<{ name: string; nameIt?: string; description: string; descriptionIt?: string }>;
}

function buildHeritages(): TranslatedHeritage[] {
    return getHeritagesRaw().map(h => ({
        ...h,
        nameIt: heritageTranslations[h.name]?.nameIt,
        descriptionIt: convertFeetInItalianText(heritageDescriptionsIt[h.name]),
        ancestryId: h.ancestrySlug || '',
        features: [], // Heritages features are embedded in description
    }));
}

/** Live array: empty until the game data are loaded, then filled in place (see the end of this file) */
export const heritages: TranslatedHeritage[] = [];

/** Game heritages plus the Custom Pack heritages (re-read on every call: the pack can change while the app runs) */
function allHeritages(): TranslatedHeritage[] {
    const custom = getCustomHeritages();
    // `heritages` is a snapshot of the loader (which already merges the custom ones present at import time): drop its
    // custom entries so they are neither duplicated nor stale (deleted/renamed since), then re-read them from the pack.
    const base = heritages.filter(h => !isCustomId(h.id));
    if (custom.length === 0) return base;
    return [...base, ...custom.map(h => ({
        ...customHeritageToLoaded(h),
        nameIt: h.nameIt,
        descriptionIt: h.descriptionIt,
        ancestryId: foundrySlug(h.ancestry ?? ''),
        features: [],
    }))];
}

export function getHeritagesForAncestry(ancestryId: string): TranslatedHeritage[] {
    // Heritages name their ancestry with the Foundry slug («awakened-animal»); a value that is not an id is read as a name or slug
    const slug = foundrySlug(ancestries.find(a => a.id === ancestryId)?.name ?? ancestryId);

    return allHeritages().filter(h => !!h.ancestrySlug && foundrySlug(h.ancestrySlug) === slug);
}

// Get versatile heritages (can be applied to any ancestry)
export function getVersatileHeritages(): TranslatedHeritage[] {
    return allHeritages().filter(h => h.ancestrySlug === null || h.ancestrySlug === '');
}

// Helper to get heritage by ID
export function getHeritageById(id: string): TranslatedHeritage | undefined {
    return allHeritages().find(h => h.id === id);
}

// Helper to get ancestry by ID
export function getAncestryById(id: string) {
    return ancestries.find(a => a.id === id || a.name.toLowerCase() === id.toLowerCase());
}

// Helper to get class by ID
export function getClassById(id: string) {
    return classes.find(c => c.id === id || c.name.toLowerCase() === id.toLowerCase());
}

// ============ Custom Pack: live arrays ============
// `ancestries`, `classes` and `backgrounds` are read directly by the recalculation steps and the pickers, so they are
// refreshed IN PLACE (same array object) whenever the Custom Pack changes. Class progressions / spell slots of custom
// classes are registered in the shared tables at the same time.
function refreshLiveArray<T>(target: T[], next: T[]): void {
    target.splice(0, target.length, ...next);
}

function refreshCustomLiveData(): void {
    syncCustomClassProgressions();
    // Before the game data are loaded the arrays stay empty: populateGameDataArrays() fills them (custom entries included)
    if (!isGameDataReady()) return;
    refreshLiveArray(ancestries, buildAncestries());
    refreshLiveArray(classes, buildClasses());
    refreshLiveArray(backgrounds, getBackgroundsRaw());
}

/**
 * Phase 8: the game data are loaded after the app starts (loadGameData(), behind the route gate), so these arrays cannot be
 * built when the module is evaluated. They are exported empty and filled in place (same array objects, as the Custom Pack
 * refresh already does) as soon as the data exist: immediately if they already do (tests, audits), otherwise when setGameData runs.
 * Code that runs behind the gate always sees them filled.
 */
function populateGameDataArrays(): void {
    buildAncestryFeaturesIndex();
    refreshLiveArray(heritages, buildHeritages());
    refreshCustomLiveData();
}

syncCustomClassProgressions();
if (isGameDataReady()) populateGameDataArrays();
onGameDataSet(populateGameDataArrays);
onCustomPackChange(refreshCustomLiveData);
