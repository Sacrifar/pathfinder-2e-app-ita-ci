/**
 * Area damage of a companion card (utils/petAreaDamage.ts): the saving throw with its DC and the damage buttons. No attack roll: with a basic save
 * the failure is the damage, the critical failure doubles it and the success halves it; Field of Roots (not basic) halves on a failure.
 */
import { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import type { Character, EidolonData, Pet } from '../../types/character';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { BREATH_DAMAGE_TYPES, getPetAreaDamage, type PetAreaDamage } from '../../utils/petAreaDamage';
import type { PetCombatStats } from '../../utils/petStats';
import { renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import { localizeSpellDamage } from '../../utils/spellText';
import { DamageFormula, DamageTypeIcon } from './DamageFormula';
import '../../styles/pet-damage-rolls.css';

interface Props {
    character: Character;
    pet: Pet;
    stats: PetCombatStats;
    /** Who signs the rolls (utils/petAttackerName.ts) */
    attacker?: { name: string; nameIt?: string };
    /** Saves the Dragon Breath choices on the eidolon; without it the card has no selectors */
    onBreathChange?: (change: Pick<EidolonData, 'breathDamageType' | 'breathShape'>) => void;
}

type Outcome = 'failure' | 'criticalFailure' | 'success';
const OUTCOME_KEY: Record<Outcome, string> = { failure: 'pets.area.failure', criticalFailure: 'pets.area.criticalFailure', success: 'pets.area.success' };

export function PetAreaDamageRolls({ character, pet, stats, attacker, onBreathChange }: Props) {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const [empowered, setEmpowered] = useState(false);
    const areas = getPetAreaDamage(character, pet, stats, { empowered });
    if (areas.length === 0) return null;
    const lang = language === 'it' ? 'it' : 'en';
    const who = attacker?.name.trim() ? [{ en: attacker.name, it: attacker.nameIt || attacker.name }, { s: ' - ' }] : [];

    const roll = (area: PetAreaDamage, outcome: Outcome) => {
        const labelParts: RollLabelPart[] = [...who, area.name, { s: ': ' }, { k: OUTCOME_KEY[outcome] },
            { s: ' (' }, { en: area.damageType, it: localizeSpellDamage(area.damageType, 'it') }, { s: ')' }];
        // Basic save: ×2 on a critical failure, half on a success. Not basic: half on a failure, the whole damage on a critical failure
        const plan = area.basic && outcome === 'criticalFailure' ? planMultipliedRoll(area.formula, 2) : undefined;
        const halved = area.basic ? outcome === 'success' : outcome === 'failure';
        rollDice(plan ? plan.formula : area.formula, renderRollLabel(labelParts, t, language), {
            labelParts, damage: true, element: area.damageType,
            ...(halved ? { halved: true } : {}), ...(plan ? { isCrit: true, multiply: plan } : {}),
        });
    };

    const buttonText = (area: PetAreaDamage, outcome: Outcome): string => {
        const name = t(OUTCOME_KEY[outcome]);
        if (outcome === 'success') return `${name} (½)`;
        if (outcome === 'criticalFailure') return area.basic ? `${name} (×2)` : `${name} (${area.formula})`;
        return area.basic ? `${name} (${area.formula})` : `${name} (½)`;
    };

    const saveKey = (area: PetAreaDamage): string => (area.save === 'will' ? 'pets.area.basicWill' : area.basic ? 'pets.area.basicReflex' : 'pets.area.reflex');

    return (
        <div className="pet-area-damage">
            <h4 className="pet-area-damage-title">{t('pets.area.title')}</h4>
            {areas.map(area => (
                <div key={area.id} className="pet-area-damage-row" role="group" aria-label={area.name[lang]}>
                    <div className="pet-area-damage-name">{area.name[lang]}</div>
                    <div>
                        <DamageFormula text={area.formula} language={language} /> <DamageTypeIcon type={area.damageType} language={language} />
                        {' • '}{t(saveKey(area))}{area.dc !== undefined ? `, ${t('ui.dcShort')} ${area.dc}` : ''}
                    </div>
                    <div>{area.detail[lang]}</div>
                    {area.breath && onBreathChange && (
                        <div className="pet-area-damage-options">
                            <label>
                                {t('pets.area.breathType')}{' '}
                                <select value={area.damageType} onChange={e => onBreathChange({ breathDamageType: e.target.value })}>
                                    {BREATH_DAMAGE_TYPES.map(type => <option key={type} value={type}>{localizeSpellDamage(type, language)}</option>)}
                                </select>
                            </label>
                            <label>
                                {t('pets.area.breathShape')}{' '}
                                <select value={(pet.data as EidolonData).breathShape ?? 'cone'} onChange={e => onBreathChange({ breathShape: e.target.value === 'line' ? 'line' : 'cone' })}>
                                    <option value="cone">{t('pets.area.cone')}</option>
                                    <option value="line">{t('pets.area.line')}</option>
                                </select>
                            </label>
                        </div>
                    )}
                    {area.canEmpower && (
                        <div className="pet-area-damage-options">
                            <label>
                                <input type="checkbox" checked={empowered} onChange={e => setEmpowered(e.target.checked)} />
                                {t('pets.area.empower')}
                            </label>
                        </div>
                    )}
                    <div className="pet-area-damage-buttons">
                        {(area.basic ? ['failure', 'criticalFailure', 'success'] as const : ['failure', 'criticalFailure'] as const).map(outcome => (
                            <button key={outcome} type="button" className="pet-damage-roll" onClick={() => roll(area, outcome)}>
                                {buttonText(area, outcome)}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
