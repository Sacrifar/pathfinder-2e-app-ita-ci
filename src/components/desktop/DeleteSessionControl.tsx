import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { deleteSession } from '../../services/gmSession';
import { SESSION_MISSING } from '../../services/gmSessionBatch';
import { SESSION_NOT_GM } from '../../services/gmSessionDelete';

export interface DeleteSessionControlProps {
    /** Session to delete; undefined = no valid code yet (the button is off) */
    code: string | undefined;
    className?: string;
    onDeleted?: (code: string) => void;
    onBusyChange?: (busy: boolean) => void;
}

const ERROR_KEYS: Record<string, string> = { [SESSION_NOT_GM]: 'gm.deleteSessionNotGm', [SESSION_MISSING]: 'gm.deleteSessionMissing' };

/**
 * «Delete session» of the GM owner: a button, then a question that says it is permanent. The service checks the ownership, so the control
 * also works on a code typed by hand (a closed table the GM already left).
 */
export function DeleteSessionControl({ code, className = 'btn btn-secondary gm-session-ctl-btn', onDeleted, onBusyChange }: DeleteSessionControlProps) {
    const { t } = useLanguage();
    // Both are tied to the code they were about: another code never inherits the question or the answer
    const [askedFor, setAskedFor] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ code: string; key: string; failed: boolean } | null>(null);
    const confirming = !!code && askedFor === code && !busy;
    const shown = result && (!code || result.code === code) ? result : null;

    const run = async (target: string) => {
        setAskedFor(null);
        setResult(null);
        setBusy(true);
        onBusyChange?.(true);
        try {
            await deleteSession(target);
            setResult({ code: target, key: 'gm.deleteSessionDone', failed: false });
            onDeleted?.(target);
        } catch (e) {
            console.error('Session deletion failed', e);
            setResult({ code: target, key: ERROR_KEYS[(e as Error).message] ?? 'gm.deleteSessionFailed', failed: true });
        } finally {
            setBusy(false);
            onBusyChange?.(false);
        }
    };

    return (
        <>
            {confirming ? (
                <div className="gm-confirm-box gm-delete-confirm" role="group" aria-label={t('gm.deleteSession')}>
                    <span className="gm-confirm-text">{t('gm.deleteSessionAsk').replace('{code}', code)}</span>
                    <button type="button" className="btn btn-danger gm-confirm-btn" onClick={() => void run(code)}>{t('gm.deleteSessionYes')}</button>
                    <button type="button" className="btn btn-ghost gm-confirm-btn" onClick={() => setAskedFor(null)}>{t('actions.cancel')}</button>
                </div>
            ) : (
                <button type="button" className={`${className} gm-delete-session-btn`} title={t('gm.deleteSessionHint')} disabled={!code || busy} onClick={() => { setResult(null); setAskedFor(code ?? null); }}>
                    <Icon name="trash" /> {busy ? t('gm.deleteSessionBusy') : t('gm.deleteSession')}
                </button>
            )}
            {shown && <span role={shown.failed ? 'alert' : 'status'} className={shown.failed ? 'gm-confirm-text' : undefined}>{t(shown.key).replace('{code}', shown.code)}</span>}
        </>
    );
}
