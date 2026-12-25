import { useEffect, useSyncExternalStore } from 'react';
import { getCreatureTextsVersion, loadSummonTexts, subscribeCreatureTexts } from '../utils/summonTexts';
import { useLanguage } from './useLanguage';

/**
 * Chi disegna testi di creature (capacità, descrizioni) in italiano lo chiama: avvia il caricamento a richiesta dei testi (una volta sola) e
 * ridisegna il componente quando arrivano. Ritorna il numero di versione delle tabelle: va nelle dipendenze di ogni `useMemo` che
 * costruisce una copia di visualizzazione (`localizeMonsterForDisplay`), altrimenti la scheda già aperta resterebbe in inglese.
 * In inglese non carica nulla.
 */
export function useCreatureTexts(): number {
    const { language } = useLanguage();
    const version = useSyncExternalStore(subscribeCreatureTexts, getCreatureTextsVersion, getCreatureTextsVersion);
    useEffect(() => {
        if (language !== 'it') return undefined;
        const load = () => { loadSummonTexts().catch(() => undefined); };
        load();
        // A load that failed offline is tried again when the network comes back (loadSummonTexts allows a new attempt after a failure)
        window.addEventListener('online', load);
        return () => window.removeEventListener('online', load);
    }, [language]);
    return version;
}
