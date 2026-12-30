/**
 * Barbarian Class Management Modal
 * Provides UI for managing rage, totem abilities, and Barbarian-specific features
 */

import { Icon } from '../common/Icon';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { rageEntry } from './rageEntry';
import '../../styles/barbarian-modal.css';
import { RageTempHpLockNotice } from './RageTempHpLockNotice';
import { AnimalisticBrutalityChoice } from './AnimalisticBrutalityChoice';
import { DetailModal } from './DetailModal';
import { getRageBlasts } from '../../utils/barbarianRageBlasts';
import { BarbarianBlastCards } from './BarbarianBlastCards';
import { getFuryBonusFeatOptions } from '../../utils/barbarianFuryFeat';
import { ANIMAL_INSTINCT_IDS, getAnimalChoice } from '../../utils/barbarianAnimalInstinct';
import { dragonInstinctName, superstitionPairLabel } from '../../utils/barbarianInstinctLabels';
import {
    isBarbarian, hasBarbarianFeat, applyRenewedVigor, applyFuriousFinish, getRenewedVigorTempHp, getFuriousFinishBonus,
} from '../../utils/barbarianFeatEffects';
import { hasElementalEvolution, getElementalEvolutionOptions, getRageBlocker } from '../../utils/barbarianRage';
import { Character } from '../../types/character';
import {
    getRageDamageBonus,
    getRageTempHP,
    getRageActionCost,
    hasActiveRageState,
    startRaging,
    stopRaging,
    getRageInstinct,
    getRageDamageType,
    DRAGON_INSTINCT_DAMAGE,
    ELEMENTAL_INSTINCT_DAMAGE_TYPES,
} from '../../utils/barbarianRage';
import {
    getInstinctInfo,
    getAllInstincts,
    getInstinctRestrictions,
    type InstinctInfo,
} from '../../utils/barbarianTotems';
import {
    RAGING_RESISTANCE_LEVEL,
    SUPERSTITION_TRADITION_PAIRS,
    GIANT_ENERGY_TYPES,
    getRagingResistanceEntries,
    getRagingResistanceValue,
} from '../../utils/barbarianRagingResistance';
import { defenseExceptionsText, localizeDefenseType } from '../../utils/defenseTypeLabel';

interface BarbarianModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'rage' | 'totem' | 'abilities' | 'blasts';

