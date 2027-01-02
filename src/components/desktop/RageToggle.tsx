import React, { useState } from 'react';
import type { Character } from '../../types';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { startRaging, stopRaging, hasActiveRageState, getRageInstinct, hasOptionalInstinctRage, setInstinctEmpowered, getRageBlocker } from '../../utils/barbarianRage';
import { getAnimalChoice } from '../../utils/barbarianAnimalInstinct';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { PlanChoiceModal } from './PlanChoiceModal';
import { RageTempHpLockNotice } from './RageTempHpLockNotice';
import { AnimalisticBrutalityChoice } from './AnimalisticBrutalityChoice';
import { rageEntry } from './rageEntry';
import '../../styles/rage-toggle.css';

/** Label of the instinct's optional rage choice (raises rage damage for this Rage) */
const EMPOWERED_LABEL: Record<string, { en: string; it: string }> = {
    elemental: { en: 'Elemental Evolution type', it: 'Tipo di Evoluzione Elementale' },
    dragon: { en: 'Draconic rage', it: 'Furia draconica' },
    spirit: { en: 'Spirit rage', it: 'Furia spirituale' },
    giant: { en: 'Larger weapon', it: 'Arma più grande' },
    decay: { en: 'Rotting rage (damage at end of turn)', it: 'Furia putrescente (danno a fine turno)' },
    ligneous: { en: 'Wooden rage (Speed -10 ft)', it: 'Furia lignea (Velocità -3 m)' },
    superstition: { en: 'Target seen casting a spell', it: 'Bersaglio visto lanciare un incantesimo' },
};

/** Rage on/off toggle for Barbarians (Rage has no daily limit in PF2e). */
export const RageToggle: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const [animalChoice, setAnimalChoice] = useState<PlanChoice | null>(null);
    const raging = hasActiveRageState(character);
    const rounds = character.activeRage?.roundsRemaining;
    const instinct = getRageInstinct(character);
    const empoweredLabel = raging && instinct && hasOptionalInstinctRage(character) ? EMPOWERED_LABEL[instinct] : undefined;
    // The class has a plan slot. Instinct Ability uses the same saved choice in the Barbarian window.
    const animalMissing = raging && instinct === 'animal' && !getAnimalChoice(character);
    const animalInPlan = animalMissing && getRageInstinct(character, 'class') === 'animal';
    const openAnimalChoice = () => setAnimalChoice(getFeaturePlanChoices(character, { t, language, getName }).find(s => s.id === 'barbarian-animal') ?? null);
    return (
        <div className="rage-controls rage-toggle" style={{ margin: '8px 0' }}>
            <button
                className={raging ? 'btn-secondary' : 'btn-primary rage-start-btn'}
                disabled={!raging && !!getRageBlocker(character)}
                onClick={() => onCharacterUpdate(raging ? stopRaging(character) : startRaging(character, rageEntry(character, t)))}
            >
                {raging
                    ? (language === 'it' ? 'Termina Furia' : 'Stop Rage')
                    : (language === 'it' ? 'Entra in Furia' : 'Rage')}
            </button>
            {raging && <span style={{ marginLeft: 8 }}>{language === 'it' ? 'FURIANDO!' : 'RAGING!'}</span>}
            {raging && rounds !== undefined && (
                <span style={{ marginLeft: 8 }}>
                    {language === 'it' ? `${rounds} round rimasti` : `${rounds} rounds left`}
                </span>
            )}
            {empoweredLabel && (
                <label style={{ marginLeft: 8 }}>
                    <input
                        type="checkbox"
                        checked={!!character.activeRage?.instinctEmpowered}
                        onChange={e => onCharacterUpdate(setInstinctEmpowered(character, e.target.checked))}
                    />{' '}
                    {language === 'it' ? empoweredLabel.it : empoweredLabel.en}
                </label>
            )}
            <RageTempHpLockNotice character={character} onCharacterUpdate={onCharacterUpdate} />
            <AnimalisticBrutalityChoice character={character} onCharacterUpdate={onCharacterUpdate} />
            {animalMissing && (
                <div className="rage-animal-missing" role="alert">
                    <span>{t('barbarian.animalMissing')}</span>{' '}
                    {animalInPlan && <button type="button" className="btn-secondary" onClick={openAnimalChoice}>{t('barbarian.animalChoose')}</button>}
                </div>
            )}
            {animalChoice && <PlanChoiceModal key={animalChoice.id} choice={animalChoice} character={character} onCharacterUpdate={onCharacterUpdate} onClose={() => setAnimalChoice(null)} />}
        </div>
    );
};

export default RageToggle;
