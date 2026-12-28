/**
 * Rituals Panel Component
 * Display and manage ritual spells (time-based spells that don't use slots)
 */

import { selectionRow } from './selectionRow';
import { useBackToClose } from '../../hooks/useBackToClose';
import { localizeTrait } from '../../utils/traitLabel';
import { localizeCastTime } from '../../utils/spellText';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { Icon } from '../common/Icon';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { getRituals, localizeRitualCheck, localizeRitualCost, searchRituals, type RitualData } from '../../utils/rituals';

export type { RitualData };

interface RitualsPanelProps {
    rituals: string[];  // IDs of known rituals
    onAddRitual: (ritualId: string) => void;
    onRemoveRitual: (ritualId: string) => void;
}

export const RitualsPanel: React.FC<RitualsPanelProps> = ({
    rituals,
    onAddRitual,
    onRemoveRitual,
}) => {
    const { t, language } = useLanguage();
    const [showBrowser, setShowBrowser] = useState(false);
    useBackToClose(showBrowser, () => setShowBrowser(false));

    const [selectedRitual, setSelectedRitual] = useState<RitualData | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [levelFilter, setLevelFilter] = useState<number | 'all'>('all');

    // Filter rituals
    const findFormer = useFormerNames();
    const filteredRituals = useMemo(() => {
        return searchRituals(getRituals(), searchQuery, levelFilter, findFormer);
    }, [levelFilter, searchQuery, findFormer]);

    const getRitualName = (ritual: RitualData) => {
        return language === 'it' && ritual.nameIt ? ritual.nameIt : ritual.name;
    };

    const getRitualDescription = (ritual: RitualData) => {
        return language === 'it' && ritual.descriptionIt ? ritual.descriptionIt : ritual.description;
    };

    const renderRitualBrowser = () => {
        return (
            <div className="modal-overlay" onClick={() => setShowBrowser(false)}>
                <div className="ritual-browser-modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h3>{t('rituals.browser') || 'Ritual Browser'}</h3>
                        <button className="modal-close" onClick={() => setShowBrowser(false)} aria-label={t('ui.close')}><Icon name="close" /></button>
                    </div>

                    <div className="browser-filters">
                        <input
                            type="text"
                            placeholder={t('search.placeholder') || 'Search rituals...'}
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                        <BrowserFiltersToggle />
                        <div className="filter-row">
                            <div className="level-filters">
                                <button
                                    className={`filter-btn ${levelFilter === 'all' ? 'active' : ''}`}
                                    onClick={() => setLevelFilter('all')}
                                >
                                    {t('filter.all') || 'All'}
                                </button>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(level => (
                                    <button
                                        key={level}
                                        className={`filter-btn level-btn ${levelFilter === level ? 'active' : ''}`}
                                        onClick={() => setLevelFilter(level)}
                                    >
                                        {level}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="browser-content">
                        <div className="ritual-list">
                            {filteredRituals.map(ritual => (
                                <div
                                    key={ritual.id}
                                    {...selectionRow(selectedRitual?.id === ritual.id)}
                                    className={`ritual-list-item ${selectedRitual?.id === ritual.id ? 'selected' : ''}`}
                                    onClick={() => setSelectedRitual(ritual)}
                                >
                                    <span className="ritual-item-level">{ritual.level}</span>
                                    <span className="ritual-item-name">{getRitualName(ritual)}<FormerNameNote find={findFormer} category="spells" item={ritual} query={searchQuery} /></span>
                                    {ritual.traits && ritual.traits.length > 0 && (
                                        <div className="ritual-item-traits">
                                            {ritual.traits.slice(0, 2).map(trait => (
                                                <span key={trait} className="trait-tag ritual-trait">{localizeTrait(trait, language, t)}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {selectedRitual && (
                            <div className="ritual-detail">
                                <div className="ritual-detail-header">
                                    <h4>{getRitualName(selectedRitual)}</h4>
                                    <span className="ritual-level-badge">
                                        {t('rituals.level')} {selectedRitual.level}
                                    </span>
                                </div>

                                {selectedRitual.traits && selectedRitual.traits.length > 0 && (
                                    <div className="ritual-traits-section">
                                        <div className="traits-list">
                                            {selectedRitual.traits.map(trait => (
                                                <span key={trait} className="trait-tag">{localizeTrait(trait, language, t)}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="ritual-detail-grid">
                                    <div className="detail-row">
                                        <span className="detail-label">{t('rituals.castTime') || 'Cast Time'}</span>
                                        <span className="detail-value">{localizeCastTime(selectedRitual.castTime, language)}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="detail-label">{t('rituals.primaryCheck') || 'Primary Check'}</span>
                                        <span className="detail-value">
                                            {localizeRitualCheck(selectedRitual.primaryCheck.skill, language)}{selectedRitual.primaryCheck.dc ? ` DC ${selectedRitual.primaryCheck.dc}` : ''}
                                        </span>
                                    </div>
                                    {selectedRitual.secondaryCheck && (
                                        <div className="detail-row">
                                            <span className="detail-label">{t('rituals.secondaryCheck') || 'Secondary Check'}</span>
                                            <span className="detail-value">
                                                {localizeRitualCheck(selectedRitual.secondaryCheck.skill, language)}
                                                {' '}×{selectedRitual.secondaryCheck.casters}
                                            </span>
                                        </div>
                                    )}
                                    {selectedRitual.cost && (
                                        <div className="detail-row">
                                            <span className="detail-label">{t('rituals.cost') || 'Cost'}</span>
                                            <span className="detail-value cost-value">{localizeRitualCost(selectedRitual.cost, language)}</span>
                                        </div>
                                    )}
                                </div>

                                <p className="ritual-description">{getRitualDescription(selectedRitual)}</p>

                                <button
                                    className="add-ritual-btn"
                                    onClick={() => {
                                        onAddRitual(selectedRitual.id);
                                        setShowBrowser(false);
                                        setSelectedRitual(null);
                                    }}
                                    disabled={rituals.includes(selectedRitual.id)}
                                >
                                    {rituals.includes(selectedRitual.id)
                                        ? t('rituals.alreadyKnown') || 'Already Known'
                                        : `+ ${t('actions.learnRitual') || 'Learn Ritual'}`
                                    }
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="rituals-panel">
            <div className="panel-header rituals-header">
                <h3>
                    <span className="rituals-icon"><Icon name="orb" /></span>
                    {t('tabs.rituals') || 'Rituals'}
                </h3>
                <button className="header-btn" onClick={() => setShowBrowser(true)}>
                    + {t('actions.browseRituals') || 'Browse Rituals'}
                </button>
            </div>

            {rituals.length === 0 ? (
                <div className="empty-state rituals-empty">
                    <div className="empty-state-icon"><Icon name="orb" /></div>
                    <p>{t('rituals.noRituals') || 'No rituals known.'}</p>
                    <button className="add-btn" onClick={() => setShowBrowser(true)}>
                        + {t('actions.browseRituals') || 'Browse Rituals'}
                    </button>
                </div>
            ) : (
                <div className="rituals-list">
                    {rituals.map(ritualId => {
                        const ritual = getRituals().find(r => r.id === ritualId);
                        if (!ritual) return null;

                        return (
                            <div key={ritual.id} className="ritual-card">
                                <div className="ritual-card-header">
                                    <span className="ritual-name">{getRitualName(ritual)}</span>
                                    <button
                                        className="ritual-remove-btn"
                                        onClick={() => onRemoveRitual(ritual.id)}
                                        title={t('actions.removeRitual') || 'Remove Ritual'}
                                        aria-label={t('actions.removeRitual') || 'Remove Ritual'}
                                    >
                                        <Icon name="close" />
                                    </button>
                                </div>

                                <div className="ritual-meta">
                                    <span className="ritual-level-badge">{t('rituals.level')} {ritual.level}</span>
                                    <span className="ritual-cast-time"><Icon name="stopwatch" /> {localizeCastTime(ritual.castTime, language)}</span>
                                </div>

                                <div className="ritual-checks">
                                    <div className="ritual-check">
                                        <span className="check-label">{t('rituals.primary') || 'Primary'}:</span>
                                        <span className="check-value">{localizeRitualCheck(ritual.primaryCheck.skill, language)}{ritual.primaryCheck.dc ? ` DC ${ritual.primaryCheck.dc}` : ''}</span>
                                    </div>
                                    {ritual.secondaryCheck && (
                                        <div className="ritual-check">
                                            <span className="check-label">{t('rituals.secondary') || 'Secondary'}:</span>
                                            <span className="check-value">{localizeRitualCheck(ritual.secondaryCheck.skill, language)} ×{ritual.secondaryCheck.casters}</span>
                                        </div>
                                    )}
                                </div>

                                {ritual.cost && (
                                    <div className="ritual-cost">
                                        <span className="cost-label">{t('rituals.cost') || 'Cost'}:</span>
                                        <span className="cost-value">{localizeRitualCost(ritual.cost, language)}</span>
                                    </div>
                                )}

                                <p className="ritual-description">{getRitualDescription(ritual)}</p>
                            </div>
                        );
                    })}
                </div>
            )}

            {showBrowser && renderRitualBrowser()}
        </div>
    );
};

export default RitualsPanel;
