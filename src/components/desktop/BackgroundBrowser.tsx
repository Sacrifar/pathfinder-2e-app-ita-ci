import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { backgrounds, skills as allSkills } from '../../data';
import { Background } from '../../types';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { getFeatById } from '../../data/pf2e-loader';
import { getLoreNameIt } from '../../data/translations';
import { filterBackgrounds } from '../../utils/backgroundFilter';
import { getBoostBackground, specialBackgroundBoostLabel } from '../../utils/backgroundBoosts';
import '../../styles/desktop.css';
import { isTouchDevice } from '../../hooks/useTouchDevice';

interface BackgroundBrowserProps {
    currentBackgroundId?: string;
    currentLoreChoice?: string;
    currentSkillChoice?: string;
    onClose: () => void;
    onSelect: (backgroundId: string, loreChoice?: string, skillChoice?: string) => void;
}

export const BackgroundBrowser: React.FC<BackgroundBrowserProps> = ({
    currentBackgroundId,
    onClose,
    onSelect,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const loreLabel = (l: string) => (language === 'it' && getLoreNameIt(l)) || l;
    const getName = useLocalizedName();
    const skillLabel = (raw: string) => {
        const key = raw.toLowerCase();
        const sk = allSkills.find(x => x.id === key || x.name.toLowerCase() === key);
        return sk ? getName(sk) : loreLabel(raw);
    };
    const getDescription = useLocalizedDescription();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBackground, setSelectedBackground] = useState<Background | null>(
        getBoostBackground(currentBackgroundId) ?? null
    );

    // Load all feats for lookup

    // Helper to get feat name by ID
    const getFeatName = (featId: string): string => {
        const feat = getFeatById(featId);
        return feat ? getName(feat) : featId;
    };

    const [abilityFilter, setAbilityFilter] = useState('');
    const [skillFilter, setSkillFilter] = useState('');
    const skillOptions = useMemo(() => {
        const ids = new Set<string>();
        backgrounds.forEach(b => [...(b.trainedSkills ?? []), ...(b.skillChoices ?? [])].forEach(s => ids.add(s.toLowerCase())));
        return [...ids].map(id => ({ id, label: skillLabel(id) })).sort((a, b) => a.label.localeCompare(b.label));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language]);
    const filteredBackgrounds = useMemo(
        () => filterBackgrounds(backgrounds, { query: searchQuery, ability: abilityFilter, skill: skillFilter }),
        [searchQuery, abilityFilter, skillFilter]
    );

    const handleSelect = () => {
        if (selectedBackground) {
            onSelect(selectedBackground.id);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal background-browser" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.chooseBackground') || 'Choose Background'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-content">
                    <div className="browser-sidebar">
                        <div className="search-box background-filters">
                            <input
                                type="text"
                                placeholder={t('search.placeholder') || 'Search...'}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                autoFocus={!isTouchDevice()}
                            />
                            <select value={abilityFilter} onChange={e => setAbilityFilter(e.target.value)} aria-label={t('ui.abilityBoosts')}>
                                <option value="">{t('browser.background.abilityAll')}</option>
                                {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(a => <option key={a} value={a}>{t(`ability.${a}`)}</option>)}
                            </select>
                            <select value={skillFilter} onChange={e => setSkillFilter(e.target.value)} aria-label={t('ui.trainedSkills')}>
                                <option value="">{t('browser.background.skillAll')}</option>
                                {skillOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                            </select>
                        </div>

                        <div className="selection-list">
                            {filteredBackgrounds.length === 0 && (
                                <div className="selection-list-empty" role="status">{t('search.noResults')}</div>
                            )}
                            {filteredBackgrounds.map(bg => (
                                <div
                                    key={bg.id}
                                    {...selectionRow(selectedBackground?.id === bg.id)}
                                    className={`selection-list-item ${selectedBackground?.id === bg.id ? 'selected' : ''}`}
                                    data-testid={`background-${bg.id}`}
                                    onClick={() => setSelectedBackground(prev => (prev?.id === bg.id ? null : bg))}
                                >
                                    <div className="item-name">{getName(bg)}</div>
                                    <div className="item-badges">
                                        {bg.trainedSkills.slice(0, 2).map((skill, i) => (
                                            <span key={i} className="badge skill">{skillLabel(skill)}</span>
                                        ))}
                                        {(bg.featIds && bg.featIds.length > 0 ? bg.featIds : bg.featId ? [bg.featId] : []).map(fid => (
                                            <span key={fid} className="badge feat">{getFeatName(fid)}</span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="browser-detail">
                        {selectedBackground ? (
                            <div className="detail-content">
                                <div className="detail-header">
                                    <h3>{getName(selectedBackground)}</h3>
                                </div>

                                <div className="skills-section">
                                    <div className="section-group">
                                        <span className="section-label">{t('ui.trainedSkills')}:</span>
                                        <div className="skill-badges">
                                            {selectedBackground.trainedSkills.map((skill, i) => (
                                                <span key={i} className="badge skill">{skillLabel(skill)}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="boosts-section">
                                    <div className="boost-group">
                                        <span className="boost-label">{t('ui.abilityBoosts')}:</span>
                                        <div className="boost-value positive">
                                            {(() => {
                                                const special = specialBackgroundBoostLabel(selectedBackground, t);
                                                if (special) return special;
                                                const abilityOptions = selectedBackground.abilityBoosts.filter(b => b !== 'free');
                                                const hasFree = selectedBackground.abilityBoosts.includes('free');

                                                return (
                                                    <>
                                                        <div>{t('browser.oneBoost').replace('{options}', abilityOptions.map(b => t(`ability.${b}`).toUpperCase()).join(` ${t('common.or')} `))}</div>
                                                        {hasFree && <div>{t('browser.freeBoost')}</div>}
                                                    </>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </div>

                                <div className="description-section">
                                    <p>{getDescription(selectedBackground)}</p>
                                </div>

                                <p>{t('builder.choicesInPlan')}</p>

                                {(selectedBackground.featIds && selectedBackground.featIds.length > 0 ? selectedBackground.featIds : selectedBackground.featId ? [selectedBackground.featId] : []).map(fid => (
                                    <div key={fid} className="feat-section">
                                        <span className="section-label">{t('builder.freeFeat') || 'Free Feat'}:</span>
                                        <div className="feat-value">
                                            <span className="feat-name">{getFeatName(fid)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">
                                {t('browser.selectBackground') || 'Select a background to view details'}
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
                        disabled={!selectedBackground}
                    >
                        {t('actions.select') || 'Select'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BackgroundBrowser;
