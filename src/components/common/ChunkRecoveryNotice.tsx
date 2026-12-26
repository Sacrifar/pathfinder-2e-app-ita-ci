import { useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { chunkRecovery } from '../../utils/chunkRecoveryRuntime';
import { reloadAfterFlush } from './reloadAfterFlush';
import '../../styles/pwa-update-notice.css';

/** Il testo con un ripiego: se è il dizionario stesso a mancare (`t` rende la chiave), l'avviso resta leggibile in entrambe le lingue */
const FALLBACK: Record<string, string> = {
    'chunk.notice': 'Some content could not be loaded (the app was updated). Reload to see everything. / Alcuni contenuti non si sono caricati (l\'app è stata aggiornata): ricarica per vederli tutti.',
    'chunk.noticeOffline': 'Some content could not be loaded while offline. Reconnect and reload. / Alcuni contenuti non si sono caricati senza connessione: riconnettiti e ricarica.',
    'chunk.noticeFailed': 'Some content could not be loaded. Reload to try again. / Alcuni contenuti non si sono caricati: ricarica per riprovare.',
    'chunk.reload': 'Reload / Ricarica',
};

/**
 * Avviso dei contenuti mancanti (lotto H9, `chunkRecovery.ts`): compare quando un chunk non si è caricato e la pagina non si ricarica da sola (scheda in uso, offline, secondo errore).
 * Lo stesso aspetto dell'avviso di aggiornamento (`pwa-update-notice.css`); mai in silenzio con la scheda in inglese.
 */
export function ChunkRecoveryNotice() {
    const { t } = useLanguage();
    const notice = useSyncExternalStore(chunkRecovery.subscribe, chunkRecovery.getNotice, () => null);
    if (!notice) return null;
    const text = (key: string) => { const value = t(key); return value && value !== key ? value : FALLBACK[key]; };
    return (
        <aside className="pwa-update-notice" role="status" aria-live="polite" data-testid="chunk-recovery-notice">
            <strong>{text(notice === 'offline' ? 'chunk.noticeOffline' : notice === 'failed' ? 'chunk.noticeFailed' : 'chunk.notice')}</strong>
            <button type="button" onClick={reloadAfterFlush}>{text('chunk.reload')}</button>
        </aside>
    );
}
