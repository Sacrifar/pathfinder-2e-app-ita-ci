/**
 * Magus Class Management Modal
 * Provides UI for managing Spellstrike, Hybrid Study, Arcane Cascade, and Magus-specific features
 */

import { isToggleOn } from '../../utils/situationalToggles';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { localizeSpellName, localizeSpellNames } from '../../utils/spellText';
import '../../styles/magus-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';

// Spellstrike System
import {
    isMagus,
    isSpellstrikeCharged,
    setSpellstrikeCharged,
} from '../../utils/magusSpellstrikeStrike';

// Hybrid Study System
import {
    getAllHybridStudies,
    getHybridStudyInfo,
    toggleArcaneCascade,
    getInexorableIronTempHp,
    gainInexorableIronTempHp,
    formatHybridStudyName,
    getStudyIcon,
    getDamageTypeIcon,
} from '../../utils/magusHybridStudy';

import { getClassFeatureStrikeFlat } from '../../utils/classFeatureStrikes';

// Simple Feats
import {
    hasMagusAnalysis,
    hasRaiseATome,
    hasExpansiveSpellstrike,
    hasDevastatingSpellstrike,
    hasDistractingSpellstrike,
    hasLungingSpellstrike,
    hasMeteoricSpellstrike,
    hasOverwhelmingSpellstrike,
    hasDispellingSpellstrike,
    hasSupremeSpellstrike,
    hasArcaneFists,
    hasSpellParry,
    hasPreternaturalParry,
    hasKnowledgeIsPower,
    hasCaptureMagic,
    hasRapidRecharge,
    hasConfluxFocus,
    hasConfluxWellspring,
    hasVersatileSpellstrike,
    hasMagicSenseMagus,
    getMagusFeatSummary,
} from '../../utils/magusSimpleFeats';
import { Icon } from '../common/Icon';
import { getContentNameIt } from '../../data/translations';

interface MagusModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'study' | 'spellstrike' | 'feats';

const CASCADE_DAMAGE_TYPES = [
    'force', 'weapon-damage', 'bludgeoning', 'piercing', 'slashing', 'acid', 'cold', 'electricity', 'fire',
    'mental', 'poison', 'sonic', 'spirit', 'vitality', 'void',
];

