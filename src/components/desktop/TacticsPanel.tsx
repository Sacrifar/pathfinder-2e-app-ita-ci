import { selectionRow } from './selectionRow';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedDescription, useLocalizedName } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { Character } from '../../types';
import { getTactics, type LoadedTactic } from '../../data/tactics';
import { getFolioTacticIds, getMaxPreparedTactics, getPreparedTacticIds, hasDedicationTactics, tacticTierKey } from '../../utils/commanderTactics';
import { BANNER_STOP_KEY, bannerStop } from '../../utils/tacticBannerAura';
import { ActionIcon } from '../../utils/actionIcons';
import { TacticUseBlock } from './TacticUseBlock';
import '../../styles/tactics-panel.css';

interface TacticsPanelProps {
    character: Character;
    onTogglePreparedTactic?: (tacticId: string) => void;
    onCharacterUpdate?: (character: Character) => void;
}

export const TacticsPanel: React.FC<TacticsPanelProps> = ({
    character,
    onTogglePreparedTactic,
    onCharacterUpdate,
}) => {
    const { t } = useLanguage();
    // The tactics are actions: name and description come in Italian from the data (nameIt, descriptionIt), like the rest of the sheet
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();
    const [selectedTactic, setSelectedTactic] = useState<LoadedTactic | null>(null);
    useBackToClose(selectedTactic !== null, () => setSelectedTactic(null));

    const [filter, setFilter] = useState<'all' | 'prepared' | 'known'>('all');

    // Get all known and prepared tactics (only those the character can use now)
    const knownTactics = useMemo(() => {
        const knownIds = getFolioTacticIds(character);
        const allTactics = getTactics();
        return allTactics.filter(t => knownIds.includes(t.id));
    }, [character]);

    const preparedTactics = useMemo(() => {
        const preparedIds = getPreparedTacticIds(character);
        const allTactics = getTactics();
        return allTactics.filter(t => preparedIds.includes(t.id));
    }, [character]);

    // Filter tactics based on current filter
    const filteredTactics = useMemo(() => {
        switch (filter) {
            case 'prepared':
                return preparedTactics;
            case 'known':
                return knownTactics.filter(t => !preparedTactics.some(p => p.id === t.id));
            case 'all':
            default:
                return knownTactics;
        }
    }, [filter, knownTactics, preparedTactics]);

    const getTierColor = (tier: LoadedTactic['tacticTier']): string => {
        switch (tier) {
            case 'basic': return '#4caf50';
            case 'expert': return '#2196f3';
            case 'master': return '#9c27b0';
            case 'legendary': return '#ff9800';
            default: return '#888';
        }
    };

    const getCategoryColor = (category: LoadedTactic['tacticCategory']): string => {
        switch (category) {
            case 'mobility': return '#03a9f4';
            case 'offensive': return '#f44336';
            default: return '#888';
        }
    };

    const isPrepared = (tacticId: string): boolean => preparedTactics.some(p => p.id === tacticId);

    return (
        <div className="tactics-panel">
            <div className="panel-header">
                <h3>{t('commander.tactics') || 'Tactics'}</h3>
                <div className="panel-filters">
                    <button
                        className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        {t('commander.all') || 'All'} ({knownTactics.length})
                    </button>
                    <button
                        className={`filter-btn ${filter === 'prepared' ? 'active' : ''}`}
                        onClick={() => setFilter('prepared')}
                    >
                        {t('commander.prepared') || 'Prepared'} ({preparedTactics.length}/{getMaxPreparedTactics(character)})
                    </button>
                    <button
                        className={`filter-btn ${filter === 'known' ? 'active' : ''}`}
                        onClick={() => setFilter('known')}
                    >
                        {t('commander.known') || 'Known'} ({knownTactics.length - preparedTactics.length})
                    </button>
                </div>
            </div>

            <div className="tactics-content">
                {hasDedicationTactics(character) && <p className="tactics-banner-note">{t('commander.archetype.bannerNote')}</p>}
                {filteredTactics.length === 0 ? (
                    <div className="no-tactics">
                        {filter === 'prepared'
                            ? (t('commander.noPreparedTactics') || 'No tactics prepared yet.')
                            : (t('commander.noTactics') || 'No tactics available.')}
                    </div>
                ) : (
                    <div className="tactics-grid">
                        {filteredTactics.map(tactic => {
                            const stop = bannerStop(character, tactic);
                            return (
                            <div
                                key={tactic.id}
                                className={`tactic-card ${isPrepared(tactic.id) ? 'prepared' : ''}`}
                                onClick={() => setSelectedTactic(tactic)}
                            >
                                {stop && <p className="tactic-banner-off">{t(BANNER_STOP_KEY[stop])}</p>}
                                <div className="tactic-header">
                                    <div className="tactic-actions">
                                        <ActionIcon cost={tactic.cost} />
                                    </div>
                                    <h4 className="tactic-name"><span {...selectionRow()}>{getName(tactic)}</span></h4>
                                    {onTogglePreparedTactic && (
                                        <button
                                            className={`prepare-toggle ${isPrepared(tactic.id) ? 'prepared' : ''}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onTogglePreparedTactic(tactic.id);
                                            }}
                                            title={isPrepared(tactic.id)
                                                ? (t('commander.unprepare') || 'Unprepare')
                                                : (t('commander.prepare') || 'Prepare')}
                                            aria-label={isPrepared(tactic.id)
                                                ? (t('commander.unprepare') || 'Unprepare')
                                                : (t('commander.prepare') || 'Prepare')}
                                        >
                                            <Icon name={isPrepared(tactic.id) ? 'prepared' : 'unprepared'} />
                                        </button>
                                    )}
                                </div>

                                <div className="tactic-tags">
                                    <span
                                        className="tag tier-tag"
                                        style={{ backgroundColor: getTierColor(tactic.tacticTier) }}
                                    >
                                        {t(tacticTierKey(hasDedicationTactics(character), tactic.tacticTier)) || tactic.tacticTier}
                                    </span>
                                    <span
                                        className="tag category-tag"
                                        style={{ backgroundColor: getCategoryColor(tactic.tacticCategory) }}
                                    >
                                        {t(`commander.${tactic.tacticCategory}`) || tactic.tacticCategory}
                                    </span>
                                </div>

                                {isPrepared(tactic.id) && <TacticUseBlock character={character} tactic={tactic} onCharacterUpdate={onCharacterUpdate} />}

                                <div
                                    className="tactic-description"
                                    dangerouslySetInnerHTML={{ __html: getDescription(tactic) }}
                                />
                            </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Detail Modal */}
            {selectedTactic && (
                <div className="modal-overlay" onClick={() => setSelectedTactic(null)}>
                    <div className="modal-content tactic-detail" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{getName(selectedTactic)}</h2>
                            <button className="modal-close" onClick={() => setSelectedTactic(null)} aria-label={t('ui.close')}><Icon name="close" /></button>
                        </div>

                        <div className="modal-body">
                            <div className="tactic-detail-tags">
                                <div className="tag-group">
                                    <span className="tag-label">{t('commander.tier') || 'Tier'}:</span>
                                    <span
                                        className="tag"
                                        style={{ backgroundColor: getTierColor(selectedTactic.tacticTier) }}
                                    >
                                        {t(tacticTierKey(hasDedicationTactics(character), selectedTactic.tacticTier)) || selectedTactic.tacticTier}
                                    </span>
                                </div>

                                <div className="tag-group">
                                    <span className="tag-label">{t('commander.category') || 'Category'}:</span>
                                    <span
                                        className="tag"
                                        style={{ backgroundColor: getCategoryColor(selectedTactic.tacticCategory) }}
                                    >
                                        {t(`commander.${selectedTactic.tacticCategory}`) || selectedTactic.tacticCategory}
                                    </span>
                                </div>

                                <div className="tag-group">
                                    <span className="tag-label">{t('commander.cost') || 'Cost'}:</span>
                                    <span className="action-cost">
                                        <ActionIcon cost={selectedTactic.cost} />
                                    </span>
                                </div>
                            </div>

                            <div
                                className="tactic-detail-description"
                                dangerouslySetInnerHTML={{ __html: getDescription(selectedTactic) }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TacticsPanel;
