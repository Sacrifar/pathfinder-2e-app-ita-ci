import React from 'react';
import { Icon } from '../../common/Icon';
import type { IconName } from '../../../icons/names';
import type { Character } from '../../../types';
import { isImpulseStanceOn, setImpulseStance, type ImpulseStanceKey } from '../../../utils/impulseStanceEffects';

/** Stance checkbox backed by the situational toggle (same spunta as the situational panel): checked state comes from the character, so it survives a reload */
export const ImpulseStanceCheckbox: React.FC<{
    character: Character;
    stance: ImpulseStanceKey;
    title: string;
    icon: IconName;
    label: string;
    onCharacterUpdate: (character: Character) => void;
}> = ({ character, stance, title, icon, label, onCharacterUpdate }) => (
    <label className="blast-option-checkbox" title={title}>
        <input
            type="checkbox"
            checked={isImpulseStanceOn(character, stance)}
            onChange={e => onCharacterUpdate(setImpulseStance(character, stance, e.target.checked))}
        />
        <span><Icon name={icon} /> {label}</span>
    </label>
);
