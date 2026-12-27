import { formatMessage } from '../../../utils/formatMessage';
import React from 'react';
import type { Character } from '../../../types';
import type { LoadedShield } from '../../../data';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { matchesItemKey } from '../../../utils/equipmentInstance';
import { ActionIcon } from '../../../utils/actionIcons';
import { activateHardlightBarrier, deactivateHardlightBarrier, getBarrierStatus, getHardlightVersion, restoreHardlightBarrierHp } from '../../../utils/hardlightBuckler';

interface HardlightBarrierProps {
    character: Character;
    itemId: string;
    instanceKey: string;
    allShields: LoadedShield[];
    error: string | null;
    onErrorChange: (error: string | null) => void;
    onCharacterUpdate: (character: Character) => void;
}

// Hardlight Buckler: the activation raises a temporary shield in the Defense slot (utils/hardlightBuckler.ts)
export const HardlightBarrier: React.FC<HardlightBarrierProps> = ({
    character, itemId, instanceKey, allShields, error, onErrorChange, onCharacterUpdate,
}) => {
    const { t } = useLanguage();
    const ln = useLocalizedName();
    const equipment = character.equipment || [];
    const bracelet = equipment.find(e => matchesItemKey(e, instanceKey));
    const version = getHardlightVersion(itemId);
    const status = bracelet ? getBarrierStatus(character, bracelet) : undefined;
    if (!bracelet || !version || !status) return null;
    const previous = status.up ? undefined : character.equippedShield;
    const previousName = previous ? ln(allShields.find(s => s.id === previous) ?? { name: previous }) : '';
    const fail = error ? t(`hardlight.error.${error}`) : '';
    return (
        <div className="custom-item-activations hardlight-barrier">
            <strong>{t('hardlight.title')}</strong>
            <div className="custom-item-activation">
                <div className="custom-item-activation-head">
                    <span className="custom-item-activation-name">{t('hardlight.name')} <ActionIcon cost="1" /></span>
                    <span className="custom-item-activation-use">
                        <span className="custom-item-uses">{t('hardlight.hp')} {status.hp}/{status.maxHp}</span>
                        {status.up ? (
                            <button className="btn-secondary" onClick={() => { onErrorChange(null); onCharacterUpdate(recalculateCharacter(deactivateHardlightBarrier(character, instanceKey))); }}>
                                {t('hardlight.end')}
                            </button>
                        ) : (
                            <button className="btn-primary" disabled={status.destroyed} onClick={() => {
                                const result = activateHardlightBarrier(character, instanceKey);
                                if (result.ok) { onErrorChange(null); onCharacterUpdate(recalculateCharacter(result.character)); } else onErrorChange(result.reason);
                            }}>
                                {t('hardlight.raise')}
                            </button>
                        )}
                        {status.hp < status.maxHp && (
                            <button className="btn-secondary" onClick={() => onCharacterUpdate(recalculateCharacter(restoreHardlightBarrierHp(character, instanceKey)))}>
                                {t('hardlight.restore')}
                            </button>
                        )}
                    </span>
                </div>
                {status.up && <span className="custom-item-hint">{t('hardlight.upHint')}</span>}
                {!status.up && previous && <span className="custom-item-hint">{formatMessage(t('hardlight.replacesHint'), { shield: previousName })}</span>}
                {!status.up && !bracelet.invested && <span className="custom-item-hint">{t('hardlight.needsInvest')}</span>}
                {status.destroyed && <span className="custom-item-hint">{t('hardlight.destroyedHint')}</span>}
                {fail && <span className="custom-item-hint" role="alert">{fail}</span>}
                <span className="custom-item-hint">{t('hardlight.manualHint').replace('{regen}', String(version.regen))}</span>
            </div>
        </div>
    );
};
