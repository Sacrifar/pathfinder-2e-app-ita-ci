import { Icon } from '../common/Icon';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import '../../styles/alchemist-modal.css';
import { DetailModal } from './DetailModal';
import { conditionNameTranslations } from '../../data/translations';
import { Character } from '../../types/character';
import {
    getAlchemistResearchField,
    getResearchFieldName,
    hasFieldDiscovery,
    hasAdvancedVials,
    hasGreaterFieldDiscovery,
} from '../../utils/alchemistResearchField';
import {
    getAdvancedAlchemyMaxSlots,
    getAdvancedAlchemyUsedSlots,
    getAdvancedAlchemyRemainingSlots,
    addDailyItem,
    isEligibleAdvancedAlchemyItem,
    getFormulaBookClassAllowance,
    removeDailyItem,
    clearDailyItems,
    createQuickAlchemyItem,
    createQuickVial,
    countQuickAlchemyItems,
    clearQuickAlchemyItems,
    getQuickAlchemyBatchSize,
    hasFormulaBookItem,
    addFormulaBookItem,
    getFormulaBookGear,
} from '../../utils/alchemistQuickAlchemy';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getAlchemistFieldFormulaOptions, getAlchemistFieldFormulas, toggleAlchemistFieldFormula, ALCHEMIST_FIELD_FORMULA_MAX } from '../../utils/alchemistFieldFormulas';
import { calculateClassDCWithConditions } from '../../utils/classProficiency';
import { findVersatileVialsResource, spendVersatileVials, recoverVersatileVials, getVialRecoveryPer10Minutes } from '../../utils/alchemistVials';
import { hasMutantPhysiqueAvailable } from '../../utils/alchemistMutagens';
import { isPhysicalMutagenActive, setPhysicalMutagen, getMutagenTier, setMutagenTier, getAvailableMutagenTiers, type PhysicalMutagen, type MutagenTier } from '../../utils/alchemistPhysicalMutagens';
import { drinkMutagen } from '../../utils/mutagenDrink';
import { physicalMutagenKey } from '../../utils/mutagenRules';
import { PhysicalMutagenControls } from './PhysicalMutagenControls';
import {
    getBombInfo,
    isExpandedSplashActive,
    EXPANDED_SPLASH_TOGGLE,
} from '../../utils/alchemistBombs';
import {
    getElixirInfo,
} from '../../utils/alchemistElixirs';
import {
    getMutagenInfo,
} from '../../utils/alchemistMutagens';
import {
    getPoisonInfo,
} from '../../utils/alchemistPoisons';
import {
    getAlchemicalFamiliarInfo,
} from '../../utils/alchemicalFamiliar';

interface AlchemistModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'daily' | 'bombs' | 'elixirs' | 'mutagens' | 'poisons';

