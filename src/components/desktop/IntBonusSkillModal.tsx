import { matchesText } from '../../utils/searchText';
import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { choiceTestId } from '../../utils/choiceTestId';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character } from '../../types';
import { skills as skillsData } from '../../data';
import { getIntBonusSkillSlots } from '../../utils/recalcAbilitiesSkills';
import { getKnownLoreNames, getLoreLabel } from '../../utils/knownLore';
import { countPreviousIntBonusPicks, getIntBonusPickCollisions, getIntBonusUnavailableSkills, normalizeIntBonusPick, type IntBonusSkillEdit } from '../../utils/intBonusSkills';
import { abilityShortLabel } from '../../utils/customPackLabels';
import { getLatestCharacter, sameCharacterContent } from '../../utils/characterStorage';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { shouldAdoptStoredCopy } from '../../utils/storedCopyAdoption';

interface IntBonusSkillModalProps {
    character: Character;
    level?: number; // The level at which INT bonus skills are being selected
    onClose: () => void;
    onApply: (edit: IntBonusSkillEdit) => void;
}

export const IntBonusSkillModal: React.FC<IntBonusSkillModalProps> = ({
    character,
    level,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [opened] = useState(() => ({ id: character.id, level, choices: JSON.stringify(character.intBonusSkills ?? {}) }));
    const [changed, setChanged] = useState(false);
    const [selectedSkills, setSelectedSkills] = useState<string[]>(
        level ? (character.intBonusSkills?.[level] || []).map(normalizeIntBonusPick).filter(Boolean) : []
    );
    const [loreInput, setLoreInput] = useState('');
    const [loreError, setLoreError] = useState(false);
    const [tab, setTab] = useState<'skills' | 'lore'>('skills');
    const [loreSearch, setLoreSearch] = useState('');

    // Calculate how many INT bonus skills are available at this specific level
    const calculateAvailableSlots = () => {
        if (!level) return 0;

        // Skills paid by the INT modifier gain at this level (a half boost at 18+ gives none)
        return getIntBonusSkillSlots(character, level);
    };

    const totalSlots = calculateAvailableSlots();

    // Count how many INT bonus skills have been selected from all previous levels
    const previouslySelectedCount = countPreviousIntBonusPicks(character.intBonusSkills, level || 0);

    // Skills already trained by any route (class, background, feats, increases, other INT picks...) cannot be picked
    const unavailable = useMemo(
        () => (level ? getIntBonusUnavailableSkills(character, level) : new Set<string>()),
        [character, level]
    );

    // Selectable base skills: the generic "Lore" label is replaced by the named Lore input below
    const selectableSkills = useMemo(
        () => skillsData.filter(skill => skill.id !== 'lore'
            && (!unavailable.has(skill.name.toLowerCase()) || selectedSkills.includes(skill.name))),
        [unavailable, selectedSkills]
    );

    const baseSkillNames = useMemo(() => new Set(skillsData.map(s => s.name.toLowerCase())), []);
    // Named Lores picked in this session
    const selectedLores = selectedSkills.filter(s => !baseSkillNames.has(s.toLowerCase()));

    // Lore tab: picked Lores first, then every known Lore (A-Z by shown name); Lores the character already
    // has by other routes are shown disabled
    const loreRows = useMemo(() => {
        const query = loreSearch.trim().toLowerCase();
        const names = new Set(getKnownLoreNames());
        selectedLores.forEach(l => names.add(l));
        return [...names]
            .map(name => ({
                name,
                label: getLoreLabel(name, language),
                isSelected: selectedSkills.includes(name),
                isOwned: unavailable.has(name.toLowerCase()) && !selectedSkills.includes(name),
            }))
            .filter(r => !query || matchesText(r.name, query) || matchesText(r.label, query))
            .sort((a, b) => Number(b.isSelected) - Number(a.isSelected) || a.label.localeCompare(b.label, language));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loreSearch, language, unavailable, selectedSkills]);

    const toggleSkillName =(skillName: string) => {
        if (selectedSkills.includes(skillName)) {
            setSelectedSkills(prev => prev.filter(s => s !== skillName));
        } else if (selectedSkills.length < totalSlots) {
            setSelectedSkills(prev => [...prev, skillName]);
        }
    };

    const toggleSkill = (skillId: string) => {
        const skillName = skillsData.find(s => s.id === skillId)?.name;
        if (skillName) toggleSkillName(skillName);
    };

    const addLore = () => {
        const name = normalizeIntBonusPick(loreInput);
        if (!name || baseSkillNames.has(name.toLowerCase())) return;
        if (unavailable.has(name.toLowerCase())) {
            setLoreError(true);
            return;
        }
        setLoreError(false);
        if (selectedSkills.some(s => s.toLowerCase() === name.toLowerCase()) || selectedSkills.length >= totalSlots) return;
        setSelectedSkills(prev => [...prev, name]);
        setLoreInput('');
    };

    const handleApply = () => {
        if (!level) return;
        // A storage event can still be queued when the player presses Apply.
        const latest = getLatestCharacter(character.id);
        const differs = (c: Character) => JSON.stringify(c.intBonusSkills ?? {}) !== opened.choices;
        if (opened.id !== character.id || opened.level !== level || differs(character) || (latest && differs(latest))) {
            setChanged(true);
            return;
        }

        // Use the page's adoption rule. A missing timestamp on a legacy save is not a conflict.
        const latestSheet = latest?.updatedAt && shouldAdoptStoredCopy(latest, character, character.id,
            () => !sameCharacterContent(latest, character)) ? prepareStoredCharacter(latest) : undefined;
        // Even an undated save can reveal a conflicting training grant.
        if ((latestSheet && getIntBonusSkillSlots(latestSheet, level) !== selectedSkills.length)
            || (latest && getIntBonusPickCollisions(latestSheet ?? latest, level, selectedSkills).length > 0)) {
            setChanged(true);
            return;
        }

        onApply({ ...character.intBonusSkills, [level]: selectedSkills, ...(latestSheet && { latestSheet }) });
    };

    const conflicts = level ? getIntBonusPickCollisions(character, level, selectedSkills) : [];
    const conflictLabels = selectedSkills.filter(s => conflicts.includes(s.toLowerCase())).map(name => {
        const skill = skillsData.find(s => s.name === name);
        return skill ? (language === 'it' ? skill.nameIt || name : name) : getLoreLabel(name, language);
    });
    const canApply = !changed && totalSlots > 0 && selectedSkills.length === totalSlots
        && !conflicts.length;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{level ? `${t('builder.intBonusSkills') || 'INT Bonus Skills'} (${t('intBonusModal.titleLevel')} ${level})` : t('builder.intBonusSkills') || 'INT Bonus Skills'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-content" style={{ flexDirection: 'column' }}>
                    <div className="selection-info" style={{ padding: '12px', background: 'var(--desktop-bg-secondary)', marginBottom: '12px', flexShrink: 0 }}>
                        <p>
                            {level
                                ? t(totalSlots === 1 ? 'intBonusModal.increasedLevel.one' : 'intBonusModal.increasedLevel').replace('{level}', String(level)).replace('{count}', String(totalSlots))
                                : t(totalSlots === 1 ? 'intBonusModal.increased.one' : 'intBonusModal.increased').replace('{count}', String(totalSlots))
                            }
                        </p>
                        {previouslySelectedCount > 0 && (
                            <p style={{ fontSize: '12px', opacity: 0.8 }}>
                                {t(previouslySelectedCount === 1 ? 'intBonusModal.previous.one' : 'intBonusModal.previous').replace('{count}', String(previouslySelectedCount))
                                }
                            </p>
                        )}
                        <p><strong>{selectedSkills.length} / {totalSlots} {t('builder.selected') || 'selected'}</strong></p>
                        {changed && <p role="alert">{t('intBonusModal.changed')}</p>}
                        {!changed && conflicts.length > 0 && (
                            <p role="alert">{t('intBonusModal.replace').replace('{skills}', conflictLabels.join(', '))}</p>
                        )}
                    </div>

                    <div role="tablist" style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexShrink: 0 }}>
                        {(['skills', 'lore'] as const).map(tabId => (
                            <button
                                key={tabId}
                                role="tab"
                                aria-selected={tab === tabId}
                                className={`modal-btn ${tab === tabId ? 'modal-btn-primary' : 'modal-btn-secondary'}`}
                                style={{ flex: 1 }}
                                data-testid={`int-${tabId}`}
                                onClick={() => setTab(tabId)}
                            >
                                {tabId === 'skills' ? t('intBonusModal.tabSkills') : t('intBonusModal.tabLore')}
                                {tabId === 'lore' && selectedLores.length > 0 ? ` (${selectedLores.length})` : ''}
                            </button>
                        ))}
                    </div>

                    {tab === 'skills' && (
                    <div className="selection-list">
                        {selectableSkills.map(skill => {
                            const isSelected = selectedSkills.includes(skill.name);

                            return (
                                <div
                                    key={skill.id}
                                    {...selectionRow(isSelected)}
                                    className="selection-list-item"
                                    onClick={() => toggleSkill(skill.id)}
                                    style={{
                                        cursor: 'pointer',
                                        opacity: isSelected ? 1 : 0.7,
                                        background: isSelected ? 'var(--desktop-bg-secondary)' : 'transparent'
                                    }}
                                >
                                    <div className="item-name">
                                        <strong>{language === 'it' ? skill.nameIt || skill.name : skill.name}</strong>
                                    </div>
                                    <div className="item-badges">
                                        <span className="badge source">
                                            {abilityShortLabel(t, skill.ability)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    )}

                    {tab === 'lore' && (
                    <>
                    <input
                        type="search"
                        value={loreSearch}
                        placeholder={t('intBonusModal.searchLore')}
                        onChange={e => setLoreSearch(e.target.value)}
                        style={{ marginBottom: '8px', flexShrink: 0 }}
                    />
                    <div className="selection-list">
                        {loreRows.length === 0 && (
                            <p style={{ padding: '12px', opacity: 0.7 }}>{t('intBonusModal.noLoreFound')}</p>
                        )}
                        {loreRows.map(({ name, label, isSelected, isOwned }) => (
                            <div
                                key={name}
                                {...selectionRow(isSelected, isOwned)}
                                className="selection-list-item"
                                data-testid={`lore-${choiceTestId(name)}`}
                                onClick={() => !isOwned && toggleSkillName(name)}
                                style={{
                                    cursor: isOwned ? 'not-allowed' : 'pointer',
                                    opacity: isOwned ? 0.4 : isSelected ? 1 : 0.7,
                                    background: isSelected ? 'var(--desktop-bg-secondary)' : 'transparent'
                                }}
                            >
                                <div className="item-name"><strong>{label}</strong></div>
                                <div className="item-badges">
                                    <span className="badge source">{isOwned ? t('intBonusModal.alreadyTrained') : 'INT'}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="selection-info" style={{ padding: '12px', marginTop: '12px', flexShrink: 0 }}>
                        <p style={{ fontSize: '12px', opacity: 0.8 }}>{t('intBonusModal.loreHint')}</p>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                            <input
                                type="text"
                                value={loreInput}
                                placeholder={t('intBonusModal.lorePlaceholder')}
                                onChange={e => { setLoreInput(e.target.value); setLoreError(false); }}
                                onKeyDown={e => { if (e.key === 'Enter') addLore(); }}
                                style={{ flex: 1 }}
                            />
                            <button
                                className="modal-btn modal-btn-secondary"
                                onClick={addLore}
                                disabled={!normalizeIntBonusPick(loreInput) || selectedSkills.length >= totalSlots}
                            >
                                {t('intBonusModal.addLore')}
                            </button>
                        </div>
                        {loreError && <p style={{ fontSize: '12px', color: 'var(--color-error)' }}>{t('intBonusModal.loreTaken')}</p>}
                    </div>
                    </>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleApply}
                        disabled={!canApply}
                    >
                        {t('actions.apply') || 'Apply'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default IntBonusSkillModal;
