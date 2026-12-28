/**
 * Fighter Class Management Modal
 * Provides UI for managing stances, combat flexibility, weapon specialization, and Fighter-specific features
 */

import { Icon } from '../common/Icon';
import { getClassIdByName } from '../../data/classMetadata';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/fighter-modal.css';
import { DetailModal } from './DetailModal';
import { ChoiceRow } from './CharacterChoiceModal';
import { Character } from '../../types/character';
import {
    getAvailableStances,
    getActiveStanceData,
    setActiveFighterStance,
    clearActiveFighterStance,
    getAllStanceBonuses,
} from '../../utils/fighterStanceSystem';
import {
    getCombatFlexibilitySummary,
    getTemporaryFeatInfo,
    hasCombatFlexibility,
    hasImprovedFlexibility,
    hasUltimateFlexibility,
    getCombatFlexibilityMaxLevels,
    getFighterFlexibilityState,
    getEligibleFlexibilityFeats,
    setTemporaryFeat,
    clearTemporaryFeats,
} from '../../utils/fighterCombatFlexibility';
import { getFeats } from '../../data';
import { weaponGroupLabel } from '../../utils/characterChoices';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyCursedDamageDoomed } from '../../utils/fighterWarriorOfLegend';
import {
    getWeaponSpecializationInfo,
    getWeaponSpecializationDescription,
    getWeaponSpecializationDescriptionIt,
} from '../../utils/fighterWeaponSpecialization';
import {
    hasTacticalReflexes,
    getTacticalReflexesExtraReactions,
    hasPermanentQuickened,
} from '../../utils/fighterSimpleFeats';

interface FighterModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'stances' | 'flexibility' | 'specialization';

