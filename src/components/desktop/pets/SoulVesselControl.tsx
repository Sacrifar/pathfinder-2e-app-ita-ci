import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, Character, Pet } from '../../../types/character';
import { hasSoulVesselMount } from '../../../utils/companionStage';
import { consumeSoul, endSoulSurge, soulHealing } from '../../../utils/soulVesselMount';
import { formatDistance } from '../../../utils/formatDistance';

interface SoulVesselControlProps {
    pet: Pet;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** Soul Vessel Mount on a companion card: the mount consumes the soul (HP back once, then Speed and mythic Strikes for a minute) */
export const SoulVesselControl: React.FC<SoulVesselControlProps> = ({ pet, character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    if (!hasSoulVesselMount(character, pet.data as AnimalCompanionData)) return null;
    const consumed = !!(pet.data as AnimalCompanionData).soulConsumed;
    return (
        <div data-testid="soul-vessel" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary, #888)' }}>
            <span style={{ flex: '1 1 180px' }}>
                {consumed ? t('pets.soulVessel.active').replace('{speed}', formatDistance(20, language)) : t('pets.soulVessel.hint')}
            </span>
            <button
                type="button"
                onClick={() => onCharacterUpdate(consumed ? endSoulSurge(character, pet) : consumeSoul(character, pet))}
                style={{ padding: '8px 12px', background: 'var(--bg-secondary, #2a2a2a)', border: '1px solid var(--border-primary, #333)', borderRadius: '6px', color: 'var(--text-primary, #fff)', cursor: 'pointer' }}
            >
                {consumed ? t('pets.soulVessel.end') : t('pets.soulVessel.consume').replace('{hp}', String(soulHealing(character)))}
            </button>
        </div>
    );
};
