import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, Character, CompanionSpecialization, Pet } from '../../../types/character';
import { COMPANION_SPECIALIZATIONS } from '../../../data/pets';
import { localizeTrait } from '../../../utils/traitLabel';
import type { PetCombatStats } from '../../../utils/petStats';
import {
    getAvailableCompanionSpecializations,
    getCompanionSpecializationSlots,
    getMandatoryCompanionSpecialization,
    resolveCompanionSpecializations,
} from '../../../utils/companionStage';

const selectStyle = {
    flex: 1,
    padding: '6px 8px',
    background: 'var(--bg-secondary, #2a2a2a)',
    border: '1px solid var(--border-primary, #333)',
    borderRadius: '6px',
    color: 'var(--text-primary, #fff)',
};

interface CompanionSpecializationsProps {
    pet: Pet;
    character: Character;
    companionStats: PetCombatStats;
    onChoice: (petId: string, choice: Partial<Pick<AnimalCompanionData, 'racerSpeed' | 'auspiceTrait'>>) => void;
    onToggle: (pet: Pet, id: CompanionSpecialization) => void;
}

/** Specializations, one per specialized companion feat (up to three): the Pets tab and the class modals share them */
export const CompanionSpecializations: React.FC<CompanionSpecializationsProps> = ({ pet, character, companionStats, onChoice, onToggle }) => {
    const { t, language } = useLanguage();
    const data = pet.data as AnimalCompanionData;
    const slots = getCompanionSpecializationSlots(character, data);
    if (slots === 0) return null;
    const applied = resolveCompanionSpecializations(character, data.specializations, data);
    // Speeds before Racer's bonus (peerless mascot and auspice add climb/swim/fly)
    const racerOptions = (['land', 'swim', 'fly'] as const).filter(type => type === 'land' || companionStats.speed[type]);
    return (
        <div style={{ marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary, #888)' }}>
            <div style={{ marginBottom: '6px' }}>
                {t('pets.animal.specializations')} ({applied.length}/{slots})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {getAvailableCompanionSpecializations(character, data).map(id => {
                    const selected = applied.includes(id);
                    const full = !selected && applied.length >= slots;
                    // spirit-blessed comes with its feat: shown as on, it cannot be turned off
                    const fixed = id === getMandatoryCompanionSpecialization(character);
                    const ability = COMPANION_SPECIALIZATIONS[id].ability;
                    return (
                        <button
                            key={id}
                            type="button"
                            disabled={full || fixed}
                            aria-pressed={selected}
                            onClick={() => onToggle(pet, id)}
                            style={{
                                padding: '4px 8px',
                                fontSize: '12px',
                                background: selected
                                    ? 'var(--color-primary, #3b82f6)'
                                    : 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '6px',
                                color: selected ? 'white' : 'var(--text-primary, #fff)',
                                cursor: full ? 'not-allowed' : fixed ? 'default' : 'pointer',
                                opacity: full ? 0.5 : 1,
                            }}
                        >
                            {language === 'it' && ability.nameIt ? ability.nameIt : ability.name}
                        </button>
                    );
                })}
            </div>
            {applied.includes('auspice') && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                    {t('pets.animal.auspiceTrait')}
                    <select
                        value={data.auspiceTrait ?? ''}
                        onChange={(e) => onChoice(pet.id, { auspiceTrait: (e.target.value || undefined) as AnimalCompanionData['auspiceTrait'] })}
                        style={selectStyle}
                    >
                        <option value="">—</option>
                        {(['celestial', 'fiend', 'monitor'] as const).map(trait => (
                            <option key={trait} value={trait}>{localizeTrait(trait, language, t, true)}</option>
                        ))}
                    </select>
                </label>
            )}
            {applied.includes('racer') && racerOptions.length > 1 && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                    {t('pets.animal.racerSpeed')}
                    <select
                        value={data.racerSpeed && racerOptions.includes(data.racerSpeed) ? data.racerSpeed : 'land'}
                        onChange={(e) => onChoice(pet.id, { racerSpeed: e.target.value as AnimalCompanionData['racerSpeed'] })}
                        style={selectStyle}
                    >
                        {racerOptions.map(type => (
                            <option key={type} value={type}>
                                {type === 'land' ? t('pets.speed') : t(`pets.speed.${type}`)}
                            </option>
                        ))}
                    </select>
                </label>
            )}
        </div>
    );
};
