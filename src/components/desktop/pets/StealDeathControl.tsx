import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, Character, Pet } from '../../../types/character';
import { hasStealDeath, hasStealDeathRider } from '../../../utils/companionStage';
import { endStealDeath, healMountFromStealDeath, healRiderFromStealDeath, riderFastHealing, stealDeathFastHealing, triggerStealDeath } from '../../../utils/stealDeath';
import { formatDistance } from '../../../utils/formatDistance';
import { defenseSourceName } from '../../../utils/defenseTypeLabel';
import '../../../styles/pet-attack-rolls.css';

interface StealDeathControlProps {
    /** The mount's card; without it the control is the rider's own */
    pet?: Pet;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** Steal Death: the reaction starts the fast healing of rider and mount, the start of each turn applies it */
export const StealDeathControl: React.FC<StealDeathControlProps> = ({ pet, character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const shown = pet ? hasStealDeath(character, pet.data as AnimalCompanionData) : hasStealDeathRider(character);
    if (!shown) return null;
    const healing = stealDeathFastHealing(character);
    // Only the rider has other sources of fast healing: the highest applies
    const mine = riderFastHealing(character);
    const other = pet ? undefined : mine.other;
    const text = (key: string, value = healing, feet = 10) => t(`pets.stealDeath.${key}`).replace('{value}', String(value)).replace('{range}', formatDistance(feet, language));
    const button = (label: string, update: (c: Character) => Character) => (
        <button type="button" onClick={() => onCharacterUpdate(update(character))}>{label}</button>
    );
    return (
        <div className="pet-steal-death" data-testid="steal-death">
            <span>{healing ? text('active') : text('hint', 5, 30)}</span>
            {other && (
                <span>{text('higher', other.value).replace('{source}', other.source ? defenseSourceName(other.source, language) : '')}</span>
            )}
            {healing ? (
                <>
                    {pet ? button(text('heal'), c => healMountFromStealDeath(c, pet)) : button(text('healSelf', mine.value), healRiderFromStealDeath)}
                    {button(text('again'), triggerStealDeath)}
                    {button(text('end'), endStealDeath)}
                </>
            ) : button(text('use', 5), triggerStealDeath)}
        </div>
    );
};
