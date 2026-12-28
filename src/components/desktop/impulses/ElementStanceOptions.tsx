import React from 'react';
import { Icon } from '../../common/Icon';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import type { BlastFeatAccess } from '../../../utils/kineticistBlast';
import type { ElementalStances } from '../../../utils/impulseBlastDamage';
import { ImpulseStanceCheckbox } from './ImpulseStanceCheckbox';

interface ElementStanceOptionsProps {
    character: Character;
    element: string;
    blastAccess: BlastFeatAccess;
    hasConsumePower: boolean;
    /** Se mostrare anche «Consume Power» (c'è sulle card dell'Esplosione, non nel dettaglio) */
    showConsumePower: boolean;
    /** Posture locali per elemento (stato del pannello) */
    elementalStanceActive: Record<string, ElementalStances>;
    onToggleStance: (element: string, key: keyof ElementalStances) => void;
    onCharacterUpdate: (character: Character) => void;
}

/** Spunte delle posture elementali di un elemento (card dell'Esplosione e dettaglio): aria/fuoco passano dal personaggio, le altre dallo stato del pannello */
export const ElementStanceOptions: React.FC<ElementStanceOptionsProps> = ({
    character, element, blastAccess, hasConsumePower, showConsumePower, elementalStanceActive, onToggleStance, onCharacterUpdate,
}) => {
    const { t } = useLanguage();
    return (
        <>
            {element === 'air' && blastAccess.tempestFury && (
                <ImpulseStanceCheckbox character={character} stance="tempestFury" title={t('l10n.stanceTempestFury')} icon="lightning" label={t('impulse.tempestFury')} onCharacterUpdate={onCharacterUpdate} />
            )}
            {element === 'fire' && (
                <>
                    {blastAccess.igniteTheSun && (
                        <label className="blast-option-checkbox" title={t('l10n.stanceIgniteSun')}>
                            <input
                                type="checkbox"
                                checked={elementalStanceActive['fire']?.igniteTheSun || false}
                                onChange={() => onToggleStance('fire', 'igniteTheSun')}
                            />
                            <span><Icon name="sun" /> {t('impulse.igniteTheSun')}</span>
                        </label>
                    )}
                    {blastAccess.furnaceForm && (
                        <ImpulseStanceCheckbox character={character} stance="furnaceForm" title={t('l10n.stanceFurnaceForm')} icon="fire" label={t('impulse.furnaceForm')} onCharacterUpdate={onCharacterUpdate} />
                    )}
                </>
            )}
            {element === 'earth' && blastAccess.rebirthInStone && (
                <label className="blast-option-checkbox" title={t('l10n.stanceLivingStone')}>
                    <input
                        type="checkbox"
                        checked={elementalStanceActive['earth']?.rebirthInStone || false}
                        onChange={() => onToggleStance('earth', 'rebirthInStone')}
                    />
                    <span><Icon name="earth" /> {t('impulse.rebirthInStone')}</span>
                </label>
            )}
            {element === 'metal' && blastAccess.alloyFlesh && (
                <label className="blast-option-checkbox" title={t('l10n.stanceAlloyFlesh')}>
                    <input
                        type="checkbox"
                        checked={elementalStanceActive['metal']?.alloyFlesh || false}
                        onChange={() => onToggleStance('metal', 'alloyFlesh')}
                    />
                    <span><Icon name="metal" /> {t('impulse.alloyFlesh')}</span>
                </label>
            )}
            {showConsumePower && element === 'metal' && hasConsumePower && (
                <label className="blast-option-checkbox" title={t('l10n.stanceConsumePower')}>
                    <input
                        type="checkbox"
                        checked={elementalStanceActive['metal']?.consumePower || false}
                        onChange={() => onToggleStance('metal', 'consumePower')}
                    />
                    <span>{t('impulse.consumePower')}</span>
                </label>
            )}
            {element === 'wood' && blastAccess.livingBonfire && (
                <label className="blast-option-checkbox" title={t('l10n.stanceLivingBonfire')}>
                    <input
                        type="checkbox"
                        checked={elementalStanceActive['wood']?.livingBonfire || false}
                        onChange={() => onToggleStance('wood', 'livingBonfire')}
                    />
                    <span><Icon name="wood" /> {t('impulse.livingBonfire')}</span>
                </label>
            )}
        </>
    );
};
