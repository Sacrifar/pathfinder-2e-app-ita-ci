import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { recoverGMArchive, type GMRecovery } from '../../utils/gmArchiveRecovery';

export function GMArchiveWarning({ source, signedIn, message, retry, onRecovered }: {
    source: GMRecovery;
    signedIn: boolean;
    message: string;
    retry: () => void;
    onRecovered?: () => void;
}) {
    const { t } = useLanguage();
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<'gm.recoveryEmpty' | 'gm.recoveryFailed'>();
    const recover = async (cloud: boolean) => {
        if (!cloud && !window.confirm(t('gm.restartConfirm'))) return;
        setBusy(true);
        setProblem(undefined);
        const restored = await recoverGMArchive(source, cloud);
        if (restored) onRecovered?.();
        else setProblem(restored === null ? 'gm.recoveryEmpty' : 'gm.recoveryFailed');
        setBusy(false);
    };
    return <p role="alert" className="gm-encounter-warning">
        {message}{' '}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={retry}>{t('gm.retry')}</button>{' '}
        {signedIn && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => recover(true)}>{t('gm.recoverCloud')}</button>}{' '}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => recover(false)}>{t('gm.restartEmpty')}</button>
        {problem && <> {t(problem)}</>}
    </p>;
}
