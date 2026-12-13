import React from 'react';
import { Icon } from '../../common/Icon';
import { useLanguage } from '../../../hooks/useLanguage';
import { generateId } from '../../../utils/uuid';
import type { Character } from '../../../types';
import {
    getImpulseLibraryEffectName,
    findActiveImpulseEffect,
    toggleImpulseLibraryEffect,
} from '../../../utils/impulseStanceEffects';
import { getImpulseSecondaryRolls, type ImpulseFeatEntry, type ImpulseSecondaryRoll } from '../../../utils/impulsePanelState';

/** Bottoni dei tiri a parte di un impulso (sulla card e nel dettaglio) */
export const SecondaryRollButtons: React.FC<{
    character: Character;
    impulse: ImpulseFeatEntry;
    onRoll: (impulse: ImpulseFeatEntry, secondary: ImpulseSecondaryRoll) => void;
}> = ({ character, impulse, onRoll }) => {
    const { t } = useLanguage();
    return (
        <>
            {getImpulseSecondaryRolls(character, impulse).map(s => (
                <button
                    key={`${s.kind}-${s.healing}-${s.formula}`}
                    className="blast-dice-btn damage impulse-secondary-roll"
                    onClick={(e) => {
                        e.stopPropagation();
                        onRoll(impulse, s);
                    }}
                    title={t(s.labelKey)}
                >
                    <span style={{ marginRight: '4px' }}><Icon name="dice-d20" size={16} /></span>
                    {t(s.labelKey)} · {s.formula}
                </button>
            ))}
        </>
    );
};

/** Bottone «Attiva effetto» di un impulso con un effetto in libreria (Cyclonic Ascent): lo accende/spegne come il pannello effetti */
export const ImpulseEffectButton: React.FC<{
    character: Character;
    impulse: ImpulseFeatEntry;
    onCharacterUpdate: (character: Character) => void;
}> = ({ character, impulse, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const effectName = getImpulseLibraryEffectName(impulse.data.name);
    if (!effectName) return null;
    const active = !!findActiveImpulseEffect(character, effectName);
    return (
        <button
            type="button"
            className={`btn-secondary${active ? ' active' : ''}`}
            aria-pressed={active}
            title={t('impulse.effectHint')}
            onClick={(e) => {
                e.stopPropagation();
                onCharacterUpdate(toggleImpulseLibraryEffect(character, effectName, generateId()));
            }}
        >
            {active ? t('impulse.deactivateEffect') : t('impulse.activateEffect')}
        </button>
    );
};
