import { useFormerNames } from '../../hooks/useFormerNames';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character } from '../../types';
import { actionNameTranslations } from '../../data/translations';
import { skills as skillDefs } from '../../data/skills';
import {
    BASIC_ACTION_NAMES,
    getCharacterActions,
    isOwnedClassFeatAction,
    type ActionCost,
} from '../../utils/characterActions';

import { Icon } from '../common/Icon';
import { DragonetBreathCard } from './DragonetBreathCard';
import { MindShardsCard } from './MindShardsCard';
import { SpitAmbientMagicCard } from './SpitAmbientMagicCard';
import { CryHavocCard } from './CryHavocCard';
import { getActionIconName } from '../../utils/actionIcons';
import { getActionTraits } from '../../utils/actionAlterations';
import { actionMatchesSearch } from '../../utils/actionSearch';

type ActionCategory = 'all' | 'basic' | 'skill' | 'interaction' | 'offense' | 'movement' | 'class';

// Foundry marks both offensive. They only improve a save or AC against an incoming threat.
const protectiveActions = new Set(['Avert Gaze', 'Dancing Dodge']);

interface ActionData {
    id: string;
    name: string;
    cost?: '1' | '2' | '3' | 'free' | 'reaction';
    description: string;
    rawDescription?: string;
    traits: string[];
    skill?: string;
}

interface ActionsPanelProps {
    collapsibleFilters?: boolean;
    character: Character;
    onActionClick: (action: ActionData) => void;
    /** Needed by the cards that keep a switch on the sheet (Dragonet Breath: Inhale, Exhale!) */
    onCharacterUpdate?: (character: Character) => void;
}

