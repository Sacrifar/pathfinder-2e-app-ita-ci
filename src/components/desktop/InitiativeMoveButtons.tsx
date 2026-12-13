import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
/** Up/down controls for one row of the shared initiative table. Used by the GM panel and the player sheet. */
export function InitiativeMoveButtons({ index, count, onMove }: { index: number; count: number; onMove: (delta: -1 | 1) => void }) {
    const { t } = useLanguage();
    return <>
        <button aria-label={t('gm.sessionMoveUp')} disabled={index === 0} onClick={() => onMove(-1)}><Icon name="chevron-up" /></button>
        <button aria-label={t('gm.sessionMoveDown')} disabled={index === count - 1} onClick={() => onMove(1)}><Icon name="chevron-down" /></button>
    </>;
}
