import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CharacterSummary } from '../types';
import { migrateCharacter } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useLocalizedName } from '../hooks/useLanguage';
import { generateId } from '../utils/uuid';
import { CHARACTERS_STORAGE_KEY, loadCharacters, deleteCharacter, upsertCharacter } from '../utils/characterStorage';
import { importCharacterFileAsNew } from '../utils/characterExport';
import type { Character } from '../types';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useAuth } from '../contexts/AuthContext';
import { cloudRejectionMessage } from '../services/logoutCloudSaveError';
import { Icon } from '../components/common/Icon';
import { useLogoutConfirm } from '../components/common/useLogoutConfirm';
import '../styles/character-list.css';

type NamedEntity = { id: string; name: string; nameIt?: string };
type GameNames = { ancestries: NamedEntity[]; classes: NamedEntity[] };

export function CharacterListPage() {
    const { t, language } = useLanguage();
    const navigate = useNavigate();
    const { user, login, loading: authLoading, syncCloud, expiredArchive } = useAuth();
    const { requestLogout, dialog: logoutDialog } = useLogoutConfirm();
    const [characters, setCharacters] = useState<CharacterSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
    // `persistent`: il messaggio resta finché non lo si chiude (✕) o non si importa di nuovo; gli altri OK spariscono dopo 3 s
    const [importMessage, setImportMessage] = useState<{ kind: 'ok' | 'error'; text: string; persistent?: boolean } | null>(null);
    const importInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!importMessage || importMessage.kind !== 'ok' || importMessage.persistent) return;
        const timer = setTimeout(() => setImportMessage(null), 3000);
        return () => clearTimeout(timer);
    }, [importMessage]);

    const refreshLocalCharacters = () => {
        try {
            const migrated = loadCharacters().map(char => migrateCharacter(char));
            setCharacters(migrated);
        } catch {
            console.error('Failed to parse saved characters');
        }
    };

    useEffect(() => {
        refreshLocalCharacters();
        setLoading(false);

        const onSynced = () => refreshLocalCharacters();
        // loadCharacters registered the cache refresh before this listener.
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === CHARACTERS_STORAGE_KEY) refreshLocalCharacters();
        };
        window.addEventListener('pf2e-characters-synced', onSynced);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener('pf2e-characters-synced', onSynced);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const handleSync = async () => {
        if (!user) {
            try {
                await login();
            } catch (e) {
                console.error(e);
                return;
            }
        }
        setSyncing(true);
        try {
            const res = await syncCloud();
            refreshLocalCharacters();
            if (res.rejected?.length) {
                alert(cloudRejectionMessage(res.rejected, t));
                return;
            }
            const msg = (t('auth.syncSuccessDetail') || 'Sync completed: {uploaded} uploaded, {downloaded} downloaded.')
                .replace('{uploaded}', String(res.uploaded))
                .replace('{downloaded}', String(res.downloaded));
            alert(msg);
        } catch (err) {
            console.error('Sync error:', err);
            alert(t('menu.syncError') || 'Sync failed');
        } finally {
            setSyncing(false);
        }
    };

    // Game data (~28 MB) is only needed here for ancestry/class names on the cards:
    // load it after the first render instead of in the page's static graph
    const [gameNames, setGameNames] = useState<GameNames | null>(null);
    useEffect(() => {
        let cancelled = false;
        import('../data').then(({ ancestries, classes }) => {
            if (!cancelled) setGameNames({ ancestries, classes });
        });
        return () => { cancelled = true; };
    }, []);

    const handleDeleteCharacter = (characterId: string, characterName: string) => {
        setDeleteConfirm({ id: characterId, name: characterName });
    };

    const confirmDelete = () => {
        if (deleteConfirm) {
            const updatedCharacters = characters.filter(c => c.id !== deleteConfirm.id);
            setCharacters(updatedCharacters);
            // Da loggati la cancellazione nel cloud la fa già deleteCharacter (cloudSynchronizer, anche se il salvataggio locale fallisce;
            // la promessa è tracciata da waitForCloudOps). deleteCharacterFromCloud mette l'id in PENDING_DELETES_KEY PRIMA di scrivere la lapide
            // e lo toglie solo a scrittura confermata: con il browser offline non parte nessuna setDoc (resta solo la coda locale, con l'ora
            // della cancellazione, che sopravvive anche a una ricarica senza cache persistente) e il sync al ritorno della rete riscrive la
            // lapide invece di riscaricare il personaggio dal cloud.
            // Per questo non serve (e non esiste più) un deleteFromCloud dell'AuthContext qui.
            deleteCharacter(deleteConfirm.id);
            setDeleteConfirm(null);
        }
    };

    const handleDuplicate = (characterId: string) => {
        const source = characters.find(c => c.id === characterId);
        if (!source) return;
        const now = new Date().toISOString();
        const copy = {
            ...source,
            pendingSale: undefined,
            receivedSessionGiftIds: undefined,
            id: generateId(),
            name: `${source.name?.trim() || t('character.unnamed')} ${t('characters.copySuffix') || '(copy)'}`,
            createdAt: now,
            updatedAt: now,
        } as CharacterSummary;
        const updated = [...characters, copy];
        setCharacters(updated);
        // Da loggati il salvataggio nel cloud lo fa già upsertCharacter (cloudSynchronizer): niente saveToCloud qui
        upsertCharacter(copy as unknown as Character, { immediate: true });
    };

    const cancelDelete = () => {
        setDeleteConfirm(null);
    };

    // «Importa da file»: stessa pipeline del menu della scheda (importCharacterFileAsNew), ma qui si resta sulla lista
    const handleImportFile = async (file: File) => {
        setImportMessage(null);
        try {
            // Se l'utente è loggato, il salvataggio nel cloud lo fa già upsertCharacter (cloudSynchronizer): niente saveToCloud qui
            const { missingCustom, saved } = await importCharacterFileAsNew(file);
            refreshLocalCharacters();
            if (!saved.ok) {
                // Memoria del browser piena o bloccata: il personaggio è solo in memoria e sparirebbe al ricaricamento
                setImportMessage({ kind: 'error', text: t('share.import.error.save') });
                return;
            }
            const warning = missingCustom.length > 0
                ? ` ${t('menu.importMissingCustom').replace('{count}', String(missingCustom.length)).replace('{ids}', missingCustom.join(', '))}`
                : '';
            setImportMessage({ kind: 'ok', text: (t('menu.importedAsNew') || 'Character imported as a new character.') + warning, persistent: warning !== '' });
        } catch {
            setImportMessage({ kind: 'error', text: t('menu.importError') || 'Failed to import character' });
        }
    };

    const importInput = (
        <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            data-testid="character-import-input"
            onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleImportFile(file);
            }}
        />
    );
    const importMessageNode = importMessage && (
        <p
            className="text-sm"
            role={importMessage.kind === 'error' ? 'alert' : 'status'}
            style={{ color: importMessage.kind === 'error' ? 'var(--color-primary-400)' : 'var(--text-secondary, #aaa)' }}
        >
            <span data-testid="character-import-message-text">{importMessage.text}</span>
            {(importMessage.kind === 'error' || importMessage.persistent) && (
                <button
                    type="button"
                    onClick={() => setImportMessage(null)}
                    aria-label={t('common.close')}
                    style={{ marginLeft: 8, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
                >
                    ✕
                </button>
            )}
        </p>
    );

    if (loading) {
        return (
            <div className="flex justify-center items-center" style={{ minHeight: '50vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (characters.length === 0) {
        return (
            <div className="empty-state character-list-page">
                <div className="empty-state-icon">
                    <Icon name="group" size={80} />
                </div>
                <h2 className="empty-state-title">{t('characters.empty.title')}</h2>
                <p className="empty-state-description">
                    {expiredArchive ? t('auth.archiveExpired') : t('characters.empty.description')}
                </p>
                {expiredArchive?.exportCharacters && (
                    <button type="button" className="btn btn-secondary" onClick={expiredArchive.exportCharacters}>
                        {t('auth.logoutExport')}
                    </button>
                )}
                <button
                    data-testid="new-character"
                    onClick={() => navigate('/sheet')}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', cursor: 'pointer', marginBottom: 12 }}
                >
                    + {t('characters.new') || 'New character'}
                </button>
                {importInput}
                <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="btn btn-secondary"
                    style={{ padding: '10px 20px', cursor: 'pointer', marginBottom: 12 }}
                >
                    <Icon name="import" size={18} />
                    {t('characters.importFromFile') || 'Import from file'}
                </button>
                {importMessageNode}
                <button
                    onClick={() => navigate('/')}
                    className="btn btn-secondary"
                    style={{
                        background: 'var(--bg-elevated, #2a2a2a)',
                        color: 'var(--text-primary, #fff)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '8px',
                        padding: '10px 20px',
                        cursor: 'pointer',
                        marginBottom: 16
                    }}
                >
                    <Icon name="arrow-left" size={18} />
                    {t('nav.back') || 'Back'}
                </button>
                <div style={{ marginTop: '12px' }}>
                    {user ? (
                        <button
                            onClick={handleSync}
                            disabled={syncing}
                            className="btn btn-secondary"
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', cursor: syncing ? 'wait' : 'pointer' }}
                        >
                            <Icon name="sync" />
                            <span>{syncing ? (t('auth.syncing') || 'Sincronizzazione...') : (t('menu.syncCloud') || 'Scarica dal Cloud')}</span>
                        </button>
                    ) : authLoading ? (
                        <span role="status" aria-live="polite" style={{ fontSize: '13px', color: 'var(--text-secondary, #888)' }}>{t('auth.checking')}</span>
                    ) : (
                        <button
                            data-auth-login onClick={() => login().catch(console.error)}
                            className="btn btn-secondary"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '10px 20px',
                                border: '1px solid rgba(66, 133, 244, 0.4)',
                                background: 'rgba(66, 133, 244, 0.1)',
                                color: '#93c5fd',
                                cursor: 'pointer'
                            }}
                        >
                            <svg viewBox="0 0 24 24" width="18" height="18">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                            </svg>
                            <span>{t('auth.loginGoogle') || 'Accedi con Google per sincronizzare'}</span>
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="character-list-page">
            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999
                    }}
                    onClick={cancelDelete}
                >
                    <div
                        className="modal-content"
                        style={{
                            background: 'var(--bg-elevated, #1a1a1a)',
                            borderRadius: '12px',
                            padding: '24px',
                            maxWidth: '400px',
                            width: '90%',
                            border: '1px solid var(--border-primary, #333)'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ marginBottom: '16px', color: 'var(--text-primary, #fff)' }}>
                            {t('characters.deleteConfirm') || 'Delete Character?'}
                        </h3>
                        <p style={{ marginBottom: '24px', color: 'var(--text-secondary, #aaa)' }}>
                            {t('characters.deleteMessage') || `Are you sure you want to delete`} <strong>{deleteConfirm.name}</strong>?
                        </p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button
                                onClick={cancelDelete}
                                className="btn btn-secondary"
                                style={{ padding: '10px 20px' }}
                            >
                                {t('actions.cancel') || 'Cancel'}
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="btn btn-danger"
                                style={{ padding: '10px 20px' }}
                            >
                                {t('actions.delete') || 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <header className="page-header">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/')}
                        className="btn btn-secondary"
                        style={{
                            background: 'var(--bg-elevated, #2a2a2a)',
                            color: 'var(--text-primary, #fff)',
                            border: '1px solid var(--border-primary, #333)',
                            borderRadius: '8px',
                            padding: '10px 20px',
                            cursor: 'pointer'
                        }}
                    >
                        <Icon name="arrow-left" size={18} />
                        {t('nav.back') || 'Back'}
                    </button>
                    <div>
                        <h1 className="page-title">{t('characters.title')}</h1>
                        <p className="page-subtitle">{characters.length} {t(characters.length === 1 ? 'characters.savedOne' : 'characters.saved')}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {user ? (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'var(--bg-elevated, #2a2a2a)',
                            padding: '4px 10px',
                            borderRadius: '24px',
                            border: '1px solid var(--border-primary, #333)'
                        }}>
                            {user.photoURL ? (
                                <img
                                    src={user.photoURL}
                                    alt={user.displayName || 'Google user'}
                                    style={{ width: '26px', height: '26px', borderRadius: '50%' }}
                                />
                            ) : (
                                <div style={{
                                    width: '26px',
                                    height: '26px',
                                    borderRadius: '50%',
                                    background: '#4285F4',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '12px',
                                    fontWeight: 'bold'
                                }}>
                                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                                </div>
                            )}
                            <span style={{ fontSize: '13px', color: 'var(--text-primary, #fff)', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {user.displayName?.split(' ')[0] || user.email}
                            </span>
                            <button
                                onClick={handleSync}
                                disabled={syncing}
                                className="btn btn-ghost"
                                style={{
                                    padding: '4px 8px',
                                    fontSize: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    cursor: syncing ? 'wait' : 'pointer'
                                }}
                                title={syncing ? t('auth.syncing') : t('auth.syncTitle')}
                            >
                                <Icon name="sync" />
                                <span>{syncing ? '...' : t('auth.syncShort')}</span>
                            </button>
                            <button
                                onClick={requestLogout}
                                className="btn btn-ghost"
                                style={{ padding: '4px 6px', fontSize: '11px', color: 'var(--text-secondary, #888)', cursor: 'pointer' }}
                                title={t('auth.logout') || 'Esci'}
                                aria-label={t('auth.logout') || 'Esci'}
                            >
                                <Icon name="close" />
                            </button>
                            {logoutDialog}
                        </div>
                    ) : authLoading ? (
                        <span role="status" aria-live="polite" style={{ fontSize: '13px', color: 'var(--text-secondary, #888)' }}>{t('auth.checking')}</span>
                    ) : (
                        <button
                            data-auth-login onClick={() => login().catch(console.error)}
                            className="btn btn-secondary"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '8px 14px',
                                borderRadius: '8px',
                                border: '1px solid rgba(66, 133, 244, 0.4)',
                                background: 'rgba(66, 133, 244, 0.1)',
                                color: '#93c5fd',
                                fontSize: '13px',
                                cursor: 'pointer'
                            }}
                        >
                            <svg viewBox="0 0 24 24" width="16" height="16">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                            </svg>
                            <span>{t('auth.loginGoogle') || 'Accedi con Google'}</span>
                        </button>
                    )}
                    {importInput}
                    <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="btn btn-secondary"
                        style={{ padding: '10px 20px', cursor: 'pointer' }}
                    >
                        <Icon name="import" size={18} />
                        {t('characters.importFromFile') || 'Import from file'}
                    </button>
                    <button
                        onClick={() => navigate('/sheet')}
                        className="btn btn-primary"
                        style={{ padding: '10px 20px', cursor: 'pointer' }}
                    >
                        + {t('characters.new') || 'New character'}
                    </button>
                </div>
            </header>
            {importMessageNode}

            <div className="grid grid-auto">
                {characters.map(char => (
                    <CharacterCard
                        key={char.id}
                        character={char}
                        language={language}
                        gameNames={gameNames}
                        t={t}
                        onDelete={handleDeleteCharacter}
                        onDuplicate={handleDuplicate}
                    />
                ))}
            </div>
        </div>
    );
}



function CharacterCard({ character, language, gameNames, t, onDelete, onDuplicate }: {
    character: CharacterSummary;
    language: string;
    gameNames: GameNames | null;
    t: (key: string) => string;
    onDelete: (id: string, name: string) => void;
    onDuplicate: (id: string) => void;
}) {
    const getName = useLocalizedName();
    const isTouchDevice = useMediaQuery('(hover: none)');
    const [showDeleteButton, setShowDeleteButton] = useState(false);

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString(language === 'it' ? 'it-IT' : 'en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const targetLink = `/sheet/${character.id}`;

    // Always show delete button on touch devices, otherwise show on hover
    const shouldShowDelete = isTouchDevice || showDeleteButton;

    return (
        <div
            className="card card-interactive"
            onMouseEnter={() => !isTouchDevice && setShowDeleteButton(true)}
            onMouseLeave={() => !isTouchDevice && setShowDeleteButton(false)}
            style={{ position: 'relative' }}
        >
            {shouldShowDelete && (
                <div className="character-card-actions" style={{ position: 'absolute', bottom: '8px', right: '8px', display: 'flex', gap: '6px', zIndex: 100 }}>
                    <button
                        type="button"
                        onClick={() => onDuplicate(character.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '6px 10px', fontSize: '12px', cursor: 'pointer' }}
                        title={t('characters.duplicate') || 'Duplicate'}
                        aria-label={t('characters.duplicate') || 'Duplicate'}
                    >
                        <Icon name="copy" size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(character.id, character.name?.trim() || t('character.unnamed'))}
                        className="btn btn-danger btn-sm"
                        style={{ padding: '6px 10px', fontSize: '12px', cursor: 'pointer' }}
                        title={t('characters.delete') || 'Delete'}
                        aria-label={t('characters.delete') || 'Delete'}
                    >
                        <Icon name="trash" size={16} />
                    </button>
                </div>
            )}
            <Link data-testid="open-character" to={targetLink} style={{ textDecoration: 'none', color: 'inherit', display: 'block', position: 'relative', zIndex: 1 }}>
                <div className="card-header">
                    <h3 className="card-title">{character.name?.trim() || t('character.unnamed')}</h3>
                    <span className="tag tag-level">{t('ui.levelAbbr')} {character.level}</span>
                </div>
                <div className="card-body">
                    <p className="text-secondary">
                        {gameNames ? (
                            <>
                                {(() => { const a = gameNames.ancestries.find(a => a.id === character.ancestryId); return a ? getName(a) : character.ancestryId; })()} • {(() => { const c = gameNames.classes.find(c => c.id === character.classId); return c ? getName(c) : character.classId; })()}
                            </>
                        ) : ' '}
                    </p>
                </div>
                <div className="card-footer">
                    <span className="text-muted text-sm">
                        {t('characters.modified')}: {formatDate(character.updatedAt)}
                    </span>
                </div>
            </Link>
        </div>
    );
}