export const ActionsPanel: React.FC<ActionsPanelProps> = ({
    collapsibleFilters = false,
    character,
    onActionClick,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [costFilter, setCostFilter] = useState<ActionCost | 'all'>('all');
    const [categoryFilter, setCategoryFilter] = useState<ActionCategory>('all');
    const findFormer = useFormerNames();
    const [searchQuery, setSearchQuery] = useState('');
    const [expanded, setExpanded] = useState(false);
    const filterCount = [searchQuery.trim(), costFilter !== 'all', categoryFilter !== 'all'].filter(Boolean).length;

    // Load ONLY relevant actions for this character (the list is shared with the print sheet: utils/characterActions.ts)
    const allActions = useMemo(() => getCharacterActions(character, language), [character, language]);

    // The Class badge previews the same rows as the category, including cost and search.
    const matches = useMemo(
        () => allActions.filter(a =>
            (costFilter === 'all' || (!a.passive && a.cost === costFilter)) &&
            (!searchQuery || actionMatchesSearch(a, searchQuery, language, findFormer))),
        [allActions, costFilter, searchQuery, language, findFormer],
    );
    const classActions = useMemo(
        () => matches.filter(a => a.classFeature || a.category === 'class' || isOwnedClassFeatAction(character, a.name)),
        [matches, character],
    );

    const filteredActions = useMemo(() => {
        let actions = categoryFilter === 'class' ? [...classActions] : [...matches];

        // Apply category filter
        if (categoryFilter === 'basic') {
            actions = actions.filter(a => a.source === 'basic' || BASIC_ACTION_NAMES.includes(a.name));
        } else if (categoryFilter === 'skill') {
            actions = actions.filter(a => a.source === 'skill' || a.traits.some(tr => tr.toLowerCase() === 'skill'));
        } else if (categoryFilter === 'interaction') {
            actions = actions.filter(a => a.category === 'interaction');
        } else if (categoryFilter === 'offense') {
            actions = actions.filter(a => (a.category === 'offensive' && !protectiveActions.has(a.name)) || a.traits.includes('attack') || a.performsStrike);
        } else if (categoryFilter === 'movement') {
            actions = actions.filter(a => a.traits.includes('move') || a.performsMove);
        }

        // Sort by name
        actions.sort((a, b) => a.name.localeCompare(b.name));

        return actions;
    }, [matches, classActions, categoryFilter]);

    // Accessible name of the action cost icon
    const getCostLabel = (cost: ActionCost): string => {
        switch (cost) {
            case 'free': return t('l10n.altFreeAction');
            case 'reaction': return t('l10n.altReaction');
            case '1': return t('l10n.altOneAction');
            case '2': return t('l10n.altTwoActions');
            case '3': return t('l10n.altThreeActions');
        }
    };

    return (
        <div className="actions-panel">
            <div className="panel-header">
                <h3>{t('tabs.actions') || 'Actions'}</h3>
                {collapsibleFilters && <button type="button" className="header-btn" aria-expanded={expanded}
                    onClick={() => setExpanded(open => !open)}>
                    {t('browser.filters')}{filterCount > 0 && ` (${filterCount})`}
                    <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
                </button>}
            </div>

            {(!collapsibleFilters || expanded) && <>
            {/* Search Input */}
            <div className="actions-search">
                <input
                    type="text"
                    placeholder={t('search.placeholder') || 'Search actions...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="search-input"
                />
            </div>

            {/* Cost Filter Buttons */}
            <div className="actions-filters">
                <span className="filter-label">{t('filters.cost') || 'Cost'}:</span>
                <button
                    className={`filter-btn ${costFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setCostFilter('all')}
                >
                    {t('filters.all') || 'All'}
                </button>
                <button
                    className={`filter-btn ${costFilter === '1' ? 'active' : ''}`}
                    onClick={() => setCostFilter('1')}
                    aria-label={t('l10n.altOneAction')}
                >
                    <Icon name={getActionIconName('1')} size={20} className="filter-icon" />
                </button>
                <button
                    className={`filter-btn ${costFilter === '2' ? 'active' : ''}`}
                    onClick={() => setCostFilter('2')}
                    aria-label={t('l10n.altTwoActions')}
                >
                    <Icon name={getActionIconName('2')} size={20} className="filter-icon" />
                </button>
                <button
                    className={`filter-btn ${costFilter === '3' ? 'active' : ''}`}
                    onClick={() => setCostFilter('3')}
                    aria-label={t('l10n.altThreeActions')}
                >
                    <Icon name={getActionIconName('3')} size={20} className="filter-icon" />
                </button>
                <button
                    className={`filter-btn ${costFilter === 'reaction' ? 'active' : ''}`}
                    onClick={() => setCostFilter('reaction')}
                    aria-label={t('l10n.altReaction')}
                >
                    <Icon name={getActionIconName('reaction')} size={20} className="filter-icon" />
                </button>
                <button
                    className={`filter-btn ${costFilter === 'free' ? 'active' : ''}`}
                    onClick={() => setCostFilter('free')}
                    aria-label={t('l10n.altFreeAction')}
                >
                    <Icon name={getActionIconName('free')} size={20} className="filter-icon" />
                </button>
            </div>

            {/* Category Filter Buttons */}
            <div className="actions-filters">
                <span className="filter-label">{t('filters.category') || 'Category'}:</span>
                <button
                    className={`filter-btn ${categoryFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('all')}
                >
                    {t('filters.all') || 'All'}
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'basic' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('basic')}
                >
                    {t('filters.basic') || 'Basic'}
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'skill' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('skill')}
                >
                    {t('filters.skill') || 'Skill'}
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'class' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('class')}
                >
                    {t('filters.class') || 'Class'} ({classActions.length})
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'interaction' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('interaction')}
                >
                    {t('filters.interaction') || 'Interaction'}
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'offense' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('offense')}
                >
                    {t('filters.offense') || 'Offense'}
                </button>
                <button
                    className={`filter-btn ${categoryFilter === 'movement' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('movement')}
                >
                    {t('filters.movement') || 'Movement'}
                </button>
            </div>

            </>}
            {/* Actions Grid - Simplified: only icon + name + source indicator */}
            <div className="actions-grid actions-grid-compact">
                {filteredActions.length === 0 ? (
                    <div className="no-actions">
                        {t('actions.noActions') || 'No actions available'}
                    </div>
                ) : (
                    filteredActions.map(action => (
                        <React.Fragment key={action.id}>
                        <div
                            className={`action-card action-card-compact action-source-${action.source}`}
                            onClick={() => onActionClick({
                                id: action.id,
                                name: language === 'it' ? (actionNameTranslations[action.name] || action.nameIt || action.name) : action.name,
                                cost: action.passive ? undefined : action.cost,
                                description: action.description,
                                rawDescription: action.rawDescription,
                                // + the traits a feat gives the action (Disarming Flair: bravado on Disarm)
                                traits: getActionTraits(character, action),
                                skill: action.skill,
                            })}
                        >
                            {!action.passive && <Icon
                                name={getActionIconName(action.cost)}
                                size={24}
                                label={getCostLabel(action.cost)}
                                className="action-cost-icon"
                            />}
                            <span className="action-name">
                                {language === 'it' ? (actionNameTranslations[action.name] || action.nameIt || action.name) : action.name}
                                {action.activityKey && <><br /><small>{t(action.activityKey)}</small></>}
                            </span>
                            {action.source !== 'basic' && (
                                <span className={`action-source-tag action-source-${action.source}`}>
                                    {action.source === 'skill'
                                        ? (() => { const d = skillDefs.find(s => s.id === action.skill || s.name.toLowerCase() === String(action.skill).toLowerCase()); return language === 'it' && d ? d.nameIt : (d?.name ?? action.skill); })()
                                        : action.classFeature ? t('filters.class') : (t('actions.source.' + action.source) || action.source)}
                                </span>
                            )}
                        </div>
                        {/* The Dragonet Breath row (a virtual feat action) only lists the action: its rolling card opens full-width right under it */}
                        {action.name === 'Dragonet Breath' && <DragonetBreathCard character={character} onCharacterUpdate={onCharacterUpdate} />}
                        {action.name === 'Mind Shards' && <MindShardsCard character={character} />}
                        {action.name === 'Spit Ambient Magic' && <SpitAmbientMagicCard character={character} />}
                        {action.name === 'Cry Havoc!' && <CryHavocCard character={character} onCharacterUpdate={onCharacterUpdate} />}
                        </React.Fragment>
                    ))
                )}
            </div>
        </div>
    );
};

export default ActionsPanel;
