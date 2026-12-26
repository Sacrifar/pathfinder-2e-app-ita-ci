import { useLanguage } from '../../hooks/useLanguage';
import { dismissMonsterEditFailure, type Session } from '../../services/gmSession';

export function MonsterEditNotice({ code, session }: { code: string; session: Session }) {
    const { t } = useLanguage();
    return <>
        {session.monsterEditSlow && <p role="status">{t('gm.monsterEditPending')}</p>}
        {session.monsterEditFailed && (
            <p role="alert">
                {t('gm.monsterEditFailed')}{' '}
                <button type="button" className="btn btn-ghost" onClick={() => dismissMonsterEditFailure(code)}>{t('ui.close')}</button>
            </p>
        )}
    </>;
}
