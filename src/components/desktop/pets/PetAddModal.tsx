import { selectionRow } from '../selectionRow';
import React from 'react';
import { Icon } from '../../common/Icon';
import { useLanguage } from '../../../hooks/useLanguage';
import { DegreeOfSuccessText } from '../../common/DegreeOfSuccessText';
import type { Character, PetType } from '../../../types/character';
import {
    getFamiliarAbilities,
    getAnimalCompanionTemplates,
    getEidolonTemplates,
    computeAnimalCompanionCombat,
    computeEidolonCombat,
} from '../../../data/pets';
import { isCompanionTemplateAvailable } from '../../../utils/companionStage';
import { getArchetypeEidolon } from '../../../utils/petStats';
import { getCustomFamiliarById, getCustomPets } from '../../../utils/customPets';
import { canToggleAbility, filterAvailableFamiliarAbilities } from '../../../utils/leshyFamiliar';
import { FAMILIAR_ABILITIES_HINT_KEY, familiarAbilitiesHint, familiarAbilitiesHintKey } from '../petsPanelLogic';
import { FamiliarAbilityChoices } from './FamiliarAbilityChoices';
import { FamiliarReservedHint } from './FamiliarReservedHint';

interface PetAddModalProps {
    character: Character;
    familiarLimit: number;
    onClose: () => void;
    onConfirm: () => void;
    /** Stato del modulo «Aggiungi»: resta nel pannello (si azzera quando lo apre «+ Aggiungi») */
    selectedPetType: PetType | null;
    onSelectPetType: (type: PetType | null) => void;
    newPetName: string;
    onNameChange: (name: string) => void;
    selectedTemplateId: string;
    onTemplateChange: (id: string) => void;
    newKeyAttribute: 'str' | 'dex';
    onKeyAttributeChange: (attribute: 'str' | 'dex') => void;
    selectedAbilities: string[];
    onSelectedAbilitiesChange: (abilities: string[]) => void;
    /** Aggiunge o toglie una capacita' del famiglio rispettando il limite */
    onToggleAbility: (abilityId: string) => void;
    abilityChoices: Record<string, string[]>;
    onAbilityChoicesChange: (choices: Record<string, string[]>) => void;
    customFamiliarId: string;
    onCustomFamiliarChange: (id: string) => void;
}

