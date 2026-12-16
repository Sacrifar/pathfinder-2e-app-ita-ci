import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, Character } from '../../../types/character';
import { getAnimalCompanionById, nextDamageDie } from '../../../data/pets';
import { getApocalypseMountPerks } from '../../../utils/companionStage';
import '../../../styles/pet-attack-rolls.css';

interface CompanionApocalypseAttackProps {
    data: AnimalCompanionData;
    character: Character;
    onChange: (attack: string | undefined) => void;
}

/**
 * Apocalypse Rider Dedication, Special: a mount the character already had gets one unarmed attack one die size bigger.
 * The sheet can't know whether the mount was already there, so the default is none.
 */
export const CompanionApocalypseAttack: React.FC<CompanionApocalypseAttackProps> = ({ data, character, onChange }) => {
    const { t, language } = useLanguage();
    const attacks = (getAnimalCompanionById(data.companionType)?.attacks ?? []).filter(attack => nextDamageDie(attack.die));
    if (!attacks.length || !getApocalypseMountPerks(character, data).apocalypseMount) return null;

    return (
        <div className="pet-apocalypse-attack">
            <label>
                {t('pets.animal.apocalypseAttack')}
                <select
                    value={attacks.some(attack => attack.name === data.apocalypseAttack) ? data.apocalypseAttack : ''}
                    onChange={e => onChange(e.target.value || undefined)}
                >
                    <option value="">{t('common.none')}</option>
                    {attacks.map(attack => (
                        <option key={attack.name} value={attack.name}>
                            {language === 'it' && attack.nameIt ? attack.nameIt : attack.name} ({attack.die} → {nextDamageDie(attack.die)})
                        </option>
                    ))}
                </select>
            </label>
            <p>{t('pets.animal.apocalypseAttackHint')}</p>
        </div>
    );
};
