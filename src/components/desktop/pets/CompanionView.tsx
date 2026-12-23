import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { AnimalCompanionData, CompanionSpecialization, EidolonData, FamiliarData, Character, Pet } from '../../../types/character';
import {
    getAnimalCompanionById,
    getAnimalCompanionBaseSize,
    getAnimalCompanionSizeOptions,
    getPerformanceInsteadOfMature,
    getPerformanceInsteadOfSpecialization,
    getSpecializationSkillIncreases,
    type AnimalCompanionStage,
    type PetSize,
} from '../../../data/pets';
import { skills as skillDefinitions } from '../../../data/skills';
import { CompanionSpecializations } from './CompanionSpecializations';
import { CompanionMountChoices, CompanionMountEvents } from './CompanionMountControls';
import type { PetPreyView } from '../../../utils/rangerFeatEffects';
import { calculateCompanionStats, type PetCombatStats } from '../../../utils/petStats';
import {
    getCompanionStepFromFeats,
    getIncredibleCompanionStages,
    hasMegafaunaCompanionSource,
    hasTrainedAnimalSource,
    resolveCompanionSpecializations,
} from '../../../utils/companionStage';

type PetDataView = FamiliarData & AnimalCompanionData & EidolonData;

interface CompanionViewProps {
    pet: Pet;
    character: Character;
    companionStats: NonNullable<ReturnType<typeof calculateCompanionStats>>;
    preyView?: PetPreyView | null;
    /** Il blocco «Statistiche / Attacchi» condiviso con le altre schede (resta nel pannello) */
    renderCombatDetails: (stats: PetCombatStats, showAC: boolean, prey?: PetPreyView) => React.ReactNode;
    onHpChange: (petId: string, change: number) => void;
    onChoice: (petId: string, choice: Partial<Pick<AnimalCompanionData, 'stage' | 'baseSize' | 'specializations' | 'racerSpeed' | 'auspiceTrait' | 'megafauna' | 'trainedAnimal' | 'performanceInsteadOfMature' | 'performanceInsteadOfSpecialization' | 'apocalypseAttack' | 'inDarkness' | 'maneuveringInFlight'>>) => void;
    onSpecializationToggle: (pet: Pet, id: CompanionSpecialization) => void;
    onCharacterUpdate: (character: Character) => void;
}

