import { useEffect, useRef, useSyncExternalStore } from 'react';
import { isReloadPending, subscribeReloadPending, useLanguage } from '../../hooks/useLanguage';
import {
    flushCharacterStorage,
    getStorageSaveError,
    getSuccessfulSaveCount,
    getSheetConflict,
    dismissSheetConflict,
    loadCharacters,
    subscribeStorageSaveError,
    type StorageSaveError,
} from '../../utils/characterStorage';
import { getCustomSaveError, retryCustomSaves, subscribeCustomSaveError } from '../../utils/safeStorage';
import { exportCharacterAsJSON } from '../../utils/characterExport';
import type { ConflictCopy } from '../../utils/characterStorage';
import { exportLibrary, type LibraryContent } from '../../utils/gmEncounterLibraryBackup';
import { describeFailedCustomKeys } from '../../utils/storageFailureText';
import '../../styles/storage-error-notice.css';

export const EXPORT_STAGGER_MS = 300;

/** Downloads every character in memory as JSON. Staggered: browsers block several downloads fired in the same tick. */
export function exportAllCharactersStaggered(characters = loadCharacters()): void {
    characters.forEach((character, index) => {
        setTimeout(() => exportCharacterAsJSON(character), index * EXPORT_STAGGER_MS);
    });
}

/**
 * The notice can be reduced to a one-line bar, in memory only (localStorage is exactly what is failing). The reduction
 * is tied to the error it was made for: another reason, or a successful save in between, makes the notice expand again.
 */
export interface CollapsedNotice {
    reason: StorageSaveError['reason'];
    savesAtCollapse: number;
    /** Reduced while only a custom-data key failed (variant without the characters' text): character saves do not reopen it. */
    custom?: boolean;
    /** Custom variant: the failure episode it was made for. A new episode (the error cleared and came back) shows the notice expanded. */
    episode?: number;
}

export function isNoticeCollapsed(collapsed: CollapsedNotice | null, error: { reason: StorageSaveError['reason'] } | null, successfulSaves: number): boolean {
    return !!collapsed && !collapsed.custom && !!error && collapsed.reason === error.reason && collapsed.savesAtCollapse === successfulSaves;
}

/** Custom-key variant: tied to the reason and to the failure episode (character saves are unrelated to it and never reopen the notice). */
export function isCustomNoticeCollapsed(collapsed: CollapsedNotice | null, error: { reason: StorageSaveError['reason']; episode?: number } | null): boolean {
    return !!collapsed && !!collapsed.custom && !!error && collapsed.reason === error.reason && collapsed.episode === error.episode;
}

/** CSS variable and attribute on <html> that let the scrollable panels keep a spacer at their end (see storage-error-notice.css). */
export const NOTICE_SPACE_VAR = '--storage-notice-h';
export const NOTICE_SPACE_ATTR = 'data-storage-notice';

/** Space to reserve at the end of the scrollable panels: the notice's own height (the panels' padding covers the gap under it). */
export function noticeReservedSpace(rect: { height: number }): number {
    return Number.isFinite(rect.height) ? Math.max(0, Math.ceil(rect.height)) : 0;
}

interface SpaceTarget {
    style: Pick<CSSStyleDeclaration, 'setProperty' | 'removeProperty'>;
    setAttribute(name: string, value: string): void;
    removeAttribute(name: string): void;
}

/** Writes (px) or clears (null) the bottom space reserved for the notice. */
export function applyNoticeSpace(root: SpaceTarget, px: number | null): void {
    if (px === null) {
        root.style.removeProperty(NOTICE_SPACE_VAR);
        root.removeAttribute(NOTICE_SPACE_ATTR);
        return;
    }
    root.style.setProperty(NOTICE_SPACE_VAR, `${px}px`);
    root.setAttribute(NOTICE_SPACE_ATTR, '');
}

/**
 * While the notice is on screen the panels that scroll under it get a spacer as tall as the notice, so their last
 * rows (e.g. the skills' roll buttons) can always be scrolled above it. Follows the notice size (collapsed, expanded,
 * wrapped text) and is cleared when it goes away.
 */
function useReservedBottomSpace(ref: { current: HTMLElement | null }, collapsed: boolean | undefined): void {
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof document === 'undefined') return;
        const root = document.documentElement;
        const update = () => applyNoticeSpace(root, noticeReservedSpace(el.getBoundingClientRect()));
        update();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
        observer?.observe(el);
        window.addEventListener('resize', update);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', update);
            applyNoticeSpace(root, null);
        };
    }, [ref, collapsed]);
}

let collapsedNotice: CollapsedNotice | null = null;
const collapsedListeners = new Set<() => void>();

function setCollapsedNotice(next: CollapsedNotice | null): void {
    collapsedNotice = next;
    collapsedListeners.forEach((listener) => listener());
}

function subscribeCollapsed(listener: () => void): () => void {
    collapsedListeners.add(listener);
    return () => { collapsedListeners.delete(listener); };
}

function getCollapsedNotice(): CollapsedNotice | null {
    return collapsedNotice;
}

/** Test helper: back to the expanded notice. */
export function _resetCollapsedNoticeForTests(): void {
    collapsedNotice = null;
}

interface ViewProps {
    conflict?: boolean;
    error: { reason: StorageSaveError['reason']; error?: unknown };
    /** 'custom': only a custom-data key (items, packs, companions) failed; the characters are saved. Own text, retry only. */
    variant?: 'characters' | 'custom';
    /** Custom variant: the failed localStorage keys, to name what is not saved (items, GM libraries, cloud queues…). */
    failedKeys?: readonly string[];
    t: (key: string) => string;
    onExport: () => void;
    onRetry: () => void;
    /** Language switched while saving failed: some game content stays in the old language until the reload. */
    reloadPending?: boolean;
    /** One-line bar instead of the full notice. */
    collapsed?: boolean;
    onCollapse?: () => void;
    onExpand?: () => void;
}

