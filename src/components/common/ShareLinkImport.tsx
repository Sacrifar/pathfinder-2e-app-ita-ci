/**
 * Global entry point of share links: mounted once in the app, on every route. When the URL carries a share
 * payload (`#share=…`, or the legacy `?share=…`) or a short link (`#s=<id>`, a snapshot stored in the cloud) it
 * decodes (or downloads) and validates it, shows a preview and only on an
 * explicit confirmation adds the character to the local ones and opens its sheet. Cancelling saves nothing.
 * The parameter is removed from the address bar when the dialog is closed, so a reload does not import again.
 */
import { formatMessage } from '../../utils/formatMessage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Icon } from './Icon';
import type { Character } from '../../types';
import { getCharacter, hasStorageSaveError, upsertCharacter } from '../../utils/characterStorage';
import { generateId } from '../../utils/uuid';
import { loadGameData } from '../../data/gameDataLoader';
import {
    ShareLinkError, decodeSharePayload, removeSharePayloadFromUrl, subscribeToShareLinks,
} from '../../utils/shareLink';
import '../../styles/share-link-import.css';

type NamedEntity = { id: string; name: string; nameIt?: string };

/** The game data (loaded after startup, phase 8) before decoding a share link; a failed download reads as "offline" */
class GameDataUnavailableError extends Error {
    readonly code = 'offline';
}
function gameDataForShare(): Promise<void> {
    return loadGameData().catch(() => { throw new GameDataUnavailableError('game data unavailable'); });
}

type ImportState =
    | { status: 'idle' }
    | { status: 'loading'; cloud?: boolean }
    | { status: 'ready'; character: Character; existing?: Character }
    | { status: 'error'; code: 'invalid' | 'too-large' | 'unsupported' | 'save' | 'replace-blocked' | 'not-found' | 'offline' };

const ERROR_KEYS = {
    'replace-blocked': 'share.import.error.replaceBlocked',
    'invalid': 'share.import.error.invalid',
    'too-large': 'share.import.error.tooLarge',
    'unsupported': 'share.import.error.unsupported',
    'save': 'share.import.error.save',
    'not-found': 'share.import.error.notFound',
    'offline': 'share.import.error.offline',
} as const;

export type ShareImportOutcome =
    | {
        kind: 'saved'; id: string;
        /** true: full reload (replace, storage working); false: in-app navigation */
        reload: boolean;
        /** Replace whose own write failed: the copy lives only in memory, so a reload would lose it. The sheet already open on that id adopts it. */
        adoptInOpenSheet: boolean;
    }
    | { kind: 'replace-blocked' }
    | { kind: 'failed' };

interface ShareImportDeps {
    copyName: string;
    upsert?: typeof upsertCharacter;
    hasError?: typeof hasStorageSaveError;
    newId?: () => string;
}

/**
 * Stores the imported character.
 * - replace while saving fails: nothing is replaced (checked BEFORE touching the stored copy).
 * - new/copy while saving fails: the character is already in memory/list/cloud, so the sheet opens anyway
 *   by in-app navigation (no reload); the global notice keeps explaining the failure.
 */
export function applyShareImport(character: Character, mode: 'new' | 'copy' | 'replace', deps: ShareImportDeps): ShareImportOutcome {
    const upsert = deps.upsert ?? upsertCharacter;
    const hasError = deps.hasError ?? hasStorageSaveError;
    const newId = deps.newId ?? generateId;
    if (mode === 'replace' && hasError()) return { kind: 'replace-blocked' };
    const now = new Date().toISOString();
    try {
        const toStore: Character = mode === 'copy'
            ? { ...character, id: newId(), name: deps.copyName, createdAt: now, updatedAt: now }
            : { ...character, createdAt: character.createdAt || now, updatedAt: now };
        const saved = upsert(toStore, { immediate: true });
        // Checked AFTER the write: the replacement itself may be the first write to fail
        const writeFailed = hasError();
        return {
            kind: 'saved', id: saved.id,
            reload: mode === 'replace' && !writeFailed,
            adoptInOpenSheet: mode === 'replace' && writeFailed,
        };
    } catch {
        return { kind: 'failed' };
    }
}

