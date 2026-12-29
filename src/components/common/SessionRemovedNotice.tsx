import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { readActiveSessionOwner } from '../../utils/sessionMemberStorage';
import { Icon } from './Icon';

/** How long the notice stays when nobody closes it. */
export const SESSION_REMOVED_NOTICE_MS = 8000;

/** Session ends a device did not ask for, and the one it did («Delete session», also confirmed late). */
const EVENTS = { removed: 'gm.removedBySession', deleted: 'gm.sessionDeleted', left: 'gm.sessionLeft' } as const;

/**
 * gmSession has already dropped the local session and fires `pf2e-session-removed` (the GM removed this player), `pf2e-session-deleted`
 * (the whole session was deleted), `pf2e-session-left` (out, and the server did not say which) or, on the GM's device that deleted it,
 * `pf2e-session-delete-done`. Short, non-blocking notice (no dialog, closes by itself), on desktop and phone. Mounted by App, not by the
 * session module: it must be there also when the GM deletes a table by its code without ever having been in it on this browser.
 */
export function SessionRemovedNotice() {
    const { t } = useLanguage();
    // false, one of `EVENTS`, or the code of the session this device deleted
    const [notice, setNotice] = useState<false | string>(false);
    useEffect(() => {
        const listeners = [
            ['pf2e-session', () => {
                if (readActiveSessionOwner()) setNotice(current => current && current in EVENTS ? false : current);
            }],
            ['pf2e-session-removed', () => setNotice('removed')],
            ['pf2e-session-deleted', () => setNotice('deleted')],
            ['pf2e-session-left', () => setNotice('left')],
            ['pf2e-session-delete-done', (e: Event) => setNotice((e as CustomEvent<{ code: string }>).detail.code)],
        ] as const;
        listeners.forEach(([type, listener]) => window.addEventListener(type, listener));
        return () => listeners.forEach(([type, listener]) => window.removeEventListener(type, listener));
    }, []);
    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(false), SESSION_REMOVED_NOTICE_MS);
        return () => clearTimeout(timer);
    }, [notice]);
    if (!notice) return null;
    return (
        <div role="status" aria-live="polite" style={{ position: 'fixed', bottom: 130, left: 12, right: 12, zIndex: 9999, background: '#1f2937', color: '#fff', padding: '12px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span>{notice in EVENTS ? t(EVENTS[notice as keyof typeof EVENTS]) : t('gm.deleteSessionDone').replace('{code}', notice)}</span>
            <button type="button" aria-label={t('actions.close')} onClick={() => setNotice(false)} style={{ minWidth: 40, minHeight: 40 }}><Icon name="close" /></button>
        </div>
    );
}