export const AlchemistModal: React.FC<AlchemistModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const ld = useLocalizedDescription();
    const fn = useLocalizedFeatName();

    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [quickItemId, setQuickItemId] = useState('');

    // Get research field info
    const researchField = useMemo(() => getAlchemistResearchField(character), [character]);
    const fieldInfo = useMemo(() => {
        if (!researchField) return null;

        return {
            name: getResearchFieldName(researchField, 'en'),
            nameIt: getResearchFieldName(researchField, 'it'),
            benefit: t(`alchemist.field.${researchField}.benefit`),
            vialsBenefit: t(`alchemist.field.${researchField}.vialsBenefit`),
            discoveryBenefit: t(`alchemist.field.${researchField}.discoveryBenefit`),
            advancedVialsBenefit: t(`alchemist.field.${researchField}.advancedVialsBenefit`),
            greaterFieldDiscoveryBenefit: t(`alchemist.field.${researchField}.greaterFieldDiscoveryBenefit`).replace('{feat}', fn('Expanded Splash')),
        };
    }, [researchField, t, fn]);

    // Get Advanced Alchemy slots info
    const alchemySlots = useMemo(() => {
        return {
            max: getAdvancedAlchemyMaxSlots(character),
            used: getAdvancedAlchemyUsedSlots(character),
            remaining: getAdvancedAlchemyRemainingSlots(character),
        };
    }, [character]);

    // Advanced Alchemy: formulas in the book that can be prepared (consumable alchemical, level <= character level)
    const craftableGear = useMemo(() => getCraftingFormulaItems(), []);
    const eligibleDaily = useMemo(
        () => craftableGear.filter(i => isEligibleAdvancedAlchemyItem(character, i)),
        [craftableGear, character],
    );
    const dailyName = (id: string) => {
        const g = craftableGear.find(i => i.id === id);
        return g ? ((language === 'it' && g.nameIt) || g.name) : id;
    };


    // Get bomb info
    const bombInfo = useMemo(() => {
        return getBombInfo(character);
    }, [character]);

    // Get elixir info
    const elixirInfo = useMemo(() => {
        return getElixirInfo(character);
    }, [character]);

    // Get mutagen info
    const mutagenInfo = useMemo(() => {
        return getMutagenInfo(character);
    }, [character]);

    // Get poison info
    const poisonInfo = useMemo(() => {
        return getPoisonInfo(character);
    }, [character]);

    // Get alchemical familiar info
    const familiarInfo = useMemo(() => {
        return getAlchemicalFamiliarInfo(character);
    }, [character]);

    // Get field progression info
    const fieldProgression = useMemo(() => {
        if (!researchField) return null;

        return {
            hasFieldDiscovery: hasFieldDiscovery(character),
            hasAdvancedVials: hasAdvancedVials(character),
            hasGreaterFieldDiscovery: hasGreaterFieldDiscovery(character),
        };
    }, [character, researchField]);

    const durationLabel = (duration: string) => {
        const keys: Record<string, string> = {
            Instantaneous: 'alchemist.instantaneous', '1 minute': 'alchemist.minute',
            '1 hour': 'alchemist.hour', 'Until next daily preparations': 'alchemist.untilPreparations',
            'By mutagen': 'alchemist.durationByMutagen',
        };
        if (keys[duration]) return t(keys[duration]);
        const rounds = duration.match(/^(\d+) rounds remaining$/);
        return rounds ? t('alchemist.roundsRemaining').replace('{rounds}', rounds[1]) : duration;
    };
    const conditionLabel = (id: string) => {
        const speed = id.match(/^speed-(\d+)$/);
        if (speed) return language === 'it' ? `penalità di stato di -${formatDistance(Number(speed[1]), 'it')} alle Velocità` : `-${speed[1]}-foot status penalty to Speeds`;
        const m = id.match(/^([a-z-]+)-(\d+)$/);
        const base = m ? m[1] : id;
        const label = language === 'it' ? conditionNameTranslations[base] ?? base : base;
        return m ? `${label} ${m[2]}` : label;
    };

    // Handle clearing daily items
    const handleClearDailyItems = () => {
        const updated = clearDailyItems(character);
        onCharacterUpdate(updated);
    };

    // Handle removing daily item
    const handleRemoveDailyItem = (itemId: string) => {
        const updated = removeDailyItem(character, itemId, 1);
        onCharacterUpdate(updated);
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('alchemist.title') || 'Alchemist Management'}
            subtitle={activeTab === 'overview'
                ? (researchField
                    ? `${fieldInfo ? ln(fieldInfo) : ''} - ${t('alchemist.overview') || 'Overview'}`
                    : t('alchemist.selectField') || 'Select Research Field'
                )
                : activeTab === 'daily'
                        ? t('alchemist.dailyItems') || 'Daily Items'
                        : activeTab === 'bombs'
                            ? <><Icon name="bomb" /> {t('alchemist.bombs')}</>
                            : activeTab === 'elixirs'
                                ? <><Icon name="potion" /> {t('alchemist.elixirs')}</>
                                : activeTab === 'mutagens'
                                    ? <><Icon name="mutagen" /> {t('alchemist.mutagens')}</>
                                    : <><Icon name="poison" /> {t('alchemist.poisons')}</>
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="alchemist-modal-content">
                {/* Tab Navigation */}
                <div className="alchemist-tabs">
                    <button
                        className={`alchemist-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {t('alchemist.overview') || 'Overview'}
                    </button>
                    <button
                        className={`alchemist-tab ${activeTab === 'daily' ? 'active' : ''}`}
                        onClick={() => setActiveTab('daily')}
                    >
                        <Icon name="alchemy" /> {t('alchemist.dailyItems') || 'Daily Items'}
                        <span className="badge">({alchemySlots.used}/{alchemySlots.max})</span>
                    </button>
                    <button
                        className={`alchemist-tab ${activeTab === 'bombs' ? 'active' : ''}`}
                        onClick={() => setActiveTab('bombs')}
                    >
                        <Icon name="bomb" /> {t('alchemist.bombs')}
                        <span className="badge">({bombInfo.damageDice})</span>
                    </button>
                    <button
                        className={`alchemist-tab ${activeTab === 'elixirs' ? 'active' : ''}`}
                        onClick={() => setActiveTab('elixirs')}
                    >
                        <Icon name="potion" /> {t('alchemist.elixirs')}
                        <span className="badge">({elixirInfo.availableElixirs.length})</span>
                    </button>
                    <button
                        className={`alchemist-tab ${activeTab === 'mutagens' ? 'active' : ''}`}
                        onClick={() => setActiveTab('mutagens')}
                    >
                        <Icon name="mutagen" /> {t('alchemist.mutagens')}
                        <span className="badge">({mutagenInfo.availableMutagens.length})</span>
                    </button>
                    <button
                        className={`alchemist-tab ${activeTab === 'poisons' ? 'active' : ''}`}
                        onClick={() => setActiveTab('poisons')}
                    >
                        <Icon name="poison" /> {t('alchemist.poisons')}
                        <span className="badge">({poisonInfo.availablePoisons.length})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!researchField ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="alchemy" /></div>
                                <p className="empty-state-text">
                                    {t('alchemist.noFieldSelected') || 'No Research Field selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {t('alchemist.selectFieldHint') || 'Select a Research Field from the class specialization options'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Reminders: class features without a numeric effect */}
                                <div className="research-field-info">
                                    {character.level >= 5 && <p><Icon name="vial" /> <strong>{t('alchemist.powerfulAlchemyTitle')}</strong>: {t('alchemist.powerfulAlchemyText')}{(() => { const dc = calculateClassDCWithConditions(character, ['int']); return dc ? ` (${t('alchemist.classDC')} ${dc.value})` : ''; })()}</p>}
                                    {character.level >= 17 && <p><Icon name="abundant-vials" /> <strong>{t('alchemist.abundantVialsTitle')}</strong>: {t('alchemist.abundantVialsText')}</p>}
                                    <div>
                                        <strong>{t('alchemist.physicalMutagens')}</strong>{' '}
                                        <select value={getMutagenTier(character).tier} onChange={e => onCharacterUpdate(recalculateCharacter(setMutagenTier(character, e.target.value as MutagenTier)))} aria-label={t('alchemist.mutagenTier')}>
                                            {getAvailableMutagenTiers(character).map(tier => <option key={tier} value={tier}>{t(`alchemist.mutagenTier.${tier}`)}</option>)}
                                        </select>
                                        {(['bestial', 'juggernaut', 'quicksilver'] as PhysicalMutagen[]).map((m, i, all) => (
                                            <div key={m}>
                                                <label style={{ display: 'block' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isPhysicalMutagenActive(character, m)}
                                                        onChange={e => {
                                                            const toggled = setPhysicalMutagen(character, m, e.target.checked);
                                                            onCharacterUpdate(recalculateCharacter(e.target.checked ? drinkMutagen(toggled, physicalMutagenKey(m)) : toggled));
                                                        }}
                                                    /> {t(`alchemist.physicalMutagen.${m}`)}
                                                    {hasMutantPhysiqueAvailable(character) && isPhysicalMutagenActive(character, m) && <em> — {t(`alchemist.mutantPhysique.${m}`)}</em>}
                                                </label>
                                                {isPhysicalMutagenActive(character, m) && (
                                                    <PhysicalMutagenControls character={character} mutagen={m} onCharacterUpdate={onCharacterUpdate}
                                                        first={!all.slice(0, i).some(other => isPhysicalMutagenActive(character, other))} />
                                                )}
                                            </div>
                                        ))}
                                        <p>{t('alchemist.physicalMutagensNote')}</p>
                                    </div>
                                </div>
                                <div className="research-field-info">
                                    <p><Icon name="book" /> <strong>{t('alchemist.formulaBook')}</strong>: {(character.formulas || []).length} — {t('alchemist.formulaBookAllowance').replace('{n}', String(getFormulaBookClassAllowance(character)))}</p>
                                    {getFormulaBookGear() && !hasFormulaBookItem(character) && (
                                        <button onClick={() => onCharacterUpdate(addFormulaBookItem(character))}>{t('alchemist.formulaBookAdd')}</button>
                                    )}
                                </div>
                                {/* Research field formulas (2 common 1st-level, explicit choice) */}
                                <div className="research-field-info">
                                    {(() => {
                                        const picked = getAlchemistFieldFormulas(character);
                                        const full = picked.length >= ALCHEMIST_FIELD_FORMULA_MAX;
                                        return (
                                            <>
                                                <p><Icon name="book" /> <strong>{t('alchemist.fieldFormulas')}</strong> ({picked.length}/{ALCHEMIST_FIELD_FORMULA_MAX}): {t('alchemist.fieldFormulasHint')}</p>
                                                {getAlchemistFieldFormulaOptions(character).map(item => {
                                                    const isPicked = picked.includes(item.id);
                                                    const known = !isPicked && (character.formulas || []).includes(item.id);
                                                    return (
                                                        <label key={item.id} style={{ display: 'block' }}>
                                                            <input
                                                                type="checkbox"
                                                                checked={isPicked || known}
                                                                disabled={known || (!isPicked && full)}
                                                                onChange={() => onCharacterUpdate(toggleAlchemistFieldFormula(character, item.id))}
                                                            /> {(language === 'it' && item.nameIt) || item.name}{known ? ` (${t('alchemist.fieldFormulaKnown')})` : ''}
                                                        </label>
                                                    );
                                                })}
                                            </>
                                        );
                                    })()}
                                </div>
                                {/* Versatile Vials / Quick Alchemy */}
                                <div className="research-field-info">
                                    {(() => {
                                        const vials = findVersatileVialsResource(character);
                                        if (!vials) return <p><Icon name="vial" /> {t('alchemist.vialsMissing')}</p>;
                                        return (
                                            <>
                                                <p><Icon name="vial" /> <strong>{t('alchemist.versatileVials')}</strong>: {vials.current} / {vials.max}</p>
                                                <button disabled={vials.current < 1} onClick={() => onCharacterUpdate(spendVersatileVials(character, 1))}>
                                                    {t('alchemist.quickAlchemySpend')}
                                                </button>{' '}
                                                {character.level >= 9 && (
                                                    <button disabled={vials.current < 2} onClick={() => onCharacterUpdate(spendVersatileVials(character, 2))}>
                                                        {t('alchemist.quickAlchemySpendDouble')}
                                                    </button>
                                                )}{' '}
                                                <div>
                                                    <select value={quickItemId} onChange={e => setQuickItemId(e.target.value)} aria-label={t('alchemist.quickAlchemyCreate')}>
                                                        <option value="">{t('alchemist.quickAlchemyPick')}</option>
                                                        {eligibleDaily.map(i => <option key={i.id} value={i.id}>{dailyName(i.id)}</option>)}
                                                    </select>{' '}
                                                    {Array.from({ length: getQuickAlchemyBatchSize(character) }, (_, k) => k + 1).map(n => {
                                                        const item = eligibleDaily.find(i => i.id === quickItemId);
                                                        return (
                                                            <button key={n} disabled={!item || vials.current < n}
                                                                onClick={() => item && onCharacterUpdate(createQuickAlchemyItem(character, item, n))}>
                                                                {t(n === 1 ? 'alchemist.quickAlchemyCreate' : 'alchemist.quickAlchemyCreatePlural').replace(/{n}/g, String(n))}
                                                            </button>
                                                        );
                                                    })}{' '}
                                                    <button onClick={() => onCharacterUpdate(createQuickVial(character))}>
                                                        {t('alchemist.quickVialCreate')}
                                                    </button>{' '}
                                                    {countQuickAlchemyItems(character) > 0 && (
                                                        <button onClick={() => onCharacterUpdate(clearQuickAlchemyItems(character))}>
                                                            {t('alchemist.quickAlchemyClear').replace('{n}', String(countQuickAlchemyItems(character)))}
                                                        </button>
                                                    )}
                                                </div>
                                                <button disabled={vials.current >= vials.max} onClick={() => onCharacterUpdate(recoverVersatileVials(character))}>
                                                    {t('alchemist.vialsRecover').replace('{n}', String(getVialRecoveryPer10Minutes(character)))}
                                                </button>
                                            </>
                                        );
                                    })()}
                                </div>
                                {/* Research Field Info */}
                                <div className="research-field-info">
                                    <div className="research-field-header">
                                        <span className="research-field-name">
                                            {fieldInfo && ln(fieldInfo)}
                                        </span>
                                        <span className="research-field-badge">
                                            {t('alchemist.researchField') || 'Research Field'}
                                        </span>
                                    </div>
                                    <p className="research-field-description">
                                        {fieldInfo?.benefit}
                                    </p>
                                    <div className="research-field-benefits">
                                        <div className="field-benefit">
                                            <div className="field-benefit-title">
                                                <Icon name="vial" /> {t('alchemist.fieldVials') || 'Field Vials'}
                                            </div>
                                            <p className="field-benefit-description">
                                                {fieldInfo?.vialsBenefit}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Advanced Alchemy Slots */}
                                <div className="alchemy-slots-info">
                                    <div className="slots-header">
                                        <span className="slots-title">
                                            <Icon name="alchemy" /> {t('alchemist.advancedAlchemy') || 'Advanced Alchemy Slots'}
                                        </span>
                                        <div className="slots-count">
                                            <span>{t('alchemist.used') || 'Used'}:</span>{' '}
                                            <span>{alchemySlots.used}</span>
                                            <span style={{ margin: '0 0.5rem' }}>/</span>
                                            <span>{t('alchemist.max') || 'Max'}:</span>{' '}
                                            <span>{alchemySlots.max}</span>
                                        </div>
                                    </div>
                                    <div className="slots-progress-bar">
                                        <div
                                            className="slots-progress-fill"
                                            style={{ width: `${(alchemySlots.used / alchemySlots.max) * 100}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Field Progression */}
                                {fieldProgression && (
                                    <div className="field-progression">
                                        <h3 className="field-progression-title">
                                            <Icon name="growth" /> {t('alchemist.fieldProgression') || 'Field Progression'}
                                        </h3>
                                        <div className="field-progression-list">
                                            {fieldProgression.hasFieldDiscovery && (
                                                <div className="progression-item">
                                                    <span className="progression-level">{t('character.level')} 5</span>
                                                    <span className="progression-description">
                                                        {fieldInfo?.discoveryBenefit}
                                                    </span>
                                                </div>
                                            )}
                                            {fieldProgression.hasAdvancedVials && (
                                                <div className="progression-item">
                                                    <span className="progression-level">{t('character.level')} 11</span>
                                                    <span className="progression-description">
                                                        {fieldInfo?.advancedVialsBenefit}
                                                    </span>
                                                </div>
                                            )}
                                            {fieldProgression.hasGreaterFieldDiscovery && (
                                                <div className="progression-item">
                                                    <span className="progression-level">{t('character.level')} 13</span>
                                                    <span className="progression-description">
                                                        {fieldInfo?.greaterFieldDiscoveryBenefit}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Alchemical Familiar */}
                                {familiarInfo.hasFamiliar && (
                                    <div className="familiar-info">
                                        <h3 className="familiar-title">
                                            <Icon name="familiar" /> {fn('Alchemical Familiar')}
                                        </h3>
                                        <div className="familiar-stats">
                                            <div className="familiar-stat">
                                                <span className="familiar-label">{t('alchemist.intBonus')}</span>
                                                <span className="familiar-value">{familiarInfo.intelligenceBonus >= 0 ? '+' : ''}{familiarInfo.intelligenceBonus}</span>
                                            </div>
                                        </div>
                                        <div className="familiar-abilities">
                                            <div className="familiar-abilities-title">{t('alchemist.abilities')}</div>
                                            <div className="familiar-abilities-list">
                                                {familiarInfo.abilities.map(ability => (
                                                    <div key={ability.id} className="familiar-ability">
                                                        <span className="ability-name">
                                                            {ln(ability)}
                                                        </span>
                                                        <span className="ability-description">
                                                            {ld(ability)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Daily Items Tab */}
                {activeTab === 'daily' && (
                    <div className="daily-items-tab">
                        <div className="daily-items-section">
                            <div className="daily-items-header">
                                <span className="daily-items-title">
                                    <Icon name="alchemy" /> {t('alchemist.dailyItems') || 'Daily Items'}
                                </span>
                                <span className="daily-items-count">
                                    {alchemySlots.used} / {alchemySlots.max}
                                </span>
                            </div>

                            <div className="daily-item-picker">
                                <select
                                    value=""
                                    disabled={alchemySlots.remaining <= 0}
                                    title={alchemySlots.remaining <= 0 ? t('crafting.dailyLimitReached') : undefined}
                                    onChange={e => { if (e.target.value) onCharacterUpdate(addDailyItem(character, e.target.value, 1)); }}
                                >
                                    <option value="">{t('alchemist.addDailyItem')}</option>
                                    {eligibleDaily.map(i => (
                                        <option key={i.id} value={i.id}>{(language === 'it' && i.nameIt) || i.name} ({i.level})</option>
                                    ))}
                                </select>
                                {eligibleDaily.length === 0 && <p className="empty-state-hint">{t('alchemist.noEligibleFormulas')}</p>}
                            </div>

                            {character.crafting?.dailyItems && character.crafting.dailyItems.length > 0 ? (
                                <div className="daily-items-list">
                                    {character.crafting.dailyItems.map(item => (
                                        <div key={item.id} className="daily-item">
                                            <div className="daily-item-info">
                                                <div className="daily-item-name">{dailyName(item.id)}</div>
                                                <div className="daily-item-meta">
                                                    {t('ui.quantity')}: {item.quantity}
                                                </div>
                                            </div>
                                            <div className="daily-item-quantity">
                                                <button
                                                    className="quantity-btn"
                                                    onClick={() => {
                                                        const updated = addDailyItem(character, item.id, -1);
                                                        onCharacterUpdate(updated);
                                                    }}
                                                    disabled={item.quantity <= 1}
                                                >
                                                    -
                                                </button>
                                                <span className="quantity-value">{item.quantity}</span>
                                                <button
                                                    className="quantity-btn"
                                                    onClick={() => {
                                                        const updated = addDailyItem(character, item.id, 1);
                                                        onCharacterUpdate(updated);
                                                    }}
                                                    disabled={alchemySlots.remaining <= 0}
                                                    title={alchemySlots.remaining <= 0 ? t('crafting.dailyLimitReached') : undefined}
                                                >
                                                    +
                                                </button>
                                                <button
                                                    className="remove-item-btn"
                                                    onClick={() => handleRemoveDailyItem(item.id)}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon"><Icon name="alchemy" /></div>
                                    <p className="empty-state-text">
                                        {t('alchemist.noDailyItems') || 'No daily items created'}
                                    </p>
                                    <p className="empty-state-hint">
                                        {t('alchemist.dailyItemsHint') || 'Use Advanced Alchemy during your daily preparations to create items'}
                                    </p>
                                </div>
                            )}

                            {character.crafting?.dailyItems && character.crafting.dailyItems.length > 0 && (
                                <button
                                    className="btn-secondary"
                                    onClick={handleClearDailyItems}
                                    style={{ marginTop: '1rem' }}
                                >
                                    <Icon name="trash" /> {t('alchemist.clearDailyItems') || 'Clear All Items'}
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Bombs Tab */}
                {activeTab === 'bombs' && (
                    <div className="bombs-tab">
                        <div className="bombs-section">
                            <div className="bombs-header">
                                <h3><Icon name="bomb" /> {t('alchemist.bombs')}</h3>
                                <div className="bombs-stats">
                                    <span>{t('stats.damage')}: {bombInfo.totalDamage}</span>
                                    <span>{t('traits.splash')}: {bombInfo.splashDamage} ({formatDistance(bombInfo.splashRadius, language)})</span>
                                    <span>{t('ui.range')}: {formatDistance(bombInfo.rangeIncrement, language)}</span>
                                    {bombInfo.hasExpandedSplashFeat && (
                                        <label>
                                            <input
                                                type="checkbox"
                                                checked={isExpandedSplashActive(character)}
                                                onChange={e => {
                                                    const rest = (character.activeToggles || []).filter(x => x !== EXPANDED_SPLASH_TOGGLE);
                                                    onCharacterUpdate({ ...character, activeToggles: e.target.checked ? [...rest, EXPANDED_SPLASH_TOGGLE] : rest });
                                                }}
                                            /> {t('alchemist.expandedSplashToggle')}
                                        </label>
                                    )}
                                </div>
                            </div>

                            <div className="bombs-list">
                                {bombInfo.availableBombs.map(bomb => (
                                    <div key={bomb.id} className="bomb-item">
                                        <div className="bomb-name">
                                            {ln(bomb)}
                                        </div>
                                        <div className="bomb-description">
                                            {ld(bomb)}
                                        </div>
                                        {bomb.additionalEffects && (
                                            <div className="bomb-effects">
                                                <strong>{t('alchemist.special')}</strong> {t(`alchemist.bombEffect.${bomb.id}`)}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {bombInfo.hasDebilitatingBomb && (
                                <div className="bomb-feat">
                                    <span className="feat-badge">{fn('Debilitating Bomb')}</span>
                                    <p>{t('alchemist.conditions').replace('{conditions}', bombInfo.debilitatingConditions.map(conditionLabel).join(', '))}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Elixirs Tab */}
                {activeTab === 'elixirs' && (
                    <div className="elixirs-tab">
                        <div className="elixirs-section">
                            <div className="elixirs-header">
                                <h3><Icon name="potion" /> {t('alchemist.elixirs')}</h3>
                                <div className="elixirs-stats">
                                    <span>{t('alchemist.duration')} ×{elixirInfo.durationModifier}</span>
                                </div>
                            </div>

                            <div className="elixirs-list">
                                {elixirInfo.availableElixirs.map(elixir => (
                                    <div key={elixir.id} className="elixir-item">
                                        <div className="elixir-header">
                                            <span className="elixir-name">
                                                {ln(elixir)}
                                            </span>
                                            <span className="elixir-level">{t('character.level')} {elixir.level}</span>
                                        </div>
                                        <div className="elixir-description">
                                            {ld(elixir)}
                                        </div>
                                        <div className="elixir-effect">
                                            <strong>{t('alchemist.effect')}</strong> {t(`alchemist.elixirEffect.${elixir.id}`)}
                                        </div>
                                        <div className="elixir-duration">
                                            <strong>{t('alchemist.duration')}</strong> {durationLabel(elixir.duration)}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {elixirInfo.hasInvigoratingElixir && (
                                <div className="elixir-feat">
                                    <span className="feat-badge">{fn('Invigorating Elixir')}</span>
                                    <p>{t('alchemist.invigoratingCounteract').replace('{rank}', String(elixirInfo.invigoratingCounteract.rank)).replace('{mod}', `+${elixirInfo.invigoratingCounteract.modifier}`)}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Mutagens Tab */}
                {activeTab === 'mutagens' && (
                    <div className="mutagens-tab">
                        <div className="mutagens-section">
                            <div className="mutagens-header">
                                <h3><Icon name="mutagen" /> {t('alchemist.mutagens')}</h3>
                                <div className="mutagens-stats">
                                    <span>{t('alchemist.itemBonus')} +{mutagenInfo.itemBonus}</span>
                                    <span>{t('alchemist.duration')} {durationLabel(mutagenInfo.duration)}</span>
                                </div>
                            </div>

                            {/* I mutageni con bonus/malus alle caratteristiche (Forza/Intelligenza/...) sono legacy: nel Remaster i mutageni sono oggetti con bonus di oggetto, gestiti dai toggle della Panoramica. */}
                            <div className="research-field-info">
                                <p>{t('alchemist.mutagensRemasterNote')}</p>
                                {mutagenInfo.hasRevivifyingMutagen && (
                                    <div className="mutagen-feat">
                                        <span className="feat-badge">{fn('Revivifying Mutagen')}</span>
                                        <p>{t('alchemist.endMutagenEarly')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Poisons Tab */}
                {activeTab === 'poisons' && (
                    <div className="poisons-tab">
                        <div className="poisons-section">
                            <div className="poisons-header">
                                <h3><Icon name="poison" /> {t('alchemist.poisons')}</h3>
                                <div className="poisons-stats">
                                    <span>{t('ui.dcShort')}: {poisonInfo.baseDC}</span>
                                    <span>{t('ui.keyAbility')}: {t(`ability.${poisonInfo.keyAbility}`)}</span>
                                </div>
                            </div>

                            {poisonInfo.availablePoisons.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon"><Icon name="poison" /></div>
                                    <p className="empty-state-text">
                                        {t('alchemist.onlyToxicologists')}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="poisons-list">
                                        {poisonInfo.availablePoisons.map(poison => (
                                            <div key={poison.id} className="poison-item">
                                                <div className="poison-header">
                                                    <span className="poison-name">
                                                        {ln(poison)}
                                                    </span>
                                                    <span className="poison-level">{t('character.level')} {poison.level}</span>
                                                </div>
                                                <div className="poison-dc">
                                                    {t('ui.dcShort')} {poison.dc} {t(`saves.${poison.savingThrow}`)}
                                                </div>
                                                <div className="poison-stages">
                                                    <div>{t('alchemist.stage').replace('{stage}', '1')}: {t(`alchemist.poisonStage.${poison.id}.1`)}</div>
                                                    {poison.stage2 && <div>{t('alchemist.stage').replace('{stage}', '2')}: {t(`alchemist.poisonStage.${poison.id}.2`)}</div>}
                                                    {poison.stage3 && <div>{t('alchemist.stage').replace('{stage}', '3')}: {t(`alchemist.poisonStage.${poison.id}.3`)}</div>}
                                                </div>
                                                <div className="poison-description">
                                                    {ld(poison)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {poisonInfo.hasPerniciousPoison && (
                                        <div className="poison-feat">
                                            <span className="feat-badge">{fn('Pernicious Poison')}</span>
                                            <p>{t('alchemist.applyPoison')}</p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