export function ShareLinkImport() {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const navigate = useNavigate();
    const [state, setState] = useState<ImportState>({ status: 'idle' });
    const [confirmingReplace, setConfirmingReplace] = useState(false);
    const [names, setNames] = useState<{ ancestries: NamedEntity[]; classes: NamedEntity[] } | null>(null);
    /** True while a link is being handled: a second link in the address bar waits until the dialog is closed. */
    const busyRef = useRef(false);
    /** Request counter: the reading of a link (data load + decode/download) can outlive the dialog. Only the latest request still open may answer. */
    const requestRef = useRef(0);

    const handlePayload = useCallback((payload: string) => {
        if (busyRef.current) return;
        busyRef.current = true;
        const request = ++requestRef.current;
        const current = () => request === requestRef.current;
        setState({ status: 'loading' });
        // Decoding goes through migrateCharacter, which reads the game data: loaded on demand (phase 8), not at startup
        gameDataForShare().then(() => decodeSharePayload(payload)).then(
            character => { if (current()) setState({ status: 'ready', character, existing: getCharacter(character.id) }); },
            (error: unknown) => { if (current()) setState({ status: 'error', code: error instanceof ShareLinkError ? error.code : error instanceof GameDataUnavailableError ? 'offline' : 'invalid' }); },
        );
    }, []);

    const handleShortId = useCallback((id: string) => {
        if (busyRef.current) return;
        busyRef.current = true;
        const request = ++requestRef.current;
        const current = () => request === requestRef.current;
        setState({ status: 'loading', cloud: true });
        // Loaded on demand: the cloud service pulls Firebase, which the other link formats do not need
        gameDataForShare()
            .then(() => import('../../services/shareCloud'))
            .then(cloud => cloud.readShortShare(id))
            .then(
                character => { if (current()) setState({ status: 'ready', character, existing: getCharacter(character.id) }); },
                (error: unknown) => {
                    if (!current()) return;
                    const code = error instanceof Error ? (error as Error & { code?: string }).code : undefined;
                    const known = ['not-found', 'offline', 'invalid', 'too-large', 'unsupported'] as const;
                    setState({ status: 'error', code: known.find(k => k === code) ?? 'offline' });
                },
            );
    }, []);

    // At mount (app opened by the link) and later: an already open window only gets a fragment change (hashchange/popstate)
    useEffect(() => subscribeToShareLinks(handlePayload, window, handleShortId), [handlePayload, handleShortId]);

    const close = useCallback(() => {
        removeSharePayloadFromUrl();
        busyRef.current = false;
        requestRef.current++; // a request still reading (Cancel during «Reading…») must not reopen the dialog
        setConfirmingReplace(false);
        setState({ status: 'idle' });
    }, []);

    // Game names for the preview: the game data is heavy, so it is loaded only when a link was really opened
    const hasCharacter = state.status === 'ready';
    useEffect(() => {
        if (!hasCharacter || names) return;
        let cancelled = false;
        import('../../data').then(({ ancestries, classes }) => {
            if (!cancelled) setNames({ ancestries, classes });
        }).catch(() => undefined);
        return () => { cancelled = true; };
    }, [hasCharacter, names]);

    useEffect(() => {
        if (state.status === 'idle') return;
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [state.status, close]);

    if (state.status === 'idle') return null;

    const save = (character: Character, mode: 'new' | 'copy' | 'replace') => {
        const outcome = applyShareImport(character, mode, {
            copyName: `${character.name || t('share.import.unnamed')}${t('share.import.copySuffix')}`,
        });
        if (outcome.kind === 'replace-blocked') {
            setState({ status: 'error', code: 'replace-blocked' });
        } else if (outcome.kind === 'failed') {
            setState({ status: 'error', code: 'save' });
        } else {
            close();
            if (outcome.reload) {
                // The sheet of that character may already be open with the old data: reload it so it cannot overwrite the new one
                window.location.assign(`${import.meta.env.BASE_URL}sheet/${encodeURIComponent(outcome.id)}`);
            } else {
                // No reload (it would drop the unsaved import): the sheet already open on this id picks the new copy
                // from the cache through its listener (the stored copy is strictly newer than the sheet's state)
                if (outcome.adoptInOpenSheet) window.dispatchEvent(new Event('pf2e-characters-synced'));
                navigate(`/sheet/${encodeURIComponent(outcome.id)}`);
            }
        }
    };

    const title = t('share.import.title');
    let body: React.ReactNode;
    let footer: React.ReactNode;

    if (state.status === 'loading') {
        body = <p className="share-import-text" role="status">{t(state.cloud ? 'share.import.readingCloud' : 'share.import.reading')}</p>;
        footer = <button type="button" className="modal-btn modal-btn-secondary" onClick={close}>{t('share.import.cancel')}</button>;
    } else if (state.status === 'error') {
        body = <p className="share-import-text share-import-error" role="alert">{t(ERROR_KEYS[state.code])}</p>;
        footer = <button type="button" className="modal-btn modal-btn-primary" onClick={close}>{t('share.import.close')}</button>;
    } else {
        const { character, existing } = state;
        const ancestry = names?.ancestries.find(a => a.id === character.ancestryId);
        const cls = names?.classes.find(c => c.id === character.classId);
        const details = formatMessage(t('share.import.details'), {
            level: character.level,
            ancestry: ancestry ? getName(ancestry) : (names ? '—' : '…'),
            class: cls ? getName(cls) : (names ? '—' : '…'),
        });
        const displayName = character.name || t('share.import.unnamed');
        body = (
            <>
                <p className="share-import-text">{t('share.import.intro')}</p>
                <div className="share-import-preview" data-testid="share-import-preview">
                    <strong className="share-import-name">{displayName}</strong>
                    <span className="share-import-details">{details}</span>
                </div>
                {existing && (
                    <p className="share-import-text share-import-warning" role="note">
                        {formatMessage(t('share.import.exists'), { name: existing.name || t('share.import.unnamed'), level: existing.level })}
                    </p>
                )}
                {existing && confirmingReplace && (
                    <p className="share-import-text share-import-warning" role="alert">
                        {formatMessage(t('share.import.replaceConfirm'), { name: existing.name || t('share.import.unnamed') })}
                    </p>
                )}
            </>
        );
        footer = existing ? (
            <>
                <button type="button" className="modal-btn modal-btn-secondary" onClick={close}>{t('share.import.cancel')}</button>
                {confirmingReplace ? (
                    <button type="button" className="modal-btn modal-btn-secondary share-import-replace" onClick={() => save(character, 'replace')}>{t('share.import.replaceYes')}</button>
                ) : (
                    <button type="button" className="modal-btn modal-btn-secondary share-import-replace" onClick={() => setConfirmingReplace(true)}>{t('share.import.replace')}</button>
                )}
                <button type="button" className="modal-btn modal-btn-primary" autoFocus onClick={() => save(character, 'copy')}>{t('share.import.asCopy')}</button>
            </>
        ) : (
            <>
                <button type="button" className="modal-btn modal-btn-secondary" onClick={close}>{t('share.import.cancel')}</button>
                <button type="button" className="modal-btn modal-btn-primary" autoFocus onClick={() => save(character, 'new')}>{t('share.import.confirm')}</button>
            </>
        );
    }

    return (
        <div className="modal-overlay share-import-overlay" role="presentation">
            <div className="selection-modal share-import-modal" role="dialog" aria-modal="true" aria-label={title}>
                <div className="modal-header">
                    <h2 className="modal-title">{title}</h2>
                    <button type="button" className="modal-close" onClick={close} aria-label={t('share.import.close')}><Icon name="close" /></button>
                </div>
                <div className="modal-content share-import-body">{body}</div>
                <div className="modal-footer share-import-footer">{footer}</div>
            </div>
        </div>
    );
}
