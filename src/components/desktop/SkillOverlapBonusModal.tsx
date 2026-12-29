import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { skills } from '../../data';
import { abilityShortLabel } from '../../utils/customPackLabels';
import type { SkillProficiency } from '../../types';

interface SkillOverlapBonusModalProps {
    onClose: () => void;
    onSelect: (skillName: string) => void;
    currentSkills: SkillProficiency[];
    overlappingSkill: string;
}

export const SkillOverlapBonusModal: React.FC<SkillOverlapBonusModalProps> = ({
    onClose,
    onSelect,
    currentSkills,
    overlappingSkill,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [selectedSkill, setSelectedSkill] = useState<string>('');

    // Get skills that are NOT already trained (excluding the overlapping one)
    const availableSkills = useMemo(() => {
        return skills.filter(skill => {
            const skillLower = skill.name.toLowerCase();
            // Exclude skills that are already trained
            const isAlreadyTrained = currentSkills.some(
                s => s.name.toLowerCase() === skillLower && s.proficiency !== 'untrained'
            );
            // Exclude the overlapping skill (which caused this modal)
            const isOverlapping = skillLower === overlappingSkill.toLowerCase();
            // "Lore" is a category label, not a character skill
            return !isAlreadyTrained && !isOverlapping && skill.id !== 'lore';
        });
    }, [currentSkills, overlappingSkill]);

    const handleSelect = () => {
        if (selectedSkill) {
            onSelect(selectedSkill);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal skill-overlap-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.skillOverlapBonus') || 'Skill Overlap Bonus'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="modal-content">
                    <p className="overlap-description">
                        {t('builder.skillOverlapDescription').replace('{skill}', overlappingSkill)}
                    </p>

                    <div className="skills-grid">
                        {availableSkills.map(skill => (
                            <div
                                {...selectionRow(selectedSkill === skill.name)}
                                key={skill.id}
                                className={`skill-option ${selectedSkill === skill.name ? 'selected' : ''}`}
                                onClick={() => setSelectedSkill(skill.name)}
                            >
                                <span className="skill-name">{language === 'it' && skill.nameIt ? skill.nameIt : skill.name}</span>
                                <span className="skill-ability">({abilityShortLabel(t, skill.ability)})</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="secondary-btn" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button
                        className="primary-btn"
                        onClick={handleSelect}
                        disabled={!selectedSkill}
                    >
                        {t('actions.confirm') || 'Confirm'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SkillOverlapBonusModal;
