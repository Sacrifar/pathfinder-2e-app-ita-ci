import { useEffect, useState } from 'react';
import { areFormerNamesLoaded, findFormerName, loadFormerNames, type FormerNameFinder } from '../data/formerItalianNames';
import { useLanguage } from './useLanguage';

/**
 * Search by the Italian names of before, for the lists with a search field: undefined in English. The table is fetched when the list opens;
 * the finder changes identity when it arrives, so that a `useMemo` depending on it runs again.
 */
export function useFormerNames(): FormerNameFinder | undefined {
    const { language } = useLanguage();
    const italian = language === 'it';
    const [finder, setFinder] = useState<{ find: FormerNameFinder; ready: boolean }>(() => ({ find: findFormerName, ready: areFormerNamesLoaded() }));
    useEffect(() => {
        if (!italian || finder.ready) return;
        let active = true;
        // Without the table the search still works on the names of today: no notice
        void loadFormerNames().then(() => { if (active) setFinder({ find: (...args) => findFormerName(...args), ready: true }); }).catch(() => undefined);
        return () => { active = false; };
    }, [italian, finder.ready]);
    return italian ? finder.find : undefined;
}
