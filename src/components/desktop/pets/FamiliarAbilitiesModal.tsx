import { selectionRow } from '../selectionRow';
import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { DegreeOfSuccessText } from '../../common/DegreeOfSuccessText';
import type { Character, FamiliarData, Pet } from '../../../types/character';
import { getFamiliarAbilities } from '../../../data/pets';
import { canToggleAbility, countLimitedAbilities, filterAvailableFamiliarAbilities, mergeFamiliarAbilities } from '../../../utils/leshyFamiliar';
import { FAMILIAR_ABILITIES_HINT_KEY, familiarAbilitiesHint, familiarAbilitiesHintKey } from '../petsPanelLogic';
import { FamiliarAbilityChoices } from './FamiliarAbilityChoices';
import { FamiliarReservedHint } from './FamiliarReservedHint';

interface FamiliarAbilitiesModalProps {
    character: Character;
    /** Il famiglio che si sta modificando */
    pet: Pet;
    familiarLimit: number;
    selectedAbilities: string[];
    onSelectedAbilitiesChange: (abilities: string[]) => void;
    abilityChoices: Record<string, string[]>;
    onAbilityChoicesChange: (choices: Record<string, string[]>) => void;
    onClose: () => void;
    onSave: () => void;
}

/** Modale «Capacita' del famiglio» di PetsPanel (lotto C5b, estratta senza cambiare il markup) */
export const FamiliarAbilitiesModal: React.FC<FamiliarAbilitiesModalProps> = ({
    character, pet, familiarLimit, selectedAbilities, onSelectedAbilitiesChange, abilityChoices, onAbilityChoicesChange, onClose, onSave,
}) => {
    const { t, language } = useLanguage();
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
                <h3 style={{
                    margin: '0 0 20px 0',
                    color: 'var(--text-primary, #fff)',
                }}>
                    {t('pets.familiar.abilities') || 'Familiar Abilities'}
                </h3>

                <div style={{ marginBottom: '16px' }}>
                    <div style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary, #888)',
                        marginBottom: '8px',
                    }}>
                        {(t('pets.familiar.selectAbilities') || 'Select up to 2 abilities').replace('2', String(familiarLimit))} ({countLimitedAbilities(selectedAbilities, abilityChoices)}/{familiarLimit})
                    </div>
                    <FamiliarReservedHint character={character} />
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {filterAvailableFamiliarAbilities(character, mergeFamiliarAbilities((pet.data as FamiliarData).abilities, getFamiliarAbilities()), selectedAbilities).map(ability => (
                            <div
                                key={ability.id}
                                onClick={() => {
                                    if (selectedAbilities.includes(ability.id)) {
                                        onSelectedAbilitiesChange(selectedAbilities.filter(id => id !== ability.id));
                                    } else if (canToggleAbility(character, selectedAbilities, ability.id, familiarLimit, abilityChoices)) {
                                        onAbilityChoicesChange({ ...abilityChoices, [ability.id]: [] });
                                        onSelectedAbilitiesChange([...selectedAbilities, ability.id]);
                                    }
                                }}
                                style={{
                                    padding: '12px',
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
                                <div className="familiar-ability-option" {...selectionRow(selectedAbilities.includes(ability.id), !canToggleAbility(character, selectedAbilities, ability.id, familiarLimit, abilityChoices))}>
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

                {familiarAbilitiesHintKey('familiar', selectedAbilities) && (
                    <p className="pets-form-hint" role="status">{familiarAbilitiesHint(t(FAMILIAR_ABILITIES_HINT_KEY), familiarLimit)}</p>
                )}

                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        data-modal-close
                        onClick={() => {
                            onClose();
                            onSelectedAbilitiesChange([]);
                        }}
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
                        onClick={onSave}
                        disabled={selectedAbilities.length === 0}
                        style={{
                            flex: 1,
                            padding: '10px 20px',
                            background: 'var(--color-primary, #3b82f6)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            opacity: selectedAbilities.length === 0 ? 0.5 : 1,
                        }}
                    >
                        {t('actions.apply') || 'Apply'}
                    </button>
                </div>
            </div>
        </div>
    );
};
