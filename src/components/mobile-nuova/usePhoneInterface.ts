import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setItemNoRetry } from '../../utils/safeStorage';

const key = 'pf2e-mobile-ui';
export type PhoneInterface = 'attuale' | 'nuova';

function readInterface(): PhoneInterface {
    try {
        // Keep the original stored value and URL shortcut for the classic sheet.
        return localStorage.getItem(key) === 'attuale' ? 'attuale' : 'nuova';
    } catch {
        return 'nuova';
    }
}

export function usePhoneInterface(mobile: boolean) {
    const location = useLocation();
    const navigate = useNavigate();
    const [choice, setChoice] = useState<PhoneInterface | undefined>(() => mobile ? readInterface() : undefined);
    const param = mobile && new URLSearchParams(location.search).get('tel');
    const requested = param === 'nuova' || param === 'attuale' ? param : undefined;

    function choose(value: PhoneInterface) {
        setChoice(value);
        setItemNoRetry(key, value);
    }

    useEffect(() => {
        if (!requested) return;
        choose(requested);
        // Consume the shortcut once so a later selection in the menu survives reload.
        const params = new URLSearchParams(location.search);
        params.delete('tel');
        navigate({ pathname: location.pathname, search: params.toString(), hash: location.hash },
            { replace: true, state: location.state });
    }, [requested, location, navigate]);

    const current: PhoneInterface = mobile ? requested ?? choice ?? readInterface() : 'attuale';
    return { current, choose };
}
