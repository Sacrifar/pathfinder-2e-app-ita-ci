import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, SkillProficiency } from '../../types';
import { getSkillTrainingSlotPicks, getSkillTrainingSlots, skillSlotsOverText, storedSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { recalculateSkills } from '../../utils/recalcAbilitiesSkills';
import { getSpecializationTrainedSkills } from '../../utils/specializationSkills';
import { getClassTrainedSkills } from '../../utils/classTrainedSkills';
import { getBloodlineTrainedSkills } from '../../utils/bloodlineSkills';
import { getSecondClassTrainedSkills } from '../../utils/secondClassSkills';
import { classes, skills as allSkills, backgrounds } from '../../data';

interface SkillTrainingModalProps {
    character: Character;
    onClose: () => void;
    onApply: (trainedSkills: SkillProficiency[], manualSkillTraining: string[], classSkillChoice?: string) => void;
}

export const SkillTrainingModal: React.FC<SkillTrainingModalProps> = ({
    character,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();

    // Get class data
    const selectedClass = useMemo(() =>
        classes.find(c => c.id === character.classId),
        [character.classId]
    );

    const { classSkillSlots, intMod, overlapSlots, totalSlots } = getSkillTrainingSlots(character);

    // Skills already trained by class (automatic)
    const autoTrainedSkills = getClassTrainedSkills(selectedClass, character);

    // Class skill choice (Fighter: Acrobatics or Athletics; Thaumaturge: one of four)
    const classChoiceOptions: string[] = selectedClass?.skillChoices?.options || [];
    const classSkillChoice = character.classSkillChoice || '';
    const skillByName = (name: string) => allSkills.find(s => s.name.toLowerCase() === name.toLowerCase());

    // Get background trained skills to exclude
    let backgroundSkills: string[] = [];
    if (character.backgroundId) {
        const bgData = backgrounds.find(b => b.id === character.backgroundId);
        if (bgData?.trainedSkills) {
            backgroundSkills = bgData.trainedSkills.map((s: string) => s.toLowerCase());
        }
    }

    // Skills trained for free by the specialization (e.g. Swashbuckler style) or sorcerer bloodline, and by the second class (Dual Class)
    const specializationSkills = useMemo(
        () => getSpecializationTrainedSkills(character).concat(getBloodlineTrainedSkills(character, { classOnly: true }), getSecondClassTrainedSkills(character))
            .map(s => s.toLowerCase()),
        [character]
    );

    // Skills trained by any other route (heritage, feats, Lore grants, INT picks...) are not offered either
    const otherTrainedSkills = useMemo(
        () => new Set(recalculateSkills({ ...character, manualSkillTraining: [] }).skills
            .filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase())),
        [character]
    );

    // Get bonus skill to exclude
    const bonusSkill = character.skillIncreases?.[0]?.toLowerCase() || '';

    // Keep plan positions for saving. Only filled boxes count towards the limit.
    const [boxes, setBoxes] = useState(() => getSkillTrainingSlotPicks(character));
    const selectedSkills = boxes.filter(Boolean);

    // Toggle skill selection
    const toggleSkill = (skillName: string) => {
        if (autoTrainedSkills.includes(skillName)) return; // Can't toggle auto-trained

        setBoxes(prev => {
            const index = prev.indexOf(skillName);
            const target = index >= 0 ? index : prev.indexOf('');
            if (target < 0) return prev;
            const next = [...prev];
            next[target] = index >= 0 ? '' : skillName;
            // An over-limit pick takes the freed box, just as in the plan.
            return next.length > totalSlots ? getSkillTrainingSlotPicks({ ...character, manualSkillTraining: next }) : next;
        });
    };

    // Apply the skill selections
    const handleApply = () => {
        // Combine all trained skill names (case-insensitive comparison)
        const allTrainedSkillsLower = [
            ...autoTrainedSkills.map(s => s.toLowerCase()),
            ...backgroundSkills,
            ...selectedSkills.map(s => s.toLowerCase())
        ];

        if (classSkillChoice) {
            allTrainedSkillsLower.push(classSkillChoice.toLowerCase());
        }
        allTrainedSkillsLower.push(...specializationSkills);

        // Include bonus skill if exists
        if (bonusSkill) {
            allTrainedSkillsLower.push(bonusSkill);
        }

        const trainedSkills: SkillProficiency[] = allSkills.filter(skill => skill.id !== 'lore').map(skill => ({
            name: skill.name,
            ability: skill.ability,
            proficiency: allTrainedSkillsLower.includes(skill.name.toLowerCase()) ? 'trained' : 'untrained',
        }));

        // Pass both the calculated skills AND the manual skill training selections
        onApply(trainedSkills, storedSkillTrainingSlots(boxes), classChoiceOptions.length > 0 ? classSkillChoice || undefined : undefined);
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
                                const skillNameLower = skill.name.toLowerCase();
                                const isAutoTrained = autoTrainedSkills.some(classSkill => classSkill.toLowerCase() === skillNameLower) ||
                                    classSkillChoice.toLowerCase() === skillNameLower;
                                const isBackground = backgroundSkills.includes(skillNameLower);
                                const isBonus = skillNameLower === bonusSkill;
                                const isSelected = selectedSkills.includes(skill.name);
                                const isAlreadyTrained = isAutoTrained || isBackground || isBonus || specializationSkills.includes(skillNameLower)
                                    || (!isSelected && otherTrainedSkills.has(skillNameLower));

                                const canSelect = !isAlreadyTrained && (selectedSkills.length < totalSlots || isSelected);

                                return (
                                    <button
                                        key={skill.id}
                                        className={`skill-option ${isSelected ? 'selected' : ''} ${isAlreadyTrained ? 'fixed' : ''} ${!canSelect && !isAlreadyTrained ? 'disabled' : ''}`}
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