export const MagusModal: React.FC<MagusModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Hybrid Study info
    const studyInfo = useMemo(() => getHybridStudyInfo(character), [character]);
    const allStudies = useMemo(() => getAllHybridStudies(), []);
    // Arcane Cascade is a flat melee Strike bonus (+1/+2/+3) from the class-feature rules, not dice
    const cascadeFlat = useMemo(
        () => getClassFeatureStrikeFlat(character, { name: 'Arcane Cascade', traits: [], range: null }),
        [character],
    );

    // Get Spellstrike info
    const spellstrikeInfo = useMemo(() => ({ canUse: isSpellstrikeCharged(character) }), [character]);

    // Get Feat Summary
    const featSummary = useMemo(() => getMagusFeatSummary(character), [character]);

    // Handle Arcane Cascade toggle
    const handleToggleCascade = () => {
        const updated = toggleArcaneCascade(character);
        onCharacterUpdate(updated);
    };

    const handleCascadeDamageType = (value: string) => {
        onCharacterUpdate({ ...character, arcaneCascadeDamageType: value });
    };

    // Recharge Spellstrike: single action (concentrate) or casting a conflux spell
    const handleRechargeSpellstrike = () => {
        onCharacterUpdate(setSpellstrikeCharged(character, true));
    };

    // Manual spend (Strike made outside the sheet's damage roll)
    const handleSpendSpellstrike = () => {
        onCharacterUpdate(setSpellstrikeCharged(character, false));
    };

    // Format damage type for display
    const formatDamageType = (type: string): string => {
        const types: Record<string, { en: string; it: string }> = {
            'bludgeoning': { en: 'Bludgeoning', it: 'Contundente' },
            'piercing': { en: 'Piercing', it: 'Perforante' },
            'slashing': { en: 'Slashing', it: 'Tagliente' },
            'force': { en: 'Force', it: 'Forza' },
            'weapon-damage': { en: 'Weapon damage type', it: 'Tipo di danno dell\'arma' },
        };
        const known = ['acid', 'cold', 'electricity', 'fire', 'mental', 'poison', 'sonic', 'spirit', 'vitality', 'void'];
        if (known.includes(type)) return t(`damage.${type}`);
        return language === 'it' ? types[type]?.it || type : types[type]?.en || type;
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Magus' : 'Magus Management'}
            subtitle={activeTab === 'overview'
                ? (studyInfo.currentStudy
                    ? `${(language === 'it' ? studyInfo.currentStudy.nameIt : undefined) || studyInfo.currentStudy.name} - ${language === 'it' ? 'Panoramica' : 'Overview'}`
                    : language === 'it' ? 'Nessuno Studio Ibrido selezionato' : 'No Hybrid Study Selected'
                )
                : activeTab === 'study'
                    ? <><Icon name="hybrid-study" /> {language === 'it' ? 'Studio Ibrido' : 'Hybrid Study'}</>
                    : activeTab === 'spellstrike'
                        ? <><Icon name="spellstrike" /> {language === 'it' ? 'Colpo Magico' : 'Spellstrike'}</>
                        : <><Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}</>
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="magus-modal-content">
                {/* Tab Navigation */}
                <div className="magus-tabs">
                    <button
                        className={`magus-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`magus-tab ${activeTab === 'study' ? 'active' : ''}`}
                        onClick={() => setActiveTab('study')}
                    >
                        <Icon name="hybrid-study" /> {language === 'it' ? 'Studio Ibrido' : 'Hybrid Study'}
                        {studyInfo.currentStudy && (
                            <span className="badge"><Icon name={getStudyIcon(studyInfo.currentStudy.id)} /></span>
                        )}
                    </button>
                    <button
                        className={`magus-tab ${activeTab === 'spellstrike' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spellstrike')}
                    >
                        <Icon name="spellstrike" /> {language === 'it' ? 'Colpo Magico' : 'Spellstrike'}
                        {spellstrikeInfo.canUse && (
                            <span className="badge"><Icon name="lightning" /></span>
                        )}
                    </button>
                    <button
                        className={`magus-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({featSummary.total})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Hybrid Study Display */}
                        {studyInfo.currentStudy ? (
                            <div className="study-info">
                                <div className="study-header">
                                    <span className="study-icon"><Icon name={getStudyIcon(studyInfo.currentStudy.id)} /></span>
                                    <span className="study-name">
                                        {(language === 'it' ? studyInfo.currentStudy.nameIt : undefined) || studyInfo.currentStudy.name}
                                    </span>
                                </div>
                                <p className="study-description">
                                    {language === 'it'
                                        ? studyInfo.currentStudy.descriptionIt
                                        : studyInfo.currentStudy.description}
                                </p>
                                <div className="study-stats">
                                    <div className="study-stat">
                                        <span className="stat-label">{language === 'it' ? 'Danno' : 'Damage'}</span>
                                        <span className="stat-value">
                                            <Icon name={getDamageTypeIcon(studyInfo.cascadeDamageType)} /> {formatDamageType(studyInfo.cascadeDamageType)}
                                        </span>
                                    </div>
                                    <div className="study-stat">
                                        <span className="stat-label">{language === 'it' ? 'Incantesimo del Confluire' : 'Conflux spell'}</span>
                                        <span className="stat-value">{localizeSpellName(studyInfo.currentStudy.conflux, language)}</span>
                                    </div>
                                    {studyInfo.studiousSpells.length > 0 && (
                                        <div className="study-stat">
                                            <span className="stat-label">{language === 'it' ? 'Incantesimi studiosi' : 'Studious spells'}</span>
                                            <span className="stat-value">{localizeSpellNames(studyInfo.studiousSpells, language)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="hybrid-study" /></div>
                                <p className="empty-state-text">
                                    {language === 'it' ? 'Nessuno Studio Ibrido selezionato' : 'No Hybrid Study Selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona uno Studio Ibrido dalla tab Studio Ibrido'
                                        : 'Select a Hybrid Study from the Hybrid Study tab'
                                    }
                                </p>
                            </div>
                        )}

                        {/* Arcane Cascade Status */}
                        {studyInfo.currentStudy && (
                            <div className="cascade-status">
                                <h3 className="section-title">
                                    <Icon name="arcane-cascade" /> {language === 'it' ? 'Cascata Arcana' : 'Arcane Cascade'}
                                </h3>
                                <div className="cascade-display">
                                    <div className="cascade-indicator">
                                        <span className="cascade-icon">{studyInfo.cascadeActive ? <Icon name="check" /> : <Icon name="negative" />}</span>
                                        <span className="cascade-text">
                                            {studyInfo.cascadeActive
                                                ? (language === 'it' ? 'Attiva' : 'Active')
                                                : (language === 'it' ? 'Non Attiva' : 'Inactive')}
                                        </span>
                                    </div>
                                    {studyInfo.cascadeActive && (
                                        <div className="cascade-damage">
                                            <span className="cascade-damage-label">{language === 'it' ? 'Danno' : 'Damage'}:</span>
                                            <span className="cascade-damage-value">
                                                <Icon name={getDamageTypeIcon(studyInfo.cascadeDamageType)} /> +{cascadeFlat}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="cascade-damage-type">
                                    <label>
                                        <span className="cascade-damage-label">{t('magus.cascadeDamageType')}: </span>
                                        <select
                                            value={character.arcaneCascadeDamageType || 'force'}
                                            onChange={e => handleCascadeDamageType(e.target.value)}
                                        >
                                            {CASCADE_DAMAGE_TYPES.map(type => (
                                                <option key={type} value={type}>{formatDamageType(type)}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <p className="cascade-damage-hint">
                                        {language === 'it'
                                            ? 'Se l\'ultimo incantesimo lanciato prima di entrare nella posizione poteva infliggere danno, il danno della cascata è dello stesso tipo (o di un tipo a scelta se ne poteva infliggere più di uno). Altrimenti è forza.'
                                            : 'If your most recent spell before entering the stance could deal damage, the cascade damage is the same type (or one type of your choice if it could deal several). Otherwise it is force.'}
                                    </p>
                                </div>
                                {getInexorableIronTempHp(character) > 0 && (studyInfo.cascadeActive || isToggleOn(character, 'self:effect:arcane-cascade')) && (
                                    <button className="btn-secondary" onClick={() => onCharacterUpdate(gainInexorableIronTempHp(character))}>
                                        <Icon name="shield" /> {language === 'it'
                                            ? `PF temporanei (Ferro Inesorabile): ${getInexorableIronTempHp(character)}`
                                            : `Temporary HP (Inexorable Iron): ${getInexorableIronTempHp(character)}`}
                                    </button>
                                )}
                                <button className="btn-primary" onClick={handleToggleCascade}>
                                    {studyInfo.cascadeActive
                                        ? <><Icon name="fire" /> {language === 'it' ? 'Disattiva Cascata' : 'Deactivate Cascade'}</>
                                        : <><Icon name="lightning" /> {language === 'it' ? 'Attiva Cascata' : 'Activate Cascade'}</>}
                                </button>
                            </div>
                        )}

                        {/* Spellstrike Status */}
                        {isMagus(character) && (
                            <div className="spellstrike-overview">
                                <h3 className="section-title">
                                    <Icon name="spellstrike" /> {language === 'it' ? 'Colpo Magico' : 'Spellstrike'}
                                </h3>
                                <div className="spellstrike-display">
                                    <div className="spellstrike-indicator">
                                        <span className="spellstrike-icon">{spellstrikeInfo.canUse ? <Icon name="lightning" /> : <Icon name="battery" />}</span>
                                        <span className="spellstrike-text">
                                            {spellstrikeInfo.canUse
                                                ? (language === 'it' ? 'Carico' : 'Charged')
                                                : (language === 'it' ? 'Scarico' : 'Depleted')}
                                        </span>
                                    </div>
                                </div>
                                {!spellstrikeInfo.canUse ? (
                                    <button className="btn-secondary" onClick={handleRechargeSpellstrike}>
                                        <Icon name="recharge-spellstrike" /> {language === 'it' ? 'Ricarica Colpo Magico' : 'Recharge Spellstrike'}
                                    </button>
                                ) : (
                                    <button className="btn-secondary" onClick={handleSpendSpellstrike}>
                                        <Icon name="battery" /> {language === 'it' ? 'Segna come usato' : 'Mark as spent'}
                                    </button>
                                )}
                            </div>
                        )}

                    </div>
                )}

                {/* Hybrid Study Tab */}
                {activeTab === 'study' && (
                    <div className="study-tab">
                        <div className="studies-grid">
                            {allStudies.map((study) => {
                                const isSelected = studyInfo.currentStudy?.id === study.id;
                                const isAvailable = study.level <= character.level;

                                return (
                                    <div
                                        key={study.id}
                                        className={`study-card ${isSelected ? 'active' : ''} ${!isAvailable ? 'unavailable' : ''}`}

                                    >
                                        <div className="study-card-header">
                                            <span className="study-card-icon"><Icon name={getStudyIcon(study.id)} /></span>
                                            <span className="study-card-name">
                                                {formatHybridStudyName(study, language)}
                                            </span>
                                            {isSelected && (
                                                <span className="study-active-badge">{language === 'it' ? 'Selezionato' : 'Selected'}</span>
                                            )}
                                            {!isAvailable && (
                                                <span className="study-level-badge">{t('ui.levelAbbr')} {study.level}</span>
                                            )}
                                        </div>
                                        <p className="study-card-description">
                                            {language === 'it' ? study.descriptionIt : study.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Spellstrike Tab */}
                {activeTab === 'spellstrike' && (
                    <div className="spellstrike-tab">
                        <div className="spellstrike-section">
                            <div className="spellstrike-header">
                                <h3><Icon name="spellstrike" /> {language === 'it' ? 'Colpo Magico' : 'Spellstrike'}</h3>
                                <div className="spellstrike-status-large">
                                    <span className={`status-icon ${spellstrikeInfo.canUse ? 'charged' : 'depleted'}`}>
                                        {spellstrikeInfo.canUse ? <Icon name="lightning" /> : <Icon name="battery" />}
                                    </span>
                                    <span className="status-text">
                                        {spellstrikeInfo.canUse
                                            ? (language === 'it' ? 'Carico' : 'Charged')
                                            : (language === 'it' ? 'Scarico' : 'Depleted')}
                                    </span>
                                </div>
                            </div>

                            {!spellstrikeInfo.canUse ? (
                                <button className="btn-primary" onClick={handleRechargeSpellstrike}>
                                    <Icon name="recharge-spellstrike" /> {language === 'it' ? 'Ricarica Colpo Magico' : 'Recharge Spellstrike'}
                                </button>
                            ) : (
                                <button className="btn-secondary" onClick={handleSpendSpellstrike}>
                                    <Icon name="battery" /> {language === 'it' ? 'Segna come usato' : 'Mark as spent'}
                                </button>
                            )}
                        </div>

                        {/* Spellstrike Enhancement Feats */}
                        <div className="spellstrike-feats">
                            <h4 className="subsection-title">
                                {language === 'it' ? 'Talenti Colpo Magico' : 'Spellstrike Feats'}
                            </h4>
                            <div className="feat-list">
                                {hasExpansiveSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="expansive-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Espansivo' : 'Expansive Spellstrike'}</span>
                                    </div>
                                )}
                                {hasDevastatingSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="devastating-strike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Devastante' : 'Devastating Spellstrike'}</span>
                                    </div>
                                )}
                                {hasDistractingSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="distracting-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Distraente' : 'Distracting Spellstrike'}</span>
                                    </div>
                                )}
                                {hasLungingSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="lunging-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico in Affondo' : 'Lunging Spellstrike'}</span>
                                    </div>
                                )}
                                {hasMeteoricSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="meteoric-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Meteorico' : 'Meteoric Spellstrike'}</span>
                                    </div>
                                )}
                                {hasOverwhelmingSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="overwhelming-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Travolgente' : 'Overwhelming Spellstrike'}</span>
                                    </div>
                                )}
                                {hasDispellingSpellstrike(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="dispelling-spellstrike" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Colpo Magico Dissolvente' : 'Dispelling Spellstrike'}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Defensive Feats */}
                        <div className="defensive-feats">
                            <h4 className="subsection-title">
                                {language === 'it' ? 'Talenti Difensivi' : 'Defensive Feats'}
                            </h4>
                            <div className="feat-list">
                                {hasSpellParry(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="spell-parry" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Parata Incantesimo' : 'Spell Parry'}</span>
                                    </div>
                                )}
                                {hasPreternaturalParry(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="preternatural-parry" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Parata Preternaturale' : 'Preternatural Parry'}</span>
                                    </div>
                                )}
                                {hasCaptureMagic(character) && (
                                    <div className="feat-item">
                                        <span className="feat-icon"><Icon name="capture-magic" /></span>
                                        <span className="feat-name">{language === 'it' ? 'Cattura Magica' : 'Capture Magic'}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feat-summary">
                            <div className="feat-summary-stats">
                                <div className="feat-summary-item">
                                    <span className="feat-summary-label">{language === 'it' ? 'Totale Talenti' : 'Total Feats'}</span>
                                    <span className="feat-summary-value">{featSummary.total}</span>
                                </div>
                            </div>
                        </div>

                        {/* Feats by Level */}
                        <div className="feats-by-level">
                            {featSummary.level1 > 0 && (
                                <div className="feat-level-group">
                                    <h4 className="feat-level-title">{language === 'it' ? 'Livello 1' : 'Level 1'} ({featSummary.level1})</h4>
                                    <div className="feat-grid">
                                        {hasArcaneFists(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="arcane-fists" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Pugni Arcanici' : 'Arcane Fists'}</span>
                                            </div>
                                        )}
                                        {hasMagusAnalysis(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="magus-analysis" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Analisi del Mago' : 'Magus\'s Analysis'}</span>
                                            </div>
                                        )}
                                        {hasRaiseATome(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="raise-a-tome" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Alza un Tomo' : 'Raise a Tome'}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {featSummary.level2 > 0 && (
                                <div className="feat-level-group">
                                    <h4 className="feat-level-title">{language === 'it' ? 'Livello 2' : 'Level 2'} ({featSummary.level2})</h4>
                                    <div className="feat-grid">
                                        {hasExpansiveSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="expansive-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Espansivo' : 'Expansive Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasSpellParry(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="spell-parry" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Parata Incantesimo' : 'Spell Parry'}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {featSummary.level4 > 0 && (
                                <div className="feat-level-group">
                                    <h4 className="feat-level-title">{language === 'it' ? 'Livello 4' : 'Level 4'} ({featSummary.level4})</h4>
                                    <div className="feat-grid">
                                        {hasDevastatingSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="devastating-strike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Devastante' : 'Devastating Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasDistractingSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="distracting-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Distraente' : 'Distracting Spellstrike'}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* More level groups can be added similarly */}
                            {(featSummary.level6 + featSummary.level8 + featSummary.level10 +
                              featSummary.level12 + featSummary.level14 + featSummary.level16 +
                              featSummary.level18 + featSummary.level20) > 0 && (
                                <div className="feat-level-group">
                                    <h4 className="feat-level-title">
                                        {language === 'it' ? 'Talenti di Livello Superiore' : 'Higher Level Feats'} (
                                        {featSummary.level6 + featSummary.level8 + featSummary.level10 +
                                         featSummary.level12 + featSummary.level14 + featSummary.level16 +
                                         featSummary.level18 + featSummary.level20})
                                    </h4>
                                    <div className="feat-grid">
                                        {hasKnowledgeIsPower(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="brain" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'La Conoscenza è Potere' : 'Knowledge is Power'}</span>
                                            </div>
                                        )}
                                        {hasCaptureMagic(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="capture-magic" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Cattura Magica' : 'Capture Magic'}</span>
                                            </div>
                                        )}
                                        {hasLungingSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="lunging-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico in Affondo' : 'Lunging Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasMeteoricSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="meteoric-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Meteorico' : 'Meteoric Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasRapidRecharge(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="recharge-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Ricarica Rapida' : 'Rapid Recharge'}</span>
                                            </div>
                                        )}
                                        {hasMagicSenseMagus(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="magic-sense" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Percepire Magia' : 'Magic Sense'}</span>
                                            </div>
                                        )}
                                        {hasOverwhelmingSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="overwhelming-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Travolgente' : 'Overwhelming Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasPreternaturalParry(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="preternatural-parry" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Parata Preternaturale' : 'Preternatural Parry'}</span>
                                            </div>
                                        )}
                                        {hasDispellingSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="dispelling-spellstrike" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Dissolvente' : 'Dispelling Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasConfluxFocus(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="conflux-focus" /></span>
                                                <span className="feat-card-name">{(language === 'it' ? getContentNameIt('feat', 'Conflux Focus') : undefined) ?? 'Conflux Focus'}</span>
                                            </div>
                                        )}
                                        {hasConfluxWellspring(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="conflux-wellspring" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Sorgente Conflusuale' : 'Conflux Wellspring'}</span>
                                            </div>
                                        )}
                                        {hasVersatileSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="sync" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Versatile' : 'Versatile Spellstrike'}</span>
                                            </div>
                                        )}
                                        {hasSupremeSpellstrike(character) && (
                                            <div className="feat-card">
                                                <span className="feat-card-icon"><Icon name="crown" /></span>
                                                <span className="feat-card-name">{language === 'it' ? 'Colpo Magico Supremo' : 'Supreme Spellstrike'}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
