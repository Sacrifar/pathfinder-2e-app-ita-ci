import { useFormerNames } from '../../hooks/useFormerNames';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { matchesText } from '../../utils/searchText';
import { selectionRow } from './selectionRow';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { getTactics, type LoadedTactic } from '../../data/tactics';
import { tacticTierKey } from '../../utils/commanderTactics';
import { ActionIcon } from '../../utils/actionIcons';

type TacticTier = 'all' | 'basic' | 'expert' | 'master' | 'legendary';
type TacticCategory = 'all' | 'mobility' | 'offensive';

interface TacticBrowserProps {
    onClose: () => void;
    onSelect: (tactic: LoadedTactic) => void;
    onRemove?: (tacticId: string) => void; // Allow removing tactics
    characterLevel?: number;
    knownTactics?: string[]; // IDs of already known tactics
    maxSelections?: number; // Maximum number of tactics that can be selected (e.g., 5 for level 1)
    /** Tiers on offer (Commander Dedication); without it, the tiers of `characterLevel` */
    allowedTiers?: LoadedTactic['tacticTier'][];
    /** How many expert tactics the folio can hold (Commander Dedication) */
    maxExpert?: number;
}

export const TacticBrowser: React.FC<TacticBrowserProps> = ({
    onClose,
    onSelect,
    onRemove,
    characterLevel = 1,
    knownTactics = [],
    maxSelections = 99,
    allowedTiers,
    maxExpert,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    // Stessi nomi/descrizioni della scheda (nameIt/descriptionIt dai dati, inglese se manca la traduzione)
    const tacticName = (tactic: LoadedTactic): string => language === 'it' && tactic.nameIt ? tactic.nameIt : tactic.name;
    const tacticDescription = (tactic: LoadedTactic): string => language === 'it' && tactic.descriptionIt ? tactic.descriptionIt : tactic.description;
    const findFormer = useFormerNames();
    const [searchQuery, setSearchQuery] = useState('');
    const [tierFilter, setTierFilter] = useState<TacticTier>('all');
    const [categoryFilter, setCategoryFilter] = useState<TacticCategory>('all');
    const [selectedTactic, setSelectedTactic] = useState<LoadedTactic | null>(null);

    // Load all tactics available for this level
    const allTactics = useMemo(() => {
        return getTactics().filter(tactic => {
            if (allowedTiers) return allowedTiers.includes(tactic.tacticTier);
            // Filter by level requirements
            switch (tactic.tacticTier) {
                case 'basic':
                    return characterLevel >= 1;
                case 'expert':
                    return characterLevel >= 7;
                case 'master':
                    return characterLevel >= 15;
                case 'legendary':
                    return characterLevel >= 19;
                default:
                    return false;
            }
        });
    }, [characterLevel, allowedTiers]);

    // Filter tactics
    const filteredTactics = useMemo(() => {
        let tactics = allTactics;

        // Filter by tier
        if (tierFilter !== 'all') {
            tactics = tactics.filter(t => t.tacticTier === tierFilter);
        }

        // Filter by category
        if (categoryFilter !== 'all') {
            tactics = tactics.filter(t => t.tacticCategory === categoryFilter);
        }

        // Filter by search query
        if (searchQuery) {
            tactics = searchWithFormerNames(tactics, searchQuery, tactic =>
                matchesText(tacticName(tactic), searchQuery) || matchesText(tacticDescription(tactic), searchQuery), 'actions', findFormer);
        }

        // DON'T filter out already known tactics - show all so users can remove them
        return tactics;
        // eslint-disable-next-line react-hooks/exhaustive-deps -- tacticName/tacticDescription dipendono solo da `language`
    }, [allTactics, tierFilter, categoryFilter, searchQuery, language, findFormer]);

    const expertFull = maxExpert !== undefined && selectedTactic?.tacticTier === 'expert'
        && allTactics.filter(t => t.tacticTier === 'expert' && knownTactics.includes(t.id)).length >= maxExpert;
    const canSelectMore = knownTactics.length < maxSelections && !expertFull;
    const dedication = maxExpert !== undefined; // only the Commander Dedication caps the expert tactics

    const handleSelectTactic = () => {
        if (selectedTactic) {
            const isKnown = knownTactics.includes(selectedTactic.id);
            if (!isKnown && canSelectMore) {
                onSelect(selectedTactic);
            } else if (isKnown && onRemove) {
                onRemove(selectedTactic.id);
            }
        }
    };

    const handleRemoveTactic = () => {
        if (selectedTactic && onRemove && knownTactics.includes(selectedTactic.id)) {
            onRemove(selectedTactic.id);
        }
    };


    const getTierColor = (tier: LoadedTactic['tacticTier']): string => {
        switch (tier) {
            case 'basic': return 'var(--desktop-accent-green, #4caf50)';
            case 'expert': return 'var(--desktop-accent-blue, #2196f3)';
            case 'master': return '#9c27b0';
            case 'legendary': return 'var(--desktop-accent-orange, #ff9800)';
            default: return '#888';
        }
    };

    const getCategoryColor = (category: LoadedTactic['tacticCategory']): string => {
        switch (category) {
            case 'mobility': return '#03a9f4';
            case 'offensive': return 'var(--desktop-accent-red, #f44336)';
            default: return '#888';
        }
    };

    // Get available tiers
    const availableTiers = useMemo(() => {
        const tiers = new Set(allTactics.map(t => t.tacticTier));
        return Array.from(tiers);
    }, [allTactics]);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal feat-browser-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('commander.selectTactics') || 'Select Tactics'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-filters">
                    <input
                        type="text"
                        placeholder={t('search.placeholder') || 'Search tactics...'}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="browser-search"
                    />
                    <BrowserFiltersToggle />
                    <div className="filter-row">
                        <div className="category-filters">
                            {(['all', 'mobility', 'offensive'] as const).map(cat => (
                                <button
                                    key={cat}
                                    className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                                    onClick={() => setCategoryFilter(cat)}
                                >
                                    {cat === 'all'
                                        ? (t('commander.allCategories') || 'All')
                                        : cat === 'mobility'
                                            ? (t('commander.mobility') || 'Mobility')
                                            : (t('commander.offensive') || 'Offensive')}
                                </button>
                            ))}
                        </div>
                        <select
                            className="level-filter"
                            value={tierFilter}
                            onChange={e => setTierFilter(e.target.value as TacticTier)}
                        >
                            <option value="all">{t('commander.allTiers') || 'All Tiers'}</option>
                            {availableTiers.includes('basic') && (
                                <option value="basic">{t('commander.basic') || 'Basic (Level 1+)'}</option>
                            )}
                            {availableTiers.includes('expert') && (
                                <option value="expert">{t(tacticTierKey(dedication, 'expert'))}</option>
                            )}
                            {availableTiers.includes('master') && (
                                <option value="master">{t('commander.master') || 'Master (Level 15+)'}</option>
                            )}
                            {availableTiers.includes('legendary') && (
                                <option value="legendary">{t('commander.legendary') || 'Legendary (Level 19+)'}</option>
                            )}
                        </select>
                    </div>

                    {/* Selection info */}
                    <div className="filter-row">
                        <span className="selection-info">
                            {knownTactics.length} / {maxSelections} {t('commander.tacticsSelected') || 'selected'}
                        </span>
                    </div>
                </div>

                <div className="browser-content">
                    <div className="browser-list">
                        {filteredTactics.length === 0 ? (
                            <div className="no-results">
                                {t('commander.noTacticsAvailable') || 'No tactics available with current filters.'}
                            </div>
                        ) : (
                            filteredTactics.map(tactic => {
                                const isKnown = knownTactics.includes(tactic.id);
                                return (
                                    <div
                                        key={tactic.id}
                                        {...selectionRow(selectedTactic?.id === tactic.id)}
                                        className={`browser-item ${selectedTactic?.id === tactic.id ? 'selected' : ''} ${isKnown ? 'already-owned' : ''}`}
                                        onClick={() => setSelectedTactic(prev => (prev?.id === tactic.id ? null : tactic))}
                                    >
                                        <div className="item-header">
                                            <span className="item-name">
                                                {isKnown && <span className="owned-indicator"><Icon name="check" /></span>}
                                                {tacticName(tactic)}
                                            </span>
                                            <span className="item-action">
                                                <ActionIcon cost={tactic.cost} />
                                            </span>
                                        </div>
                                        <div className="item-meta">
                                            <span
                                                className="item-tier"
                                                style={{ color: getTierColor(tactic.tacticTier) }}
                                            >
                                                {t(tacticTierKey(dedication, tactic.tacticTier)) || tactic.tacticTier}
                                            </span>
                                            <span
                                                className="item-category"
                                                style={{ color: getCategoryColor(tactic.tacticCategory) }}
                                            >
                                                {t(`commander.${tactic.tacticCategory}`) || tactic.tacticCategory}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {selectedTactic && (
                        <div className="browser-detail">
                            <div className="detail-header">
                                <h3>{tacticName(selectedTactic)}</h3>
                                <span className="detail-action">
                                    <ActionIcon cost={selectedTactic.cost} />
                                </span>
                            </div>

                            <div className="detail-meta">
                                <span
                                    className="detail-tier"
                                    style={{ color: getTierColor(selectedTactic.tacticTier) }}
                                >
                                    {t(tacticTierKey(dedication, selectedTactic.tacticTier)) || selectedTactic.tacticTier}
                                </span>
                                <span
                                    className="detail-category"
                                    style={{ color: getCategoryColor(selectedTactic.tacticCategory) }}
                                >
                                    {t(`commander.${selectedTactic.tacticCategory}`) || selectedTactic.tacticCategory}
                                </span>
                            </div>

                            {expertFull && !knownTactics.includes(selectedTactic.id) && <p className="tactic-cap-note">{t('commander.expertCap')}</p>}

                            <p
                                className="detail-description"
                                dangerouslySetInnerHTML={{ __html: tacticDescription(selectedTactic) }}
                            />
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel')}
                    </button>
                    {selectedTactic && knownTactics.includes(selectedTactic.id) ? (
                        <button
                            className="modal-btn modal-btn-danger"
                            onClick={handleRemoveTactic}
                        >
                            {t('actions.remove') || 'Remove'}
                        </button>
                    ) : (
                        <button
                            className="modal-btn modal-btn-primary"
                            onClick={handleSelectTactic}
                            disabled={!selectedTactic || !canSelectMore}
                        >
                            {t('actions.select')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TacticBrowser;
