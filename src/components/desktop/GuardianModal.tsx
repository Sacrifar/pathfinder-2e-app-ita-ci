/**
 * Guardian Class Management Modal
 * Provides UI for managing Guardian taunt, aegis, stances, and class-specific features
 */

import { Icon } from '../common/Icon';
import { localizeTrait } from '../../utils/traitLabel';
import { getContentNameIt } from '../../data/translations';
import { getActiveFeats } from '../../utils/featSlotUsage';
import { getFeatById } from '../../data';
import { foundrySlug } from '../../utils/foundrySlug';
import { hasFighterStance } from '../../utils/fighterStanceSystem';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { raiseHaftBonus } from '../../utils/raiseHaft';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { evaluateFormulaWithCharacter } from '../../utils/formulaEvaluator';
import '../../styles/guardian-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    TAUNT_TRANSLATIONS,
    activateArmorBreak,
    canActivateArmorBreak,
    deactivateArmorBreak,
    hasArmorBreakActive,
    hasBodyguardFeat,
    getMaxTaunts,
    getTauntPenalty,
    isCreatureTaunted,
    oldestOtherTaunt,
    addTaunt,
    removeTaunt,
    clearAllTaunts,
    setBodyguardCharge,
    removeBodyguardCharge,
    activateStance,
    deactivateStance,
    hasShieldSalvationFeat,
    resetShieldSalvation,
    shieldSalvationSpent,
    getArmorResistanceDisplay,
    getCoveringStanceDetails,
    getHamperingStanceDetails,
    getActiveStanceDetails,
    isGuardian,
} from '../../utils/guardianTaunt';
import {
    getGuardianFeatsByLevel,
    getGuardianStances,
    hasRaiseHaft,
    hasEnergyInterceptor,
    hasArmorBreak,
    hasGreatShieldMastery,
} from '../../utils/guardianSimpleFeats';
import {
    hasGuardiansTechniques,
    isEverReadyReactionAvailable,
    setEverReadyUsed,
    getPunishingShoveDamage,
    getPerfectProtectionDC,
} from '../../utils/guardianTechniques';
import { setSituationToggle } from '../../utils/situationalToggles';
import { recalculateCharacter } from '../../utils/characterRecalculator';

interface GuardianModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'taunt' | 'aegis' | 'feats';

