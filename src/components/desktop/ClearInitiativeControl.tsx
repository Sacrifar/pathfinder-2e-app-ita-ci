import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import '../../styles/gm-session.css';

/**
 * «Svuota iniziativa» per le sessioni senza GM, con conferma: chiude lo scontro (carte e PF temporanei «di scontro» si azzerano sui
 * personaggi di tutti) e lo può premere qualunque giocatore della sessione. Col GM il pulsante resta suo (GMSessionManager e pannello).
 * `onClear` chiama `clearSessionInitiative`, la stessa funzione del GM.
 */
export function ClearInitiativeControl({ onClear }: { onClear: () => void }) {
    const { t } = useLanguage();
    const [confirm, setConfirm] = useState(false);

    return (
        <div className="session-clear-initiative">
            {confirm ? (
                <div className="gm-confirm-box" role="alertdialog" aria-label={t('gm.clearInitiative')}>
                    <span className="gm-confirm-text">{t('gm.clearInitiativeConfirm')}</span>
                    <button type="button" className="btn btn-danger gm-confirm-btn" onClick={() => { setConfirm(false); onClear(); }}>
                        {t('gm.tools.clearYes')}
                    </button>
                    <button type="button" className="btn btn-ghost gm-confirm-btn" onClick={() => setConfirm(false)}>{t('actions.cancel')}</button>
                </div>
            ) : (
                <button type="button" className="btn btn-ghost session-clear-initiative-btn" onClick={() => setConfirm(true)}>
                    <Icon name="trash" /> {t('gm.clearInitiative')}
                </button>
            )}
        </div>
    );
}
