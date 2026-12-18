import { Icon } from '../common/Icon';
import { choiceTestId } from '../../utils/choiceTestId';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, Proficiency } from '../../types';
import { skills as allSkills } from '../../data';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { getIncreasableSkills, getMaxProficiency, getNextProficiency, getSavedSkillIncrease, getSkillRank } from '../../utils/skillActions';
import '../../styles/desktop.css';
import '../../styles/skill-increase.css';

interface SkillIncreaseModalProps {
    character: Character;
    level: number;
    /** Custom skill increase: index of the extra slot of this level (the standard one is not involved) */
    extraIndex?: number;
    onClose: () => void;
    onApply: (skillName: string, newProficiency: Proficiency) => void;
}

export const SkillIncreaseModal: React.FC<SkillIncreaseModalProps> = ({
    character,
    level,
    extraIndex,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    // Pre-select the skill already picked for this slot (re-opening an earlier increase)
    const [selectedSkill, setSelectedSkill] = useState<string | null>(() => getSavedSkillIncrease(character, level, extraIndex));

    // Ranks as of just before THIS slot's increase (not the character's final state)
    const ranksBefore = useMemo(
        () => getSkillProficienciesBeforeIncrease(character, level, extraIndex),
        [character, level, extraIndex]
    );

    const getSkillName = (skill: typeof allSkills[0]) => {
        return language === 'it' ? (skill.nameIt || skill.name) : skill.name;
    };

    const getCurrentProficiency = (skillName: string): Proficiency => getSkillRank(ranksBefore, skillName);

    // Skills that can be increased (standard ones plus the character's specific Lore skills)
    const increasableSkills = useMemo(() => getIncreasableSkills(ranksBefore, level), [ranksBefore, level]);

    const handleApply = () => {
        if (selectedSkill) {
            const current = getCurrentProficiency(selectedSkill);
            const next = getNextProficiency(current);
            if (next) {
                onApply(selectedSkill, next);
                onClose();
            }
        }
    };

    const getProficiencyLabel = (prof: Proficiency): string => {
        const labels: Record<Proficiency, { en: string; it: string }> = {
            'untrained': { en: 'Untrained', it: 'Non Addestrato' },
            'trained': { en: 'Trained', it: 'Addestrato' },
            'expert': { en: 'Expert', it: 'Esperto' },
            'master': { en: 'Master', it: 'Maestro' },
            'legendary': { en: 'Legendary', it: 'Leggendario' },
        };
        return language === 'it' ? labels[prof].it : labels[prof].en;
    };

    const maxProf = getMaxProficiency(level);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal skill-increase-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>
                        {extraIndex !== undefined ? (t('builder.skillIncreaseCustom') || 'Skill Increase (Custom)') : (t('builder.skillIncrease') || 'Skill Increase')} - {t('builder.level') || 'Level'} {level}
                    </h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="skill-increase-content">
                    <div className="skill-increase-info">
                        <p>
                            {language === 'it'
                                ? `Scegli un'abilità da migliorare. Max livello a ${level}: ${getProficiencyLabel(maxProf)}`
                                : `Choose a skill to improve. Max rank at level ${level}: ${getProficiencyLabel(maxProf)}`
                            }
                        </p>
                    </div>

                    <div className="skill-increase-list">
                        {increasableSkills.map(skill => {
                            const current = getCurrentProficiency(skill.name);
                            const next = getNextProficiency(current);
                            const isSelected = selectedSkill === skill.name;

                            return (
                                <button
                                    key={skill.id}
                                    className={`skill-increase-option ${isSelected ? 'selected' : ''}`}
                                    data-testid={`skill-${choiceTestId(skill.id)}`}
                                    onClick={() => setSelectedSkill(skill.name)}
                                >
                                    <span className="skill-increase-name">{getSkillName(skill)}</span>
                                    <span className="skill-increase-progression">
                                        <span className={`prof-badge ${current}`}>
                                            {getProficiencyLabel(current)}
                                        </span>
                                        <span className="arrow">→</span>
                                        <span className={`prof-badge ${next}`}>
                                            {next && getProficiencyLabel(next)}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel')}
                    </button>
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleApply}
                        disabled={!selectedSkill}
                    >
                        {t('actions.apply')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SkillIncreaseModal;
