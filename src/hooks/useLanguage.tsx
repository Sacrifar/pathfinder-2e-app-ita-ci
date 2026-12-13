import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { areContentTranslationsLoaded, loadContentTranslations } from '../data/i18n';
import { loadDictionary, peekDictionary, type Dictionary } from '../i18n/dictionaries';
import { getContentNameIt } from '../data/translations';
import { convertMeasuresInFallbackText } from '../utils/formatDistance';
import {
    flushCharacterStorage, getStorageSaveError, getSuccessfulSaveCount, subscribeStorageSaveError, waitForCloudOpsWithTimeout,
} from '../utils/characterStorage';
import { hasCustomSaveError, retryCustomSaves, subscribeCustomSaveError } from '../utils/safeStorage';
import { resolveInitialLanguage, setActiveLanguage } from '../utils/defaultLanguage';
import { clearBootstrapReloadMark, DICTIONARY_RELOAD_KEY, handleBootstrapFailure } from '../utils/bootstrapRetry';
import { reportChunkFailure } from '../utils/chunkRecoveryRuntime';

export type Language = 'en' | 'it';

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    toggleLanguage: () => void;
    t: (key: string) => string;
}

type Dictionaries = Partial<Record<Language, Dictionary>>;

const LanguageContext = createContext<LanguageContextType | null>(null);

// Reload postponed because a save error was active: game content already cached stays English until the reload.
let reloadPending = false;
let unsubscribeReload: (() => void) | null = null;
const reloadPendingListeners = new Set<() => void>();
/** Game content caches were built before the Italian translations: Italian needs a reload every time it is chosen. */
let contentStaleForItalian = false;
/** Changes whenever the pending reload is set, cancelled or replaced: a deferred reload that sees another value gives up. */
let reloadGeneration = 0;
let savesWhenPending = 0;

/** Writes the language again (the first write may have failed with the storage full), then reloads. */
function reloadInLanguage(lang: Language): void {
    try {
        localStorage.setItem('pf2e-language', lang);
    } catch {
        // Still unavailable: the reload goes ahead, the language falls back to the stored one
    }
    window.location.reload();
}

/** Longest wait for cloud writes still in flight before reloading anyway (offline writes may never settle). */
const CLOUD_OPS_TIMEOUT_MS = 10_000;

/**
 * Reloads once nothing is left to lose: pending cloud saves/deletes are flushed and awaited (with a cap) first, or the
 * reload would cancel them. Deferred (not inside the storage listener, which runs synchronously inside setSaveError(null)).
 * The "reload pending" notice, if shown, stays until the reload really starts. If a save fails meanwhile, `onBlocked` runs.
 */
function reloadWhenSafe(generation: number, onBlocked: () => void = blockReload): void {
    setTimeout(() => {
        if (generation !== reloadGeneration) return;
        if (!flushAllSaves()) { onBlocked(); return; }
        waitForCloudOpsWithTimeout(CLOUD_OPS_TIMEOUT_MS).then(() => {
            if (generation !== reloadGeneration) return;
            if (getStorageSaveError() !== null || hasCustomSaveError()) { onBlocked(); return; }
            cancelReload();
            reloadInLanguage('it');
        });
    }, 0);
}

/**
 * Writes everything that is waiting: the characters (flush) and the custom-data keys that failed (explicit retry with their
 * CURRENT value, as the notice's "Retry" does). True when nothing is left unsaved. The two errors stay separate stores.
 */
function flushAllSaves(): boolean {
    const charactersSaved = flushCharacterStorage().ok;
    retryCustomSaves();
    return charactersSaved && !hasCustomSaveError();
}

/** Listens for the first successful save after an error (characters or custom keys), then reloads. */
function armReloadListener(): void {
    unsubscribeReload?.();
    savesWhenPending = getSuccessfulSaveCount();
    // A custom key that was failing and now saves counts as the successful save (it only clears through a successful write).
    // Followed on every change (CURRENT state), not decided once at arm time: the custom error may resolve while the
    // characters one stays, and a custom error that appears later also counts when it resolves.
    let customFailing = hasCustomSaveError();
    let customRecovered = false;
    const onChange = () => {
        const customNow = hasCustomSaveError();
        if (customFailing && !customNow) customRecovered = true;
        customFailing = customNow;
        if (getStorageSaveError() !== null || customNow || !reloadPending) return;
        unsubscribeReload?.();
        unsubscribeReload = null;
        // Error cleared without a successful save (logout wiped the archive): no reload now; the next page load is Italian
        if (getSuccessfulSaveCount() === savesWhenPending && !customRecovered) { cancelReload(); return; }
        // The notice stays visible while the deferred reload waits for the cloud writes
        reloadWhenSafe(reloadGeneration);
    };
    const unsubscribeCharacters = subscribeStorageSaveError(onChange);
    const unsubscribeCustom = subscribeCustomSaveError(onChange);
    unsubscribeReload = () => { unsubscribeCharacters(); unsubscribeCustom(); };
}

