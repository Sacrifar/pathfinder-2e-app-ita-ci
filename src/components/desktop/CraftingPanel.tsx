import { foldName as normalizeSearch } from '../../utils/searchText';
import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
/**
 * CraftingPanel Component
 * Manages Formula Book, Crafting Projects, and Daily Items (Alchemist)
 */

import React, { useState, useMemo } from 'react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';
import { coinsFromCopper, earnIncome } from '../../data/gmCheatSheet';
import { getProficiencyBonusForRank } from '../../utils/proficiencyBonus';
import { cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import { Character } from '../../types/character';
import { classViewOf } from '../../utils/classFeatureOf';
import {
    addFormulaBookItem, getFormulaBookGear, hasFormulaBookItem, isEligibleAdvancedAlchemyItem,
    getAdvancedAlchemyRemainingSlots, getAdvancedAlchemyMaxSlots, getAdvancedAlchemyUsedSlots,
} from '../../utils/alchemistQuickAlchemy';
import { getMunitionSlots } from '../../utils/craftingSlots';
import {
    cancelCraftingProject, completeCraftingProject, craftingCost, payCraftingBalance, remainingCraftingCopper, startCraftingProject,
} from '../../utils/sheetCharacterActions';
import { getHerbalItemBatchSize, getPreparedGadgetSlots, getPreparedSnareEntries, getSnarecrafterClassDC } from '../../utils/craftingSlots';
import '../../styles/crafting-formula-modal.css';
import { confirmFormulaBookChoice, getFormulaBookPage } from '../../utils/craftingFormulaBook';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import {
    ALCHEMICAL_CRAFTING_FORMULA_SLOTS,
    confirmAlchemicalCraftingFormula,
    findCraftingProjectItem,
    getAlchemicalCraftingFeatIndex,
    getAlchemicalCraftingFormulaChoices,
    getAlchemicalCraftingFormulaOptions,
    getAlchemicalCraftingFormulaRules,
    getCraftingFormulaItems, knownCraftingFormulas, munitionBatchSize, isMunition,
} from '../../utils/alchemicalCraftingFormulas';

interface CraftingPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

function AlchemicalCraftingFormulaChoices({ character, onCharacterUpdate }: CraftingPanelProps) {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();
    const [selection, setSelection] = useState<{ slot: number; value: string } | null>(null);
    useBackToClose(selection !== null, () => setSelection(null));
    const [levelFilter, setLevelFilter] = useState('');
    const [search, setSearch] = useState('');
    const choices = getAlchemicalCraftingFormulaChoices(character);
    const optionsBySlot = useMemo(() => Array.from({ length: ALCHEMICAL_CRAFTING_FORMULA_SLOTS }, (_, slot) =>
        getAlchemicalCraftingFormulaOptions(character, slot)
            .sort((a, b) => getName(a).localeCompare(getName(b), language))), [character, getName, language]);
    const allItems = useMemo(() => getCraftingFormulaItems(), []);
    const rules = getAlchemicalCraftingFormulaRules(character);
    const available = selection ? optionsBySlot[selection.slot].filter(item => item.id === choices[selection.slot] || (
        !character.formulas?.includes(item.id)
        && !choices.some((id, index) => index !== selection.slot && id === item.id)
    )) : [];
    const availableLevels = [...new Set(available.map(item => item.level))].sort((a, b) => a - b);
    const query = normalizeSearch(search.trim());
    const findFormer = useFormerNames();
    const filteredAvailable = searchWithFormerNames(available.filter(item => !levelFilter || item.level === Number(levelFilter)), search,
        item => normalizeSearch(getName(item)).includes(query), 'equipment', findFormer, 'shown');
    const saved = selection ? choices[selection.slot] : '';
    const savedOutsideOptions = !!selection && !!saved && !optionsBySlot[selection.slot].some(item => item.id === saved);
    const savedItem = savedOutsideOptions ? allItems.find(item => item.id === saved) : undefined;
    const canConfirm = !!selection?.value && available.some(item => item.id === selection.value)
        && (selection.value !== saved || !character.formulas?.includes(selection.value));
    const itemLabel = (item: typeof allItems[number]) => `${getName(item)} (${t('crafting.formulaLevelShort')} ${item.level})`;
    // Preserve paragraph boundaries while cleaning HTML and Foundry annotations into plain text.
    const formatDescription = (item: typeof allItems[number]) => getDescription(item)
        .split(/<\/(?:p|h[1-6]|li|tr)>|<br\s*\/?>/i)
        .map(block => cleanDescriptionForDisplay(block, language)).filter(Boolean).join('\n\n');

    return (
        <fieldset style={{ margin: '0 0 20px', padding: '12px', border: '1px solid var(--border-primary, #333)', borderRadius: '8px' }}>
            <legend>{t('crafting.alchemicalCraftingFormulas')}</legend>
            <p>{t('crafting.alchemicalCraftingFormulasHint')}</p>
            <ul>{rules.map(rule => <li key={rule}>{t(`crafting.formulaRule.${rule}`)}</li>)}</ul>
            {choices.map((saved, slot) => {
                // Preserve existing choices after changing sources or lowering level.
                const savedOutsideOptions = saved && !optionsBySlot[slot].some(item => item.id === saved);
                const savedItem = allItems.find(item => item.id === saved);
                return (
                    <div key={slot} className="crafting-formula-slot">
                        <span id={`alchemical-crafting-formula-label-${slot}`}>{t('crafting.formulaSlot')} {slot + 1}</span>
                        <button
                            type="button"
                            id={`alchemical-crafting-formula-${slot}`}
                            className="crafting-formula-trigger"
                            aria-labelledby={`alchemical-crafting-formula-label-${slot} alchemical-crafting-formula-${slot}`}
                            aria-haspopup="dialog"
                            onClick={() => {
                                setLevelFilter('');
                                setSearch('');
                                setSelection({ slot, value: saved });
                            }}
                        >
                            {saved ? savedItem ? itemLabel(savedItem) : saved : t('crafting.chooseFormula')}
                            {savedOutsideOptions && ` (${t('crafting.formulaPreviouslySelected')})`}
                        </button>
                    </div>
                );
            })}
            {selection && (
                <div className="modal-overlay" onClick={() => setSelection(null)}>
                    <div className="selection-modal crafting-formula-modal" role="dialog" aria-modal="true"
                        aria-labelledby="alchemical-crafting-modal-title"
                        onClick={event => event.stopPropagation()}
                        onKeyDown={event => { if (event.key === 'Escape') setSelection(null); }}>
                        <div className="modal-header">
                            <h2 id="alchemical-crafting-modal-title">{t('crafting.chooseFormula')} — {t('crafting.formulaSlot')} {selection.slot + 1}</h2>
                            <button type="button" className="modal-close" aria-label={t('ui.close')} onClick={() => setSelection(null)}><Icon name="close" /></button>
                        </div>
                        <div className="modal-content">
                            <p>{t('crafting.selectFormulaHint')}</p>
                            <div className="crafting-formula-filters">
                                <label htmlFor="alchemical-crafting-level-filter">
                                    {t('crafting.formulaLevelFilter')}
                                    <select id="alchemical-crafting-level-filter" value={levelFilter}
                                        onChange={event => setLevelFilter(event.target.value)}>
                                        <option value="">{t('crafting.formulaAllLevels')}</option>
                                        {availableLevels.map(level => <option key={level} value={level}>{level}</option>)}
                                    </select>
                                </label>
                                <label htmlFor="alchemical-crafting-search">
                                    {t('crafting.formulaSearch')}
                                    <input id="alchemical-crafting-search" type="search" value={search} autoFocus
                                        placeholder={t('crafting.formulaSearchPlaceholder')}
                                        onChange={event => setSearch(event.target.value)} />
                                </label>
                            </div>
                            {savedOutsideOptions && (
                                <div className="crafting-formula-previous">
                                    <strong>{savedItem ? itemLabel(savedItem) : saved} ({t('crafting.formulaPreviouslySelected')})</strong>
                                    {savedItem && <span className="crafting-formula-description">{formatDescription(savedItem)}</span>}
                                </div>
                            )}
                            <div className="crafting-formula-list" role="group" aria-label={t('crafting.availableFormulas')}>
                                {filteredAvailable.map(item => (
                                    <button type="button" key={item.id} data-formula-id={item.id}
                                        className="crafting-formula-option" aria-pressed={selection.value === item.id}
                                        onClick={() => setSelection({ ...selection, value: item.id })}>
                                        <strong>{itemLabel(item)}<FormerNameNote find={findFormer} category="equipment" item={item} query={search} /></strong>
                                        <span className="crafting-formula-description">{formatDescription(item)}</span>
                                    </button>
                                ))}
                            </div>
                            {!filteredAvailable.length && <p>{t('crafting.noAvailableFormulas')}</p>}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="modal-btn modal-btn-secondary" onClick={() => setSelection(null)}>{t('actions.cancel')}</button>
                            <button type="button" className="modal-btn modal-btn-primary" disabled={!canConfirm} onClick={() => {
                                if (!canConfirm) return;
                                onCharacterUpdate(confirmAlchemicalCraftingFormula(character, selection.slot, selection.value));
                                setSelection(null);
                            }}>{t('actions.confirm')}</button>
                        </div>
                    </div>
                </div>
            )}
        </fieldset>
    );
}

// Unstyled buttons inherit the UA dark text colour, unreadable on the dark panel.
const herbalButtonStyle: React.CSSProperties = {
    color: 'var(--text-primary, #fff)',
    background: 'var(--bg-secondary, #2a2a2a)',
    border: '1px solid var(--border-primary, #333)',
    borderRadius: '4px',
    padding: '4px 10px',
    font: 'inherit',
    cursor: 'pointer',
};

export const CraftingPanel: React.FC<CraftingPanelProps> = ({
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<'formulas' | 'projects' | 'daily'>('formulas');
    const [showAddFormula, setShowAddFormula] = useState(false);
    const [formulaSearch, setFormulaSearch] = useState('');
    const [formulaPage, setFormulaPage] = useState(1);
    const [showNewProject, setShowNewProject] = useState(false);
    const [selectedFormulaId, setSelectedFormulaId] = useState('');
    const [projectCost, setProjectCost] = useState('');
    const [detailItemId, setDetailItemId] = useState<string | null>(null);
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();

    // Get crafting proficiency
    const craftingSkill = character.skills?.find(s => s.name.toLowerCase() === 'crafting');
    const craftingProficiency = craftingSkill?.proficiency || 'untrained';
    const level = character.level || 1;

    const proficiencyBonus = getProficiencyBonusForRank(craftingProficiency, level, character.variantRules?.proficiencyWithoutLevel);

    // What a day of work takes off the cost, in copper: the Income Earned table at the character's own level and Crafting rank (Player Core p. 236).
    // From 1st level it is always whole silver pieces, the unit the projects are saved in
    const dailyCopper = craftingProficiency === 'untrained' ? 0 : earnIncome({ taskLevel: Math.min(20, level), rank: craftingProficiency }).success;
    const cost = craftingCost(projectCost);
    const money = (cp: number) => formatCurrency({ pp: 0, ...coinsFromCopper(cp) }, getCurrencyUnits(t));

    // Get all available gear items for formula selection
    const allGear = useMemo(() => getCraftingFormulaItems(), []);
    useBackToClose(showAddFormula, () => setShowAddFormula(false));
    useBackToClose(showNewProject, () => setShowNewProject(false));
    useBackToClose(detailItemId !== null && allGear.some(item => item.id === detailItemId), () => setDetailItemId(null));

    // Get character's formulas
    const formulas = knownCraftingFormulas(character);
    const munitions = getMunitionSlots(character) > 0;
    const batchSize = (id: string) => munitions ? munitionBatchSize(id) : 1;
    const munitionFormulas = munitions ? allGear.filter(item => formulas.includes(item.id) && isMunition(item)
        && isEligibleAdvancedAlchemyItem(character, item)) : [];
    const craftingProjects = character.crafting?.projects || [];
    const dailyItems = character.crafting?.dailyItems || [];
    const hasHerbalist = getHerbalItemBatchSize(character) > 0;
    const herbalBatchSize = munitions ? getAdvancedAlchemyMaxSlots(character) : getHerbalItemBatchSize(character);
    const snareEntries = getPreparedSnareEntries(character);
    const snareDC = getSnarecrafterClassDC(character);
    const gadgetSlots = getPreparedGadgetSlots(character);
    const herbalFormulas = allGear.filter(item => formulas.includes(item.id) && item.level <= level
        && ['alchemical', 'consumable', 'healing'].every(trait => item.traits.includes(trait)));
    const dailyItemCount = munitions ? getAdvancedAlchemyUsedSlots(character) : dailyItems.reduce((total, item) => total + item.quantity, 0);
    const canPrepareHerbalItem = (id: string) => herbalBatchSize > dailyItemCount
        && herbalFormulas.some(item => item.id === id);

    // Get available formulas (items character doesn't have yet)
    const findFormer = useFormerNames();
    const availableFormulas = showAddFormula ? getFormulaBookPage(character, formulaSearch, formulaPage, allGear, findFormer) : null;

    // Add formula to character's formula book
    const handleAddFormula = (formulaId: string) => {
        onCharacterUpdate(confirmFormulaBookChoice(character, formulaId, allGear));
        setShowAddFormula(false);
    };

    // Remove formula from character's formula book
    const handleRemoveFormula = (formulaId: string) => {
        const updatedFormulas = (character.formulas ?? []).filter(id => id !== formulaId);
        onCharacterUpdate({
            ...character,
            formulas: updatedFormulas,
        });
    };

    // Start a new crafting project
    const handleStartProject = () => {
        if (!cost || !formulas.includes(selectedFormulaId)) return;

        const formula = allGear.find(item => item.id === selectedFormulaId);
        if (!formula) return;

        const next = startCraftingProject(character, formula.name, projectCost);
        if (!next) { alert(t('errors.insufficientFunds')); return; }
        onCharacterUpdate(next);

        setShowNewProject(false);
        setSelectedFormulaId('');
        setProjectCost('');
    };

    const handlePayBalance = (id: string) => {
        const next = payCraftingBalance(character, id);
        if (!next) { alert(t('errors.insufficientFunds')); return; }
        onCharacterUpdate(next);
    };

    // Add a day of work to a project
    const handleAddDay = (projectId: string) => {
        const updatedProjects = craftingProjects.map(project => {
            if (project.id === projectId && !project.isFinished) {
                const remaining = remainingCraftingCopper(project);
                return {
                    ...project,
                    progress: dailyCopper >= remaining ? project.targetValue : (Math.round(project.progress * 10) + dailyCopper) / 10,
                    daysSpent: project.daysSpent + 1,
                    isFinished: dailyCopper >= remaining,
                };
            }
            return project;
        });

        onCharacterUpdate({
            ...character,
            crafting: {
                ...character.crafting,
                dailyItems: character.crafting?.dailyItems || [],
                projects: updatedProjects,
            },
        });
    };

    // Complete a finished project and add to inventory
    const handleCompleteProject = (projectId: string) => {
        // Collection never charges the character.
        const completed = completeCraftingProject(character, projectId, allGear);
        if (!completed) return;
        onCharacterUpdate({
            ...completed,
            crafting: { ...completed.crafting, dailyItems: completed.crafting?.dailyItems || [], projects: completed.crafting?.projects || [] },
        });

        alert(t('crafting.projectCompleted'));
    };

    // Daily preparations require no check, downtime progress, or raw materials/gold.
    // Same limits for the «+» (disabled with a hint) and for the handler.
    // Alchemist Advanced Alchemy: same eligibility and slot limit as the Alchemist modal.
    // (Dual Class: also when the Alchemist is the second class; the write below stays on the whole character)
    // Why the «+» is off, as the i18n key of its hint (one message per reason): undefined = it can add one.
    const dailyAddBlock = (itemId: string): string | undefined => {
        if (munitions) {
            const item = allGear.find(g => g.id === itemId);
            if (!item || !isEligibleAdvancedAlchemyItem(character, item)) return 'crafting.dailyNotEligible';
            return getAdvancedAlchemyRemainingSlots(character) < 1 ? 'crafting.dailyLimitReached' : undefined;
        }
        if (hasHerbalist && !canPrepareHerbalItem(itemId)) {
            return herbalFormulas.some(item => item.id === itemId) ? 'crafting.dailyHerbalFull' : 'crafting.dailyHerbalIneligible';
        }
        const alchemist = classViewOf(character, 'Alchemist');
        if (alchemist) {
            const item = allGear.find(g => g.id === itemId);
            if (!item || !isEligibleAdvancedAlchemyItem(alchemist, item)) return 'crafting.dailyNotEligible';
            if (getAdvancedAlchemyRemainingSlots(alchemist) < 1) return 'crafting.dailyLimitReached';
        }
        return undefined;
    };
    const canAddDailyItem = (itemId: string): boolean => dailyAddBlock(itemId) === undefined;

    const handleAddDailyItem = (itemId: string) => {
        if (!canAddDailyItem(itemId)) return;
        const existing = dailyItems.find(d => d.id === itemId);
        if (existing) {
            // Increment quantity
            const updatedDailyItems = dailyItems.map(d =>
                d.id === itemId ? { ...d, quantity: d.quantity + batchSize(itemId) } : d
            );
            onCharacterUpdate({
                ...character,
                crafting: {
                    ...character.crafting,
                    projects: character.crafting?.projects || [],
                    dailyItems: updatedDailyItems,
                },
            });
        } else {
            // Add new item
            const updatedDailyItems = [...dailyItems, { id: itemId, quantity: batchSize(itemId) }];
            onCharacterUpdate({
                ...character,
                crafting: {
                    ...character.crafting,
                    projects: character.crafting?.projects || [],
                    dailyItems: updatedDailyItems,
                },
            });
        }
    };

    // Remove daily item
    const handleRemoveDailyItem = (itemId: string) => {
        const existing = dailyItems.find(d => d.id === itemId);
        if (existing && existing.quantity > batchSize(itemId)) {
            // Decrement quantity
            const updatedDailyItems = dailyItems.map(d =>
                d.id === itemId ? { ...d, quantity: d.quantity - batchSize(itemId) } : d
            );
            onCharacterUpdate({
                ...character,
                crafting: {
                    ...character.crafting,
                    projects: character.crafting?.projects || [],
                    dailyItems: updatedDailyItems,
                },
            });
        } else {
            // Remove item
            const updatedDailyItems = dailyItems.filter(d => d.id !== itemId);
            onCharacterUpdate({
                ...character,
                crafting: {
                    ...character.crafting,
                    projects: character.crafting?.projects || [],
                    dailyItems: updatedDailyItems,
                },
            });
        }
    };

    return (
        <div className="crafting-panel">
            {/* Tabs */}
            <div className="crafting-tabs">
                <button
                    onClick={() => setActiveTab('formulas')}
                    className={`crafting-tab${activeTab === 'formulas' ? ' active' : ''}`}
                >
                    {t('crafting.formulas')}
                </button>
                <button
                    id="crafting-projects-tab"
                    onClick={() => setActiveTab('projects')}
                    className={`crafting-tab${activeTab === 'projects' ? ' active' : ''}`}
                >
                    {t('crafting.projects')}
                </button>
                <button
                    id="crafting-daily-tab"
                    onClick={() => setActiveTab('daily')}
                    className={`crafting-tab${activeTab === 'daily' ? ' active' : ''}`}
                >
                    {t('crafting.dailyItems')}
                </button>
            </div>

            {/* Formulas Tab */}
            {activeTab === 'formulas' && (
                <div>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '20px',
                    }}>
                        <h3 style={{ margin: 0, color: 'var(--text-primary, #fff)' }}>
                            {t('crafting.formulas')}
                        </h3>
                        <button
                            onClick={() => {
                                setFormulaSearch('');
                                setFormulaPage(1);
                                setShowAddFormula(true);
                            }}
                            data-testid="add-formula"
                            className="crafting-add-btn"
                        >
                            + {t('crafting.addFormula')}
                        </button>
                    </div>

                    {munitions && getFormulaBookGear() && !hasFormulaBookItem(character) && (
                        <button type="button" className="crafting-add-btn" id="munitions-add-book"
                            onClick={() => onCharacterUpdate(addFormulaBookItem(character))}>
                            {t('alchemist.formulaBookAdd')}
                        </button>
                    )}

                    {getAlchemicalCraftingFeatIndex(character) >= 0 && (
                        <AlchemicalCraftingFormulaChoices
                            key={`${character.id}:${getAlchemicalCraftingFeatIndex(character)}`}
                            character={character}
                            onCharacterUpdate={onCharacterUpdate}
                        />
                    )}

                    {formulas.length === 0 ? (
                        <div style={{
                            padding: '40px',
                            textAlign: 'center',
                            color: 'var(--text-secondary, #888)',
                        }}>
                            {t('crafting.emptyFormulas')}
                        </div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                            gap: '12px',
                        }}>
                            {formulas.map(formulaId => {
                                const formula = allGear.find(item => item.id === formulaId);
                                if (!formula) return null;

                                return (
                                    <div
                                        key={formulaId}
                                        style={{
                                            background: 'var(--bg-secondary, #2a2a2a)',
                                            border: '1px solid var(--border-primary, #333)',
                                            borderRadius: '8px',
                                            padding: '12px',
                                        }}
                                    >
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'start',
                                            marginBottom: '8px',
                                        }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{
                                                    color: 'var(--text-primary, #fff)',
                                                    fontWeight: 'bold',
                                                    marginBottom: '4px',
                                                }}>
                                                    {language === 'it' && formula.nameIt ? formula.nameIt : formula.name}
                                                </div>
                                                <div style={{
                                                    fontSize: '12px',
                                                    color: 'var(--text-secondary, #888)',
                                                }}>
                                                    {t('crafting.level')}: {formula.level} | {t('crafting.price')}: {formatAmount(formula.priceGp, language, 2)} {getCurrencyUnits(t).gp}
                                                </div>
                                            </div>
                                            <button
                                                hidden={!character.formulas?.includes(formulaId)}
                                                onClick={() => handleRemoveFormula(formulaId)}
                                                aria-label={t('actions.remove') || 'Remove'}
                                                title={t('actions.remove') || 'Remove'}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: 'var(--color-danger, #dc2626)',
                                                    cursor: 'pointer',
                                                    fontSize: '18px',
                                                    lineHeight: '1',
                                                }}
                                            >
                                                <Icon name="close" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
                <div>
                    {hasHerbalist && <p>
                        {t('crafting.herbalProjectsHint')}{' '}
                        <button type="button" id="crafting-herbal-daily-link" style={herbalButtonStyle} onClick={() => setActiveTab('daily')}>
                            {t('crafting.dailyItems')}
                        </button>
                    </p>}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '20px',
                    }}>
                        <h3 style={{ margin: 0, color: 'var(--text-primary, #fff)' }}>
                            {t('crafting.projects')}
                        </h3>
                        <button
                            onClick={() => setShowNewProject(true)}
                            style={{
                                padding: '8px 16px',
                                background: 'var(--color-primary, #3b82f6)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                            }}
                        >
                            + {t('crafting.newProject')}
                        </button>
                    </div>

                    <div style={{
                        background: 'var(--bg-secondary, #2a2a2a)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '8px',
                        padding: '12px',
                        marginBottom: '20px',
                    }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary, #888)' }}>
                            {t('crafting.proficiencyBonus')}: +{proficiencyBonus} | {t('crafting.costReduction')}: {money(dailyCopper)}/{t('itemAct.unit.day')}
                        </div>
                    </div>

                    {craftingProjects.length === 0 ? (
                        <div style={{
                            padding: '40px',
                            textAlign: 'center',
                            color: 'var(--text-secondary, #888)',
                        }}>
                            {t('crafting.emptyProjects')}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {craftingProjects.map(project => {
                                const progressPercent = (project.progress / project.targetValue) * 100;
                                const remaining = remainingCraftingCopper(project);

                                return (
                                    <div
                                        key={project.id}
                                        style={{
                                            background: 'var(--bg-secondary, #2a2a2a)',
                                            border: '1px solid var(--border-primary, #333)',
                                            borderRadius: '8px',
                                            padding: '16px',
                                        }}
                                    >
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: '12px',
                                        }}>
                                            <div style={{
                                                color: 'var(--text-primary, #fff)',
                                                fontWeight: 'bold',
                                                fontSize: '16px',
                                            }}>
                                                {(() => { const f = findCraftingProjectItem(allGear, project.name); return f && language === 'it' && f.nameIt ? f.nameIt : project.name; })()}
                                            </div>
                                            {project.isFinished && (
                                                <span className="crafting-complete" style={{
                                                    padding: '4px 12px',
                                                    background: 'var(--color-success, #10b981)',
                                                    color: 'white',
                                                    borderRadius: '12px',
                                                    fontSize: '12px',
                                                }}>
                                                    {t('crafting.complete')}
                                                </span>
                                            )}
                                        </div>

                                        {/* Progress bar */}
                                        <div style={{
                                            width: '100%',
                                            height: '8px',
                                            background: 'var(--bg-elevated, #1a1a1a)',
                                            borderRadius: '4px',
                                            overflow: 'hidden',
                                            marginBottom: '8px',
                                        }}>
                                            <div
                                                style={{
                                                    width: `${progressPercent}%`,
                                                    height: '100%',
                                                    background: project.isFinished
                                                        ? 'var(--color-success, #10b981)'
                                                        : 'var(--color-primary, #3b82f6)',
                                                    transition: 'width 0.3s ease',
                                                }}
                                            />
                                        </div>

                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            fontSize: '12px',
                                            color: 'var(--text-secondary, #888)',
                                            marginBottom: '12px',
                                        }}>
                                            <span>{formatAmount(project.progress, language)} / {formatAmount(project.targetValue, language)} {getCurrencyUnits(t).sp}</span>
                                            <span>{t('crafting.daysSpent')}: {project.daysSpent}</span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            {!project.isFinished ? (
                                                <button
                                                    onClick={() => handleAddDay(project.id)}
                                                    disabled={project.paidCopper !== undefined && dailyCopper === 0}
                                                    style={{
                                                        flex: 1,
                                                        padding: '8px',
                                                        background: 'var(--color-primary, #3b82f6)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    + {t('crafting.addDay')}
                                                </button>
                                            ) : (
                                                <button
                                                    className="crafting-collect-btn"
                                                    onClick={() => handleCompleteProject(project.id)}
                                                    style={{
                                                        flex: 1,
                                                        padding: '8px',
                                                        background: 'var(--color-success, #10b981)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    {t('crafting.collectItem')}
                                                </button>
                                            )}
                                        </div>
                                        {project.paidCopper !== undefined && (!project.isFinished || project.daysSpent === 0) && (
                                            <div className="form-actions">
                                                {!project.isFinished && remaining > 0 && (
                                                    <button className="crafting-add-btn" onClick={() => handlePayBalance(project.id)}>
                                                        {t('crafting.payBalance').replace('{amount}', money(remaining))}
                                                    </button>
                                                )}
                                                <button className="btn-secondary" onClick={() => {
                                                    if (project.daysSpent && !window.confirm(t('crafting.cancelWorked'))) return;
                                                    const next = cancelCraftingProject(character, project.id);
                                                    if (next) onCharacterUpdate(next);
                                                }}>
                                                    {project.daysSpent === 0
                                                        ? t('crafting.cancelRefund').replace('{amount}', money(project.paidCopper))
                                                        : t('crafting.cancelProject')}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Daily Items Tab */}
            {activeTab === 'daily' && (
                <div>
                    <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary, #fff)' }}>
                        {t('crafting.dailyItems')}
                    </h3>

                    {munitions && (
                        <fieldset>
                            <legend>{t('crafting.munitions')} · {dailyItemCount} / {getAdvancedAlchemyMaxSlots(character)}</legend>
                            {munitionFormulas.map(item => (
                                <button type="button" key={item.id} id={`munition-create-${item.id}`}
                                    disabled={!canAddDailyItem(item.id)} onClick={() => handleAddDailyItem(item.id)}
                                    style={herbalButtonStyle}>
                                    + {getName(item)} ×{batchSize(item.id)}
                                </button>
                            ))}
                        </fieldset>
                    )}

                    {snareEntries.length > 0 && (
                        <fieldset style={{ marginBottom: '20px', padding: '12px' }}>
                            <legend>{t('snares.preparedDaily')}</legend>
                            {snareEntries.map(e => (
                                <p key={e.entry}>
                                    {t(e.entry === 'snareSpecialist' ? 'snares.entrySnareSpecialist' : 'snares.entrySnarecrafter')}: {e.slots}
                                </p>
                            ))}
                            <p>{t('snares.preparedHint')}</p>
                            {snareDC !== undefined && <p className="snare-class-dc">{t('snares.classDC').split('{dc}').join(String(snareDC))}</p>}
                        </fieldset>
                    )}

                    {gadgetSlots > 0 && (
                        <fieldset style={{ marginBottom: '20px', padding: '12px' }}>
                            <legend>{t('gadgets.preparedDaily')}</legend>
                            <p>{t('gadgets.entryGadgetSpecialist')}: {gadgetSlots}</p>
                            <p>{t('gadgets.preparedHint')}</p>
                        </fieldset>
                    )}

                    {hasHerbalist && (
                        <fieldset style={{ marginBottom: '20px', padding: '12px' }}>
                            <legend>{t('crafting.herbalItems')}</legend>
                            <p>{t('crafting.herbalItemsHint')}</p>
                            <label htmlFor="herbalist-wilderness">
                                <input id="herbalist-wilderness" type="checkbox"
                                    checked={character.crafting?.herbalistPreparationsInWilderness !== false}
                                    onChange={event => onCharacterUpdate({
                                        ...character,
                                        crafting: {
                                            ...character.crafting,
                                            projects: craftingProjects,
                                            dailyItems,
                                            herbalistPreparationsInWilderness: event.target.checked,
                                        },
                                    })} />{' '}
                                {t('crafting.herbalWilderness')}
                            </label>
                            <p>{t('crafting.herbalPrepared')}: {dailyItemCount} / {herbalBatchSize}
                                {' | '}{t('crafting.herbalCost')}</p>
                            {dailyItemCount > herbalBatchSize && <p role="status">{t('crafting.herbalOverLimit')}</p>}
                            {herbalFormulas.length === 0 && <p>{t('crafting.noHerbalFormulas')}</p>}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {herbalFormulas.map(item => (
                                    <button type="button" key={item.id} id={`herbal-item-create-${item.id}`}
                                        disabled={!canPrepareHerbalItem(item.id)} onClick={() => handleAddDailyItem(item.id)}
                                        style={{ ...herbalButtonStyle, opacity: canPrepareHerbalItem(item.id) ? 1 : 0.5 }}>
                                        {t('crafting.prepareHerbalItem')}: {language === 'it' && item.nameIt ? item.nameIt : item.name}
                                        {' '}({t('crafting.formulaLevelShort')} {item.level})
                                    </button>
                                ))}
                            </div>
                            <button type="button" id="herbalist-new-preparations" disabled={!dailyItems.length}
                                style={{ ...herbalButtonStyle, opacity: dailyItems.length ? 1 : 0.5 }}
                                onClick={() => onCharacterUpdate({
                                    ...character,
                                    crafting: { ...character.crafting, projects: craftingProjects, dailyItems: [] },
                                })}>
                                {t('crafting.newDailyPreparations')}
                            </button>
                        </fieldset>
                    )}

                    {dailyItems.length === 0 ? (
                        <div style={{
                            padding: '40px',
                            textAlign: 'center',
                            color: 'var(--text-secondary, #888)',
                        }}>
                            {t('crafting.emptyDailyItems')}
                        </div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '12px',
                        }}>
                            {dailyItems.map(dailyItem => {
                                const item = allGear.find(i => i.id === dailyItem.id);
                                if (!item) return null;

                                return (
                                    <div
                                        key={dailyItem.id}
                                        style={{
                                            background: 'var(--bg-secondary, #2a2a2a)',
                                            border: '1px solid var(--border-primary, #333)',
                                            borderRadius: '8px',
                                            padding: '12px',
                                        }}
                                    >
                                        <button type="button" id={`daily-item-details-${dailyItem.id}`}
                                            onClick={() => setDetailItemId(item.id)}
                                            style={{
                                                display: 'block',
                                                padding: 0,
                                                marginBottom: '8px',
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--text-primary, #fff)',
                                                fontWeight: 'bold',
                                                font: 'inherit',
                                                textAlign: 'left',
                                                textDecoration: 'underline',
                                                cursor: 'pointer',
                                            }}>
                                            {getName(item)}
                                        </button>
                                        {hasHerbalist && ['alchemical', 'consumable', 'healing'].every(trait => item.traits.includes(trait))
                                            && <p>{t('crafting.herbalItems')} — {t('crafting.herbalCost')}</p>}
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                        }}>
                                            <span style={{
                                                fontSize: '14px',
                                                color: 'var(--text-secondary, #888)',
                                            }}>
                                                ×{dailyItem.quantity}
                                            </span>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                <button
                                                    id={`daily-item-add-${dailyItem.id}`}
                                                    disabled={!canAddDailyItem(dailyItem.id)}
                                                    title={dailyAddBlock(dailyItem.id) ? t(dailyAddBlock(dailyItem.id)!) : undefined}
                                                    onClick={() => handleAddDailyItem(dailyItem.id)}
                                                    style={{
                                                        width: '28px',
                                                        height: '28px',
                                                        background: 'var(--color-primary, #3b82f6)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '4px',
                                                        cursor: 'pointer',
                                                        fontSize: '16px',
                                                    }}
                                                >
                                                    +
                                                </button>
                                                <button
                                                    id={`daily-item-remove-${dailyItem.id}`}
                                                    onClick={() => handleRemoveDailyItem(dailyItem.id)}
                                                    style={{
                                                        width: '28px',
                                                        height: '28px',
                                                        background: 'var(--color-danger, #dc2626)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '4px',
                                                        cursor: 'pointer',
                                                        fontSize: '16px',
                                                    }}
                                                >
                                                    −
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {detailItemId && (() => {
                const detailItem = allGear.find(i => i.id === detailItemId);
                if (!detailItem) return null;
                // Preserve paragraph boundaries while cleaning HTML and Foundry annotations into plain text.
                const description = getDescription(detailItem)
                    .split(/<\/(?:p|h[1-6]|li|tr)>|<br\s*\/?>/i)
                    .map(block => cleanDescriptionForDisplay(block, language)).filter(Boolean).join('\n\n');
                return (
                    <div className="modal-overlay" onClick={() => setDetailItemId(null)}>
                        <div className="selection-modal" role="dialog" aria-modal="true" aria-labelledby="daily-item-details-title"
                            onClick={event => event.stopPropagation()}
                            onKeyDown={event => { if (event.key === 'Escape') setDetailItemId(null); }}>
                            <div className="modal-header">
                                <h3 id="daily-item-details-title">{getName(detailItem)}</h3>
                                <button type="button" className="modal-close" aria-label={t('ui.close')} onClick={() => setDetailItemId(null)}><Icon name="close" /></button>
                            </div>
                            <div className="modal-content" style={{ whiteSpace: 'pre-line' }}><DegreeOfSuccessText text={description} /></div>
                        </div>
                    </div>
                );
            })()}

            {/* Add Formula Modal */}
            {availableFormulas && (
                <div
                    data-modal-overlay
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999,
                    }}
                    onClick={() => setShowAddFormula(false)}
                >
                    <div role="dialog" aria-modal="true" aria-label={t('crafting.addFormula')}
                        style={{
                            background: 'var(--bg-elevated, #1a1a1a)',
                            borderRadius: '12px',
                            padding: '24px',
                            maxWidth: '600px',
                            width: '90%',
                            maxHeight: '80vh',
                            overflowY: 'auto',
                            border: '1px solid var(--border-primary, #333)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{
                            margin: '0 0 20px 0',
                            color: 'var(--text-primary, #fff)',
                        }}>
                            {t('crafting.addFormula')}
                        </h3>
                        <div className="crafting-formula-filters">
                            <label>
                                {t('crafting.formulaSearch')}
                                <input data-testid="formula-search" type="search" autoFocus value={formulaSearch} placeholder={t('crafting.formulaSearchPlaceholder')}
                                    onChange={event => { setFormulaSearch(event.target.value); setFormulaPage(1); }} />
                            </label>
                        </div>
                        {availableFormulas.pages > 1 && <div className="crafting-formula-filters">
                            <button type="button" className="crafting-add-btn" disabled={availableFormulas.page === 1}
                                onClick={() => setFormulaPage(availableFormulas.page - 1)}>{t('crafting.previousPage')}</button>
                            <span aria-live="polite">{availableFormulas.page} / {availableFormulas.pages}</span>
                            <button type="button" className="crafting-add-btn" disabled={availableFormulas.page === availableFormulas.pages}
                                onClick={() => setFormulaPage(availableFormulas.page + 1)}>{t('crafting.nextPage')}</button>
                        </div>}
                        {!availableFormulas.items.length && <p>{t('crafting.noFormulaResults')}</p>}

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '8px',
                        }}>
                            {availableFormulas.items.map(formula => (
                                <button type="button" className="crafting-formula-option"
                                    key={formula.id} data-formula-id={formula.id}
                                    onClick={() => handleAddFormula(formula.id)}
                                >
                                    <strong>{getName(formula)}<FormerNameNote find={findFormer} category="equipment" item={formula} query={formulaSearch} /></strong>
                                    <span className="crafting-formula-description">
                                        {t('crafting.level')}: {formula.level} · {t('runeUi.rarity.' + formula.rarity)} · {formatAmount(formula.priceGp, language, 2)} {getCurrencyUnits(t).gp}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <button
                            data-modal-close
                            onClick={() => setShowAddFormula(false)}
                            style={{
                                marginTop: '20px',
                                width: '100%',
                                padding: '10px',
                                background: 'var(--bg-elevated, #1a1a1a)',
                                color: 'var(--text-primary, #fff)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                            }}
                        >
                            {t('actions.cancel')}
                        </button>
                    </div>
                </div>
            )}

            {/* New Project Modal */}
            {showNewProject && (
                <div
                    data-modal-overlay
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999,
                    }}
                    onClick={() => setShowNewProject(false)}
                >
                    <div role="dialog" aria-modal="true" aria-label={t('crafting.newProject')}
                        style={{
                            background: 'var(--bg-elevated, #1a1a1a)',
                            borderRadius: '12px',
                            padding: '24px',
                            maxWidth: '500px',
                            width: '90%',
                            border: '1px solid var(--border-primary, #333)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{
                            margin: '0 0 20px 0',
                            color: 'var(--text-primary, #fff)',
                        }}>
                            {t('crafting.newProject')}
                        </h3>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: 'var(--text-secondary, #888)',
                            }}>
                                {t('crafting.formulas')}
                            </label>
                            <select
                                value={selectedFormulaId}
                                onChange={(e) => setSelectedFormulaId(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    background: 'var(--bg-secondary, #2a2a2a)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '6px',
                                    color: 'var(--text-primary, #fff)',
                                    fontSize: '14px',
                                }}
                            >
                                <option value="">{t('actions.select')}...</option>
                                {formulas.map(formulaId => {
                                    const formula = allGear.find(item => item.id === formulaId);
                                    if (!formula) return null;
                                    return (
                                        <option key={formulaId} value={formulaId}>
                                            {language === 'it' && formula.nameIt ? formula.nameIt : formula.name}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>

                        <div style={{ marginBottom: '20px' }}>
                            <label style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: 'var(--text-secondary, #888)',
                            }}>
                                {t('crafting.targetValue')} ({getCurrencyUnits(t).gp})
                            </label>
                            <input
                                type="number"
                                value={projectCost}
                                onChange={(e) => setProjectCost(e.target.value)}
                                placeholder={formatAmount(10, language, 1)}
                                min="0.01"
                                step="0.01"
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    background: 'var(--bg-secondary, #2a2a2a)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '6px',
                                    color: 'var(--text-primary, #fff)',
                                    fontSize: '14px',
                                }}
                            />
                        </div>

                        {cost && <p>{t('crafting.initialMaterials').replace('{amount}', money(cost.materials))}</p>}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                data-modal-close
                                onClick={() => setShowNewProject(false)}
                                style={{
                                    flex: 1,
                                    padding: '10px',
                                    background: 'var(--bg-elevated, #1a1a1a)',
                                    color: 'var(--text-primary, #fff)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                }}
                            >
                                {t('actions.cancel')}
                            </button>
                            <button
                                onClick={handleStartProject}
                                disabled={!selectedFormulaId || !cost}
                                style={{
                                    flex: 1,
                                    padding: '10px',
                                    background: 'var(--color-primary, #3b82f6)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    opacity: (!selectedFormulaId || !cost) ? 0.5 : 1,
                                }}
                            >
                                {t('crafting.startProject')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CraftingPanel;
