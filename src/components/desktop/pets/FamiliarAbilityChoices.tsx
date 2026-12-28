import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character } from '../../../types/character';
import { computeFamiliarEffects, FAMILIAR_CHOICES, familiarChoiceValues } from '../../../utils/familiarEffects';
import { toggleFamiliarChoice } from '../../../utils/leshyFamiliar';
import { familiarChoiceLabel } from './familiarLabels';
import '../../../styles/familiar-abilities.css';

interface FamiliarAbilityChoicesProps {
    character: Character;
    abilityId: string;
    selectedAbilities: string[];
    choices: Record<string, string[]>;
    familiarLimit: number;
    onChoicesChange: (choices: Record<string, string[]>) => void;
}

/** Le caselle di un'abilità che chiede una scelta (Abile, Resistenza, Movimento Rapido, Elementale, Evitamento Danni), sotto la riga selezionata */
export const FamiliarAbilityChoices: React.FC<FamiliarAbilityChoicesProps> = ({
    character, abilityId, selectedAbilities, choices, familiarLimit, onChoicesChange,
}) => {
    const { t, language } = useLanguage();
    const choice = FAMILIAR_CHOICES[abilityId];
    if (!choice || !selectedAbilities.includes(abilityId)) return null;
    const current = familiarChoiceValues(choices, abilityId);
    // Movimento Rapido aumenta solo una Velocità che il famiglio ha
    const speeds = choice.kind === 'speed' ? computeFamiliarEffects({ selectedAbilities, abilityChoices: {} }, character).speeds : undefined;
    const options = speeds ? choice.options.filter(o => o in speeds) : choice.options;

    return (
        // Il clic sulle caselle non deve togliere l'abilità dalla scelta (la riga intera è cliccabile)
        <div className="familiar-choices" onClick={e => e.stopPropagation()}>
            {options.map(value => {
                const checked = current.includes(value);
                const blocked = !checked && choice.max > 1
                    && toggleFamiliarChoice(character, selectedAbilities, choices, abilityId, value, familiarLimit) === choices;
                return (
                    <label key={value} className={blocked ? 'familiar-choice-full' : undefined}>
                        <input
                            type="checkbox"
                            checked={checked}
                            disabled={blocked}
                            onChange={() => onChoicesChange(toggleFamiliarChoice(character, selectedAbilities, choices, abilityId, value, familiarLimit))}
                        />
                        {familiarChoiceLabel(choice.kind, value, language, t)}
                    </label>
                );
            })}
        </div>
    );
};