export const FighterModal: React.FC<FighterModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Fighter info
    const fighterInfo = useMemo(() => {
        const isFighter = !!character.classId && character.classId === getClassIdByName('Fighter');

        return {
            isFighter,
            level: character.level,
            hasFlexibility: hasCombatFlexibility(character),
            hasImproved: hasImprovedFlexibility(character),
            hasUltimate: hasUltimateFlexibility(character),
            hasTacticalReflexes: hasTacticalReflexes(character),
            hasPermanentQuickened: hasPermanentQuickened(character),
        };
    }, [character]);

    // Get stance info
    const stanceInfo = useMemo(() => {
        const availableStances = getAvailableStances(character);
        const activeStance = getActiveStanceData(character);
        const stanceBonuses = getAllStanceBonuses(character);

        return {
            availableStances,
            activeStance,
            stanceBonuses,
            hasStances: availableStances.length > 0,
        };
    }, [character]);

    // Get combat flexibility info
    const flexibilityInfo = useMemo(() => {
        return getCombatFlexibilitySummary(character);
    }, [character]);

    // Get temporary feats info
    const temporaryFeatsInfo = useMemo(() => {
        return getTemporaryFeatInfo(character);
    }, [character]);

    // Get weapon specialization info
    const specializationInfo = useMemo(() => {
        return getWeaponSpecializationInfo(character);
    }, [character]);

    const reactionsMax = 1 + getTacticalReflexesExtraReactions(character);
    const reactionsUsed = Math.min(character.fighterReactionsUsed ?? 0, reactionsMax);

    // Handle stance selection
    const handleSelectStance = (stanceId: string | null) => {
        if (stanceId) {
            const updated = setActiveFighterStance(character, stanceId);
            onCharacterUpdate(updated);
        } else {
            const updated = clearActiveFighterStance(character);
            onCharacterUpdate(updated);
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Guerriero' : 'Fighter Management'}
            subtitle={activeTab === 'overview'
                ? language === 'it' ? 'Panoramica' : 'Overview'
                : activeTab === 'stances'
                    ? language === 'it' ? 'Posizioni di Combattimento' : 'Combat Stances'
                    : activeTab === 'flexibility'
                        ? language === 'it' ? 'Versatilità in Combattimento' : 'Combat Flexibility'
                        : language === 'it' ? 'Specializzazione Armi' : 'Weapon Specialization'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="fighter-modal-content">
                {/* Tab Navigation */}
                <div className="fighter-tabs">
                    <button
                        className={`fighter-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`fighter-tab ${activeTab === 'stances' ? 'active' : ''}`}
                        onClick={() => setActiveTab('stances')}
                    >
                        <Icon name="swords" /> {language === 'it' ? 'Posizioni' : 'Stances'}
                        {stanceInfo.hasStances && (
                            <span className="badge">({stanceInfo.availableStances.length})</span>
                        )}
                    </button>
                    <button
                        className={`fighter-tab ${activeTab === 'flexibility' ? 'active' : ''}`}
                        onClick={() => setActiveTab('flexibility')}
                        disabled={!fighterInfo.hasFlexibility}
                    >
                        <Icon name="combat-flexibility" /> {language === 'it' ? 'Versatilità' : 'Flexibility'}
                        {fighterInfo.hasFlexibility && (
                            <span className="badge">({temporaryFeatsInfo.length}/{flexibilityInfo.featCount})</span>
                        )}
                    </button>
                    <button
                        className={`fighter-tab ${activeTab === 'specialization' ? 'active' : ''}`}
                        onClick={() => setActiveTab('specialization')}
                    >
                        <Icon name="weapon-specialization" /> {language === 'it' ? 'Specializzazione' : 'Specialization'}
                        {specializationInfo.hasSpecialization && (
                            <span className="badge">(+{specializationInfo.bonus})</span>
                        )}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        <ChoiceRow kind="fighterWarriorOfLegend" label={t('choice.fighterWarriorOfLegend')} character={character} onCharacterUpdate={onCharacterUpdate} />
                        {character.fighterWarriorOfLegend && (
                            <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(recalculateCharacter(applyCursedDamageDoomed(character)))}>
                                {t('fighter.warriorOfLegend.cursedDamage')}
                            </button>
                        )}
                        {(character.level || 1) >= 5 && (
                            <ChoiceRow kind="fighterWeaponGroup" label={t('choice.fighterWeaponGroup')} character={character} onCharacterUpdate={onCharacterUpdate} />
                        )}
                        {(character.level || 1) >= 13 && (
                            <ChoiceRow kind="fighterWeaponLegend" label={t('choice.fighterWeaponLegend')} character={character} onCharacterUpdate={onCharacterUpdate} />
                        )}
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="swords" /> {language === 'it' ? 'Guerriero' : 'Fighter'} - {t('ui.levelAbbr')} {fighterInfo.level}
                            </h3>
                            <p className="class-description">
                                {language === 'it'
                                    ? 'Il Guerriero è un maestro del combattimento, capace di utilizzare qualsiasi arma con abilità letale. Grazie ad anni di addestramento, il Guerriero può infliggere danni devastanti e adottare diverse posizioni di combattimento per adattarsi a qualsiasi situazione.'
                                    : 'The Fighter is a master of combat, capable of using any weapon with deadly skill. Through years of training, the Fighter can deal devastating damage and adopt various combat stances to adapt to any situation.'
                                }
                            </p>
                        </div>

                        {/* Key Features */}
                        <div className="key-features">
                            <h3 className="section-title">
                                {language === 'it' ? 'Caratteristiche Chiave' : 'Key Features'}
                            </h3>
                            <div className="feature-grid">
                                {/* Weapon Specialization */}
                                {specializationInfo.hasSpecialization && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="weapon-specialization" /></div>
                                        <div className="feature-name">
                                            {language === 'it' ? 'Specializzazione Armi' : 'Weapon Specialization'}
                                        </div>
                                        <div className="feature-value">+{specializationInfo.bonus}</div>
                                        <div className="feature-description">
                                            {language === 'it'
                                                ? 'Danno extra con armi competenti'
                                                : 'Extra damage with proficient weapons'
                                            }
                                        </div>
                                    </div>
                                )}

                                {/* Reactive Strike reactions (manual counter) */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="undo" /></div>
                                    <div className="feature-name">{t('fighter.reactions.title')}</div>
                                    <div className="feature-value">{reactionsUsed}/{reactionsMax}</div>
                                    <div className="feature-description">{t('fighter.reactions.hint')}</div>
                                    <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
                                        <button type="button" aria-label={t('fighter.reactions.used')} disabled={reactionsUsed >= reactionsMax} onClick={() => onCharacterUpdate({ ...character, fighterReactionsUsed: reactionsUsed + 1 })}>+1</button>
                                        <button type="button" disabled={reactionsUsed === 0} onClick={() => onCharacterUpdate({ ...character, fighterReactionsUsed: 0 })}>{t('fighter.reactions.newTurn')}</button>
                                    </div>
                                </div>

                                {/* Tactical Reflexes */}
                                {fighterInfo.hasTacticalReflexes && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="tactical-reflexes" /></div>
                                        <div className="feature-name">
                                            {language === 'it' ? 'Riflessi Tattici' : 'Tactical Reflexes'}
                                        </div>
                                        <div className="feature-value">+1</div>
                                        <div className="feature-description">
                                            {language === 'it'
                                                ? 'Reazione extra per Colpire Reattivo'
                                                : 'Extra reaction for Reactive Strike'
                                            }
                                        </div>
                                    </div>
                                )}

                                {/* Combat Flexibility */}
                                {fighterInfo.hasFlexibility && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="combat-flexibility" /></div>
                                        <div className="feature-name">
                                            {language === 'it' ? 'Versatilità in Combattimento' : 'Combat Flexibility'}
                                        </div>
                                        <div className="feature-value">{temporaryFeatsInfo.length}/{flexibilityInfo.featCount}</div>
                                        <div className="feature-description">
                                            {language === 'it'
                                                ? 'Talenti temporanei giornalieri'
                                                : 'Daily temporary feats'
                                            }
                                        </div>
                                    </div>
                                )}

                                {/* Permanent Quickened */}
                                {fighterInfo.hasPermanentQuickened && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="weapon-supremacy" /></div>
                                        <div className="feature-name">
                                            {language === 'it' ? 'Supremazia con le Armi' : 'Weapon Supremacy'}
                                        </div>
                                        <div className="feature-value">{t('ui.levelAbbr')} 20</div>
                                        <div className="feature-description">
                                            {language === 'it'
                                                ? 'Accelerato permanente per Colpire'
                                                : 'Permanent Quickened for Strike'
                                            }
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Active Stance */}
                        {stanceInfo.activeStance && (
                            <div className="active-stance-card">
                                <h3 className="section-title">
                                    {language === 'it' ? 'Posizione Attiva' : 'Active Stance'}
                                </h3>
                                <div className="stance-info">
                                    <div className="stance-name">
                                        {language === 'it' ? stanceInfo.activeStance.nameIt || stanceInfo.activeStance.name : stanceInfo.activeStance.name}
                                    </div>
                                    <div className="stance-description">
                                        {language === 'it' ? stanceInfo.activeStance.descriptionIt || stanceInfo.activeStance.description : stanceInfo.activeStance.description}
                                    </div>
                                    <button
                                        className="btn-secondary"
                                        onClick={() => handleSelectStance(null)}
                                    >
                                        {language === 'it' ? 'Esci dalla Posizione' : 'Exit Stance'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Stances Tab */}
                {activeTab === 'stances' && (
                    <div className="stances-tab">
                        {!stanceInfo.hasStances ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="swords" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessuna Posizione disponibile'
                                        : 'No Stances Available'
                                    }
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona talenti di Posizione per aggiungerli a questa lista'
                                        : 'Select Stance feats to add them to this list'
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="stances-grid">
                                {stanceInfo.stanceBonuses.map(stance => (
                                    <div
                                        key={stance.stanceId}
                                        className={`stance-card ${stance.isActive ? 'active' : ''}`}
                                        onClick={() => stance.isActive ? handleSelectStance(null) : handleSelectStance(stance.stanceId)}
                                    >
                                        <div className="stance-header">
                                            <span className="stance-name">
                                                {language === 'it' ? stance.stanceNameIt : stance.stanceName}
                                            </span>
                                            {stance.isActive && (
                                                <span className="stance-badge">
                                                    {language === 'it' ? 'Attiva' : 'Active'}
                                                </span>
                                            )}
                                        </div>
                                        <div className="stance-level">{t('ui.levelAbbr')} {stanceInfo.availableStances.find(s => s.id === stance.stanceId)?.level || '?'}</div>
                                        <div className="stance-benefits">
                                            {(language === 'it' ? stance.benefitsIt : stance.benefits).map((benefit, idx) => (
                                                <div key={idx} className="benefit">• {benefit}</div>
                                            ))}
                                        </div>
                                        {/* D13: un vero pulsante (Tab, Invio, Spazio); il clic sale alla carta che cambia la posizione */}
                                        <button type="button" className="stance-action">
                                            {stance.isActive
                                                ? (language === 'it' ? 'Esci dalla Posizione' : 'Exit Stance')
                                                : (language === 'it' ? 'Entra nella Posizione' : 'Enter Stance')}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Flexibility Tab */}
                {activeTab === 'flexibility' && (
                    <div className="flexibility-tab">
                        {!fighterInfo.hasFlexibility ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="combat-flexibility" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Versatilità in Combattimento non disponibile'
                                        : 'Combat Flexibility Not Available'
                                    }
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'La Versatilità in Combattimento viene ottenuta al livello 9'
                                        : 'Combat Flexibility is gained at level 9'
                                    }
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Flexibility Info */}
                                <div className="flexibility-info">
                                    <h3 className="section-title">
                                        {language === 'it' ? 'Informazioni Versatilità' : 'Flexibility Info'}
                                    </h3>
                                    <div className="flexibility-stats">
                                        <div className="flex-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Talenti Temporanei' : 'Temporary Feats'}
                                            </div>
                                            <div className="stat-value">
                                                {temporaryFeatsInfo.length} / {flexibilityInfo.featCount}
                                            </div>
                                        </div>
                                        <div className="flex-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Livelli Massimi' : 'Max Levels'}
                                            </div>
                                            <div className="stat-value">
                                                {getCombatFlexibilityMaxLevels(character).join(', ')}
                                            </div>
                                        </div>
                                        <div className="flex-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Migliorata' : 'Improved'}
                                            </div>
                                            <div className="stat-value">
                                                {fighterInfo.hasImproved ? (language === 'it' ? 'Sì' : 'Yes') : (language === 'it' ? 'No' : 'No')}
                                            </div>
                                        </div>
                                        <div className="flex-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Ultima' : 'Ultimate'}
                                            </div>
                                            <div className="stat-value">
                                                {fighterInfo.hasUltimate ? (language === 'it' ? 'Sì' : 'Yes') : (language === 'it' ? 'No' : 'No')}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Temporary Feats: one selector per slot */}
                                <div className="temporary-feats-list">
                                    <h3 className="section-title">
                                        {language === 'it' ? 'Talenti Temporanei (preparativi giornalieri)' : 'Temporary Feats (daily preparations)'}
                                    </h3>
                                    <p className="empty-state-hint">
                                        {language === 'it'
                                            ? 'Scegli un talento da guerriero per slot, di livello fino al massimo indicato e di cui soddisfi i prerequisiti. Vale fino ai prossimi preparativi giornalieri; con Versatilità Suprema puoi riselezionarli dopo 1 ora di addestramento.'
                                            : 'Choose one fighter feat per slot, up to the listed maximum level, whose prerequisites you meet. It lasts until your next daily preparations; with Ultimate Flexibility you can reselect them after 1 hour of training.'}
                                    </p>
                                    <div className="temp-feats-grid">
                                        {getCombatFlexibilityMaxLevels(character).map((maxLevel, idx) => {
                                            const current = getFighterFlexibilityState(character).temporaryFeats[idx]?.featId || '';
                                            const options = getEligibleFlexibilityFeats(character, idx);
                                            const currentFeat = current ? getFeats().find(f => f.id === current || f.rawId === current) : undefined;
                                            return (
                                                <div key={idx} className="temp-feat-card">
                                                    <div className="temp-feat-position">
                                                        {language === 'it' ? 'Slot' : 'Slot'} {idx + 1}
                                                        {' '}<span className="temp-feat-max">({language === 'it' ? 'max livello' : 'max level'} {maxLevel})</span>
                                                    </div>
                                                    <select
                                                        className="temp-feat-select"
                                                        aria-label={`${language === 'it' ? 'Talento temporaneo' : 'Temporary feat'} ${idx + 1}`}
                                                        value={currentFeat && options.some(o => o.id === currentFeat.id) ? currentFeat.rawId || currentFeat.id : current}
                                                        onChange={e => onCharacterUpdate(recalculateCharacter(setTemporaryFeat(character, idx, e.target.value || null)))}
                                                    >
                                                        <option value="">{language === 'it' ? '— nessuno —' : '— none —'}</option>
                                                        {currentFeat && !options.some(o => o.id === currentFeat.id) && (
                                                            <option value={current} disabled>{t('featChoice.staleUnavailable').replace('{name}', getName(currentFeat))}</option>
                                                        )}
                                                        {options.map(f => (
                                                            <option key={f.id} value={f.rawId || f.id}>{getName(f)} ({f.level})</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {temporaryFeatsInfo.length > 0 && (
                                        <button
                                            className="btn-secondary"
                                            onClick={() => onCharacterUpdate(recalculateCharacter(clearTemporaryFeats(character)))}
                                        >
                                            {language === 'it' ? 'Azzera i talenti temporanei' : 'Clear temporary feats'}
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Specialization Tab */}
                {activeTab === 'specialization' && (
                    <div className="specialization-tab">
                        <div className="specialization-info">
                            <h3 className="section-title">
                                {language === 'it' ? 'Specializzazione Armi' : 'Weapon Specialization'}
                            </h3>
                            {!specializationInfo.hasSpecialization ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon"><Icon name="weapon-specialization" /></div>
                                    <p className="empty-state-text">
                                        {language === 'it'
                                            ? 'Specializzazione Armi non disponibile'
                                            : 'Weapon Specialization Not Available'
                                        }
                                    </p>
                                    <p className="empty-state-hint">
                                        {language === 'it'
                                            ? 'La Specializzazione Armi viene ottenuta al livello 7'
                                            : 'Weapon Specialization is gained at level 7'
                                        }
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="specialization-stats">
                                        <div className="spec-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Bonus Danno' : 'Damage Bonus'}
                                            </div>
                                            <div className="stat-value">+{specializationInfo.bonus}</div>
                                        </div>
                                        <div className="spec-stat">
                                            <div className="stat-label">
                                                {language === 'it' ? 'Specializzazione Superiore' : 'Greater Spec.'}
                                            </div>
                                            <div className="stat-value">
                                                {specializationInfo.hasGreaterSpecialization
                                                    ? (language === 'it' ? 'Sì' : 'Yes')
                                                    : (language === 'it' ? 'No' : 'No')
                                                }
                                            </div>
                                        </div>
                                    </div>

                                    <div className="specialization-description">
                                        {language === 'it'
                                            ? getWeaponSpecializationDescriptionIt(character)
                                            : getWeaponSpecializationDescription(character)
                                        }
                                    </div>

                                    {specializationInfo.advancedWeaponGroups.length > 0 && (
                                        <div className="advanced-weapon-groups">
                                            <h4 className="subsection-title">
                                                {language === 'it' ? 'Gruppi Armi Avanzate' : 'Advanced Weapon Groups'}
                                            </h4>
                                            <div className="groups-list">
                                                {specializationInfo.advancedWeaponGroups.map(group => (
                                                    <span key={group} className="group-badge">{weaponGroupLabel(group.toLowerCase(), language === 'it' ? 'it' : 'en')}</span>
                                                ))}
                                            </div>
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
