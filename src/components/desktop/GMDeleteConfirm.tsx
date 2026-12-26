import { useLanguage } from '../../hooks/useLanguage';
// `.gm-enclib-confirm`: la conferma è nata con gli incontri; il file va caricato anche dove si usa altrove
import '../../styles/gm-encounters.css';

interface GMDeleteConfirmProps {
    /** Nome di ciò che si cancella, come l'ha scritto il GM. */
    name: string;
    /** Nome accessibile del riquadro. */
    label: string;
    /** La riga dei comandi della libreria che la ospita. */
    className: string;
    warning?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

/** La conferma in linea di «Elimina» nelle librerie del GM (incontri e oggetti): prende il posto dei comandi della voce. */
export function GMDeleteConfirm({ name, label, className, warning, onConfirm, onCancel }: GMDeleteConfirmProps) {
    const { t } = useLanguage();
    return (
        <div className={className} role="alertdialog" aria-label={label}>
            <span className="gm-enclib-confirm">{t('gm.enclib.deleteConfirm').replace('{name}', () => name)} {warning}</span>
            <button type="button" className="btn btn-danger" onClick={onConfirm}>{t('gm.enclib.deleteYes')}</button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>{t('actions.cancel')}</button>
        </div>
    );
}
