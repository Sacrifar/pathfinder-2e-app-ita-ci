import { useEffect, useState } from 'react';
import { loadGmSession } from '../services/sessionLazy';

/** QA #302 (2): true while the GM has closed the table of this session (`code` undefined = no session). `gmSession` (and Firebase) is loaded
 *  on demand, as for every module of the startup closure; without a connection the answer stays false. */
export function useSessionClosed(code: string | undefined): boolean {
    const [closed, setClosed] = useState(false);
    useEffect(() => {
        setClosed(false);
        if (!code) return;
        let cancelled = false;
        let stop: (() => void) | undefined;
        void loadGmSession()
            .then(module => { if (!cancelled) stop = module.watchSessionClosed(code, setClosed, e => console.warn('Session state unavailable', e)); })
            .catch(e => console.warn('Session state unavailable', e));
        return () => { cancelled = true; stop?.(); };
    }, [code]);
    return closed;
}