/** Modale «Aggiungi animale / compagno / eidolon» di PetsPanel (lotto C5b, estratta senza cambiare il markup) */
export const PetAddModal: React.FC<PetAddModalProps> = ({
    character, familiarLimit, onClose, onConfirm, selectedPetType, onSelectPetType, newPetName, onNameChange, selectedTemplateId, onTemplateChange,
    newKeyAttribute, onKeyAttributeChange, selectedAbilities, onSelectedAbilitiesChange, onToggleAbility, customFamiliarId, onCustomFamiliarChange,
    abilityChoices, onAbilityChoicesChange,
}) => {
    const { t, language } = useLanguage();
    const proficiencyWithoutLevel = character.variantRules?.proficiencyWithoutLevel;
    const getLocalizedSize = (size: string) => t(`pets.size.${size}`) || size;
    return (
        <div
            data-modal-overlay
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: 'var(--bg-elevated, #1a1a1a)',
                    borderRadius: '12px',
                    padding: '24px',
                    maxWidth: '500px',
                    width: '90%',
                    maxHeight: '80vh',
                    overflowY: 'auto',
                    border: '1px solid var(--border-primary, #333)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', margin: '0 0 20px 0' }}>
                    <h3 style={{
                        margin: 0,
                        color: 'var(--text-primary, #fff)',
                    }}>
                        {selectedPetType === 'familiar' ? (t('pets.familiar') || 'Familiar')
                            : selectedPetType === 'animal-companion' ? (t('pets.animalCompanion') || 'Animal Companion')
                            : selectedPetType === 'eidolon' ? (t('pets.eidolon') || 'Eidolon')
                            : (t('pets.selectType') || 'Select Pet Type')}
                    </h3>
                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label={t('ui.close')}
                    >
                        <Icon name="close" />
                    </button>
                </div>

                {!selectedPetType ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <button
                            onClick={() => onSelectPetType('familiar')}
                            style={{
                                padding: '16px',
                                background: 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '8px',
                                color: 'var(--text-primary, #fff)',
                                cursor: 'pointer',
                                textAlign: 'left',
                            }}
                        >
                            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                                {t('pets.familiar') || 'Familiar'}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary, #888)', marginTop: '4px' }}>
                                {t('pets.familiarDesc')}
                            </div>
                        </button>
                        <button
                            data-testid="animal-companion"
                            onClick={() => onSelectPetType('animal-companion')}
                            style={{
                                padding: '16px',
                                background: 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '8px',
                                color: 'var(--text-primary, #fff)',
                                cursor: 'pointer',
                                textAlign: 'left',
                            }}
                        >
                            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                                {t('pets.animalCompanion') || 'Animal Companion'}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary, #888)', marginTop: '4px' }}>
                                {t('pets.animalCompanionDesc')}
                            </div>
                        </button>
                        <button
                            onClick={() => onSelectPetType('eidolon')}
                            style={{
                                padding: '16px',
                                background: 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '8px',
                                color: 'var(--text-primary, #fff)',
                                cursor: 'pointer',
                                textAlign: 'left',
                            }}
                        >
                            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                                {t('pets.eidolon') || 'Eidolon'}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary, #888)', marginTop: '4px' }}>
                                {t('pets.eidolonDesc')}
                            </div>
                        </button>
                        <button
                            onClick={onClose}
                            style={{
                                padding: '12px',
                                background: 'var(--bg-elevated, #1a1a1a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '8px',
                                color: 'var(--text-secondary, #888)',
                                cursor: 'pointer',
                            }}
                        >
                            {t('actions.cancel') || 'Cancel'}
                        </button>
                    </div>
                ) : (
                    <div>
                        <button
                            onClick={() => onSelectPetType(null)}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-secondary, #888)',
                                cursor: 'pointer',
                                marginBottom: '16px',
                                fontSize: '13px',
                            }}
                        >
                            <Icon name="arrow-left" /> {t('actions.cancel') || 'Cancel'}
                        </button>

                        {/* Pet Name Input */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{
                                color: 'var(--text-secondary, #888)',
                                display: 'block',
                                marginBottom: '6px',
                                fontSize: '13px',
                            }}>
                                {t('character.name') || 'Name'}
                            </label>
                            <input
                                type="text"
                                value={newPetName}
                                data-testid="pet-name"
                                onChange={(e) => onNameChange(e.target.value)}
                                placeholder={t('pets.enterName') || 'Enter name...'}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    background: 'var(--bg-secondary, #2a2a2a)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '6px',
                                    color: 'var(--text-primary, #fff)',
                                    fontSize: '14px',
                                    boxSizing: 'border-box',
                                }}
                            />
                        </div>

                        {/* Familiar Ability Selection */}
                        {selectedPetType === 'familiar' && (
                            <div style={{ marginBottom: '16px' }}>
                                {getCustomPets().familiars.length > 0 && (
                                    <label style={{ color: 'var(--text-secondary, #888)', display: 'block', marginBottom: '12px', fontSize: '13px' }}>
                                        {t('customPetUi.specificFamiliar')}{' '}
                                        <select
                                            aria-label={t('customPetUi.specificFamiliar')}
                                            value={customFamiliarId}
                                            onChange={e => {
                                                const def = getCustomFamiliarById(e.target.value);
                                                onCustomFamiliarChange(e.target.value);
                                                onSelectedAbilitiesChange(def ? def.requiredAbilities.slice() : []);
                                            }}
                                            style={{ background: 'var(--bg-secondary, #2a2a2a)', color: 'var(--text-primary, #fff)', border: '1px solid var(--border-primary, #333)', borderRadius: '6px', padding: '4px 8px' }}
                                        >
                                            <option value="">{t('customPetUi.noSpecificFamiliar')}</option>
                                            {getCustomPets().familiars.map(f => (
                                                <option key={f.id} value={f.id}>{language === 'it' && f.nameIt ? f.nameIt : f.name}</option>
                                            ))}
                                        </select>
                                        {(() => {
                                            const def = getCustomFamiliarById(customFamiliarId);
                                            const text = def ? (language === 'it' && def.descriptionIt ? def.descriptionIt : def.description) : '';
                                            return text ? <span style={{ display: 'block', marginTop: '6px', fontSize: '12px' }}>{text}</span> : null;
                                        })()}
                                    </label>
                                )}
                                <label style={{
                                    color: 'var(--text-secondary, #888)',
                                    display: 'block',
                                    marginBottom: '8px',
                                    fontSize: '13px',
                                }}>
                                    {(t('pets.familiar.selectAbilities') || 'Select up to 2 abilities').replace('2', String(familiarLimit))}
                                </label>
                                <FamiliarReservedHint character={character} />
                                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                    {filterAvailableFamiliarAbilities(character, getFamiliarAbilities(), selectedAbilities).map(ability => (
                                        <div
                                            key={ability.id}
                                            onClick={() => onToggleAbility(ability.id)}
                                            style={{
                                                padding: '10px 12px',
                                                marginBottom: '6px',
                                                background: selectedAbilities.includes(ability.id)
                                                    ? 'var(--color-primary, #3b82f6)'
                                                    : 'var(--bg-secondary, #2a2a2a)',
                                                border: '1px solid var(--border-primary, #333)',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                opacity: (!selectedAbilities.includes(ability.id) && !canToggleAbility(character, selectedAbilities, ability.id, familiarLimit, abilityChoices)) ? 0.5 : 1,
                                            }}
                                        >
                                            <div {...selectionRow(selectedAbilities.includes(ability.id), !canToggleAbility(character, selectedAbilities, ability.id, familiarLimit, abilityChoices))}>
                                                <div style={{
                                                    fontSize: '14px',
                                                    fontWeight: 'bold',
                                                    color: 'var(--text-primary, #fff)',
                                                }}>
                                                    {language === 'it' && ability.nameIt ? ability.nameIt : ability.name}
                                                </div>
                                                <div style={{
                                                    fontSize: '12px',
                                                    color: 'var(--text-secondary, #888)',
                                                    marginTop: '4px',
                                                }}>
                                                    <DegreeOfSuccessText text={language === 'it' && ability.descriptionIt ? ability.descriptionIt : ability.description} targetRolls />
                                                </div>
                                            </div>
                                            <FamiliarAbilityChoices
                                                character={character} abilityId={ability.id} selectedAbilities={selectedAbilities}
                                                choices={abilityChoices} familiarLimit={familiarLimit} onChoicesChange={onAbilityChoicesChange}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Animal Companion Template Selection */}
                        {selectedPetType === 'animal-companion' && (
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{
                                    color: 'var(--text-secondary, #888)',
                                    display: 'block',
                                    marginBottom: '8px',
                                    fontSize: '13px',
                                }}>
                                    {t('pets.animal.companionType') || 'Companion Type'}
                                </label>
                                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                    {getAnimalCompanionTemplates().filter(template => (!template.minLevel || character.level >= template.minLevel) && isCompanionTemplateAvailable(character, template)).map(template => {
                                        const stats = computeAnimalCompanionCombat(template, character.level, 'young', undefined, { proficiencyWithoutLevel });
                                        return (
                                        <div
                                            {...selectionRow(selectedTemplateId === template.id)}
                                            key={template.id}
                                            data-testid={`companion-${template.id}`}
                                            onClick={() => onTemplateChange(template.id)}
                                            style={{
                                                padding: '12px',
                                                marginBottom: '6px',
                                                background: selectedTemplateId === template.id
                                                    ? 'var(--color-primary, #3b82f6)'
                                                    : 'var(--bg-secondary, #2a2a2a)',
                                                border: '1px solid var(--border-primary, #333)',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            <div style={{
                                                fontSize: '14px',
                                                fontWeight: 'bold',
                                                color: 'var(--text-primary, #fff)',
                                            }}>
                                                {language === 'it' ? template.nameIt : template.name}
                                            </div>
                                            <div style={{
                                                fontSize: '12px',
                                                color: 'var(--text-secondary, #888)',
                                                marginTop: '4px',
                                            }}>
                                                {getLocalizedSize(template.size)} • {t('pets.hp')}: {stats.maxHP} • {t('pets.ac')}: {stats.armorClass}
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Eidolon Template Selection */}
                        {selectedPetType === 'eidolon' && (
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ color: 'var(--text-secondary, #888)', display: 'block', marginBottom: '8px', fontSize: '13px' }}>
                                    {t('eidolon.keyAttribute')}{' '}
                                    <select
                                        value={newKeyAttribute}
                                        onChange={e => onKeyAttributeChange(e.target.value as 'str' | 'dex')}
                                        style={{ background: 'var(--bg-secondary, #2a2a2a)', color: 'var(--text-primary, #fff)', border: '1px solid var(--border-primary, #333)', borderRadius: '6px', padding: '4px 8px' }}
                                    >
                                        <option value="str">{t('stats.str')}</option>
                                        <option value="dex">{t('stats.dex')}</option>
                                    </select>
                                </label>
                                <label style={{
                                    color: 'var(--text-secondary, #888)',
                                    display: 'block',
                                    marginBottom: '8px',
                                    fontSize: '13px',
                                }}>
                                    {t('pets.type') || 'Eidolon Type'}
                                </label>
                                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                    {getEidolonTemplates().map(template => (
                                        <div
                                            {...selectionRow(selectedTemplateId === template.id)}
                                            key={template.id}
                                            onClick={() => onTemplateChange(template.id)}
                                            style={{
                                                padding: '12px',
                                                marginBottom: '6px',
                                                background: selectedTemplateId === template.id
                                                    ? 'var(--color-primary, #3b82f6)'
                                                    : 'var(--bg-secondary, #2a2a2a)',
                                                border: '1px solid var(--border-primary, #333)',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            <div style={{
                                                fontSize: '14px',
                                                fontWeight: 'bold',
                                                color: 'var(--text-primary, #fff)',
                                            }}>
                                                {language === 'it' ? template.nameIt : template.name}
                                            </div>
                                            <div style={{
                                                fontSize: '12px',
                                                color: 'var(--text-secondary, #888)',
                                                marginTop: '4px',
                                            }}>
                                                {getLocalizedSize(template.size)} • {t('pets.ac')}: {computeEidolonCombat(template, character.level, {}, { keyAttribute: newKeyAttribute, archetype: getArchetypeEidolon(character), proficiencyWithoutLevel }).armorClass}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {familiarAbilitiesHintKey(selectedPetType, selectedAbilities) && (
                            <p className="pets-form-hint" role="status">{familiarAbilitiesHint(t(FAMILIAR_ABILITIES_HINT_KEY), familiarLimit)}</p>
                        )}

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                onClick={onClose}
                                style={{
                                    flex: 1,
                                    padding: '10px 20px',
                                    background: 'var(--bg-elevated, #1a1a1a)',
                                    color: 'var(--text-primary, #fff)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                }}
                            >
                                {t('actions.cancel') || 'Cancel'}
                            </button>
                            <button
                                data-testid="save-pet"
                                onClick={onConfirm}
                                disabled={!newPetName.trim() || (selectedPetType !== 'familiar' && !selectedTemplateId) || (selectedPetType === 'familiar' && selectedAbilities.length === 0)}
                                style={{
                                    flex: 1,
                                    padding: '10px 20px',
                                    background: 'var(--color-primary, #3b82f6)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    opacity: (!newPetName.trim() || (selectedPetType !== 'familiar' && !selectedTemplateId) || (selectedPetType === 'familiar' && selectedAbilities.length === 0)) ? 0.5 : 1,
                                }}
                            >
                                {t('actions.add') || 'Add'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
