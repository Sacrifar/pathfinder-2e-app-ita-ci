import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo, useCallback } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, Proficiency } from '../../types';
import { skills as allSkills } from '../../data';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import '../../styles/desktop.css';
import '../../styles/skill-increase.css';

import { getLoreNameIt } from '../../data/translations';
import { savedSkillName } from '../../utils/ancestryBackgroundEffects';

interface SkillIncreaseModalProps {
    character: Character;
    level: number;
    /** Custom skill increase: index of the extra slot of this level (the standard one is not involved) */
    extraIndex?: number;
    onClose: () => void;
    onApply: (skillName: string, newProficiency: Proficiency) => void;
}

const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

// Max proficiency based on level
function getMaxProficiency(level: number): Proficiency {
    if (level >= 15) return 'legendary';
    if (level >= 7) return 'master';
    return 'expert';
}

function getNextProficiency(current: Proficiency): Proficiency | null {
    const idx = PROFICIENCY_ORDER.indexOf(current);
    if (idx < PROFICIENCY_ORDER.length - 1) {
        return PROFICIENCY_ORDER[idx + 1];
    }
    return null;
}

function canIncreaseTo(newProf: Proficiency, level: number): boolean {
    const maxProf = getMaxProficiency(level);
    const maxIdx = PROFICIENCY_ORDER.indexOf(maxProf);
    const newIdx = PROFICIENCY_ORDER.indexOf(newProf);
    return newIdx <= maxIdx;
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
    const [selectedSkill, setSelectedSkill] = useState<string | null>(() => {
        const saved = (extraIndex !== undefined ? character.extraSkillIncreaseChoices?.[level]?.[extraIndex] : character.skillIncreases?.[level]) || null;
        // A Lore saved with its Italian name («Spionaggio Lore») is the row of its English name
        return saved && savedSkillName(saved);
    });

    // Ranks as of just before THIS slot's increase (not the character's final state)
    const ranksBefore = useMemo(
        () => getSkillProficienciesBeforeIncrease(character, level, extraIndex),
        [character, level, extraIndex]
    );

    // Selectable skills: the standard ones (without the generic Lore) plus the character's specific Lore skills
    const selectableSkills = useMemo(() => {
        const base = allSkills.filter(s => s.id !== 'lore');
        const lores = ranksBefore
            .filter(s => /\blore$/i.test(s.name) && !base.some(b => b.name.toLowerCase() === s.name.toLowerCase()))
            .map(s => ({
                id: s.name.toLowerCase(),
                name: s.name,
                nameIt: getLoreNameIt(s.name) ?? s.name,
                ability: s.ability,
            }));
        return [...base, ...lores] as typeof allSkills;
    }, [ranksBefore]);

    const getSkillName = (skill: typeof allSkills[0]) => {
        return language === 'it' ? (skill.nameIt || skill.name) : skill.name;
    };

    const getCurrentProficiency = useCallback((skillName: string): Proficiency => {
        const charSkill = ranksBefore.find(s =>
            s.name.toLowerCase() === skillName.toLowerCase()
        );
        return charSkill?.proficiency || 'untrained';
    }, [ranksBefore]);

    // Filter skills that can be increased
    const increasableSkills = useMemo(() => {
        return selectableSkills.filter(skill => {
            const current = getCurrentProficiency(skill.name);
            if (current === 'legendary') return false;

            const next = getNextProficiency(current);
            if (!next) return false;

            return canIncreaseTo(next, level);
        });
    }, [selectableSkills, level, getCurrentProficiency]);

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
