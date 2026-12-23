import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { startDeletion, useDeletionStatus } from '../../services/gmSessionDeletionStatus';

export interface DeleteSessionControlProps {
    /** Session to delete; undefined = no valid code yet (the button is off) */
    code: string | undefined;
    className?: string;
    /** The table is already «deleting»: the button offers to finish the job */
    resume?: boolean;
    onDeleted?: (code: string) => void;
}

/**
 * «Delete session» of the GM owner: a button, then a question that says it is permanent. The service checks the ownership, so the control
 * also works on a code typed by hand (a closed table the GM already left). Running and failed states come from
 * `gmSessionDeletionStatus`, so they are there again if the panel is mounted again; success is told by the global notice.
 */
export function DeleteSessionControl({ code, className = 'btn btn-secondary gm-session-ctl-btn', resume, onDeleted }: DeleteSessionControlProps) {
    const { t } = useLanguage();
    const [asking, setAsking] = useState(false);
    const status = useDeletionStatus(code);
    // Another code never inherits the question
    useEffect(() => setAsking(false), [code]);
    const busy = status?.running === true;
    const errorKey = status && !status.running ? status.errorKey : undefined;
    // After an attempt that may have started something, the same button finishes it
    const resumes = resume || errorKey === 'gm.deleteSessionFailed' || errorKey === 'gm.deleteSessionUnconfirmed';

    const run = async (target: string) => {
        setAsking(false);
        if (await startDeletion(target)) onDeleted?.(target);
    };

    return (
        <>
            {asking && code && !busy ? (
                <div className="gm-confirm-box gm-delete-confirm" role="group" aria-label={t('gm.deleteSession')}>
                    <span className="gm-confirm-text">{t('gm.deleteSessionAsk').replace('{code}', code)}</span>
                    <button type="button" className="btn btn-danger gm-confirm-btn" onClick={() => void run(code)}>{t('gm.deleteSessionYes')}</button>
                    <button type="button" className="btn btn-ghost gm-confirm-btn" onClick={() => setAsking(false)}>{t('actions.cancel')}</button>
                </div>
            ) : (
                <button type="button" className={`${className} gm-delete-session-btn`} title={t('gm.deleteSessionHint')} disabled={!code || busy} onClick={() => setAsking(true)}>
                    <Icon name="trash" /> {t(busy ? 'gm.deleteSessionBusy' : resumes ? 'gm.deleteSessionResume' : 'gm.deleteSession')}
                </button>
            )}
            {errorKey && <span role="alert" className="gm-confirm-text">{t(errorKey)}</span>}
        </>
    );
}
