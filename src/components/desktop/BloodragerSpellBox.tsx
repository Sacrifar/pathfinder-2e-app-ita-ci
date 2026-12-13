import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import type { Character } from '../../types';
import { isRaging } from '../../utils/barbarianRage';
import { hasBarbarianFeat } from '../../utils/barbarianFeatEffects';
import {
    applyBloodragerExtraDrain, applyHarvestBlood, canHarvestBlood, getBloodRageSpellDamage, getBloodragerCantripStatus,
    getDrainedValue, getHarvestBloodTempHp, hasBloodragerSpellcasting, isHarvestBloodActive,
} from '../../utils/bloodragerSpellFeatures';

interface Props {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * Riquadro Furiasangue nella scheda Incantesimi: Prosciugato (Drained), Raccogliere il Sangue, promemoria del tratto rage
 * e del danno extra della Furia sugli incantesimi con tiro per colpire, avviso sul trucchetto con tiro per colpire.
 */
export const BloodragerSpellBox: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    if (!hasBloodragerSpellcasting(character)) return null;

    const drained = getDrainedValue(character);
    const raging = isRaging(character);
    const cantrips = getBloodragerCantripStatus(character);
    const rageDamage = getBloodRageSpellDamage(character, drained, true);
    const update = onCharacterUpdate; // the sheet recalculates on every update

    return (
        <div className="bloodrager-spell-box" data-testid="bloodrager-spell-box">
            <div className="stat-breakdown">
                <strong>{t('bloodrager.title')}</strong>
                <span className="separator">|</span>
                <span data-testid="bloodrager-drained">{t('bloodrager.drained')} {drained}</span>
                {isHarvestBloodActive(character) && (<><span className="separator">|</span><span>{t('bloodrager.harvest')} <Icon name="check" /></span></>)}
            </div>
            <div className="spell-actions-row">
                {canHarvestBlood(character) && (
                    <button
                        className="spell-action-btn"
                        data-testid="bloodrager-harvest"
                        title={drained > 0 ? t('bloodrager.harvestHint') : `${t('bloodrager.harvestNoDrained')} ${t('bloodrager.harvestHint')}`}
                        disabled={drained <= 0}
                        onClick={() => update(applyHarvestBlood(character))}
                    >
                        <Icon name="blood" /> {t('bloodrager.harvest')} ({t('bloodrager.drained')} −1, +{getHarvestBloodTempHp(character)} {t('bloodrager.tempHpShort')})
                    </button>
                )}
                {hasBarbarianFeat(character, 'blood-calls-blood') && (
                    <button className="spell-action-btn" data-testid="bloodrager-blood-calls-blood" title={t('bloodrager.bloodCallsBloodHint')} onClick={() => update(applyBloodragerExtraDrain(character))}>
                        {t('bloodrager.bloodCallsBlood')}
                    </button>
                )}
                {hasBarbarianFeat(character, 'siphon-magic') && (
                    <button className="spell-action-btn" data-testid="bloodrager-siphon-magic" title={t('bloodrager.siphonHint')} onClick={() => update(applyBloodragerExtraDrain(character))}>
                        {t('bloodrager.siphonMagic')}
                    </button>
                )}
            </div>
            <p className="spell-description">{t('bloodrager.drainHint')}</p>
            {raging && <p className="spell-description" data-testid="bloodrager-rage-trait">{t('bloodrager.rageTrait')}</p>}
            {rageDamage && (
                <p className="spell-description" data-testid="bloodrager-rage-damage">
                    {t('bloodrager.rageDamage')} +{rageDamage.total} {t('bloodrager.rageDamageNote')}
                </p>
            )}
            {cantrips?.violated && <p className="spell-description" style={{ color: 'var(--color-danger, #c0392b)' }} data-testid="bloodrager-cantrip-warning"><Icon name="warning" /> {t('bloodrager.cantripMissing')}</p>}
        </div>
    );
};

export default BloodragerSpellBox;
