import { Icon } from '../common/Icon';
import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Investigator Class Management Modal
 * Provides UI for managing Methodology, Devise a Stratagem, Pursue a Lead, and Investigator-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { rollDie } from '../../utils/rollDie';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import { skills as SKILL_DEFINITIONS } from '../../data/skills';
import '../../styles/investigator-modal.css';
import { DetailModal } from './DetailModal';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getVersatileVialsRemaining, spendVersatileVial, restoreVersatileVial, getQuickTinctureOptions, applyQuickTincture, getInvestigatorFormulas, getInvestigatorFormulaOptions, addInvestigatorFormula, removeInvestigatorFormula } from '../../utils/investigatorVials';
import { getLoreLabel } from '../../utils/knownLore';
import { Character } from '../../types/character';
import {
    getInvestigatorMethodology,
    getMethodologyName,
    getMethodologyDescription,
    INVESTIGATOR_METHODOLOGIES,
    getMethodologySkill,
    hasAlchemicalSciences,
    hasForensicMedicine,
    getVersatileVialsCount,
    getBattleMedicineBonus,
    getAlchemicalFormulasCount,
} from '../../utils/investigatorMethodology';
import {
    hasActiveStratagem, deviseStratagem, consumeStratagem,
    getStrategicStrikeDice,
    getPursueALeadBonus,
} from '../../utils/investigatorDeviseStratagem';
import {
    getInvestigationTargets, addInvestigationTarget, removeInvestigationTarget,
    getActiveInvestigationCount,
    hasOngoingInvestigation,
    hasThoroughResearch,
    hasConnectTheDots,
} from '../../utils/investigatorPursueALead';
import {
    // Level 1 Feats
    hasKnownWeaknesses,
    hasThatsOdd,
    hasTakedownExpert,
    hasUndeadSpotter,
    hasUnderworldInvestigator,
    hasFlexibleStudies,
    hasEliminateRedHerrings,
    // Level 2 Feats
    hasCertainStratagem,
    hasSharedStratagem,
    hasExploitBlunder,
    hasPersonOfInterest,
    hasSolidLead,
    hasAthleticStrategist,
    // Level 4 Feats
    hasStrategicAssessment,
    hasLieDetector,
    hasDetectivesReadiness,
    hasScalpelsPoint,
    hasStrategicRepose,
    hasAlchemicalDiscoveries,
    // Level 6 Feats
    hasReadTheDust,
    hasPredictivePurchase,
    // Level 8 Feats
    hasClueThemAllIn,
    hasDefensiveStratagem,
    hasWhodunnit,
    // Level 10 Feats
    hasJustOneMoreThing,
    hasOngoingStrategy,
    hasSuspectOfOpportunity,
    // Level 12 Feats
    hasEmpiricistsEye,
    hasForeseeDanger,
    hasJustAsPlanned,
    hasMakeEmSweat,
    hasReasonRapidly,
    hasShareTincture,
    hasSurgicalShock,
    // Level 14 Feats
    hasPlotTheFuture,
    hasStrategicBypass,
    // Level 16 Feats
    hasDidacticStrike,
    hasImplausiblePurchase,
    // Level 18 Feats
    hasLeadInvestigator,
    // Level 20 Feats
    hasAllTheTimeInTheWorld,
    hasEveryonesASuspect,
    hasJustTheFacts,
} from '../../utils/investigatorSimpleFeats';

/** Localized skill name for a methodology skill slug ("religion" → "Religione"); unknown values are returned unchanged. */
function localizeSkillName(skill: string, language: string): string {
    const def = SKILL_DEFINITIONS.find(s => s.id === skill.toLowerCase());
    if (!def) return getLoreLabel(skill, language);
    return language === 'it' && def.nameIt ? def.nameIt : def.name;
}

interface InvestigatorModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Tab shown on open (default: overview) */
    initialTab?: ModalTab;
}

type ModalTab = 'overview' | 'methodology' | 'pursue' | 'feats';

