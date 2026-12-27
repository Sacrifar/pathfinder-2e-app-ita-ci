import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { useAuth } from '../../contexts/AuthContext';
import { Icon } from './Icon';
import { isLogoutCloudSaveError, isUnsavedLocalChangesError, logoutErrorMessageKey, type LogoutCloudSaveError } from '../../services/logoutCloudSaveError';
import { exportAllCharactersStaggered } from './StorageErrorNotice';

/** Every sign-out button goes through this confirmation: `requestLogout` opens it, `dialog` must be rendered once by the caller. */
export function useLogoutConfirm(): { requestLogout: () => void; dialog: ReactNode } {
    const { t } = useLanguage();
    const { logout } = useAuth();
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [errorKey, setErrorKey] = useState<ReturnType<typeof logoutErrorMessageKey> | null>(null);
    // The local save is failing: the logout was refused (nothing touched) and the user chooses between export, leaving anyway and cancel.
    const [unsaved, setUnsaved] = useState(false);
    const [rejected, setRejected] = useState<LogoutCloudSaveError | null>(null);
    const waiting = !!rejected?.inFlight.length;
    const names = (list: string[]) => list.map(name => name?.trim() || t('share.import.unnamed')).join(', ');
    const close = () => { if (!busy) { setOpen(false); setErrorKey(null); setUnsaved(false); setRejected(null); } };
    // The dialog stays open while the final cloud save runs; on failure the logout is cancelled (account and local data
    // untouched) and the dialog shows why, with the buttons enabled again so the user can retry or cancel.
    // "Export" only downloads (staggered, no outcome to wait for) and leaves the dialog open: the user leaves with an explicit
    // choice afterwards, so a blocked download never costs the archive.
    const confirmLogout = async (options?: { discardUnsaved?: boolean }) => {
        setBusy(true);
        setErrorKey(null);
        setRejected(null);
        try {
            await logout(rejected && !waiting
                ? (options?.discardUnsaved ? { discardRejected: true, discardUnsaved: true } : { retryPending: true })
                : options);
            setOpen(false);
            setUnsaved(false);
        } catch (error) {
            if (isUnsavedLocalChangesError(error)) {
                setUnsaved(true);
            } else if (isLogoutCloudSaveError(error) && (error.inFlight.length || error.retryable.length || error.divergent.length)) {
                setUnsaved(false);
                setRejected(error);
            } else {
                console.error('Logout cancelled:', error);
                setErrorKey(logoutErrorMessageKey(error));
            }
        } finally {
            setBusy(false);
        }
    };
    const dialog = open ? createPortal(
        <div className="modal-overlay" style={{ zIndex: 10050 }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
            <div className="selection-modal logout-confirm" role="dialog" aria-modal="true" aria-label={t('auth.logoutConfirm')} style={{ maxWidth: 320 }}>
                <div className="modal-header">
                    <h2>{t('auth.logoutConfirm')}</h2>
                    <button type="button" className="modal-close" onClick={close} disabled={busy} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>
                {errorKey && <p role="alert" className="logout-confirm-error">{t(errorKey)}</p>}
                {waiting && rejected && <p role="alert" className="logout-confirm-error">{t('auth.logoutInFlight').replace('{names}', () => names(rejected.inFlight))}</p>}
                {rejected && rejected.divergent.length > 0 && <p role="alert" className="logout-confirm-error">{t('auth.logoutDivergent').replace('{names}', () => names(rejected.divergent))}</p>}
                {rejected && rejected.retryable.length > 0 && <p role="alert" className="logout-confirm-error">{t('auth.logoutRejected').replace('{names}', () => names(rejected.retryable))}</p>}
                {unsaved && !errorKey && <p role="alert" className="logout-confirm-error">{t('auth.logoutUnsavedChanges')}</p>}
                <div className="modal-footer" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: 12, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>{t('auth.cancel')}</button>
                    {(unsaved || rejected) && (
                        <>
                            <button type="button" className="btn btn-primary" onClick={() => exportAllCharactersStaggered()} disabled={busy}>{t('auth.logoutExport')}</button>
                            {!waiting && <button type="button" className="btn btn-secondary" onClick={() => { void confirmLogout({ discardUnsaved: true }); }} disabled={busy}>{t('auth.logoutWithoutSaving')}</button>}
                        </>
                    )}
                    {!unsaved && (!rejected || waiting || rejected.retryable.length > 0) && (
                        <button type="button" className="btn btn-primary" onClick={() => { void confirmLogout(); }} disabled={busy}>{t(waiting || rejected?.divergent.length ? 'auth.logoutRetry' : 'auth.logout')}</button>
                    )}
                </div>
            </div>
        </div>, document.body) : null;
    return { requestLogout: () => { setErrorKey(null); setUnsaved(false); setOpen(true); }, dialog };
}
