import { useEffect, useState } from 'react';
import { areContentTranslationsLoaded, loadContentTranslations } from '../data/i18n';
import { reportChunkFailure } from '../utils/chunkRecoveryRuntime';

/** Search both names even with an English catalog. Only mounted in the custom editors. */
export function useSpellSearchTranslations() {
    const [ready, setReady] = useState(areContentTranslationsLoaded);
    useEffect(() => {
        if (ready) return;
        let active = true;
        void loadContentTranslations().then(() => { if (active) setReady(true); })
            .catch(err => reportChunkFailure(err ?? new Error('Italian translations failed to load')));
        return () => { active = false; };
    }, [ready]);
    return ready;
}