/** Saving fails: the reload waits for the next successful save (notice shown). Also re-arms after a blocked attempt. */
function blockReload(): void {
    const wasPending = reloadPending;
    reloadPending = true;
    reloadGeneration += 1;
    armReloadListener();
    if (!wasPending) reloadPendingListeners.forEach((listener) => listener());
}

function cancelReload(): void {
    if (!reloadPending) return;
    reloadPending = false;
    reloadGeneration += 1;
    unsubscribeReload?.();
    unsubscribeReload = null;
    reloadPendingListeners.forEach((listener) => listener());
}

export function subscribeReloadPending(listener: () => void): () => void {
    reloadPendingListeners.add(listener);
    return () => { reloadPendingListeners.delete(listener); };
}

export function isReloadPending(): boolean {
    return reloadPending;
}

/** Test helper: reset module state. */
export function _resetReloadPendingForTests(): void {
    unsubscribeReload?.();
    unsubscribeReload = null;
    reloadPending = false;
    contentStaleForItalian = false;
    reloadGeneration += 1;
    savesWhenPending = 0;
    reloadPendingListeners.clear();
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    // Saved choice wins; first launch follows the browser language (D7), see defaultLanguage.ts
    // The active language is also registered for plain utilities (roll labels, `getStoredLanguage`): when saving `pf2e-language`
    // fails the storage does not tell which language the UI shows, the provider does.
    const [language, setLanguageState] = useState<Language>(() => {
        const initial = resolveInitialLanguage();
        setActiveLanguage(initial);
        return initial;
    });

    // Keeps the registration in step with the state (also after StrictMode re-runs) and clears it when the provider unmounts.
    useEffect(() => {
        setActiveLanguage(language);
        return () => setActiveLanguage(null);
    }, [language]);
    // `<html lang>` follows the UI language (screen readers pick the voice and hyphenation from it); index.html starts as «it»
    useEffect(() => {
        // Tests that render without a DOM (node environment) have no `document`
        if (typeof document !== 'undefined') document.documentElement.lang = language;
    }, [language]);

    // UI dictionaries load on demand (avvio leggero): only the active language before the first render, the other one when it is chosen.
    // `t()` stays synchronous: the provider renders nothing until the active dictionary is there (no flash of raw keys).
    const [dictionaries, setDictionaries] = useState<Dictionaries>(() => ({ en: peekDictionary('en'), it: peekDictionary('it') }));
    const [dictionaryFailed, setDictionaryFailed] = useState(false);
    const activeDictionary = dictionaries[language];
    useEffect(() => {
        if (activeDictionary) return;
        let cancelled = false;
        loadDictionary(language)
            .then((dictionary) => {
                clearBootstrapReloadMark(() => window.sessionStorage, DICTIONARY_RELOAD_KEY);
                if (!cancelled) setDictionaries((previous) => ({ ...previous, [language]: dictionary }));
            })
            .catch((err) => {
                console.error('UI dictionary failed to load', err);
                if (cancelled) return;
                // A stale cached main may point to a chunk that is gone after a deploy: one guarded reload (same recovery as the bootstrap),
                // then the children render with raw keys. The network coming back retries the download.
                handleBootstrapFailure({
                    reloadKey: DICTIONARY_RELOAD_KEY,
                    getStorage: () => window.sessionStorage,
                    now: () => Date.now(),
                    reload: () => window.location.reload(),
                    requestUpdate: () => {
                        try { return navigator.serviceWorker?.getRegistration()?.then((r) => r?.update()); } catch { return undefined; }
                    },
                    showMessage: () => setDictionaryFailed(true),
                });
            });
        const onOnline = () => {
            loadDictionary(language)
                .then((dictionary) => { if (!cancelled) { setDictionaries((previous) => ({ ...previous, [language]: dictionary })); setDictionaryFailed(false); } })
                .catch(() => undefined);
        };
        window.addEventListener('online', onOnline);
        return () => { cancelled = true; window.removeEventListener('online', onOnline); };
    }, [language, activeDictionary]);

    const applyLanguage = useCallback((lang: Language) => {
        setActiveLanguage(lang);
        setLanguageState(lang);
    }, []);

    const commitLanguage = useCallback((lang: Language) => {
        try {
            localStorage.setItem('pf2e-language', lang);
        } catch {
            // Storage full/unavailable: the language still changes for this session
        }
        if (lang === 'en') {
            // Back to English: the pending reload is no longer needed (also cancels one already deferred)
            reloadGeneration += 1;
            cancelReload();
        }
        if (lang === 'it' && (!areContentTranslationsLoaded() || contentStaleForItalian)) {
            // Italian content is baked into entities/memos built without it: load it, then reload.
            // Stays true until the reload, so IT -> EN -> IT while saving fails asks for the reload again.
            contentStaleForItalian = true;
            loadContentTranslations()
                .then(() => {
                    // Reloading with unsaved characters (or custom items/packs/companions) would lose them: switch language now, reload once a save succeeds.
                    // Even when the flush succeeds, cloud writes already in flight are awaited (with a cap) before reloading.
                    const blocked = () => { applyLanguage(lang); blockReload(); };
                    if (!flushAllSaves()) blocked();
                    else reloadWhenSafe(reloadGeneration, blocked);
                })
                .catch((err) => { reportChunkFailure(err ?? new Error('Italian translations failed to load')); applyLanguage(lang); }); // Italian chunk gone (stale build): the notice says it, never silently English
            return;
        }
        applyLanguage(lang);
    }, [applyLanguage]);

    // The dictionary of the chosen language arrives first, then the language changes (never a render with raw keys). Failure: the language stays as it was.
    const setLanguage = useCallback((lang: Language) => {
        if (peekDictionary(lang)) { commitLanguage(lang); return; }
        loadDictionary(lang)
            .then((dictionary) => {
                setDictionaries((previous) => ({ ...previous, [lang]: dictionary }));
                commitLanguage(lang);
            })
            .catch((err) => console.error('UI dictionary failed to load', err));
    }, [commitLanguage]);

    const toggleLanguage = useCallback(() => {
        setLanguage(language === 'en' ? 'it' : 'en');
    }, [language, setLanguage]);

    const t = useCallback((key: string): string => {
        return activeDictionary?.[key] || key;
    }, [activeDictionary]);

    // Waiting for the active dictionary (a few ms from the cache / the precache): nothing to show yet. After a failure, children render with raw keys.
    if (!activeDictionary && !dictionaryFailed) return null;

    return (
        <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}

// Helper to get localized name from entity (name/nameIt)
export function useLocalizedName() {
    const { language } = useLanguage();
    return useCallback((entity: { name: string; nameIt?: string }) => {
        return language === 'it' && entity.nameIt ? entity.nameIt : entity.name;
    }, [language]);
}

// Helper to get the localized name of a feat given its English name (hand-written feat lists in modals)
export function useLocalizedFeatName() {
    const { language } = useLanguage();
    return useCallback((name: string) => {
        return language === 'it' ? getContentNameIt('feat', name) ?? name : name;
    }, [language]);
}

// Capitalizes only the first letter (skill ids like 'survival' -> 'Survival')
export function capitalizeFirst(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Helper to get the localized raw description (Foundry HTML with @-annotations) of game content
export function useLocalizedRawDescription() {
    const { language } = useLanguage();
    return useCallback((entity: { description: string; rawDescription?: string; rawDescriptionIt?: string; descriptionIt?: string }) => {
        if (language === 'it' && (entity.rawDescriptionIt || entity.descriptionIt)) {
            return entity.rawDescriptionIt || entity.descriptionIt || '';
        }
        // descrizione senza traduzione: resta in inglese, ma le misure sono comunque metriche (decisione utente 2026-12-06)
        const fallback = entity.rawDescription || entity.description;
        return language === 'it' ? convertMeasuresInFallbackText(fallback) : fallback;
    }, [language]);
}

// Helper to get localized description from entity
export function useLocalizedDescription() {
    const { language } = useLanguage();
    return useCallback((entity: { description: string; descriptionIt?: string }) => {
        if (language === 'it' && entity.descriptionIt) return entity.descriptionIt;
        return language === 'it' ? convertMeasuresInFallbackText(entity.description) : entity.description;
    }, [language]);
}