export const GuardianModal: React.FC<GuardianModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [newTauntTarget, setNewTauntTarget] = useState('');
    const [newTauntName, setNewTauntName] = useState('');
    const [newChargeName, setNewChargeName] = useState('');

    // Get Guardian info
    const guardianInfo = useMemo(() => {
        return {
            isGuardian: isGuardian(character),
            level: character.level,
            hasBodyguard: hasBodyguardFeat(character),
            parryBonus: raiseHaftBonus(character),
            broken: hasArmorBreakActive(character),
            breakDice: hasArmorBreak(character)
                ? `${evaluateFormulaWithCharacter('11 + max(0, (@actor.level - 14))', character)}d6` : undefined,
            maxTaunts: getMaxTaunts(character),
            hasShieldSalvation: !!character.equippedShield && hasShieldSalvationFeat(character),
            salvationSpent: shieldSalvationSpent(character),
        };
    }, [character]);

    // Get taunt state
    const tauntState = useMemo(() => {
        return character.guardianTaunt || {
            activeTaunts: [],
            shieldBonusActive: false,
            shieldSalvationUsed: false,
            armorBreakActive: false,
        };
    }, [character]);

    const targetId = newTauntTarget.trim();
    const activeTaunts = tauntState.activeTaunts ?? [];
    const charge = guardianInfo.hasBodyguard && tauntState.bodyguardChargeId
        ? tauntState.bodyguardChargeName || tauntState.bodyguardChargeId : undefined;
    const leaving = guardianInfo.maxTaunts > 1 && activeTaunts.length >= guardianInfo.maxTaunts
        && !isCreatureTaunted(character, targetId) ? oldestOtherTaunt(activeTaunts, targetId) : undefined;

    // Get armor resistance info
    const armorResistance = useMemo(() => {
        return getArmorResistanceDisplay(character);
    }, [character]);

    // Get active stance details
    const activeStanceDetails = useMemo(() => {
        return getActiveStanceDetails(character);
    }, [character]);

    // Same level and feat check as getActiveStanceDetails, including newly selected Foundry ids.
    const availableStances = useMemo(() => getGuardianStances().filter(s => hasFighterStance(character, s.id)), [character]);

    // Get Guardian feats by level
    const guardianFeatsByLevel = useMemo(() => {
        return getGuardianFeatsByLevel();
    }, []);

    // Get all Guardian feats character has
    const ownedFeats = useMemo(() => {
        // Keep planned feats in the list. Only resolve Guardian ids to slugs:
        // Knight Vigilant has a different feat with the same slug as Keep Up the Good Fight.
        const ids = new Set(getActiveFeats(character).map(({ featId }) => {
            const data = getFeatById(featId);
            // The modal's table uses Foundry slugs (e.g. "clang", while the loader keeps "!").
            return data?.traits.includes('guardian') ? foundrySlug(data.name) : featId;
        }));
        const owned: Array<{ id: string; name: string; nameIt: string; level: number }> = [];
        Object.entries(guardianFeatsByLevel).forEach(([level, feats]) => {
            feats.forEach(feat => {
                if (ids.has(feat.id)) {
                    owned.push({ ...feat, level: parseInt(level) });
                }
            });
        });
        return owned.sort((a, b) => a.level - b.level);
    }, [character, guardianFeatsByLevel]);

    // Raise Haft: manual toggle (parry +2 circumstance to AC)
    const handleRaiseHaft = (on: boolean) => {
        onCharacterUpdate(recalculateCharacter(setSituationToggle(character, 'raise-haft', on)));
    };

    const shoveDamage = useMemo(() => getPunishingShoveDamage(character), [character]);
    const perfectProtectionDC = useMemo(() => getPerfectProtectionDC(character), [character]);
    const everReadyAvailable = isEverReadyReactionAvailable(character);

    // Handle add taunt
    const handleAddTaunt = () => {
        if (!targetId) return;

        const updated = addTaunt(character, targetId, newTauntName.trim() || undefined);
        onCharacterUpdate(updated);
        setNewTauntTarget('');
        setNewTauntName('');
    };

    // Handle remove taunt
    const handleRemoveTaunt = (targetId: string) => {
        const updated = removeTaunt(character, targetId);
        onCharacterUpdate(updated);
    };

    // Handle clear all taunts
    const handleClearAllTaunts = () => {
        const updated = clearAllTaunts(character);
        onCharacterUpdate(updated);
    };

    // Handle set bodyguard charge
    const handleSetBodyguardCharge = () => {
        // The charge is an ally chosen at daily preparations (not a taunted enemy)
        const chargeName = newChargeName.trim();
        if (!chargeName) return;
        onCharacterUpdate(setBodyguardCharge(character, chargeName, chargeName));
        setNewChargeName('');
    };

    // Handle remove bodyguard charge
    const handleRemoveBodyguardCharge = () => {
        const updated = removeBodyguardCharge(character);
        onCharacterUpdate(updated);
    };

    // Handle activate stance
    const handleActivateStance = (stanceId: string) => {
        const updated = activateStance(character, stanceId);
        onCharacterUpdate(updated);
    };

    // Handle deactivate stance
    const handleDeactivateStance = () => {
        const updated = deactivateStance(character);
        onCharacterUpdate(updated);
    };

    // Handle reset shield salvation
    const handleResetShieldSalvation = () => {
        const updated = resetShieldSalvation(character, true);
        onCharacterUpdate(updated);
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Guardiano' : 'Guardian Management'}
            subtitle={activeTab === 'overview'
                ? language === 'it' ? 'Panoramica' : 'Overview'
                : activeTab === 'taunt'
                    ? language === 'it' ? 'Sistema di Provocazione' : 'Taunt System'
                    : activeTab === 'aegis'
                        ? language === 'it' ? 'Egida del Guardiano' : "Guardian's Aegis"
                        : language === 'it' ? 'Talenti' : 'Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="guardian-modal-content">
                {/* Tab Navigation */}
                <div className="guardian-tabs">
                    <button
                        className={`guardian-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`guardian-tab ${activeTab === 'taunt' ? 'active' : ''}`}
                        onClick={() => setActiveTab('taunt')}
                    >
                        <Icon name="taunt" /> {language === 'it' ? 'Provocazione' : 'Taunt'}
                        {tauntState.activeTaunts && tauntState.activeTaunts.length > 0 && (
                            <span className="badge">({tauntState.activeTaunts.length})</span>
                        )}
                    </button>
                    <button
                        className={`guardian-tab ${activeTab === 'aegis' ? 'active' : ''}`}
                        onClick={() => setActiveTab('aegis')}
                    >
                        <Icon name="aegis" /> {language === 'it' ? 'Egida' : "Aegis"}
                    </button>
                    <button
                        className={`guardian-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({ownedFeats.length})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="shield" /> {language === 'it' ? 'Guardiano' : 'Guardian'} - {t('ui.levelAbbr')} {guardianInfo.level}
                            </h3>
                            <p className="class-description">
                                {language === 'it'
                                    ? 'Morte e pericolo da ogni sorta di nemici minacciano tutto ciò che tu e i tuoi compagni custodite con cura. Ma tu sei lo scudo, il muro d\'acciaio che rallenta la marea dell\'opposizione. Sei coperto di un\'armatura che indossi come una seconda pelle e puoi angolarla per proteggere te stesso e i tuoi alleati dai danni e tenere i nemici a bada. Gli alleati guardano a te per salvaguardarli, che stiano loro al tuo fianco sul campo di battaglia o rimangano sulle retroguardie, ei nemici vedono in te la minaccia imponente che sei.'
                                    : 'Death and danger from all manner of enemies threaten all that you and your companions hold dear. But you are the shield, the steel wall that holds back the tide of opposition. You\'re clad in armor you wear like a second skin and can angle it to protect yourself and your allies from damage and keep foes at bay. Allies look to you to safeguard them, whether they stand beside you on the battlefield or remain on the back lines, and enemies see you for the imposing threat you are.'
                                }
                            </p>
                        </div>

                        {/* Key Features */}
                        <div className="key-features">
                            <h3 className="section-title">
                                {language === 'it' ? 'Caratteristiche Chiave' : 'Key Features'}
                            </h3>
                            <div className="feature-grid">
                                {/* Guardian's Armor */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="shield" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Armatura del Guardiano' : "Guardian's Armor"}
                                    </div>
                                    <div className="feature-description">
                                        {armorResistance.applies
                                            ? `${language === 'it' ? 'Resistenza' : 'Resistance'} ${armorResistance.value}`
                                            : language === 'it' ? 'Non applicabile' : 'Not applicable'
                                        }
                                    </div>
                                </div>

                                {/* Taunt System */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="taunt" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Sistema di Provocazione' : 'Taunt System'}
                                    </div>
                                    <div className="feature-description">
                                        {tauntState.activeTaunts?.length || 0}/{guardianInfo.maxTaunts}
                                    </div>
                                </div>

                                {hasGreatShieldMastery(character) && (
                            <div className="aegis-section">
                                <h3 className="section-title">{(language === 'it' && getContentNameIt('feat', 'Great Shield Mastery')) || 'Great Shield Mastery'}</h3>
                                <p className="resistance-description">
                                    {language === 'it'
                                        ? 'Con uno scudo alzato che concede un bonus alla CA maggiore con Andare in Copertura (scudo torre, scudo fortezza…) hai Andare in Copertura in modo continuo, senza spendere azioni. Il bonus indicato nel testo dello scudo (es. +4) è già applicato alla CA mentre lo scudo è alzato.'
                                        : 'With a raised shield that grants a higher AC bonus when you Take Cover (tower shield, fortress shield…) you benefit from Take Cover continually, without spending an action. The bonus stated in the shield text (e.g. +4) is already applied to AC while the shield is raised.'}
                                </p>
                            </div>
                        )}

                        {/* Active Stance */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="swords" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Posizione Attiva' : 'Active Stance'}
                                    </div>
                                    <div className="feature-description">
                                        {activeStanceDetails
                                            ? (language === 'it' ? activeStanceDetails.nameIt || activeStanceDetails.name : activeStanceDetails.name)
                                            : (language === 'it' ? 'Nessuna' : 'None')
                                        }
                                    </div>
                                </div>

                                {/* Feat Count */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="feats" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Talenti di Classe' : 'Class Feats'}
                                    </div>
                                    <div className="feature-description">
                                        {ownedFeats.length}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Stats Summary */}
                        <div className="stats-summary">
                            <h3 className="section-title">
                                {language === 'it' ? 'Statistiche' : 'Statistics'}
                            </h3>
                            <div className="stats-grid">
                                <div className="stat-item">
                                    <span className="stat-label">{language === 'it' ? 'Provocazioni Attive' : 'Active Taunts'}:</span>
                                    <span className="stat-value">{tauntState.activeTaunts?.length || 0}/{guardianInfo.maxTaunts}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{language === 'it' ? 'Protetto' : 'Bodyguard Charge'}:</span>
                                    <span className="stat-value">{tauntState.bodyguardChargeName || (language === 'it' ? 'Nessuno' : 'None')}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{language === 'it' ? 'Resistenza Armatura' : 'Armor Resistance'}:</span>
                                    <span className="stat-value">{armorResistance.applies ? armorResistance.value : (language === 'it' ? 'N/A' : 'N/A')}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{language === 'it' ? 'Salvezza Scudo' : 'Shield Salvation'}:</span>
                                    <span className="stat-value">
                                        {guardianInfo.hasShieldSalvation
                                            ? (guardianInfo.salvationSpent
                                                ? (language === 'it' ? 'Usata Oggi' : 'Used Today')
                                                : (language === 'it' ? 'Disponibile' : 'Available'))
                                            : (language === 'it' ? 'N/A' : 'N/A')
                                        }
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Taunt Tab */}
                {activeTab === 'taunt' && (
                    <div className="taunt-tab">
                        {/* Active Taunts */}
                        <div className="taunt-section">
                            <div className="section-header">
                                <h3 className="section-title">
                                    {TAUNT_TRANSLATIONS.activeTaunts[language]}
                                </h3>
                                {(tauntState.activeTaunts?.length || 0) > 0 && (
                                    <button
                                        className="btn-secondary btn-small"
                                        onClick={handleClearAllTaunts}
                                    >
                                        {TAUNT_TRANSLATIONS.clearAllTaunts[language]}
                                    </button>
                                )}
                            </div>

                            {tauntState.activeTaunts && tauntState.activeTaunts.length > 0 ? (
                                <div className="taunt-list">
                                    {tauntState.activeTaunts.map((taunt) => (
                                        <div key={taunt.targetId} className="taunt-item">
                                            <div className="taunt-info">
                                                <div className="taunt-name">{taunt.targetName || taunt.targetId}</div>
                                                <div className="taunt-penalty badge">
                                                    {TAUNT_TRANSLATIONS.penalty[language]}: {getTauntPenalty(character, taunt.targetId)}
                                                    {charge && <div>{t('guardian.chargePenalty')
                                                        .replace('{penalty}', String(getTauntPenalty(character, taunt.targetId, true)))
                                                        .replace('{name}', () => charge)}</div>}
                                                </div>
                                            </div>
                                            <button
                                                className="btn-danger btn-small"
                                                onClick={() => handleRemoveTaunt(taunt.targetId)}
                                            >
                                                {TAUNT_TRANSLATIONS.removeTaunt[language]}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="no-data">
                                    <p>{TAUNT_TRANSLATIONS.noActiveTaunts[language]}</p>
                                </div>
                            )}
                        </div>

                        {/* Add New Taunt */}
                        <div className="add-taunt-section">
                            <h3 className="section-title">
                                {TAUNT_TRANSLATIONS.addTaunt[language]}
                            </h3>
                            <div className="taunt-input-group">
                                <input
                                    type="text"
                                    className="taunt-input"
                                    placeholder={language === 'it' ? 'Nome bersaglio...' : 'Target name...'}
                                    value={newTauntName}
                                    onChange={(e) => setNewTauntName(e.target.value)}
                                />
                                <input
                                    type="text"
                                    className="taunt-input"
                                    placeholder={language === 'it' ? 'ID bersaglio...' : 'Target ID...'}
                                    value={newTauntTarget}
                                    onChange={(e) => setNewTauntTarget(e.target.value)}
                                />
                                <button
                                    className="btn-primary"
                                    onClick={handleAddTaunt}
                                    disabled={!targetId}
                                >
                                    {TAUNT_TRANSLATIONS.tauntTarget[language]}
                                </button>
                            </div>
                            {leaving && <p role="status">{t('guardian.tauntReplacement').replace('{name}', () => leaving.targetName || leaving.targetId)}</p>}
                        </div>

                        {/* Bodyguard Charge */}
                        {guardianInfo.hasBodyguard && (
                            <div className="bodyguard-section">
                                <h3 className="section-title">
                                    {TAUNT_TRANSLATIONS.bodyguardCharge[language]}
                                </h3>
                                {tauntState.bodyguardChargeId ? (
                                    <div className="bodyguard-info">
                                        <div className="bodyguard-name">
                                            {tauntState.bodyguardChargeName}
                                        </div>
                                        <button
                                            className="btn-secondary btn-small"
                                            onClick={handleRemoveBodyguardCharge}
                                        >
                                            {TAUNT_TRANSLATIONS.changeCharge[language]}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="bodyguard-empty">
                                        <p>{TAUNT_TRANSLATIONS.noChargeSelected[language]}</p>
                                        <input
                                            type="text"
                                            className="taunt-input"
                                            placeholder={language === 'it' ? "Nome dell'alleato..." : 'Ally name...'}
                                            value={newChargeName}
                                            onChange={(e) => setNewChargeName(e.target.value)}
                                        />
                                        <button
                                            className="btn-primary"
                                            onClick={handleSetBodyguardCharge}
                                            disabled={!newChargeName.trim()}
                                        >
                                            {TAUNT_TRANSLATIONS.selectCharge[language]}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Aegis Tab */}
                {activeTab === 'aegis' && (
                    <div className="aegis-tab">
                        {/* Guardian's Techniques, Punishing Shove, Perfect Protection */}
                        {hasGuardiansTechniques(character) && (
                            <div className="aegis-section">
                                <h3 className="section-title">{t('guardian.techniques.title')}</h3>
                                <p className="resistance-description">
                                    <strong>{t('guardian.techniques.interceptAttack')}</strong> — {t('guardian.techniques.interceptAttackDesc')}
                                    {hasEnergyInterceptor(character) && ` ${t('guardian.techniques.energyInterceptor')}`}
                                </p>
                                <p className="resistance-description">
                                    <strong>{t('guardian.techniques.everReady')}</strong> — {t('guardian.techniques.everReadyDesc')}
                                </p>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={!everReadyAvailable}
                                        onChange={e => onCharacterUpdate(setEverReadyUsed(character, e.target.checked))}
                                    />{' '}
                                    {everReadyAvailable ? t('guardian.techniques.everReadyAvailable') : t('guardian.techniques.everReadyUsed')}
                                </label>
                            </div>
                        )}
                        {shoveDamage && (
                            <div className="aegis-section">
                                <h3 className="section-title">{t('guardian.punishingShove.title')}</h3>
                                <p className="resistance-description">
                                    {t('guardian.punishingShove.success')}: <strong>{shoveDamage.success}</strong> · {t('guardian.punishingShove.critical')}: <strong>{shoveDamage.criticalSuccess}</strong> ({t('guardian.punishingShove.type')})
                                </p>
                            </div>
                        )}
                        {perfectProtectionDC !== null && (
                            <div className="aegis-section">
                                <h3 className="section-title">{t('guardian.perfectProtection.title')}</h3>
                                <p className="resistance-description">
                                    {t('guardian.perfectProtection.desc').replace('{dc}', String(perfectProtectionDC))}
                                </p>
                            </div>
                        )}

                        {/* Armor Resistance */}
                        <div className="aegis-section">
                            <h3 className="section-title">
                                {language === 'it' ? 'Armatura del Guardiano' : "Guardian's Armor"}
                            </h3>
                            <div className="armor-resistance-card">
                                <div className={`resistance-value${armorResistance.applies ? '' : ' inactive'}`}>
                                    {armorResistance.applies
                                        ? `${armorResistance.value} ${language === 'it' ? 'Resistenza Fisica' : 'Physical Resistance'}`
                                        : language === 'it' ? 'Richiede armatura media o pesante' : 'Requires medium or heavy armor'
                                    }
                                </div>
                                {armorResistance.applies && (
                                    <p className="resistance-description">
                                        {language === 'it' ? armorResistance.labelIt : armorResistance.label}
                                    </p>
                                )}
                            </div>
                        </div>

                        {guardianInfo.breakDice && (
                            <div className="aegis-section">
                                <h3 className="section-title">{TAUNT_TRANSLATIONS.armorBreak[language]}</h3>
                                <p className="resistance-description">
                                    {t(guardianInfo.broken ? 'guardian.armorBroken' : 'guardian.breakRequirements')}
                                </p>
                                <button type="button" className="btn-primary btn-small"
                                    disabled={!guardianInfo.broken && !canActivateArmorBreak(character)}
                                    onClick={() => onCharacterUpdate(recalculateCharacter(
                                        guardianInfo.broken ? deactivateArmorBreak(character) : activateArmorBreak(character),
                                    ))}>
                                    {guardianInfo.broken ? t('guardian.repaired') : TAUNT_TRANSLATIONS.armorBreak[language]}
                                </button>
                                {guardianInfo.broken && (
                                    <button type="button" className="btn-secondary btn-small"
                                        onClick={() => rollDice(guardianInfo.breakDice!, TAUNT_TRANSLATIONS.armorBreak[language], { damage: true, element: 'piercing' })}>
                                        {guardianInfo.breakDice} {t('guardian.breakDamage')}
                                    </button>
                                )}
                            </div>
                        )}

                        {hasRaiseHaft(character) && (
                            <div className="aegis-section">
                                <h3 className="section-title">{(language === 'it' && getContentNameIt('feat', 'Raise Haft')) || 'Raise Haft'}</h3>
                                <label>
                                    <input
                                        type="checkbox"
                                        disabled={!guardianInfo.parryBonus}
                                        checked={!!guardianInfo.parryBonus && !!character.activeToggles?.includes('raise-haft')}
                                        onChange={e => handleRaiseHaft(e.target.checked)}
                                    />{' '}
                                    {guardianInfo.parryBonus
                                        ? t('guardian.raisedHaft').replace('{bonus}', String(guardianInfo.parryBonus))
                                        : t('guardian.raisedHaftRequires')}
                                </label>
                            </div>
                        )}

                        {/* Active Stance */}
                        <div className="aegis-section">
                            <h3 className="section-title">
                                {TAUNT_TRANSLATIONS.activeStance[language]}
                            </h3>
                            {activeStanceDetails ? (
                                <div className="stance-card active">
                                    <div className="stance-header">
                                        <div className="stance-name">
                                            {language === 'it' ? activeStanceDetails.nameIt || activeStanceDetails.name : activeStanceDetails.name}
                                        </div>
                                        <button
                                            className="btn-secondary btn-small"
                                            onClick={handleDeactivateStance}
                                        >
                                            {language === 'it' ? 'Disattiva' : 'Deactivate'}
                                        </button>
                                    </div>
                                    <p className="stance-description">
                                        {language === 'it' ? activeStanceDetails.descriptionIt || activeStanceDetails.description : activeStanceDetails.description}
                                    </p>
                                    <div className="stance-traits">
                                        {activeStanceDetails.traits.map(trait => (
                                            <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="stance-list">
                                    {availableStances.map(stance => {
                                        const details = stance.id === 'covering-stance'
                                            ? getCoveringStanceDetails()
                                            : getHamperingStanceDetails();

                                        return (
                                            <div key={stance.id} className="stance-card">
                                                <div className="stance-header">
                                                    <div className="stance-name">
                                                        {language === 'it' ? details.nameIt : details.name}
                                                    </div>
                                                    <button
                                                        className="btn-primary btn-small"
                                                        onClick={() => handleActivateStance(stance.id)}
                                                    >
                                                        {language === 'it' ? 'Attiva' : 'Activate'}
                                                    </button>
                                                </div>
                                                <p className="stance-description">
                                                    {language === 'it' ? details.descriptionIt : details.description}
                                                </p>
                                                <div className="stance-traits">
                                                    {details.traits.map(trait => (
                                                        <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {availableStances.length === 0 && (
                                        <div className="no-data">
                                            <p>{language === 'it' ? 'Nessuna posizione disponibile' : 'No stances available'}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Shield Salvation */}
                        {guardianInfo.hasShieldSalvation && (
                            <div className="aegis-section">
                                <h3 className="section-title">
                                    {TAUNT_TRANSLATIONS.shieldSalvation[language]}
                                </h3>
                                <div className="shield-salvation-card">
                                    <div className="salvation-status">
                                        {guardianInfo.salvationSpent ? (
                                            <>
                                                <span className="status-used"><Icon name="warning" /> {TAUNT_TRANSLATIONS.shieldSalvationUsed[language]}</span>
                                                <button
                                                    className="btn-secondary btn-small"
                                                    onClick={handleResetShieldSalvation}
                                                >
                                                    {language === 'it' ? 'Resetta' : 'Reset'}
                                                </button>
                                            </>
                                        ) : (
                                            <span className="status-available"><Icon name="check" /> {TAUNT_TRANSLATIONS.shieldSalvationAvailable[language]}</span>
                                        )}
                                    </div>
                                    <p className="salvation-description">
                                        {language === 'it'
                                            ? 'Il tuo scudo rimane intatto a 1 PF invece di essere distrutto dal danno del Parare con lo Scudo. Non può salvare lo stesso scudo due volte fino ai preparativi giornalieri.'
                                            : 'Your shield remains intact at 1 HP instead of being destroyed by damage from Shield Block. Cannot save same shield twice until daily preparations.'
                                        }
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        {ownedFeats.length > 0 ? (
                            <div className="feats-list">
                                {ownedFeats.map(feat => (
                                    <div key={feat.id} className="feat-item">
                                        <div className="feat-level badge">{t('ui.levelAbbr')} {feat.level}</div>
                                        <div className="feat-name">
                                            {language === 'it' ? feat.nameIt || feat.name : feat.name}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-data">
                                <p>{language === 'it' ? 'Nessun talento selezionato' : 'No feats selected'}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
