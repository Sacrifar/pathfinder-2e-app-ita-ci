import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import type { User } from 'firebase/auth';
import type { Character } from '../types';
import type { CloudSyncSummary, LogoutOptions } from '../services/firebaseSync';
import { cloudRejectionMessage } from '../services/logoutCloudSaveError';
import { readAuthHint, readAuthUid, writeAuthHint, AUTH_HINT_KEY } from '../services/authHint';
import { showActionNotice } from '../utils/actionNotice';
import '../styles/action-notice.css';
import { getActiveLanguage } from '../utils/defaultLanguage';
import { peekDictionary } from '../i18n/dictionaries';
import { useLanguage } from '../hooks/useLanguage';
import { exportAllCharactersStaggered } from '../components/common/StorageErrorNotice';
import { GM_ITEM_LIBRARY_KEY } from '../utils/gmItemLibrary';
import { GM_MONSTERS_KEY } from '../utils/gmMonsterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY } from '../utils/gmEncounterLibrary';
import { GM_ENCOUNTER_OWNER_KEY, GM_ENCOUNTERS_SYNCED_EVENT } from '../utils/gmEncounterLibrarySync';
import { GM_ITEM_LIBRARY_SYNCED_EVENT } from '../utils/gmItemLibrarySync';
import { GM_MONSTERS_SYNCED_EVENT } from '../utils/gmMonsterSync';
import { setItemNoRetry } from '../utils/safeStorage';
import { readBundledCharacter } from '../utils/customPack';
import { addPendingSave, getCharacter, loadCharacters, setCloudSynchronizer } from '../utils/characterStorage';
import { ARCHIVE_OWNER_KEY, EXPIRED_ARCHIVE_KEY, archiveGuard, archiveIsCurrent, archiveOwner, bindArchive, invalidateGMReceipt, parkedKey } from '../utils/archiveSession';

// Avvio leggero (passo 2): Firebase (auth, firestore) non e' nel chunk di avvio. `firebaseSync` si scarica con un import dinamico:
// all'avvio solo se il promemoria locale dice che l'utente era collegato (o non lo sa ancora), altrimenti al primo uso (accesso,
// sincronizzazione, sessione GM). Il ripristino dell'utente al ricaricamento resta di Firebase Auth (onAuthStateChanged).
type FirebaseSync = typeof import('../services/firebaseSync');
type NoticeMode = 'auto' | 'manual' | 'clear';
const loadFirebaseSync = (): Promise<FirebaseSync> => import('../services/firebaseSync');

