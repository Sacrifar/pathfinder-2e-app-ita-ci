import { useLanguage } from '../../hooks/useLanguage';
import { useClipboardCopy } from '../../hooks/useClipboardCopy';
import { Icon } from '../common/Icon';

interface GMCopyButtonProps {
    /** Text copied to the clipboard; empty = nothing to copy */
    text: string;
    icon: 'copy' | 'link';
    label: string;
    doneLabel: string;
}

/**
 * Copy button of the GM header (session code, invite link). On the phone it is a 44 px icon: `data-done` shows the label again for the
 * seconds of the outcome, both «Codice copiato!» and «Copia non riuscita» (gm-monsters.css, header copies). QA ondata 3 giro 3, FL-G3-1.
 */
export function GMCopyButton({ text, icon, label, doneLabel }: GMCopyButtonProps) {
    const { t } = useLanguage();
    const [state, copy] = useClipboardCopy();
    const shown = state === 'done' ? doneLabel : state === 'failed' ? t('gm.copyFailed') : label;
    return (
        <button type="button" className="btn btn-secondary gm-session-ctl-btn gm-ctl-copy"
            data-done={state !== 'idle' || undefined} data-failed={state === 'failed' || undefined}
            onClick={() => { if (text) copy(text); }}>
            <Icon name={icon} /> <span className="gm-ctl-label" aria-live="polite">{shown}</span>
        </button>
    );
}
