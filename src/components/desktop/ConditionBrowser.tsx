import { useFormerNames } from '../../hooks/useFormerNames';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { matchesText } from '../../utils/searchText';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo, useCallback, useId } from 'react';
import { getConditions, LoadedCondition, cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import { useLanguage } from '../../hooks/useLanguage';
import { getConditionNameIt } from '../../data/translations';
import { getConditionSlug } from '../../utils/conditionModifiers';
import { isBeneficialCondition } from '../../utils/conditionClassification';
import { sortByLocalizedName } from '../../utils/localizedSort';
import '../../styles/desktop.css'; // Ensure we have access to styles
import '../../styles/condition-browser.css';
import { isTouchDevice } from '../../hooks/useTouchDevice';

interface ConditionBrowserProps {
    onClose: () => void;
    onAdd: (condition: LoadedCondition, value?: number) => void;
    canAdd?: (condition: LoadedCondition, value?: number) => boolean;
    /** Highest value the caller accepts for a valued condition (default 9) */
    maxValue?: (condition: LoadedCondition) => number;
    /** UX-05 (GM tracker): who the condition goes to, written under the title */
    subtitle?: string;
}

export const ConditionBrowser: React.FC<ConditionBrowserProps> = ({
    onClose,
    onAdd,
    canAdd,
    maxValue,
    subtitle,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const condName = useCallback((c: LoadedCondition) => (language === 'it' && getConditionNameIt(getConditionSlug(c.id))) || c.name, [language]);
    const findFormer = useFormerNames();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCondition, setSelectedCondition] = useState<LoadedCondition | null>(null);

    const [value, setValue] = useState(1);
    const listId = useId();

    const allConditions = useMemo(() => getConditions(), []);

    // Listed by the name shown (Italian order in Italian, not the English one)
    const sortedConditions = useMemo(() => sortByLocalizedName(allConditions, condName, language), [allConditions, condName, language]);

    const filteredConditions = useMemo(() => {
        return searchWithFormerNames(sortedConditions, searchQuery,
            c => matchesText(c.name, searchQuery) || matchesText(condName(c), searchQuery), 'conditions', findFormer);
    }, [sortedConditions, searchQuery, condName, findFormer]);

    const choose = (condition: LoadedCondition) => { setSelectedCondition(condition); setValue(condition.value || 1); };
    // One way into the list with Tab, then the arrows: the stop follows the row with the focus, and is always one that is shown
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const tabStopId = [focusedId, selectedCondition?.id].find(id => filteredConditions.some(c => c.id === id)) ?? filteredConditions[0]?.id;
    const moveFocus = (row: HTMLElement, key: string): boolean => {
        const rows = [...(row.parentElement!.children as HTMLCollectionOf<HTMLElement>)];
        const at = rows.indexOf(row);
        const next = key === 'ArrowDown' ? rows[at + 1] : key === 'ArrowUp' ? rows[at - 1] : key === 'Home' ? rows[0] : key === 'End' ? rows[rows.length - 1] : undefined;
        next?.focus();
        return ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key);
    };
    const highest = selectedCondition && maxValue ? maxValue(selectedCondition) : 9;
    const chosen = selectedCondition?.isValued ? Math.min(value, highest) : undefined;
    const redundant = !!selectedCondition && canAdd?.(selectedCondition, chosen) === false;
    const handleAdd = () => {
        if (selectedCondition && !redundant) onAdd(selectedCondition, chosen);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="feat-browser-modal condition-browser-modal" role="dialog" aria-modal="true" aria-label={t('browser.conditions') || 'Conditions Browser'} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>{t('browser.conditions') || 'Conditions Browser'}</h2>
                        {subtitle && <p className="condition-browser-target" style={{ margin: 0, color: '#fcd34d', fontWeight: 600 }}>{subtitle}</p>}
                    </div>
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
                                aria-controls={listId}
                            />
                        </div>

                        <div id={listId} className="feat-list" role="listbox" aria-label={t('browser.conditionsList')}>
                            {filteredConditions.map(condition => (
                                <div
                                    key={condition.id}
                                    className={`feat-list-item ${isBeneficialCondition(getConditionSlug(condition.id)) ? 'condition-beneficial' : ''} ${selectedCondition?.id === condition.id ? 'selected' : ''}`}
                                    onClick={() => choose(condition)}
                                    // Chosen with Enter / Space, like the click; the arrows move without choosing (a choice resets the value)
                                    role="option"
                                    aria-selected={selectedCondition?.id === condition.id}
                                    tabIndex={tabStopId === condition.id ? 0 : -1}
                                    onFocus={() => setFocusedId(condition.id)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(condition); }
                                        else if (moveFocus(e.currentTarget, e.key)) e.preventDefault();
                                    }}
                                >
                                    <div className="feat-name">{condName(condition)}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="feat-detail-panel">
                        {selectedCondition ? (
                            <div className="feat-detail-content">
                                <div className={`detail-header ${isBeneficialCondition(getConditionSlug(selectedCondition.id)) ? 'condition-beneficial' : ''}`}>
                                    <h3>{condName(selectedCondition)}</h3>
                                </div>

                                <div
                                    className="feat-description"
                                    dangerouslySetInnerHTML={{ __html: language === 'it' && selectedCondition.rawDescriptionIt ? cleanDescriptionForDisplay(selectedCondition.rawDescriptionIt, 'it') : selectedCondition.description }}
                                />

                                <div className="detail-actions">
                                    {selectedCondition.isValued && (
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginRight: 12 }}>
                                            {t('conditions.value') || 'Value'}
                                            <input
                                                type="number"
                                                min={1}
                                                max={highest}
                                                value={Math.min(value, highest)}
                                                onChange={e => setValue(Math.min(highest, Math.max(1, parseInt(e.target.value) || 1)))}
                                                style={{ width: 56 }}
                                            />
                                        </label>
                                    )}
                                    <button className="add-btn" disabled={redundant} onClick={handleAdd}>
                                        {redundant ? t('feats.alreadyTaken') : t('actions.addCondition') || 'Add Condition'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                {t('browser.selectCondition') || 'Select a condition to view details'}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
