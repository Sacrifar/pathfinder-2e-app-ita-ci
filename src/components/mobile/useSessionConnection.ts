import { useEffect, useState } from 'react';
import { activeSession, isRemovalFailure, watchSession, type ActiveSession } from '../../services/gmSession';

/** off: no remote session · connecting: offline or waiting for the first snapshot · online: live · closed: live, but the GM closed the table
 *  · error: last session write failed. */
export type SessionConnectionStatus = 'off' | 'connecting' | 'online' | 'closed' | 'error';

/** Connection state of the remote GM session as the touch sheet shows it. */
export function useSessionConnection(): { active: ActiveSession | null; status: SessionConnectionStatus } {
    const [active, setActive] = useState<ActiveSession | null>(activeSession);
    const [received, setReceived] = useState(false);
    const [failed, setFailed] = useState(false);
    const [closed, setClosed] = useState(false);
    const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

    useEffect(() => {
        const update = () => setActive(activeSession());
        const error = () => setFailed(true);
        const up = () => setOnline(true);
        const down = () => setOnline(false);
        window.addEventListener('pf2e-session', update);
        window.addEventListener('pf2e-session-error', error);
        window.addEventListener('online', up);
        window.addEventListener('offline', down);
        return () => {
            window.removeEventListener('pf2e-session', update);
            window.removeEventListener('pf2e-session-error', error);
            window.removeEventListener('online', up);
            window.removeEventListener('offline', down);
        };
    }, []);

    useEffect(() => {
        setReceived(false);
        setFailed(false);
        setClosed(false);
        if (!active) return;
        // A fresh snapshot proves the link works again, so it clears a previous error.
        return watchSession(active.code, session => { setReceived(true); setFailed(false); setClosed(session.closed === true); }, err => { void isRemovalFailure(active.code, err).then(removed => { if (!removed) setFailed(true); }); });
    }, [active]);

    const status: SessionConnectionStatus = !active ? 'off' : failed ? 'error' : !online || !received ? 'connecting' : closed ? 'closed' : 'online';
    return { active, status };
}