interface AuthContextType {
    user: User | null;
    loading: boolean;
    expiredArchive?: { exportCharacters?: () => void };
    login: () => Promise<User>;
    logout: (options?: LogoutOptions) => Promise<void>;
    saveToCloud: (character: Character) => Promise<void>;
    loadFromCloud: () => Promise<Character[]>;
    syncCloud: () => Promise<{ merged: Character[]; uploaded: number; downloaded: number; removed: number; rejected?: string[] }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Older tabs only maintain the hint. Resolve it before mounting any reader or
// starting Firebase, which may immediately replace it with a different login.
function prepareArchive() {
    const hint = readAuthHint();
    const uid = hint === '1' ? readAuthUid() : null;
    const saved = archiveOwner();
    if (hint !== '0' && !uid) {
        bindArchive(saved);
        return { wait: true, start: true };
    }
    const migrated = saved !== uid;
    if (migrated) {
        for (const key of [GM_ITEM_LIBRARY_KEY, GM_MONSTERS_KEY, GM_ENCOUNTER_LIBRARY_KEY]) invalidateGMReceipt(key);
        localStorage.removeItem(GM_ENCOUNTER_OWNER_KEY);
        if (!uid) localStorage.removeItem(ARCHIVE_OWNER_KEY);
    }
    const inMemory = !!uid && migrated && !setItemNoRetry(ARCHIVE_OWNER_KEY, uid);
    bindArchive(uid, inMemory);
    if (migrated) for (const c of loadCharacters()) addPendingSave(c.id);
    return { wait: false, start: !!uid };
}

// A cold start with an expired session is distinct from an explicit sign-out.
// Only offer the last expired archive, and only until someone signs in.
function expiredExport() {
    try {
        const uid = localStorage.getItem(EXPIRED_ARCHIVE_KEY);
        if (!uid) return;
        const { characters } = JSON.parse(localStorage.getItem(parkedKey(uid)) ?? '{}');
        return { exportCharacters: Array.isArray(characters) && characters.length ? () => {
            if (!archiveOwner() && localStorage.getItem(EXPIRED_ARCHIVE_KEY) === uid) exportAllCharactersStaggered(characters.map(readBundledCharacter));
        } : undefined };
    } catch { return undefined; }
}

function ArchiveStatus({ blocked, login, discard }: {
    blocked: 'storage' | 'offline' | null;
    login: () => Promise<User>;
    discard: () => void;
}) {
    const { t } = useLanguage();
    if (!blocked) return <p role="status">{t('auth.archiveWaiting')}</p>;
    if (blocked === 'offline') return <p role="alert">{t('auth.archiveOffline')}</p>;
    return <div className="empty-state">
        <p role="alert">{t('auth.archiveUnavailable')}</p>
        <button type="button" className="btn btn-primary" data-auth-login onClick={() => login().catch(console.error)}>{t('auth.loginGoogle')}</button>
        <button type="button" className="btn btn-secondary" onClick={() => exportAllCharactersStaggered()}>{t('auth.logoutExport')}</button>
        <button type="button" className="btn btn-secondary" onClick={() => {
            if (window.confirm(t('auth.archiveConfirm'))) discard();
        }}>{t('auth.archiveDiscard')}</button>
    </div>;
}

function CloudSaveNotice({ names }: { names: string[] }) {
    const { t } = useLanguage();
    return <div className="action-notice" role="alert">{cloudRejectionMessage(names, t)}</div>;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [blocked, setBlocked] = useState<'storage' | 'offline' | null>(null);
    const [waiting, setWaiting] = useState(typeof window !== 'undefined');
    const [expiredArchive, setExpiredArchive] = useState<AuthContextType['expiredArchive']>();
    const discardRef = useRef<() => void>(() => undefined);
    const [archiveVersion, setArchiveVersion] = useState(0);
    const [rejected, setRejected] = useState<string[]>([]);
    // The timer only hides the notice. Keep the ids until a save succeeds,
    // the set changes, or this page stops using the account.
    const rejectedById = useRef(new Map<string, string>());
    const updateNotice = React.useCallback((next: Map<string, string>, mode: NoticeMode = 'auto') => {
        const previous = rejectedById.current;
        const changed = next.size !== previous.size || [...next.keys()].some(id => !previous.has(id));
        rejectedById.current = next;
        if (mode === 'clear') setRejected([]);
        else if (changed || mode === 'manual') setRejected([...next.values()]);
    }, []);
    const synced = React.useCallback((result: CloudSyncSummary, mode: NoticeMode = 'auto') => {
        const { uploaded, downloaded, removed, rejectedIds, rejected } = result;
        updateNotice(new Map(rejectedIds.map((id, i) => [id, rejected[i]])), mode);
        if (uploaded > 0 || downloaded > 0 || removed > 0) window.dispatchEvent(new CustomEvent('pf2e-characters-synced'));
    }, [updateNotice]);
    useEffect(() => {
        if (!rejected.length) return;
        const timer = window.setTimeout(() => setRejected([]), 8000);
        return () => window.clearTimeout(timer);
    }, [rejected]);
    // Scarica Firebase e si abbona all'utente (una volta per montaggio). Lo riempie l'effetto qui sotto.
    const ensureAuthRef = useRef<() => Promise<FirebaseSync>>(loadFirebaseSync);
    const syncRef = useRef<FirebaseSync | null>(null);

    useEffect(() => {
        let disposed = false;
        let unsubscribe: (() => void) | null = null;
        let starting: Promise<FirebaseSync> | null = null;
        let previousUser: User | null = null;
        const forgetRejection = (id: string) => {
            if (!rejectedById.current.has(id)) return;
            const next = new Map(rejectedById.current);
            next.delete(id);
            updateNotice(next);
        };
        const backgroundSync = (sync: FirebaseSync, run: Promise<CloudSyncSummary> | null) => {
            const current = archiveGuard();
            run?.then(result => {
                if (!disposed && current()) synced(result);
            }).catch(error => {
                if (disposed || !current() || sync.isCloudSyncCancelledError(error)) return;
                if (error instanceof sync.CloudSyncDeniedError) synced(error.result);
                console.error('Cloud background sync error:', error);
            });
        };

        const initial = prepareArchive();
        // Another tab can already have replaced the shared owner when the
        // first auth callback arrives. Our cache still belongs to this uid.
        let openedUid = archiveOwner();
        let interrupted = false;
        const onUser = (sync: FirebaseSync, currentUser: User | null, discard = false) => {
            const previousUid = openedUid;
            const nextUid = currentUser?.uid ?? null;
            const owner = archiveOwner();
            const expired = owner && owner === previousUid && !previousUser && !nextUid && !discard ? loadCharacters() : undefined;
            const closing = !!previousUid && previousUid !== nextUid;
            if (closing || (owner && owner !== nextUid)) {
                updateNotice(new Map(), 'clear');
                sync.cancelRunningCloudSync();
                setCloudSynchronizer(null);
                window.dispatchEvent(new Event('pf2e-archive-closed'));
                // Discard open dialogs, GM editors and their callbacks, even for identical character ids.
                setArchiveVersion(version => version + 1);
            }
            discardRef.current = () => {
                if (owner === archiveOwner() && sync.getCurrentFirebaseUser() === currentUser) onUser(sync, currentUser, true);
            };
            try {
                if ((previousUid || owner || nextUid) && !sync.switchArchive(previousUid, nextUid, { discard, interrupted, expired })) {
                    setBlocked('storage');
                    return;
                }
            } catch (error) {
                console.error('Cannot open account archive', error);
                setBlocked('storage');
                return;
            }
            interrupted = false;
            setWaiting(false);
            if (expired && owner) setItemNoRetry(EXPIRED_ARCHIVE_KEY, owner);
            // Another tab may already have parked the expired archive and removed its owner.
            else if (nextUid || discard) {
                try { localStorage.removeItem(EXPIRED_ARCHIVE_KEY); } catch { /* storage denied */ }
            }
            setExpiredArchive(nextUid ? undefined : expiredExport());
            setBlocked(null);
            const firstResponse = !previousUser;
            openedUid = nextUid;
            previousUser = currentUser;
            writeAuthHint(currentUser !== null, currentUser?.uid);
            setUser(currentUser);
            setLoading(false);
            if (firstResponse || previousUid !== nextUid || owner !== nextUid) {
                window.dispatchEvent(new CustomEvent('pf2e-characters-synced'));
                // Local restore can finish without any cloud data or even a connection.
                if (nextUid) for (const event of [GM_MONSTERS_SYNCED_EVENT, GM_ENCOUNTERS_SYNCED_EVENT, GM_ITEM_LIBRARY_SYNCED_EVENT]) {
                    window.dispatchEvent(new CustomEvent(event));
                }
            }

            if (currentUser) {
                // Register auto-save and auto-delete to Firestore
                setCloudSynchronizer({
                    save: async (c) => {
                        const current = archiveGuard();
                        const active = () => !disposed && previousUser === currentUser && current() && getCharacter(c.id)?.updatedAt === c.updatedAt;
                        try {
                            await sync.saveCharacterToCloud(c, currentUser);
                        } catch (error) {
                            if (active() && sync.isInvalidCloudDocument(error)) updateNotice(new Map(rejectedById.current).set(c.id, c.name));
                            throw error;
                        }
                        if (active()) forgetRejection(c.id);
                    },
                    delete: (id) => {
                        forgetRejection(id);
                        return sync.deleteCharacterFromCloud(id, currentUser);
                    },
                });

                // Auto-sync in the background on startup or login
                backgroundSync(sync, sync.syncCharactersThrottled(currentUser, { force: true }));
            } else {
                setCloudSynchronizer(null);
            }
        };

        const start = (): Promise<FirebaseSync> => {
            if (!starting) {
                starting = loadFirebaseSync().then((sync) => {
                    if (!disposed && !unsubscribe) {
                        unsubscribe = sync.subscribeToAuth((currentUser) => onUser(sync, currentUser));
                        syncRef.current = sync;
                    }
                    return sync;
                }).catch((err) => {
                    starting = null;
                    throw err;
                });
            }
            return starting;
        };
        ensureAuthRef.current = start;

        setWaiting(initial.wait);
        if (!initial.start) {
            setExpiredArchive(expiredExport());
            // Not logged in the last time: the home and the local sheet start without Firebase; the login (or another tab) loads it
            setLoading(false);
        } else {
            start().catch((err) => {
                console.error('Firebase failed to load', err);
                if (disposed) return;
                if (initial.wait) setBlocked('offline');
                setLoading(false);
            });
        }

        // Resync when the app returns to the foreground or the network comes back (throttled, never concurrent)
        // On 'online' the limit is bypassed when deletions/saves are queued (offline deletions only exist in the local queue)
        const resync = (reconnected = false) => {
            const sync = syncRef.current;
            const currentUser = sync?.getCurrentFirebaseUser();
            if (!sync || !currentUser || previousUser?.uid !== currentUser.uid || !archiveIsCurrent()) return;
            backgroundSync(sync, reconnected ? sync.syncCharactersOnReconnect(currentUser) : sync.syncCharactersThrottled(currentUser));
        };
        const onVisibility = () => {
            if (document.visibilityState === 'visible') { retryLoad(); resync(); }
        };
        // Firebase wanted (hint '1' or unknown) but its chunk did not arrive: the network coming back (or the tab becoming visible) tries again
        const retryLoad = () => { if ((initial.start || interrupted) && !syncRef.current) start().catch((err) => console.error('Firebase failed to load', err)); };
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
            if (event.key === EXPIRED_ARCHIVE_KEY && !previousUser) setExpiredArchive(expiredExport());
            if (event.key === ARCHIVE_OWNER_KEY && !archiveIsCurrent()) {
                interrupted = true;
                updateNotice(new Map(), 'clear');
                setCloudSynchronizer(null);
                syncRef.current?.cancelRunningCloudSync();
                setWaiting(true);
                setLoading(true);
                start().catch(() => setBlocked('offline'));
            } else if (event.key === ARCHIVE_OWNER_KEY && interrupted && syncRef.current) {
                // A rapid sign-out / sign-in can leave Firebase on the same uid:
                // there will be no second auth notification to reopen this tab.
                const current = syncRef.current.getCurrentFirebaseUser();
                if (current && current.uid === archiveOwner()) onUser(syncRef.current, current);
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
    }, [synced, updateNotice]);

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
        const current = archiveGuard();
        try {
            const result = await (sync.syncCharactersThrottled(user, { force: true }) ?? sync.syncCharactersWithCloud(user));
            // The list shows the result itself, including any remaining rejections.
            if (current()) synced(result, 'clear');
            return result;
        } catch (error) {
            if (current() && error instanceof sync.CloudSyncDeniedError) synced(error.result, 'manual');
            throw error;
        }
    };

    if (blocked || waiting) return <ArchiveStatus blocked={blocked} login={login} discard={() => discardRef.current()} />;
    return (
        <AuthContext.Provider key={archiveVersion} value={{
            user,
            loading,
            expiredArchive,
            login,
            logout,
            saveToCloud,
            loadFromCloud,
            syncCloud,
        }}>
            {user && rejected.length > 0 && <CloudSaveNotice names={rejected} />}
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
