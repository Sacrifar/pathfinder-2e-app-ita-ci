import { useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { pwaUpdates } from '../../utils/pwaUpdates';
import '../../styles/pwa-update-notice.css';

export function PwaUpdateNotice() {
    const { t } = useLanguage();
    const available = useSyncExternalStore(pwaUpdates.subscribe, pwaUpdates.getSnapshot, () => false);

    if (!available) return null;

    return (
        <aside className="pwa-update-notice" role="status" aria-live="polite">
            <strong>{t('pwa.updateAvailable')}</strong>
            <p>{t('pwa.updateHint')}</p>
            <button type="button" onClick={pwaUpdates.reload}>{t('pwa.reload')}</button>
        </aside>
    );
}