export const BarbarianModal: React.FC<BarbarianModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [selectedTab, setActiveTab] = useState<ModalTab>('overview');

    const hasBlasts = getRageBlasts(character).length > 0;
    const fullClass = isBarbarian(character);
    const activeTab = fullClass || (selectedTab === 'blasts' && hasBlasts) ? selectedTab : 'rage';

    // Instinct info
    const instinct = getRageInstinct(character);
    const animalRestriction = getRageInstinct(character, 'choice') === 'animal';
    const showRestrictions = !animalRestriction || (instinct === 'animal' && !!getAnimalChoice(character));
    const info = useMemo(() => getInstinctInfo(instinct), [instinct]);
    const dmgLabel = (type: string) => { const k = `damage.${type.toLowerCase()}`; const v = t(k); return v === k ? type : v; };
    const currentTotem = instinct; // alias kept for the template below: non-null when an instinct is chosen
    const totemInfo = info;
    const pick = (en?: string, it?: string) => (language === 'it' ? it || en : en);

    // Rage info
    const rageInfo = useMemo(() => ({
        damageBonus: getRageDamageBonus(character),
        tempHP: getRageTempHP(character),
        actionCost: getRageActionCost(character),
        restrictions: getInstinctRestrictions(character),
    }), [character]);

    // getRageActionCost() returns the English "1 Action": shown as the sheet language
    const rageActionCostLabel = language === 'it' ? rageInfo.actionCost.replace(/^(\d+) Actions?$/, (_m, n) => `${n} ${Number(n) === 1 ? 'Azione' : 'Azioni'}`) : rageInfo.actionCost;

    // Instinct choices that change the Rage damage type (dragon type, element)
    const choice = character.barbarianInstinctChoice ?? {};
    const elementTypes = ELEMENTAL_INSTINCT_DAMAGE_TYPES[choice.elementalElement ?? ''] ?? [];
    const rageDamageType = getRageDamageType(character, t('barbarian.weaponType'));
    const updateChoice = (patch: NonNullable<Character['barbarianInstinctChoice']>) =>
        onCharacterUpdate({ ...character, barbarianInstinctChoice: { ...choice, ...patch }, updatedAt: new Date().toISOString() });

    // Raging Resistance (9th level): resistances by instinct, applied while raging
    const ragingResistance = useMemo(() => {
        const entries = getRagingResistanceEntries(character);
        return {
            available: fullClass && character.level >= RAGING_RESISTANCE_LEVEL && !!instinct,
            value: getRagingResistanceValue(character),
            labels: entries.resistances,
            weaknesses: entries.weaknesses.map(w => ({ type: w.type, value: w.value })),
        };
    }, [character, instinct, fullClass]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Barbaro' : 'Barbarian Management'}
            subtitle={activeTab === 'overview'
                ? (currentTotem
                    ? `${(language === 'it' ? totemInfo?.nameIt || totemInfo?.name : totemInfo?.name)} - ${language === 'it' ? 'Panoramica' : 'Overview'}`
                    : language === 'it' ? 'Nessun Istinto selezionato' : 'No Instinct Selected'
                )
                : activeTab === 'rage'
                    ? <><Icon name="rage" /> {language === 'it' ? 'Furia' : 'Rage'}</>
                    : activeTab === 'blasts'
                    ? t('barbarian.blastsTab')
                    : activeTab === 'totem'
                        ? <><Icon name="instinct" /> {language === 'it' ? "Abilità dell'Istinto" : 'Instinct Abilities'}</>
                        : <><Icon name="overview" /> {language === 'it' ? 'Dettagli Completi' : 'Full Details'}</>
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="barbarian-modal-content">
                {/* Tab Navigation */}
                <div className="barbarian-tabs">
                    {fullClass && <button
                        className={`barbarian-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>}
                    <button
                        className={`barbarian-tab ${activeTab === 'rage' ? 'active' : ''}`}
                        onClick={() => setActiveTab('rage')}
                    >
                        <Icon name="rage" /> {language === 'it' ? 'Furia' : 'Rage'}
                    </button>
                    {fullClass && <button
                        className={`barbarian-tab ${activeTab === 'totem' ? 'active' : ''}`}
                        onClick={() => setActiveTab('totem')}
                    >
                        <Icon name="instinct" /> {language === 'it' ? 'Istinto' : 'Instinct'}
                        {totemInfo && <span className="badge" style={{ textTransform: 'none' }}>{(language === 'it' ? totemInfo.nameIt || totemInfo.name : totemInfo.name)}</span>}
                    </button>}
                    {hasBlasts && (
                        <button
                            className={`barbarian-tab ${activeTab === 'blasts' ? 'active' : ''}`}
                            onClick={() => setActiveTab('blasts')}
                        >
                            <Icon name="explosion" /> {t('barbarian.blastsTab')}
                        </button>
                    )}
                    {fullClass && <button
                        className={`barbarian-tab ${activeTab === 'abilities' ? 'active' : ''}`}
                        onClick={() => setActiveTab('abilities')}
                    >
                        <Icon name="abilities" /> {language === 'it' ? 'Abilità' : 'Abilities'}
                    </button>}
                </div>

                {activeTab === 'blasts' && hasBlasts && (
                    <div className="tab-content">
                        <BarbarianBlastCards character={character} onCharacterUpdate={onCharacterUpdate} />
                    </div>
                )}

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!currentTotem ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="rage" /></div>
                                <p className="empty-state-text">
                                    {language === 'it' ? 'Nessun Istinto selezionato' : 'No Instinct Selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona un Istinto dalle opzioni di specializzazione di classe'
                                        : 'Select an Instinct from the class specialization options'
                                    }
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Totem Info */}
                                <div className="totem-info">
                                    <div className="totem-header">
                                        <span className="totem-name">
                                            {(language === 'it' ? totemInfo?.nameIt || totemInfo?.name : totemInfo?.name)}
                                        </span>
                                        <span className="totem-badge">
                                            {language === 'it' ? 'Istinto' : 'Instinct'}
                                        </span>
                                    </div>
                                    <p className="totem-description">
                                        {(language === 'it' ? totemInfo?.descriptionIt || totemInfo?.description : totemInfo?.description)}
                                    </p>
                                </div>

                                {/* Rage Overview */}
                                <div className="rage-overview">
                                    <h3 className="section-title">
                                        <Icon name="rage" /> {language === 'it' ? 'Statistiche Furia' : 'Rage Statistics'}
                                    </h3>
                                    <div className="rage-stats-grid">
                                        <div className="rage-stat">
                                            <div className="stat-label">{language === 'it' ? 'Danno Bonus' : 'Damage Bonus'}</div>
                                            <div className="stat-value">+{rageInfo.damageBonus}</div>
                                        </div>
                                        <div className="rage-stat">
                                            <div className="stat-label">{language === 'it' ? 'PF temporanei' : 'Temp HP'}</div>
                                            <div className="stat-value">{rageInfo.tempHP}</div>
                                        </div>
                                        <div className="rage-stat">
                                            <div className="stat-label">{language === 'it' ? 'Costo Azione' : 'Action Cost'}</div>
                                            <div className="stat-value">{rageActionCostLabel}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Raging Resistance */}
                                {ragingResistance.available && (
                                    <div className="raging-resistance-info">
                                        <h4 className="subsection-title">
                                            <Icon name="shield" /> {language === 'it' ? 'Resistenza Furiosa' : 'Raging Resistance'}
                                        </h4>
                                        <div className="resistance-details">
                                            <div className="resistance-item">
                                                <span className="resistance-label">{language === 'it' ? 'Valore (in furia)' : 'Value (while raging)'}</span>
                                                <span className="resistance-value">{ragingResistance.value}</span>
                                            </div>
                                            {ragingResistance.labels.length > 0 && (
                                                <div className="resistance-item">
                                                    <span className="resistance-label">{language === 'it' ? 'Resistenze' : 'Resistances'}</span>
                                                    <span className="resistance-value">{ragingResistance.labels.map(r => [
                                                        localizeDefenseType(r.type, t, language, r.source?.name),
                                                        defenseExceptionsText(r.exceptions, t, language),
                                                    ].filter(Boolean).join(' ')).join(', ')}</span>
                                                </div>
                                            )}
                                            {ragingResistance.weaknesses.length > 0 && (
                                                <div className="resistance-item">
                                                    <span className="resistance-label">{language === 'it' ? 'Debolezze' : 'Weaknesses'}</span>
                                                    <span className="resistance-value">{ragingResistance.weaknesses.map(w => `${dmgLabel(w.type)} ${w.value}`).join(', ')}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Rage Tab */}
                {activeTab === 'rage' && (
                    <div className="rage-tab">
                        <div className="rage-section">
                            <div className="rage-header">
                                <h3><Icon name="rage" /> {language === 'it' ? 'Furia Barbarica' : 'Barbarian Rage'}</h3>
                            </div>

                            {/* Active Rage Controls */}
                            {(() => {
                                const rageStateInfo = { isActive: hasActiveRageState(character) };

                                return (
                                    <div className={`rage-controls ${rageStateInfo.isActive ? 'active' : ''}`}>
                                        {rageStateInfo.isActive ? (
                                            <>
                                                <div className="rage-active-status">
                                                    <span className="rage-active-icon"><Icon name="fire" /></span>
                                                    <span className="rage-active-text">
                                                        {language === 'it' ? 'FURIANDO!' : 'RAGING!'}
                                                    </span>
                                                </div>
                                                <div className="rage-buttons">
                                                    <button
                                                        className="btn-secondary"
                                                        onClick={() => {
                                                            const updated = stopRaging(character);
                                                            onCharacterUpdate(updated);
                                                        }}
                                                    >
                                                        {language === 'it' ? 'Termina Furia' : 'Stop Rage'}
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="rage-buttons">
                                                <button
                                                    className="btn-primary rage-start-btn"
                                                    disabled={!!getRageBlocker(character)}
                                                    onClick={() => {
                                                        const updated = startRaging(character, rageEntry(character, t));
                                                        onCharacterUpdate(updated);
                                                    }}
                                                >
                                                    <Icon name="rage" /> {language === 'it' ? 'Inizia a Furiare' : 'Start Rage'}
                                                </button>
                                                <span className="rage-action-cost">
                                                    {rageActionCostLabel}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}
                            <RageTempHpLockNotice character={character} onCharacterUpdate={onCharacterUpdate} />
                            <AnimalisticBrutalityChoice character={character} onCharacterUpdate={onCharacterUpdate} />

                            <div className="rage-effects">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Effetti della Furia' : 'Rage Effects'}
                                </h4>
                                <div className="effect-list">
                                    <div className="effect-item">
                                        <span className="effect-icon"><Icon name="swords" /></span>
                                        <div className="effect-content">
                                            <div className="effect-name">
                                                {language === 'it' ? 'Bonus Danno' : 'Damage Bonus'}
                                            </div>
                                            <div className="effect-value">+{rageInfo.damageBonus} {language === 'it' ? 'ai Colpi in mischia (dimezzato con armi agili)' : 'on melee Strikes (halved for agile weapons)'}</div>
                                        </div>
                                    </div>
                                    <div className="effect-item">
                                        <span className="effect-icon"><Icon name="heart" /></span>
                                        <div className="effect-content">
                                            <div className="effect-name">
                                                {language === 'it' ? 'Punti Ferita Temporanei' : 'Temporary Hit Points'}
                                            </div>
                                            <div className="effect-value">{rageInfo.tempHP} {language === 'it' ? 'quando inizi a furiare' : 'when you start raging'}</div>
                                        </div>
                                    </div>
                                    {!fullClass && <div className="effect-item">{t('barbarian.dedicationAC')}</div>}
                                </div>
                            </div>

                            {/* Instinct choices that change the Rage damage type */}
                            {((fullClass && instinct === 'fury') || instinct === 'animal' || instinct === 'dragon' || instinct === 'elemental' || (ragingResistance.available && (instinct === 'giant' || instinct === 'superstition'))) && (
                                <div className="rage-instinct-choice">
                                    <h4 className="subsection-title">{instinct === 'fury' ? t('barbarian.furyTitle') : instinct === 'animal' ? t('barbarian.animalTitle') : instinct === 'dragon' || instinct === 'elemental' ? t('barbarian.rageDamageTypeTitle') : t('barbarian.ragingResistanceChoices')}</h4>
                                    {instinct === 'fury' && (
                                        <label className="rage-instinct-field">
                                            <span>{t('barbarian.furyFeat')}</span>
                                            <select value={choice.furyFeat ?? ''} onChange={e => updateChoice({ furyFeat: e.target.value || undefined })}>
                                                <option value="">{t('barbarian.notChosen')}</option>
                                                {getFuryBonusFeatOptions().map(f => <option key={f.id} value={f.id}>{language === 'it' && f.nameIt ? f.nameIt : f.name}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    {instinct === 'animal' && (
                                        <>
                                            <label className="rage-instinct-field">
                                                <span>{t('barbarian.animal')}</span>
                                                <select value={choice.animal ?? ''} onChange={e => updateChoice({ animal: e.target.value || undefined })}>
                                                    <option value="">{t('barbarian.notChosen')}</option>
                                                    {ANIMAL_INSTINCT_IDS.map(a => <option key={a} value={a}>{t(`barbarian.animal.${a}`)}</option>)}
                                                </select>
                                            </label>
                                            <p className="rage-instinct-hint">{t('barbarian.animalHint')}</p>
                                        </>
                                    )}
                                    {instinct === 'dragon' && (
                                        <label className="rage-instinct-field">
                                            <span>{t('barbarian.dragonType')}</span>
                                            <select
                                                value={choice.dragonType ?? ''}
                                                onChange={e => updateChoice({ dragonType: e.target.value || undefined })}
                                            >
                                                <option value="">{t('barbarian.notChosen')}</option>
                                                {Object.entries(DRAGON_INSTINCT_DAMAGE).map(([dragon, dmg]) => (
                                                    <option key={dragon} value={dragon}>
                                                        {dragonInstinctName(dragon, language)} ({dmgLabel(dmg)})
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    )}
                                    {instinct === 'elemental' && (
                                        <>
                                            <label className="rage-instinct-field">
                                                <span>{t('barbarian.element')}</span>
                                                <select
                                                    value={choice.elementalElement ?? ''}
                                                    onChange={e => updateChoice({ elementalElement: e.target.value || undefined, elementalDamageType: undefined })}
                                                >
                                                    <option value="">{t('barbarian.notChosen')}</option>
                                                    {Object.keys(ELEMENTAL_INSTINCT_DAMAGE_TYPES).map(el => (
                                                        <option key={el} value={el}>{t(`barbarian.element.${el}`)}</option>
                                                    ))}
                                                </select>
                                            </label>
                                            {elementTypes.length > 1 && (
                                                <label className="rage-instinct-field">
                                                    <span>{t('barbarian.elementDamageType')}</span>
                                                    <select
                                                        value={choice.elementalDamageType ?? ''}
                                                        onChange={e => updateChoice({ elementalDamageType: e.target.value || undefined })}
                                                    >
                                                        <option value="">{t('barbarian.notChosen')}</option>
                                                        {elementTypes.map(dt => <option key={dt} value={dt}>{dmgLabel(dt)}</option>)}
                                                    </select>
                                                </label>
                                            )}
                                        </>
                                    )}
                                    {instinct === 'elemental' && hasElementalEvolution(character) && (
                                        <label className="rage-instinct-field">
                                            <span>{t('barbarian.evolutionType')}</span>
                                            <select value={choice.elementalEvolution ?? ''} onChange={e => updateChoice({ elementalEvolution: e.target.value || undefined })}>
                                                <option value="">{t('barbarian.notChosen')}</option>
                                                {getElementalEvolutionOptions(character).map(dt => <option key={dt} value={dt}>{dmgLabel(dt)}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    {instinct === 'giant' && (
                                        <label className="rage-instinct-field">
                                            <span>{t('barbarian.giantEnergy')}</span>
                                            <select value={choice.giantEnergy ?? ''} onChange={e => updateChoice({ giantEnergy: e.target.value || undefined })}>
                                                <option value="">{t('barbarian.notChosen')}</option>
                                                {GIANT_ENERGY_TYPES.map(dt => <option key={dt} value={dt}>{dmgLabel(dt)}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    {instinct === 'superstition' && (
                                        <label className="rage-instinct-field">
                                            <span>{t('barbarian.superstitionTraditions')}</span>
                                            <select value={choice.superstitionTraditions ?? ''} onChange={e => updateChoice({ superstitionTraditions: e.target.value || undefined })}>
                                                <option value="">{t('barbarian.notChosen')}</option>
                                                {Object.entries(SUPERSTITION_TRADITION_PAIRS).map(([key, pair]) => <option key={key} value={key}>{superstitionPairLabel(pair, t)}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    {(instinct === 'dragon' || instinct === 'elemental') && (
                                    <p className="rage-instinct-hint">
                                        {t('barbarian.rageDamageTypeHint')} <strong>{rageDamageType ? dmgLabel(rageDamageType) : rageDamageType}</strong>
                                    </p>
                                    )}
                                </div>
                            )}

                            {/* Rage actions with their own effect (feats) */}
                            {hasActiveRageState(character) && (hasBarbarianFeat(character, 'renewed-vigor') || hasBarbarianFeat(character, 'furious-finish')) && (
                                <div className="rage-instinct-choice">
                                    <h4 className="subsection-title">{t('barbarian.rageActions')}</h4>
                                    {hasBarbarianFeat(character, 'renewed-vigor') && (
                                        <div className="rage-buttons">
                                            <button className="btn-secondary" onClick={() => onCharacterUpdate(applyRenewedVigor(character, false))}>
                                                {t('barbarian.renewedVigor')} ({getRenewedVigorTempHp(character, false)})
                                            </button>
                                            <button className="btn-secondary" onClick={() => onCharacterUpdate(applyRenewedVigor(character, true))}>
                                                {t('barbarian.renewedVigorAttacked')} ({getRenewedVigorTempHp(character, true)})
                                            </button>
                                        </div>
                                    )}
                                    {hasBarbarianFeat(character, 'furious-finish') && (
                                        <>
                                            <div className="rage-buttons">
                                                <button className="btn-secondary" onClick={() => onCharacterUpdate(applyFuriousFinish(character))}>
                                                    {t('barbarian.furiousFinish')} (+{getFuriousFinishBonus(character)}) · {t('barbarian.finishResolved')}
                                                </button>
                                            </div>
                                            <p className="rage-instinct-hint">{t('barbarian.furiousFinishHint')}</p>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Totem Restrictions */}
                            {showRestrictions && rageInfo.restrictions.restrictions.length > 0 && (
                                <div className="totem-restrictions">
                                    <h4 className="subsection-title">
                                        <Icon name="prohibited" /> {language === 'it' ? "Restrizioni dell'Istinto" : 'Instinct Restrictions'}
                                    </h4>
                                    <div className="restriction-list">
                                        {language === 'it'
                                            ? rageInfo.restrictions.restrictionsIt.map((restriction, idx) => (
                                                <div key={idx} className="restriction-item">{restriction}</div>
                                            ))
                                            : rageInfo.restrictions.restrictions.map((restriction, idx) => (
                                                <div key={idx} className="restriction-item">{restriction}</div>
                                            ))
                                        }
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Totem Tab */}
                {activeTab === 'totem' && (
                    <div className="totem-tab">
                        {!currentTotem ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="instinct" /></div>
                                <p className="empty-state-text">
                                    {language === 'it' ? 'Nessun Istinto selezionato' : 'No Instinct Selected'}
                                </p>
                            </div>
                        ) : (
                            <div className="totem-section">
                                <div className="totem-header">
                                    <h3>{(language === 'it' ? totemInfo?.nameIt || totemInfo?.name : totemInfo?.name)}</h3>
                                    <p className="totem-subtitle">
                                        {(language === 'it' ? totemInfo?.descriptionIt || totemInfo?.description : totemInfo?.description)}
                                    </p>
                                </div>

                                <div className="totem-abilities">
                                    <h4 className="subsection-title">
                                        <Icon name="sparkles" /> {language === 'it' ? "Abilità dell'Istinto" : 'Instinct Abilities'}
                                    </h4>
                                    <div className="totem-ability">
                                        <div className="ability-level-badge">
                                            {language === 'it' ? 'Livello' : 'Level'} 1
                                        </div>
                                        <div className="ability-content">{pick(totemInfo?.ability, totemInfo?.abilityIt)}</div>
                                    </div>
                                    {character.level >= RAGING_RESISTANCE_LEVEL && (
                                        <div className="totem-ability">
                                            <div className="ability-level-badge">
                                                {language === 'it' ? 'Livello' : 'Level'} {RAGING_RESISTANCE_LEVEL}
                                            </div>
                                            <div className="ability-content">
                                                {language === 'it' ? 'Resistenza Furiosa: ' : 'Raging Resistance: '}
                                                {pick(totemInfo?.resistance, totemInfo?.resistanceIt)}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Abilities Tab */}
                {activeTab === 'abilities' && (
                    <div className="abilities-tab">
                        <div className="abilities-section">
                            <h3 className="section-title">
                                <Icon name="overview" /> {language === 'it' ? 'Informazioni Complete' : 'Full Information'}
                            </h3>

                            {/* Current Totem Display */}
                            <div className="info-card">
                                <h4 className="info-card-title">
                                    <Icon name="instinct" /> {language === 'it' ? 'Istinto Attuale' : 'Current Instinct'}
                                </h4>
                                {totemInfo ? (
                                    <div className="info-card-content">
                                        <div className="info-row">
                                            <span className="info-label">{language === 'it' ? 'Nome' : 'Name'}</span>
                                            <span className="info-value">{(language === 'it' ? totemInfo.nameIt || totemInfo.name : totemInfo.name)}</span>
                                        </div>
                                        <div className="info-row">
                                            <span className="info-label">{t('barbarian.rageDamageTypeTitle')}</span>
                                            <span className="info-value">{dmgLabel(rageDamageType)}</span>
                                        </div>
                                        <div className="info-description">
                                            {language === 'it' ? totemInfo.descriptionIt || totemInfo.description : totemInfo.description}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="info-empty">
                                        {language === 'it' ? 'Nessun totem selezionato' : 'No totem selected'}
                                    </p>
                                )}
                            </div>

                            {/* Available Totems List */}
                            <div className="info-card">
                                <h4 className="info-card-title">
                                    <Icon name="scroll" /> {language === 'it' ? 'Tutti gli Istinti Disponibili' : 'All Available Instincts'}
                                </h4>
                                <div className="totems-list">
                                    {getAllInstincts().map((totem: InstinctInfo) => (
                                        <div key={totem.id} className="totem-list-item">
                                            <div className="totem-list-name">
                                                {language === 'it' ? totem.nameIt || totem.name : totem.name}
                                            </div>
                                            <div className="totem-list-description">
                                                {language === 'it' ? totem.descriptionIt || totem.description : totem.description}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
