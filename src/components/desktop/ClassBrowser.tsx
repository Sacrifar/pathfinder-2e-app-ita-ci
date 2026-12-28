import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { classes, TranslatedClass } from '../../data';
import { localizeTrait } from '../../utils/traitLabel';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { abilityLabel } from '../../utils/uiLabels';
import { getSpellcasterConfig } from '../../data/spellSlotProgression';
import '../../styles/desktop.css';
import { isTouchDevice } from '../../hooks/useTouchDevice';

interface ClassBrowserProps {
    currentClassId?: string;
    excludeClassId?: string; // For Dual Class - exclude the primary class
    onClose: () => void;
    onSelect: (classId: string) => void;
}

export const ClassBrowser: React.FC<ClassBrowserProps> = ({
    currentClassId,
    excludeClassId,
    onClose,
    onSelect,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedClass, setSelectedClass] = useState<TranslatedClass | null>(
        currentClassId ? classes.find(c => c.id === currentClassId) || null : null
    );

    const filteredClasses = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return classes.filter(c => {
            // Exclude the primary class when selecting secondary class
            if (excludeClassId && c.id === excludeClassId) {
                return false;
            }
            return c.name.toLowerCase().includes(q) ||
                c.nameIt?.toLowerCase().includes(q);
        });
    }, [searchQuery, excludeClassId]);

    const handleSelect = () => {
        if (selectedClass) {
            onSelect(selectedClass.id);
        }
    };

    // Psychic has no fixed key attribute in the data: it is Intelligence or Charisma depending on the subconscious mind
    const formatKeyAbility = (keyAbility: string | string[], className?: string) => {
        if (Array.isArray(keyAbility)) {
            if (keyAbility.length === 0) return className === 'Psychic' ? `${abilityLabel(t, 'int')} / ${abilityLabel(t, 'cha')}` : '-';
            return keyAbility.map(k => abilityLabel(t, k)).join(` ${t('common.or')} `);
        }
        return abilityLabel(t, keyAbility);
    };

    const formatProficiency = (proficiency: number): string => {
        const profMap: Record<number, string> = {
            0: 'U',  // Untrained
            1: 'T',  // Trained
            2: 'E',  // Expert
            3: 'M',  // Master
            4: 'L',  // Legendary
        };
        return profMap[proficiency] || proficiency.toString();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal class-browser" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.chooseClass') || 'Choose Class'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-content">
                    <div className="browser-sidebar">
                        <div className="search-box">
                            <input
                                type="text"
                                placeholder={t('search.placeholder') || 'Search...'}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                autoFocus={!isTouchDevice()}
                            />
                        </div>

                        <div className="selection-list">
                            {filteredClasses.map(cls => (
                                <div
                                    key={cls.id}
                                    {...selectionRow(selectedClass?.id === cls.id)}
                                    className={`selection-list-item ${selectedClass?.id === cls.id ? 'selected' : ''}`}
                                    data-testid={`class-${cls.id}`}
                                    onClick={() => setSelectedClass(prev => (prev?.id === cls.id ? null : cls))}
                                >
                                    <div className="item-name">{getName(cls)}</div>
                                    <div className="item-badges">
                                        <span className="badge hp">{t('stats.hpShort')} {cls.hitPoints}</span>
                                        <span className="badge badge-nocase">{formatKeyAbility(cls.keyAbility, cls.name)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="browser-detail">
                        {selectedClass ? (
                            <div className="detail-content">
                                <div className="detail-header">
                                    <h3>{getName(selectedClass)}</h3>
                                </div>

                                <div className="stats-row">
                                    <div className="stat-item">
                                        <span className="stat-label">{t('ui.hpPerLevel')}</span>
                                        <span className="stat-value hp">{selectedClass.hitPoints}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">{t('ui.keyAbility')}</span>
                                        <span className="stat-value badge-nocase">{formatKeyAbility(selectedClass.keyAbility, selectedClass.name)}</span>
                                    </div>
                                </div>

                                <div className="proficiencies-section">
                                    <h4>{t('browse.proficiencies')}</h4>
                                    <div className="proficiency-grid">
                                        <div className="prof-item">
                                            <span className="prof-label">{t('browse.perception')}</span>
                                            <span className="prof-value">{formatProficiency(selectedClass.perception)}</span>
                                        </div>
                                        <div className="prof-item">
                                            <span className="prof-label">{t('browse.fortitude')}</span>
                                            <span className="prof-value">{formatProficiency(selectedClass.fortitude)}</span>
                                        </div>
                                        <div className="prof-item">
                                            <span className="prof-label">{t('browse.reflex')}</span>
                                            <span className="prof-value">{formatProficiency(selectedClass.reflex)}</span>
                                        </div>
                                        <div className="prof-item">
                                            <span className="prof-label">{t('browse.will')}</span>
                                            <span className="prof-value">{formatProficiency(selectedClass.will)}</span>
                                        </div>
                                    </div>
                                </div>

                                {selectedClass.spellcasting && (() => {
                                    // Real caster data (the class record only carries a hasSpellcasting flag)
                                    const cfg = getSpellcasterConfig(selectedClass.id);
                                    return (
                                        <div className="spellcasting-section">
                                            <h4>{t('ui.spellcasting')}</h4>
                                            <div className="spell-info">
                                                {cfg && selectedClass.name !== 'Sorcerer' && (
                                                    <span className="badge">{localizeTrait(cfg.tradition, language, t)}</span>
                                                )}
                                                {cfg && (
                                                    <span className="badge">{t(`spellcasting.type.${cfg.type}`)}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="description-section">
                                    <p>{getDescription(selectedClass)}</p>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                {t('browser.selectClass') || 'Select a class to view details'}
                            </div>
                        )}
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleSelect}
                        disabled={!selectedClass}
                    >
                        {t('actions.select') || 'Select'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ClassBrowser;
