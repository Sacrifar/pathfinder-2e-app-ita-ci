import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import type { User } from 'firebase/auth';
import type { Character } from '../types';
import type { LogoutOptions } from '../services/firebaseSync';
import { readAuthHint, writeAuthHint, AUTH_HINT_KEY } from '../services/authHint';
import { showActionNotice } from '../utils/actionNotice';
import { getActiveLanguage } from '../utils/defaultLanguage';
import { peekDictionary } from '../i18n/dictionaries';
import { useLanguage } from '../hooks/useLanguage';
import { setCloudSynchronizer } from '../utils/characterStorage';
import { ARCHIVE_OWNER_KEY, archiveIsCurrent, archiveOwner, bindArchive } from '../utils/archiveSession';

// Avvio leggero (passo 2): Firebase (auth, firestore) non e' nel chunk di avvio. `firebaseSync` si scarica con un import dinamico:
// all'avvio solo se il promemoria locale dice che l'utente era collegato (o non lo sa ancora), altrimenti al primo uso (accesso,
// sincronizzazione, sessione GM). Il ripristino dell'utente al ricaricamento resta di Firebase Auth (onAuthStateChanged).
type FirebaseSync = typeof import('../services/firebaseSync');
const loadFirebaseSync = (): Promise<FirebaseSync> => import('../services/firebaseSync');

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: () => Promise<User>;
    logout: (options?: LogoutOptions) => Promise<void>;
    saveToCloud: (character: Character) => Promise<void>;
    loadFromCloud: () => Promise<Character[]>;
    syncCloud: () => Promise<{ merged: Character[]; uploaded: number; downloaded: number; removed: number }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function ArchiveError({ offline }: { offline: boolean }) {
    const { t } = useLanguage();
    return <p role="alert">{offline ? t('auth.archiveOffline') : t('auth.archiveUnavailable')}</p>;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [blocked, setBlocked] = useState<'storage' | 'offline' | null>(null);
    const [archiveVersion, setArchiveVersion] = useState(0);
    // Scarica Firebase e si abbona all'utente (una volta per montaggio). Lo riempie l'effetto qui sotto.
    const ensureAuthRef = useRef<() => Promise<FirebaseSync>>(loadFirebaseSync);
    const syncRef = useRef<FirebaseSync | null>(null);

    useEffect(() => {
        let disposed = false;
        let unsubscribe: (() => void) | null = null;
        let starting: Promise<FirebaseSync> | null = null;
        let previousUser: User | null = null;

        const onUser = (sync: FirebaseSync, currentUser: User | null) => {
            const previousUid = previousUser?.uid ?? null;
            const nextUid = currentUser?.uid ?? null;
            const owner = archiveOwner();
            const closing = !!previousUid && previousUid !== nextUid;
            if (closing || (owner && owner !== nextUid)) {
                sync.cancelRunningCloudSync();
                setCloudSynchronizer(null);
                window.dispatchEvent(new Event('pf2e-archive-closed'));
                // Discard open dialogs, GM editors and their callbacks, even for identical character ids.
                setArchiveVersion(version => version + 1);
            }
            try {
                if ((previousUid || owner || nextUid) && !sync.switchArchive(previousUid, nextUid)) {
                    setBlocked('storage');
                    return;
                }
            } catch (error) {
                console.error('Cannot open account archive', error);
                setBlocked('storage');
                return;
            }
            setBlocked(null);
            previousUser = currentUser;
            writeAuthHint(currentUser !== null, currentUser?.uid);
            setUser(currentUser);
            setLoading(false);
            if (previousUid !== nextUid || owner !== nextUid) window.dispatchEvent(new CustomEvent('pf2e-characters-synced'));

            if (currentUser) {
                // Register auto-save and auto-delete to Firestore
                setCloudSynchronizer({
                    save: (c) => sync.saveCharacterToCloud(c, currentUser),
                    delete: (id) => sync.deleteCharacterFromCloud(id, currentUser),
                });

                // Auto-sync in the background on startup or login
                sync.syncCharactersThrottled(currentUser, { force: true })!
                    .then(({ uploaded, downloaded, removed }) => {
                        if (uploaded > 0 || downloaded > 0 || removed > 0) {
                            window.dispatchEvent(new CustomEvent('pf2e-characters-synced'));
                        }
                    })
                    .catch((err) => { if (!sync.isCloudSyncCancelledError(err)) console.error('Cloud auto-sync background error:', err); });
            } else {
                setCloudSynchronizer(null);
            }
        };

        const start = (): Promise<FirebaseSync> => {
            if (!starting) {
                starting = loadFirebaseSync().then((sync) => {
                    syncRef.current = sync;
                    if (!disposed && !unsubscribe) unsubscribe = sync.subscribeToAuth((currentUser) => onUser(sync, currentUser));
                    return sync;
                }).catch((err) => {
                    starting = null;
                    throw err;
                });
            }
            return starting;
        };
        ensureAuthRef.current = start;

        const wantedAtStart = readAuthHint() !== '0' || !!archiveOwner();
        bindArchive(null);
        if (!wantedAtStart) {
            // Not logged in the last time: the home and the local sheet start without Firebase; the login (or another tab) loads it
            setLoading(false);
        } else {
            start().catch((err) => {
                console.error('Firebase failed to load', err);
                if (archiveOwner()) setBlocked('offline');
                setLoading(false);
            });
        }

        // Resync when the app returns to the foreground or the network comes back (throttled, never concurrent)
        // On 'online' the limit is bypassed when deletions/saves are queued (offline deletions only exist in the local queue)
        const resync = (reconnected = false) => {
            const sync = syncRef.current;
            const currentUser = sync?.getCurrentFirebaseUser();
            if (!sync || !currentUser || previousUser?.uid !== currentUser.uid || !archiveIsCurrent()) return;
            (reconnected ? sync.syncCharactersOnReconnect(currentUser) : sync.syncCharactersThrottled(currentUser))
                ?.then(({ uploaded, downloaded, removed }) => {
                    if (uploaded > 0 || downloaded > 0 || removed > 0) {
                        window.dispatchEvent(new CustomEvent('pf2e-characters-synced'));
                    }
                })
                .catch((err) => { if (!sync.isCloudSyncCancelledError(err)) console.error('Cloud foreground sync error:', err); });
        };
        const onVisibility = () => {
            if (document.visibilityState === 'visible') { retryLoad(); resync(); }
        };
        // Firebase wanted (hint '1' or unknown) but its chunk did not arrive: the network coming back (or the tab becoming visible) tries again
        const retryLoad = () => { if (wantedAtStart && !syncRef.current) start().catch((err) => console.error('Firebase failed to load', err)); };
        const onOnline = () => { retryLoad(); resync(true); };
        // The sign-in popup must open inside the click: download Firebase as soon as the pointer or a finger reaches a login button
        // (`data-auth-login`), so by the click the module is usually there (Safari/iOS block a popup opened after a long wait).
        const preloadForLogin = (event: Event) => {
            const target = event.target as Element | null;
            if (target && typeof target.closest === 'function' && target.closest('[data-auth-login]')) start().catch(() => undefined);
        };
        for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, preloadForLogin, true);
        // Another tab signed in: this one was not following Firebase (hint '0'), start now
        const onStorage = (event: StorageEvent) => {
            if (event.key === ARCHIVE_OWNER_KEY && !archiveIsCurrent()) {
                setCloudSynchronizer(null);
                syncRef.current?.cancelRunningCloudSync();
                setLoading(true);
                start().catch((err) => console.error('Firebase failed to load', err));
            }
            if (event.key === AUTH_HINT_KEY && event.newValue === '1') start().catch((err) => console.error('Firebase failed to load', err));
        };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('online', onOnline);
        window.addEventListener('storage', onStorage);
        return () => {
            disposed = true;
            unsubscribe?.();
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('online', onOnline);
            window.removeEventListener('storage', onStorage);
            for (const type of ['pointerover', 'touchstart', 'focusin']) document.removeEventListener(type, preloadForLogin, true);
        };
    }, []);

    const login = async () => {
        // Module not downloaded yet at the click (touch without hover, slow network): the popup may be blocked after the wait.
        const downloadedAtClick = syncRef.current === null;
        const sync = await ensureAuthRef.current();
        try {
            return await sync.loginWithGoogle();
        } catch (err) {
            if (downloadedAtClick && (err as { code?: string } | null)?.code === 'auth/popup-blocked') {
                // Firebase is in memory now: the next click opens the popup right away
                // Text from the UI dictionaries (the active language is always loaded), quoting the real button label
                const dictionary = peekDictionary(getActiveLanguage() ?? 'en');
                if (dictionary?.['auth.signInAgain']) showActionNotice(dictionary['auth.signInAgain'].replace('{login}', dictionary['auth.loginGoogle'] ?? ''));
            }
            throw err;
        }
    };

    const logout = async (options?: LogoutOptions) => {
        const sync = await ensureAuthRef.current();
        if (!user || sync.getCurrentFirebaseUser()?.uid !== user.uid || !archiveIsCurrent()) return;
        await sync.logoutAndClearLocal(options);
    };

    const saveToCloud = async (character: Character) => {
        const sync = await ensureAuthRef.current();
        await sync.saveCharacterToCloud(character, user);
    };

    const loadFromCloud = async () => {
        const sync = await ensureAuthRef.current();
        return (await sync.loadCharactersFromCloud(user)).alive;
    };

    const syncCloud = async () => {
        const sync = await ensureAuthRef.current();
        // force: shares the in-flight guard, never skipped by the throttle (null is unreachable, fallback keeps types honest)
        return await (sync.syncCharactersThrottled(user, { force: true }) ?? sync.syncCharactersWithCloud(user));
    };

    if (blocked) return <ArchiveError offline={blocked === 'offline'} />;
    if (loading && (archiveOwner() || user)) return null;
    return (
        <AuthContext.Provider key={archiveVersion} value={{
            user,
            loading,
            login,
            logout,
            saveToCloud,
            loadFromCloud,
            syncCloud,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