export const InvestigatorModal: React.FC<InvestigatorModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
    initialTab = 'overview',
}) => {
    const { language, t } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
    const [tinctureItemId, setTinctureItemId] = useState('');
    const [formulaPick, setFormulaPick] = useState('');
    const [question, setQuestion] = useState('');
    const [foe, setFoe] = useState('');
    const [d20, setD20] = useState('');
    const leadOn = isToggleOn(character, 'self:effect:pursue-a-lead');
    const lead = character.investigatorPursueALead;
    const stratagem = character.investigatorDeviseStratagem;
    const formulaOptions = useMemo(() => getInvestigatorFormulaOptions(character), [character]);
    const pickedFormulas = getInvestigatorFormulas(character);
    const gearName = (id: string) => { const g = getCraftingFormulaItems().find(i => i.id === id); return g ? (language === 'it' && g.nameIt ? g.nameIt : g.name) : id; };
    const tinctureOptions = useMemo(() => getQuickTinctureOptions(character), [character]);

    // Get Methodology info
    const methodology = useMemo(() => getInvestigatorMethodology(character), [character]);
    const methodologyName = useMemo(() => getMethodologyName(character, language), [character, language]);
    const methodologySkill = useMemo(() => getMethodologySkill(character), [character]);

    // Permanent Esoterica choices are edited in the plan and summarized below.
    const isEsoterica = methodology?.id === 'esoterica';

    // Get Devise a Stratagem info
    const hasStratagem = useMemo(() => hasActiveStratagem(character), [character]);
    const strategicStrikeDice = useMemo(() => getStrategicStrikeDice(character), [character]);

    // Get Pursue a Lead info
    const investigationTargets = useMemo(() => getInvestigationTargets(character), [character]);
    const activeInvestigations = useMemo(() => getActiveInvestigationCount(character), [character]);
    const pursueBonus = useMemo(() => getPursueALeadBonus(character), [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Investigatore' : 'Investigator Management'}
            subtitle={
                activeTab === 'overview'
                    ? (methodology
                        ? methodologyName
                        : language === 'it' ? 'Seleziona Metodologia' : 'Select Methodology')
                    : activeTab === 'methodology'
                        ? language === 'it' ? 'Metodologia' : 'Methodology'
                        : activeTab === 'pursue'
                            ? language === 'it' ? 'Seguire una Pista' : 'Pursue a Lead'
                            : language === 'it' ? 'Talenti Investigatore' : 'Investigator Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="investigator-modal-content">
                {/* Tab Navigation */}
                <div className="investigator-tabs">
                    <button
                        className={`investigator-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`investigator-tab ${activeTab === 'methodology' ? 'active' : ''}`}
                        onClick={() => setActiveTab('methodology')}
                    >
                        <Icon name="methodology" /> {language === 'it' ? 'Metodologia' : 'Methodology'}
                        {methodology && (
                            <span className="badge">({methodologyName})</span>
                        )}
                    </button>
                    <button
                        className={`investigator-tab ${activeTab === 'pursue' ? 'active' : ''}`}
                        onClick={() => setActiveTab('pursue')}
                    >
                        <Icon name="pursue-a-lead" /> {language === 'it' ? 'Seguire' : 'Pursue'}
                        {activeInvestigations > 0 && (
                            <span className="badge active">({activeInvestigations})</span>
                        )}
                    </button>
                    <button
                        className={`investigator-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!methodology ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="methodology" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessuna Metodologia selezionata'
                                        : 'No Methodology selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona una Metodologia dalle opzioni di specializzazione della classe'
                                        : 'Select a Methodology from the class specialization options'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Methodology Info */}
                                <div className="methodology-info">
                                    <h3><Icon name="methodology" /> {methodologyName}</h3>
                                    <p className="methodology-description">
                                        {getMethodologyDescription(methodology, language)}
                                    </p>
                                    {methodologySkill && methodologySkill !== 'choice' && (
                                        <p className="methodology-skill">
                                            {language === 'it' ? 'Abilità' : 'Skill'}: {localizeSkillName(methodologySkill, language)}
                                        </p>
                                    )}
                                </div>

                                {/* Devise a Stratagem Status */}
                                <div className="stratagem-status">
                                    <h3><Icon name="devise-a-stratagem" /> {language === 'it' ? 'Escogitare uno Stratagemma' : 'Devise a Stratagem'}</h3>
                                    <div className={`stratagem-indicator ${hasStratagem ? 'active' : 'inactive'}`}>
                                        <span className={`stratagem-dot ${hasStratagem ? 'active' : ''}`}></span>
                                        <span className="stratagem-text">
                                            {hasStratagem
                                                ? (language === 'it' ? 'ATTIVO' : 'ACTIVE')
                                                : (language === 'it' ? 'Inattivo' : 'Inactive')}
                                        </span>
                                    </div>
                                    {hasStratagem ? (
                                        <p>
                                            {stratagem?.targetId} {stratagem?.attackRoll && <strong>d20 = {stratagem.attackRoll}</strong>}{' '}
                                            <button type="button" onClick={() => onCharacterUpdate(consumeStratagem(character))}>{t('investigator.clearDie')}</button>
                                            {stratagem?.attackRoll && <small> {t('investigator.dieReminder')}</small>}
                                        </p>
                                    ) : (
                                        <div>
                                            <p>{t('investigator.dieHint')}</p>
                                            <label>{t('investigator.target')} <input aria-label={t('investigator.target')} size={14}
                                                value={foe} onChange={e => setFoe(e.target.value)} /></label>{' '}
                                            <label>d20 <input aria-label="d20" type="number" min={1} max={20} value={d20} onChange={e => setD20(e.target.value)} /></label>{' '}
                                            <button type="button" onClick={() => setD20(String(rollDie(20)))}>{t('investigator.rollDie')}</button>{' '}
                                            <button type="button" disabled={!foe.trim() || !Number.isInteger(Number(d20)) || Number(d20) < 1 || Number(d20) > 20}
                                                onClick={() => {
                                                    onCharacterUpdate(deviseStratagem(character, foe.trim(), Number(d20)));
                                                    setD20('');
                                                    setFoe('');
                                                }}>{t('investigator.saveDie')}</button>
                                        </div>
                                    )}
                                    <p className="strategic-strike-bonus">
                                        {language === 'it' ? 'Danno Colpo Strategico' : 'Strategic Strike'}: {strategicStrikeDice}d6 {language === 'it' ? 'precisione' : 'precision'}
                                    </p>
                                </div>

                                {/* Pursue a Lead Status */}
                                <div className="pursue-status">
                                    <h3><Icon name="pursue-a-lead" /> {language === 'it' ? 'Seguire una Pista' : 'Pursue a Lead'}</h3>
                                    <p className="pursue-bonus">
                                        {language === 'it' ? 'Bonus Investigazione' : 'Investigation Bonus'}: +{pursueBonus}
                                    </p>
                                    {leadOn && <p>{t('investigator.bonusActive')} {lead?.activeInvestigation}</p>}
                                    {activeInvestigations > 0 ? (
                                        <p className="active-investigations">
                                            {language === 'it' ? 'Indagini Attive' : 'Active Investigations'}: {activeInvestigations}
                                        </p>
                                    ) : (
                                        <p className="no-investigations">
                                            {t('investigator.noQuestions')}
                                        </p>
                                    )}
                                </div>

                                {/* Methodology-specific abilities */}
                                {hasAlchemicalSciences(character) && (
                                    <div className="methodology-abilities">
                                        <h4><Icon name="vial" /> {language === 'it' ? 'Scienze Alchemiche' : 'Alchemical Sciences'}</h4>
                                        <p>
                                            {language === 'it' ? 'Fiale Versatili' : 'Versatile Vials'}: {getVersatileVialsRemaining(character)} / {getVersatileVialsCount(character)}
                                        </p>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                                            <select value={tinctureItemId} onChange={e => setTinctureItemId(e.target.value)} aria-label={t('investigator.tincture')}>
                                                <option value="">{language === 'it' ? '— elisir/strumento —' : '— elixir/tool —'}</option>
                                                {tinctureOptions.map(item => <option key={item.id} value={item.id}>{language === 'it' && item.nameIt ? item.nameIt : item.name}</option>)}
                                            </select>
                                            <button type="button" disabled={!tinctureItemId || getVersatileVialsRemaining(character) <= 0}
                                                onClick={() => { onCharacterUpdate(applyQuickTincture(character, tinctureItemId)); setTinctureItemId(''); }}>
                                                {t('investigator.createTincture')}
                                            </button>
                                            <button type="button" disabled={getVersatileVialsRemaining(character) <= 0}
                                                onClick={() => onCharacterUpdate(spendVersatileVial(character))}>
                                                {language === 'it' ? 'Usa una fiala (senza oggetto)' : 'Use a vial (no item)'}
                                            </button>
                                            <button type="button" disabled={getVersatileVialsRemaining(character) >= getVersatileVialsCount(character)}
                                                onClick={() => onCharacterUpdate(restoreVersatileVial(character))}>
                                                {language === 'it' ? 'Recupera una fiala' : 'Restore a vial'}
                                            </button>
                                        </div>
                                        <p style={{ fontSize: '0.85em', opacity: 0.8 }}>
                                            {t('investigator.tinctureHint')}
                                        </p>
                                        <p>
                                            {language === 'it' ? 'Formule del formulario (solo elisir e strumenti alchemici comuni)' : 'Formula book (common alchemical elixirs and tools only)'}: {pickedFormulas.length} / {getAlchemicalFormulasCount(character)}
                                        </p>
                                        <ul>
                                            {pickedFormulas.map(id => (
                                                <li key={id}>{gearName(id)} <button type="button" onClick={() => onCharacterUpdate(removeInvestigatorFormula(character, id))}>×</button></li>
                                            ))}
                                        </ul>
                                        {pickedFormulas.length < getAlchemicalFormulasCount(character) && (
                                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                                <select value={formulaPick} onChange={e => setFormulaPick(e.target.value)} aria-label="formula">
                                                    <option value="">{pickedFormulas.length < 2 ? (language === 'it' ? '— formula di 1° livello —' : '— 1st-level formula —') : (language === 'it' ? '— formula (fino al tuo livello) —' : '— formula (up to your level) —')}</option>
                                                    {formulaOptions.map(item => <option key={item.id} value={item.id}>{language === 'it' && item.nameIt ? item.nameIt : item.name} ({item.level})</option>)}
                                                </select>
                                                <button type="button" disabled={!formulaPick} onClick={() => { onCharacterUpdate(addInvestigatorFormula(character, formulaPick)); setFormulaPick(''); }}>
                                                    {language === 'it' ? 'Aggiungi formula' : 'Add formula'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                                {hasForensicMedicine(character) && (
                                    <div className="methodology-abilities">
                                        <h4><Icon name="forensic-medicine" /> {language === 'it' ? 'Medicina Forense' : 'Forensic Medicine'}</h4>
                                        <p>
                                            {language === 'it' ? 'Bonus Medicina di Combattimento' : 'Battle Medicine Bonus'}: +{getBattleMedicineBonus(character)} {t('investigator.forensicHint')}
                                        </p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Methodology Tab */}
                {activeTab === 'methodology' && (
                    <div className="methodology-tab">
                        {isEsoterica && <PlanChoiceSummary character={character} ids={['esoterica-']} />}
                        {methodology?.id === 'empiricism' && <PlanChoiceSummary character={character} ids={['empiricism-']} />}
                        <div className="all-methodologies-section">
                            <h3><Icon name="methodology" /> {language === 'it' ? 'Metodologie Investigatore' : 'Investigator Methodologies'}</h3>
                            <div className="methodologies-grid">
                                {Object.values(INVESTIGATOR_METHODOLOGIES).map(method => {
                                    const isSelected = methodology?.id === method.id;
                                    return (
                                        <div
                                            key={method.id}
                                            className={`methodology-card ${isSelected ? 'selected' : ''}`}
                                        >
                                            <div className="methodology-card-header">
                                                <span className="methodology-card-name">
                                                    {language === 'it' ? method.nameIt : method.name}
                                                </span>
                                                {isSelected && (
                                                    <span className="selected-badge">
                                                        {language === 'it' ? 'Selezionato' : 'Selected'}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="methodology-card-description">
                                                {getMethodologyDescription(method, language)}
                                            </p>
                                            {method.trainedSkill && method.trainedSkill !== 'choice' && (
                                                <div className="methodology-skill-badge">
                                                    {localizeSkillName(method.trainedSkill, language)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* Pursue a Lead Tab */}
                {activeTab === 'pursue' && (
                    <div className="pursue-tab">
                        <div className="pursue-info-section">
                            <h3><Icon name="pursue-a-lead" /> {language === 'it' ? 'Seguire una Pista' : 'Pursue a Lead'}</h3>
                            <p className="pursue-description">
                                {language === 'it'
                                    ? 'Insegui una traccia o un indizio importante, osservando i dettagli che altri trascurano. Il bonus di circostanza per l’indagine si applica ai tiri di Percezione e di abilità per rispondere alla domanda di un’indagine attiva; ai tiri salvezza solo con la Prontezza del Detective.'
                                    : 'Pursue a lead, observing details others overlook. Your investigation circumstance bonus applies to Perception and skill checks that advance an active investigation, and to saving throws only with Detective’s Readiness.'}
                            </p>

                            {/* Pursue Bonus Display */}
                            <div className="pursue-bonus-display">
                                <div className="bonus-header">
                                    <span className="bonus-icon"><Icon name="target" /></span>
                                    <span className="bonus-name">
                                        {language === 'it' ? 'Bonus di Indagine' : 'Investigation Bonus'}
                                    </span>
                                </div>
                                <div className="bonus-value">
                                    +{pursueBonus}
                                </div>
                                <p className="bonus-details">
                                    {language === 'it' ? 'Base: +1' : 'Base: +1'}
                                    {pursueBonus > 1 && (
                                        <span> ({language === 'it' ? '+2 al livello 9' : '+2 at level 9'})</span>
                                    )}
                                </p>
                            </div>

                            {/* Active Investigations */}
                            <div className="active-investigations-section">
                                <h4>
                                    {language === 'it' ? 'Indagini Attive' : 'Active Investigations'}
                                </h4>
                                <p>{t('investigator.questionHint')}</p>
                                {activeInvestigations < 2 && (
                                    <form onSubmit={e => {
                                        e.preventDefault();
                                        const next = addInvestigationTarget(character, question);
                                        if (next !== character) {
                                            onCharacterUpdate(next);
                                            setQuestion('');
                                        }
                                    }}>
                                        <label>{t('investigator.question')} <input aria-label={t('investigator.question')} value={question}
                                            onChange={e => setQuestion(e.target.value)} /></label>{' '}
                                        <button type="submit" disabled={!question.trim() || investigationTargets.some(q => q.toLowerCase() === question.trim().toLowerCase())}>
                                            {t('investigator.openCase')}
                                        </button>
                                    </form>
                                )}
                                {activeInvestigations > 0 && (
                                    <div className="investigations-list">
                                        {investigationTargets.map(target => (
                                            <div key={target} className="investigation-card">
                                                <label className="target-name">
                                                    <input type="radio" name="investigation" checked={lead?.activeInvestigation === target}
                                                        onChange={() => lead && onCharacterUpdate({ ...character, investigatorPursueALead: { ...lead, activeInvestigation: target } })} />
                                                    <bdi>{target}</bdi>
                                                </label>
                                                <button type="button" onClick={() => {
                                                    const next = removeInvestigationTarget(character, target);
                                                    onCharacterUpdate(activeInvestigations === 1 && leadOn
                                                        ? setSituationToggle(next, 'self:effect:pursue-a-lead', false) : next);
                                                }}>{t('investigator.closeCase')}</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Pursuit Feats */}
                            <div className="pursuit-feats-section">
                                <h4><Icon name="pursue-a-lead" /> {language === 'it' ? 'Talenti di Indagine' : 'Investigation Feats'}</h4>
                                <div className="pursuit-feats-list">
                                    {hasOngoingInvestigation(character) && (
                                        <div className="pursuit-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Indagine in Corso' : 'Ongoing Investigation'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Velocità completa mentre indaghi' : 'Full Speed while Investigating'}
                                            </span>
                                        </div>
                                    )}
                                    {hasDetectivesReadiness(character) && (
                                        <div className="pursuit-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Prontezza del Detective' : "Detective's Readiness"}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Bonus ai tiri salvezza' : 'Bonus to saves'}
                                            </span>
                                        </div>
                                    )}
                                    {hasThoroughResearch(character) && (
                                        <div className="pursuit-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Ricerche Approfondite' : 'Thorough Research'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Più informazioni su Ricordare Conoscenze' : 'Extra info on Recall Knowledge'}
                                            </span>
                                        </div>
                                    )}
                                    {hasConnectTheDots(character) && (
                                        <div className="pursuit-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Collega i Punti' : 'Connect the Dots'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Condividi bonus con alleato' : 'Share bonus with ally'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feats-section">
                            <h3><Icon name="feats" /> {language === 'it' ? 'Talenti Investigatore' : 'Investigator Feats'}</h3>

                            {/* Level 1 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 1' : 'Level 1 Feats'}
                                feats={[
                                    { name: 'Known Weaknesses', nameIt: 'Debolezze Note', has: hasKnownWeaknesses(character) },
                                    { name: "That's Odd", nameIt: 'È Strano', has: hasThatsOdd(character) },
                                    { name: 'Takedown Expert', nameIt: 'Esperto in Catture', has: hasTakedownExpert(character) },
                                    { name: 'Undead Spotter', nameIt: 'Cacciatore di Non-Morti', has: hasUndeadSpotter(character) },
                                    { name: 'Underworld Investigator', nameIt: 'Investigatore del Sottosuolo', has: hasUnderworldInvestigator(character) },
                                    { name: 'Flexible Studies', nameIt: 'Studi Flessibili', has: hasFlexibleStudies(character) },
                                    { name: 'Eliminate Red Herrings', nameIt: 'Elimina Falsi Piste', has: hasEliminateRedHerrings(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 2 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 2' : 'Level 2 Feats'}
                                feats={[
                                    { name: 'Certain Stratagem', nameIt: 'Stratagemma Certo', has: hasCertainStratagem(character) },
                                    { name: 'Shared Stratagem', nameIt: 'Stratagemma Condiviso', has: hasSharedStratagem(character) },
                                    { name: 'Exploit Blunder', nameIt: 'Sfrutta l\'Errore', has: hasExploitBlunder(character) },
                                    { name: 'Person of Interest', nameIt: 'Persona di Interesse', has: hasPersonOfInterest(character) },
                                    { name: 'Solid Lead', nameIt: 'Traccia Solida', has: hasSolidLead(character) },
                                    { name: 'Athletic Strategist', nameIt: 'Stratega Atletico', has: hasAthleticStrategist(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 4 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 4' : 'Level 4 Feats'}
                                feats={[
                                    { name: 'Strategic Assessment', nameIt: 'Valutazione Strategica', has: hasStrategicAssessment(character) },
                                    { name: 'Lie Detector', nameIt: 'Rilevatore di Bugie', has: hasLieDetector(character) },
                                    { name: "Detective's Readiness", nameIt: 'Prontezza del Detective', has: hasDetectivesReadiness(character) },
                                    { name: "Scalpel's Point", nameIt: 'Punta del Bisturi', has: hasScalpelsPoint(character) },
                                    { name: 'Strategic Repose', nameIt: 'Riposo Strategico', has: hasStrategicRepose(character) },
                                    { name: 'Alchemical Discoveries', nameIt: 'Scoperte Alchemiche', has: hasAlchemicalDiscoveries(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 6 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 6' : 'Level 6 Feats'}
                                feats={[
                                    { name: 'Read the Dust', nameIt: 'Leggere la Polvere', has: hasReadTheDust(character) },
                                    { name: 'Predictive Purchase', nameIt: 'Acquisto Profetico', has: hasPredictivePurchase(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 8 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 8' : 'Level 8 Feats'}
                                feats={[
                                    { name: 'Clue Them All In', nameIt: 'Coinvolgi Tutti', has: hasClueThemAllIn(character) },
                                    { name: 'Defensive Stratagem', nameIt: 'Stratagemma Difensivo', has: hasDefensiveStratagem(character) },
                                    { name: 'Whodunnit?', nameIt: 'Chi l\'ha Fatto?', has: hasWhodunnit(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 10 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 10' : 'Level 10 Feats'}
                                feats={[
                                    { name: 'Just One More Thing', nameIt: 'Un\'Altra Cosa', has: hasJustOneMoreThing(character) },
                                    { name: 'Ongoing Strategy', nameIt: 'Strategia Continua', has: hasOngoingStrategy(character) },
                                    { name: 'Suspect of Opportunity', nameIt: 'Sospetto d\'Opportunità', has: hasSuspectOfOpportunity(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 12 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 12' : 'Level 12 Feats'}
                                feats={[
                                    { name: "Empiricist's Eye", nameIt: 'Occhio dell\'Empirista', has: hasEmpiricistsEye(character) },
                                    { name: 'Foresee Danger', nameIt: 'Prevedi il Pericolo', has: hasForeseeDanger(character) },
                                    { name: 'Just as Planned', nameIt: 'Come Pianificato', has: hasJustAsPlanned(character) },
                                    { name: 'Make \'Em Sweat', nameIt: 'Falli Sudare', has: hasMakeEmSweat(character) },
                                    { name: 'Reason Rapidly', nameIt: 'Ragiona Rapidamente', has: hasReasonRapidly(character) },
                                    { name: 'Share Tincture', nameIt: 'Condividi Tintura', has: hasShareTincture(character) },
                                    { name: 'Surgical Shock', nameIt: 'Urto Chirurgico', has: hasSurgicalShock(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 14 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 14' : 'Level 14 Feats'}
                                feats={[
                                    { name: 'Plot the Future', nameIt: 'Trama il Futuro', has: hasPlotTheFuture(character) },
                                    { name: 'Strategic Bypass', nameIt: 'Scavalco Strategico', has: hasStrategicBypass(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 16 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 16' : 'Level 16 Feats'}
                                feats={[
                                    { name: 'Didactic Strike', nameIt: 'Colpo Didattico', has: hasDidacticStrike(character) },
                                    { name: 'Implausible Purchase', nameIt: 'Acquisto Inverosimile', has: hasImplausiblePurchase(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 18 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 18' : 'Level 18 Feats'}
                                feats={[
                                    { name: 'Lead Investigator', nameIt: 'Investigatore Capo', has: hasLeadInvestigator(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 20 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 20' : 'Level 20 Feats'}
                                feats={[
                                    { name: 'All the Time in the World', nameIt: 'Tutto il Tempo del Mondo', has: hasAllTheTimeInTheWorld(character) },
                                    { name: "Everyone's a Suspect", nameIt: 'Tutti Sono Sospettati', has: hasEveryonesASuspect(character) },
                                    { name: 'Just the Facts', nameIt: 'Solo i Fatti', has: hasJustTheFacts(character) },
                                ]}
                                language={language}
                            />
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};

// Helper component for feat category
interface FeatCategoryProps {
    title: string;
    feats: Array<{ name: string; nameIt: string; has: boolean }>;
    language: 'en' | 'it';
}

function FeatCategory({ title, feats, language }: FeatCategoryProps) {
    return (
        <div className="feat-category">
            <h4>{title}</h4>
            <div className="feat-grid">
                {feats.map(feat => (
                    <div key={feat.name} className={`feat-badge ${feat.has ? 'has' : 'missing'}`}>
                        <span className="feat-name">{language === 'it' ? feat.nameIt || feat.name : feat.name}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
