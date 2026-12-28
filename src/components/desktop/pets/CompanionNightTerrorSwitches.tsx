import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, Character } from '../../../types/character';
import { getApocalypseMountPerks } from '../../../utils/companionStage';
import { formatDistance } from '../../../utils/formatDistance';
import '../../../styles/pet-attack-rolls.css';

interface CompanionNightTerrorSwitchesProps {
    data: AnimalCompanionData;
    character: Character;
    /** The mount already had a fly Speed: the +2 to Maneuver in Flight applies to it */
    maneuver: boolean;
    onChange: (choice: Partial<Pick<AnimalCompanionData, 'inDarkness' | 'maneuveringInFlight'>>) => void;
}

/** Night Terror (Apocalypse Rider 16): its two situational bonuses, switched on from the mount's card */
export const CompanionNightTerrorSwitches: React.FC<CompanionNightTerrorSwitchesProps> = ({ data, character, maneuver, onChange }) => {
    const { t, language } = useLanguage();
    if (!getApocalypseMountPerks(character, data).nightTerror) return null;

    return (
        <div className="pet-night-terror">
            <label>
                <input type="checkbox" checked={!!data.inDarkness} onChange={e => onChange({ inDarkness: e.target.checked })} />
                <span>{t('pets.animal.inDarkness').replace('{speed}', formatDistance(10, language))}</span>
            </label>
            {maneuver && (
                <label>
                    <input type="checkbox" checked={!!data.maneuveringInFlight} onChange={e => onChange({ maneuveringInFlight: e.target.checked })} />
                    <span>{t('pets.animal.maneuveringInFlight')}</span>
                </label>
            )}
        </div>
    );
};
