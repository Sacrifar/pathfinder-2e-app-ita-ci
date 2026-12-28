/**
 * Holy Healing on the card of a holy weapon (utils/holyHealing.ts): the level of the unholy creature hit, and the button that gives the Hit Points back.
 */
import React, { useState } from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { applyHolyHealing, holyHealingAmount, isHolyHealingUsed, restoreHolyHealing } from '../../utils/holyHealing';
import '../../styles/situational-effects.css';

interface Props {
    character: Character;
    /** `itemKey` of the Strike */
    strikeKey: string;
    onCharacterUpdate: (character: Character) => void;
}

export const HolyHealingControl: React.FC<Props> = ({ character, strikeKey, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const [level, setLevel] = useState('');
    const used = isHolyHealingUsed(character, strikeKey);
    if (used === null) return null;
    const amount = holyHealingAmount(level.trim() === '' ? NaN : Number(level));
    return (
        <div className="optional-ticks compact holy-healing" data-testid="holy-healing" onClick={e => e.stopPropagation()}>
            <span className="optional-tick-reminder"><strong>{t('holyHealing.title')}</strong>: {t('holyHealing.rule')}</span>
            {used ? (
                <>
                    <span>{t('holyHealing.used')}</span>
                    <button type="button" className="weapon-action-btn" onClick={() => onCharacterUpdate(restoreHolyHealing(character, strikeKey))}>{t('holyHealing.restore')}</button>
                </>
            ) : (
                <>
                    <label className="optional-tick">
                        {t('holyHealing.level')}
                        <input type="number" inputMode="numeric" min={0} value={level} onChange={e => setLevel(e.target.value)} />
                    </label>
                    <button type="button" className="weapon-action-btn damage-btn" disabled={!amount}
                        onClick={() => { onCharacterUpdate(applyHolyHealing(character, strikeKey, Number(level))); setLevel(''); }}>
                        {t('holyHealing.heal').replace('{n}', String(amount))}
                    </button>
                </>
            )}
        </div>
    );
};
