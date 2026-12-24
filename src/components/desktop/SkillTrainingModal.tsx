import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, SkillProficiency } from '../../types';
import { saveSkillTrainingPicks, skillSlotsOverText } from '../../utils/skillTrainingSlots';
import { buildSkillTraining, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from '../../utils/skillActions';
import { skills as allSkills } from '../../data';

interface SkillTrainingModalProps {
    character: Character;
    onClose: () => void;
    /** `draft`: the whole list after the player's changes, hidden picks included; undefined when nothing was changed */
    onApply: (trainedSkills: SkillProficiency[], manualSkillTraining: string[], classSkillChoice?: string, draft?: string[]) => void;
}

export const SkillTrainingModal: React.FC<SkillTrainingModalProps> = ({
    character,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();

    // The whole list as it will be saved, with the picks another source trains for free; undefined until the player changes it.
    // The boxes are read from it with the sources of now: they can change while the window is open (another device)
    const [draft, setDraft] = useState<string[]>();
    const edited = useMemo(() => (draft ? { ...character, manualSkillTraining: draft } : character), [character, draft]);
    const offer = useMemo(() => getSkillTrainingOffer(edited), [edited]);
    const boxes = offer.initialPicks;
    const { classSkillSlots, intMod, overlapSlots, totalSlots, autoTrainedSkills } = offer;
    const skillByName = (name: string) => allSkills.find(s => s.name.toLowerCase() === name.toLowerCase());

    const selectedSkills = boxes.filter(Boolean);

    // Toggle skill selection
    const toggleSkill = (skillName: string) => {
        setDraft(saveSkillTrainingPicks(edited, toggleSkillPick(offer, boxes, skillName)));
    };

    // Apply the skill selections
    const handleApply = () => {
        const { skills, manualSkillTraining, classSkillChoice } = buildSkillTraining(offer, boxes);
        // Pass both the calculated skills AND the manual skill training selections
        onApply(skills, manualSkillTraining, classSkillChoice, draft);
    };

    const getSkillName = (skill: typeof allSkills[0]) => {
        return language === 'it' ? (skill.nameIt || skill.name) : skill.name;
    };

    const getAbilityLabel = (ability: string) => {
        return t('stats.' + ability.toLowerCase());
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal skill-training-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.skillTraining') || 'Skill Training'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="skill-training-content">
                    {/* Info Section */}
                    <div className="skill-info-section">
                        <div className="skill-info-row">
                            <span className="info-label">{t('builder.classSkillSlots') || 'Class Skill Slots'}:</span>
                            <span className="info-value">{classSkillSlots}</span>
                        </div>
                        <div className="skill-info-row">
                            <span className="info-label">{t('builder.intBonus') || 'INT Bonus'}:</span>
                            <span className="info-value">{intMod >= 0 ? `+${intMod}` : intMod}</span>
                        </div>
                        {overlapSlots > 0 && (
                            <div className="skill-info-row">
                                <span className="info-label">{t('builder.skillOverlapSlots')}:</span>
                                <span className="info-value">+{overlapSlots}</span>
                            </div>
                        )}
                        <div className="skill-info-row total">
                            <span className="info-label">{t('builder.totalSlots') || 'Total Slots'}:</span>
                            <span className="info-value">{totalSlots}</span>
                        </div>
                        <div className={`skill-info-row selected${selectedSkills.length > totalSlots ? ' over' : ''}`}>
                            <span className="info-label">{t('builder.selected') || 'Selected'}:</span>
                            <span className="info-value">{selectedSkills.length}/{totalSlots}</span>
                        </div>
                        {selectedSkills.length > totalSlots && (
                            // The counters are a grid of columns: the notice takes a whole line
                            <div className="skill-info-row" role="status" style={{ gridColumn: '1 / -1' }}>
                                <span className="info-label"><Icon name="warning" /> {skillSlotsOverText(selectedSkills.length - totalSlots, t)}</span>
                            </div>
                        )}
                    </div>

                    {/* Auto-trained skills from class */}
                    {autoTrainedSkills.length > 0 && (
                        <div className="auto-trained-section">
                            <h3>{t('builder.autoTrainedSkills') || 'Class-Trained Skills'}</h3>
                            <div className="auto-trained-list">
                                {autoTrainedSkills.map(skillName => {
                                    const skill = skillByName(skillName);
                                    return (
                                        <div key={skillName} className="skill-chip auto-trained">
                                            <span className="skill-name">{skill ? getSkillName(skill) : skillName}</span>
                                            {skill && <span className="skill-ability">({t('stats.' + skill.ability)})</span>}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <PlanChoiceSummary character={character} ids={['class-skill']} />
                    {/* Skill Selection Grid */}
                    <div className="skill-selection-section">
                        <h3>{t('builder.chooseSkills') || 'Choose Additional Skills'}</h3>
                        <div className="skill-grid">
                            {allSkills.filter(skill => skill.id !== 'lore').map(skill => {
                                const isSelected = selectedSkills.includes(skill.name);
                                const isAlreadyTrained = isSkillAlreadyTrained(offer, skill.name, isSelected);

                                const canSelect = !isAlreadyTrained && (selectedSkills.length < totalSlots || isSelected);

                                return (
                                    <button
                                        key={skill.id}
                                        className={`skill-option ${isSelected ? 'selected' : ''} ${isAlreadyTrained ? 'fixed' : ''} ${!canSelect && !isAlreadyTrained ? 'disabled' : ''}`}
                                        data-testid={`train-${skill.id}`}
                                        onClick={() => !isAlreadyTrained && toggleSkill(skill.name)}
                                        disabled={isAlreadyTrained || (!canSelect && !isSelected)}
                                    >
                                        <span className="skill-name">{getSkillName(skill)}</span>
                                        <span className="skill-ability">{getAbilityLabel(skill.ability)}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel')}
                    </button>
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleApply}
                    >
                        {t('actions.apply')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SkillTrainingModal;