/** Persistent warning: stays until a local save succeeds again. It can be reduced, never dismissed. */
export function StorageErrorNoticeView({ error, variant = 'characters', conflict, failedKeys, t, onExport, onRetry, reloadPending, collapsed, onCollapse, onExpand }: ViewProps) {
    const custom = variant === 'custom';
    const noticeRef = useRef<HTMLElement>(null);
    useReservedBottomSpace(noticeRef, collapsed);
    if (collapsed) {
        return (
            <aside ref={noticeRef} className="storage-error-notice storage-error-notice--compact" role="alert">
                <span className="storage-error-notice__icon" aria-hidden="true">⚠</span>
                <strong className="storage-error-notice__compact-title">{t('storageError.compactTitle')}</strong>
                <button type="button" onClick={onRetry}>{t('storageError.retryShort')}</button>
                <button type="button" aria-expanded="false" onClick={onExpand}>{t('storageError.expand')}</button>
            </aside>
        );
    }
    return (
        <aside ref={noticeRef} className="storage-error-notice" role="alert">
            <div className="storage-error-notice__header">
                <strong>{t('storageError.title')}</strong>
                <button type="button" className="storage-error-notice__collapse" aria-expanded="true" onClick={onCollapse}>{t('storageError.collapse')}</button>
            </div>
            <p>{custom ? describeFailedCustomKeys(failedKeys ?? [], t) : t(error.reason === 'quota' ? 'storageError.quota' : 'storageError.unavailable')}</p>
            <p>{t(custom ? (conflict ? 'customPackUi.conflict' : 'storageError.customHint') : 'storageError.hint')}</p>
            {reloadPending && <p>{t('storageError.reloadPending')}</p>}
            <div className="storage-error-notice__actions">
                {!custom && <button type="button" onClick={onExport}>{t('storageError.export')}</button>}
                <button type="button" onClick={onRetry}>{t('storageError.retry')}</button>
            </div>
        </aside>
    );
}

function downloadCopies(copies: ConflictCopy[]) {
    const library: LibraryContent = { monsters: [], encounters: [] };
    const characters = [];
    for (const copy of copies) {
        if (copy.group === 'characters') characters.push(copy.row);
        else if (copy.group === 'monsters') library.monsters.push(copy.row);
        else library.encounters.push(copy.row);
    }
    if (library.monsters.length || library.encounters.length) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([exportLibrary(library)], { type: 'application/json' }));
        link.download = 'pf2e-gm-library.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }
    if (characters.length === 1) exportCharacterAsJSON(characters[0]);
    else exportAllCharactersStaggered(characters);
}

export function StorageErrorNotice() {
    const { t } = useLanguage();
    const conflict = useSyncExternalStore(subscribeStorageSaveError, getSheetConflict, () => null);
    const error = useSyncExternalStore(subscribeStorageSaveError, getStorageSaveError, () => null);
    const reloadPending = useSyncExternalStore(subscribeReloadPending, isReloadPending, () => false);
    const collapsedState = useSyncExternalStore(subscribeCollapsed, getCollapsedNotice, () => null);
    // The custom keys have their own store: it only decides the variant when the characters themselves are saved
    const customError = useSyncExternalStore(subscribeCustomSaveError, getCustomSaveError, () => null);
    const copies = conflict?.copies ?? [];
    if (!error && !customError) return conflict ? (
        <aside className="storage-error-notice" role="alert">
            <p>{t(copies.length > 1 ? 'storageError.cloudConflicts' : conflict.cloud ? 'storageError.cloudConflict' : conflict.deleted ? 'storageError.sheetDeleted' : 'storageError.sheetConflict')
                .replace('{count}', String(copies.length))
                .replace('{name}', () => conflict.name || t('character.unnamed'))}</p>
            <div className="storage-error-notice__actions">
                {copies.length > 0 && <button type="button" onClick={() => downloadCopies(copies)}>{t(copies.length > 1 ? 'storageError.exportOthers' : 'storageError.exportOther')}</button>}
                <button type="button" onClick={dismissSheetConflict}>{t('actions.close')}</button>
            </div>
        </aside>
    ) : null;
    const customOnly = !error;
    const shown: { reason: StorageSaveError['reason']; error?: unknown; episode?: number } = error ?? customError!;
    return (
        <StorageErrorNoticeView
            error={shown}
            variant={customOnly ? 'custom' : 'characters'}
            failedKeys={customError?.keys}
            conflict={customError?.conflict}
            t={t}
            reloadPending={reloadPending}
            collapsed={customOnly ? isCustomNoticeCollapsed(collapsedState, shown) : isNoticeCollapsed(collapsedState, shown, getSuccessfulSaveCount())}
            onCollapse={() => setCollapsedNotice({ reason: shown.reason, savesAtCollapse: customOnly ? 0 : getSuccessfulSaveCount(), custom: customOnly, episode: customOnly ? shown.episode : undefined })}
            onExpand={() => setCollapsedNotice(null)}
            onExport={() => exportAllCharactersStaggered()}
            // Explicit "Retry" only: the custom keys are written again with their CURRENT value, never on page hide / tab switch
            onRetry={() => { flushCharacterStorage(); retryCustomSaves(); }}
        />
    );
}
