import { useId } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import '../../styles/browser-filters-toggle.css';

/**
 * Toggle dei filtri dei browser, visibile solo su mobile (dentro la scheda).
 * Il checkbox nascosto tiene lo stato: i fratelli successivi vengono nascosti
 * quando non è spuntato, quindi i filtri partono chiusi senza toccare la struttura del blocco.
 */
export function BrowserFiltersToggle() {
    const { t } = useLanguage();
    const id = useId();
    return (
        <>
            <input type="checkbox" id={id} className="browser-filters-check" />
            <label htmlFor={id} className="browser-filters-toggle">{t('browser.filters')}</label>
        </>
    );
}