/** Corpo della scheda del compagno animale di PetsPanel (lotto C5b, estratto senza cambiare il markup) */
export const CompanionView: React.FC<CompanionViewProps> = ({ pet, character, companionStats, preyView, renderCombatDetails, onHpChange, onChoice, onSpecializationToggle, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const getLocalizedSize = (size: string) => t(`pets.size.${size}`) || size;
    const handlePetHPChange = onHpChange;
    const handleCompanionChoice = onChoice;
    const handleSpecializationToggle = onSpecializationToggle;
    return (
        <div className="animal-companion-view">
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                gap: '12px',
                marginBottom: '12px',
            }}>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.level') || 'Level'}
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {companionStats.level}
                    </div>
                </div>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.hp') || 'HP'}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {companionStats.hitPoints.current} / {companionStats.hitPoints.max}
                    </div>
                </div>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.ac') || 'AC'}
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {companionStats.armorClass}
                    </div>
                </div>
            </div>

            {/* HP Controls */}
            <div style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '12px',
            }}>
                <button
                    onClick={() => handlePetHPChange(pet.id, -1)}
                    style={{
                        flex: 1,
                        padding: '8px',
                        background: 'var(--bg-secondary, #2a2a2a)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '6px',
                        color: 'var(--text-primary, #fff)',
                        cursor: 'pointer',
                    }}
                >
                    −1 {t('pets.hp') || 'HP'}
                </button>
                <button
                    onClick={() => handlePetHPChange(pet.id, 1)}
                    style={{
                        flex: 1,
                        padding: '8px',
                        background: 'var(--bg-secondary, #2a2a2a)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '6px',
                        color: 'var(--text-primary, #fff)',
                        cursor: 'pointer',
                    }}
                >
                    +1 {t('pets.hp') || 'HP'}
                </button>
            </div>

            <CompanionMountEvents pet={pet} character={character} onCharacterUpdate={onCharacterUpdate} />

            {/* Megafauna companion of the Mammoth Lord Dedication: advanced by the Mammoth Lord feats */}
            {!(pet.data as PetDataView).classSource && (hasMegafaunaCompanionSource(character) || (pet.data as PetDataView).megafauna) && (
                <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '12px',
                    fontSize: '13px',
                    color: 'var(--text-secondary, #888)',
                }}>
                    <input
                        type="checkbox"
                        checked={!!(pet.data as PetDataView).megafauna}
                        onChange={(e) => handleCompanionChoice(pet.id, { megafauna: e.target.checked, ...(e.target.checked ? { trainedAnimal: false } : {}) })}
                    />
                    {t('pets.animal.megafauna')}
                </label>
            )}

            {/* Companion of the Animal Trainer Dedication: advanced by the Animal Trainer feats */}
            {!(pet.data as PetDataView).classSource && (hasTrainedAnimalSource(character) || (pet.data as PetDataView).trainedAnimal) && (
                <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '12px',
                    fontSize: '13px',
                    color: 'var(--text-secondary, #888)',
                }}>
                    <input
                        type="checkbox"
                        checked={!!(pet.data as PetDataView).trainedAnimal}
                        onChange={(e) => handleCompanionChoice(pet.id, { trainedAnimal: e.target.checked, ...(e.target.checked ? { megafauna: false } : {}) })}
                    />
                    {t('pets.animal.trainedAnimal')}
                </label>
            )}

            {/* Stage: derived from the feats, the incredible choice is the player's; custom 'other' companions have fixed ranks (no stage) */}
            {!getAnimalCompanionById((pet.data as PetDataView).companionType)?.fixedRanks && (
            <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
                fontSize: '13px',
                color: 'var(--text-secondary, #888)',
            }}>
                {t('pets.animal.stage')}
                {getCompanionStepFromFeats(character, pet.data as PetDataView) !== 'incredible' ? (
                    <span style={{ color: 'var(--text-primary, #fff)' }}>
                        {t(`pets.stage.${companionStats.stage}`)} ({t('pets.animal.stageFromFeats')})
                    </span>
                ) : (
                <select
                    value={companionStats.stage}
                    onChange={(e) => handleCompanionChoice(pet.id, { stage: e.target.value as AnimalCompanionStage })}
                    style={{
                        flex: 1,
                        padding: '6px 8px',
                        background: 'var(--bg-secondary, #2a2a2a)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '6px',
                        color: 'var(--text-primary, #fff)',
                    }}
                >
                    {/* Class card before the nimble/savage pick */}
                    {companionStats.stage === 'mature' && <option value="mature" disabled>{t('pets.stage.mature')}</option>}
                    {getIncredibleCompanionStages(pet.data as PetDataView).map(stage => (
                        <option key={stage} value={stage}>{t(`pets.stage.${stage}`)}</option>
                    ))}
                </select>
                )}
            </label>
            )}

            {/* Animal Trainer: which skill increases Performance replaces */}
            {(() => {
                const data = pet.data as PetDataView;
                const template = getAnimalCompanionById(data.companionType);
                if (!data.trainedAnimal || !template) return null;
                const firstSpecialization = resolveCompanionSpecializations(character, data.specializations, data)[0];
                const specializationIncreases = firstSpecialization ? getSpecializationSkillIncreases(firstSpecialization) : [];
                const selectStyle = {
                    flex: 1,
                    padding: '6px 8px',
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '6px',
                    color: 'var(--text-primary, #fff)',
                };
                const labelStyle = {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '12px',
                    fontSize: '13px',
                    color: 'var(--text-secondary, #888)',
                };
                const skillName = (id: string) => {
                    const definition = skillDefinitions.find(d => d.id === id);
                    return definition ? (language === 'it' ? definition.nameIt : definition.name) : id;
                };
                return (
                    <>
                        {companionStats.stage !== 'young' && (
                            <label style={labelStyle}>
                                {t('pets.animal.performanceInsteadOfMature')}
                                <select
                                    value={getPerformanceInsteadOfMature(template, data.performanceInsteadOfMature)}
                                    onChange={(e) => handleCompanionChoice(pet.id, { performanceInsteadOfMature: e.target.value as AnimalCompanionData['performanceInsteadOfMature'] })}
                                    style={selectStyle}
                                >
                                    {(['intimidation', 'stealth', 'survival'] as const).map(id => (
                                        <option key={id} value={id}>{skillName(id)}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                        {firstSpecialization && specializationIncreases.length > 1 && (
                            <label style={labelStyle}>
                                {t('pets.animal.performanceInsteadOfSpecialization')}
                                <select
                                    value={getPerformanceInsteadOfSpecialization(firstSpecialization, data.performanceInsteadOfSpecialization)}
                                    onChange={(e) => handleCompanionChoice(pet.id, { performanceInsteadOfSpecialization: e.target.value })}
                                    style={selectStyle}
                                >
                                    {specializationIncreases.map(id => (
                                        <option key={id} value={id}>{skillName(id)}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                    </>
                );
            })()}

            <CompanionSpecializations pet={pet} character={character} companionStats={companionStats} onChoice={handleCompanionChoice} onToggle={handleSpecializationToggle} />

            <CompanionMountChoices
                data={pet.data as PetDataView}
                character={character}
                maneuver={!!companionStats.nightTerrorManeuver}
                onChange={choice => handleCompanionChoice(pet.id, choice)}
            />

            {/* Young size, when the type offers a choice (horse: Medium or Large; Small megafauna: Medium) */}
            {(() => {
                const data = pet.data as PetDataView;
                const template = getAnimalCompanionById(data.companionType);
                const sizeOptions = template && getAnimalCompanionSizeOptions(template, data.megafauna);
                if (!template || !sizeOptions) return null;
                return (
                    <label style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '12px',
                        fontSize: '13px',
                        color: 'var(--text-secondary, #888)',
                    }}>
                        {t('pets.animal.baseSize')}
                        <select
                            value={getAnimalCompanionBaseSize(template, data.baseSize, data.megafauna)}
                            onChange={(e) => handleCompanionChoice(pet.id, { baseSize: e.target.value as PetSize })}
                            style={{
                                flex: 1,
                                padding: '6px 8px',
                                background: 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '6px',
                                color: 'var(--text-primary, #fff)',
                            }}
                        >
                            {sizeOptions.map(size => (
                                <option key={size} value={size}>{getLocalizedSize(size)}</option>
                            ))}
                        </select>
                    </label>
                );
            })()}

            {renderCombatDetails(companionStats, false, preyView ?? undefined)}
        </div>
    );
};
