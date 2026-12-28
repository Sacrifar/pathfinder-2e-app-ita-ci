import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';

interface Props {
    /** Actions spent (1-3) */
    value: number;
    onChange: (actions: number) => void;
    /** Highest number of actions offered (default 3; Heal Animal has only the 1 and 2-action versions) */
    max?: number;
}

/** Actions selector (1/2/3) of the spells that scale with the actions spent (Force Barrage, Heal, Harm, Heal Animal): class row and innate row. */
export const SpellVariantSelect: React.FC<Props> = ({ value, onChange, max = 3 }) => {
    const { t } = useLanguage();
    return (
        <select
            value={value}
            onChange={e => onChange(parseInt(e.target.value, 10))}
            onClick={e => e.stopPropagation()}
            title={t('spell.actionsSpent')}
            style={{ marginRight: 4 }}
        >
            {[1, 2, 3].filter(n => n <= max).map(n => <option key={n} value={n}>{n} {t('spell.actionsShort')}</option>)}
        </select>
    );
};
