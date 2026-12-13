import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from './Icon';

/** How long the notice stays when nobody closes it. */
export const SESSION_REMOVED_NOTICE_MS = 8000;

/**
 * The GM removed this player from the session: gmSession has already dropped the local session and fires `pf2e-session-removed`.
 * Short, non-blocking notice (no dialog, closes by itself), on desktop and phone.
 */
export function SessionRemovedNotice() {
    const { t } = useLanguage();
    const [removed, setRemoved] = useState(false);
    useEffect(() => {
        const onRemoved = () => setRemoved(true);
        window.addEventListener('pf2e-session-removed', onRemoved);
        return () => window.removeEventListener('pf2e-session-removed', onRemoved);
    }, []);
    useEffect(() => {
        if (!removed) return;
        const timer = window.setTimeout(() => setRemoved(false), SESSION_REMOVED_NOTICE_MS);
        return () => clearTimeout(timer);
    }, [removed]);
    if (!removed) return null;
    return (
        <div role="status" aria-live="polite" style={{ position: 'fixed', bottom: 130, left: 12, right: 12, zIndex: 9999, background: '#1f2937', color: '#fff', padding: '12px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span>{t('gm.removedBySession')}</span>
            <button type="button" aria-label={t('actions.close')} onClick={() => setRemoved(false)} style={{ minWidth: 40, minHeight: 40 }}><Icon name="close" /></button>
        </div>
    );
}
