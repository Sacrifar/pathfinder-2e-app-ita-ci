import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from './Icon';

/** How long the notice stays when nobody closes it. */
export const SESSION_REMOVED_NOTICE_MS = 8000;

/**
 * The session ended for this device without it asking: gmSession has already dropped the local session and fires `pf2e-session-removed`
 * (the GM removed this player) or `pf2e-session-deleted` (the GM deleted the whole session).
 * Short, non-blocking notice (no dialog, closes by itself), on desktop and phone.
 */
export function SessionRemovedNotice() {
    const { t } = useLanguage();
    const [notice, setNotice] = useState<false | 'removed' | 'deleted'>(false);
    useEffect(() => {
        const onRemoved = () => setNotice('removed');
        const onDeleted = () => setNotice('deleted');
        window.addEventListener('pf2e-session-removed', onRemoved);
        window.addEventListener('pf2e-session-deleted', onDeleted);
        return () => {
            window.removeEventListener('pf2e-session-removed', onRemoved);
            window.removeEventListener('pf2e-session-deleted', onDeleted);
        };
    }, []);
    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(false), SESSION_REMOVED_NOTICE_MS);
        return () => clearTimeout(timer);
    }, [notice]);
    if (!notice) return null;
    return (
        <div role="status" aria-live="polite" style={{ position: 'fixed', bottom: 130, left: 12, right: 12, zIndex: 9999, background: '#1f2937', color: '#fff', padding: '12px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span>{t(notice === 'deleted' ? 'gm.sessionDeleted' : 'gm.removedBySession')}</span>
            <button type="button" aria-label={t('actions.close')} onClick={() => setNotice(false)} style={{ minWidth: 40, minHeight: 40 }}><Icon name="close" /></button>
        </div>
    );
}
