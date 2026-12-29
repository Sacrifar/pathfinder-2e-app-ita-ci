import { matchesText } from '../../utils/searchText';
import { Icon } from '../common/Icon';
import { choiceTestId } from '../../utils/choiceTestId';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, Proficiency } from '../../types';
import { skills as allSkills } from '../../data';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { canApplySkillIncrease, getIncreasableSkills, getMaxProficiency, getNextProficiency, getSavedSkillIncrease, getSkillRank, offeredSkillIncrease } from '../../utils/skillActions';
import { getLoreIncrease, getNewLoreNames, getPickedLoreIncrease, getSavedLoreIncrease, isSameLore, newLoreRows } from '../../utils/loreIncreases';
import { loreKey } from '../../utils/loreSources';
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
    const [tab, setTab] = useState<'skills' | 'lore'>('skills');
    const [loreInput, setLoreInput] = useState('');
    const [loreError, setLoreError] = useState('');
    const listRef = useRef<HTMLDivElement>(null);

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

    // Only what the player does here is kept: the skill picked (undefined until then) and the Lores written. Which rows they are is
    // read with the ranks of now: the source of a Lore can come or go while the window is open (another device)
    const [picked, setPicked] = useState<string>();
    const [writtenLores, setWrittenLores] = useState<string[]>([]);
    const { selectedSkill, newLores } = useMemo(() => {
        const savedName = getSavedSkillIncrease(character, level, extraIndex);
        // Pre-select the skill already picked for this slot (re-opening an earlier increase)
        const savedLore = getSavedLoreIncrease(savedName, ranksBefore, level);
        const current = (name: string) => (savedLore && loreKey(name) === loreKey(savedLore.name) ? savedLore
            : getPickedLoreIncrease(name, ranksBefore, level, language));
        // Lores the character does not have, kept in view while the window is open: the one this slot trained, the ones written here
        const kept: string[] = savedLore?.isNew ? [savedLore.name] : [];
        /** The row of a new Lore: the one already in view for it, however the source that went away wrote its name */
        const keep = (name: string) => {
            const row = kept.find(lore => isSameLore(lore, name, language));
            if (!row) kept.push(name);
            return row ?? name;
        };
        for (const lore of writtenLores.map(current)) if (lore?.isNew) keep(lore.name);
        const lore = picked === undefined ? savedLore : current(picked);
        if (!lore?.isNew) return { selectedSkill: lore?.name ?? picked ?? savedName, newLores: kept };
        // The pick was a row of the sheet and its source is gone: if the known Lores do not list it, it stays in view as a new one
        const known = getNewLoreNames(ranksBefore, language, kept).find(name => loreKey(name) === loreKey(lore.name));
        return { selectedSkill: known ?? keep(lore.name), newLores: kept };
    }, [character, level, extraIndex, ranksBefore, language, picked, writtenLores]);
    const knownLores = useMemo(() => newLoreRows(getNewLoreNames(ranksBefore, language, newLores)), [ranksBefore, language, newLores]);

    // The offered row of the pick, whatever case it was saved in (a Lore of an imported sheet)
    const offered = [...increasableSkills, ...newLoreRows(newLores), ...knownLores];
    const chosen = offeredSkillIncrease(offered, selectedSkill);
    // A text still to be chosen filters the list and can hide the pick: «Apply» saves only what is in view
    const query = loreInput.trim().toLowerCase();
    const canApply = !query && canApplySkillIncrease(offered, selectedSkill);

    // Skills: what the character can raise, and the new Lore picked. Lores: theirs first, then the known ones, filtered by the text.
    // In both the pick is in view, also when it is of the other tab
    const rows = tab === 'skills'
        ? offered.filter(skill => !knownLores.includes(skill) || skill === chosen)
        : [
            ...(chosen && !query && !/\blore$/i.test(chosen.name) ? [chosen] : []),
            ...increasableSkills.filter(skill => /\blore$/i.test(skill.name)),
            ...newLoreRows(newLores),
            ...[...knownLores].sort((a, b) => getSkillName(a).localeCompare(getSkillName(b), language)),
        ].filter(skill => !query || matchesText(skill.name, query) || matchesText(getSkillName(skill), query));

    // The pick of a written name can be far down the list
    const filtered = !!query;
    useEffect(() => {
        listRef.current?.querySelector('.selected')?.scrollIntoView?.({ block: 'nearest' });
    }, [tab, writtenLores, filtered]);

    const changeLoreInput = (text: string) => {
        setLoreInput(text);
        setLoreError('');
    };

    const chooseLore = () => {
        const pick = getLoreIncrease(loreInput, ranksBefore, level, language);
        if ('refused' in pick) {
            setLoreError(t(`skillIncreaseModal.refused.${pick.refused}`));
            return;
        }
        // Written twice in two ways: the row already there
        const name = (pick.isNew && newLores.find(lore => isSameLore(lore, pick.name, language))) || pick.name;
        setPicked(name);
        setWrittenLores(prev => (pick.isNew && !prev.includes(name) ? [...prev, name] : [...prev]));
        changeLoreInput('');
    };

    const handleApply = () => {
        if (chosen && canApply) {
            const current = getCurrentProficiency(chosen.name);
            const next = getNextProficiency(current);
            if (next) {
                onApply(chosen.name, next);
                onClose();
            }
        }
    };

    const getProficiencyLabel = (prof: Proficiency): string => {
        const labels: Record<Proficiency, { en: string; it: string }> = {
            'untrained': { en: 'Untrained', it: 'Senza addestramento' },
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
                                ? `Scegli un'abilità da migliorare. Grado massimo al livello ${level}: ${getProficiencyLabel(maxProf)}`
                                : `Choose a skill to improve. Max rank at level ${level}: ${getProficiencyLabel(maxProf)}`
                            }
                        </p>
                    </div>

                    <div role="tablist" className="type-tabs skill-increase-tabs">
                        {(['skills', 'lore'] as const).map(id => (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={tab === id}
                                className={`type-tab ${tab === id ? 'active' : ''}`}
                                data-testid={`skill-increase-tab-${id}`}
                                onClick={() => { setTab(id); if (id !== tab) changeLoreInput(''); }}
                            >
                                {t(id === 'skills' ? 'intBonusModal.tabSkills' : 'intBonusModal.tabLore')}
                            </button>
                        ))}
                    </div>

                    {tab === 'lore' && (
                        <div className="skill-increase-lore">
                            <input
                                type="text"
                                value={loreInput}
                                placeholder={t('skillIncreaseModal.lorePlaceholder')}
                                aria-label={t('skillIncreaseModal.loreInput')}
                                data-testid="skill-increase-lore-input"
                                onChange={e => changeLoreInput(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key !== 'Enter' || !loreInput.trim()) return;
                                    e.preventDefault();
                                    chooseLore();
                                }}
                            />
                            <button
                                type="button"
                                className="modal-btn modal-btn-secondary"
                                data-testid="skill-increase-lore-add"
                                onClick={chooseLore}
                                disabled={!loreInput.trim()}
                            >
                                {t('skillIncreaseModal.loreAdd')}
                            </button>
                            {loreError && <p role="alert" className="skill-increase-lore-error">{loreError}</p>}
                        </div>
                    )}

                    <div className="skill-increase-list" ref={listRef}>
                        {tab === 'lore' && rows.length === 0 && !loreError && <p className="skill-increase-empty">{t('skillIncreaseModal.loreNotFound')}</p>}
                        {rows.map(skill => {
                            const current = getCurrentProficiency(skill.name);
                            const next = getNextProficiency(current);
                            const isSelected = chosen?.name === skill.name;

                            return (
                                <button
                                    key={skill.id}
                                    className={`skill-increase-option ${isSelected ? 'selected' : ''}`}
                                    aria-pressed={isSelected}
                                    data-testid={`skill-${choiceTestId(skill.id)}`}
                                    onClick={() => { setPicked(skill.name); changeLoreInput(''); }}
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
                        disabled={!canApply}
                    >
                        {t('actions.apply')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SkillIncreaseModal;
