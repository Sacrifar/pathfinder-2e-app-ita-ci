/**
 * Thaumaturge Class Management Modal
 * Provides UI for managing Implements, Exploit Vulnerability, and Thaumaturge-specific features
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import type { IconName } from '../../icons/names';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { calculateClassDCWithConditions } from '../../utils/classProficiency';
import { useLanguage } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { skills } from '../../data/skills';
import '../../styles/thaumaturge-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getThaumaturgeImplements,
    getImplementById,
    hasImplement,
    getSwingTheCenserInfo,
    getThaumaturgeTierLevels,
    getAdeptImplementSlots,
    getParagonImplement,
    setAdeptImplement,
    getThirdAdeptImplement,
    getThaumaturgicIncreaseLevels,
    setThaumaturgicSkillIncrease,
    THAUMATURGIC_SKILLS,
    INTENSE_IMPLEMENT_LEVEL,
    setThirdAdeptImplement,
    addImplement,
    removeImplement,
    canAddImplement,
    getAvailableImplementTypes,
    getMaxImplements,
    setParagonImplement,
    THAUMATURGE_IMPLEMENTS,
    getImplementBenefitText,
} from '../../utils/thaumaturgeImplement';
import {
    getActiveExploitations,
    getPersonalAntithesisValue,
} from '../../utils/thaumaturgeExploitVulnerability';
import {
    // Level 1 Feats
    hasAmmunitionThaumaturgy,
    hasDiverseLore,
    hasDivineDisharmony,
    hasHauntIngenuity,
    hasRootToLife,
    hasScrollThaumaturgy,
    // Level 2 Feats
    hasCallImplement,
    hasEsotericWarden,
    hasTalismanEsoterica,
    getEnhancedDailyTalismanSlots,
    getMaxTalismanLevel,
    hasTurnAwayMisfortune,
    // Level 4 Feats
    hasBreachedDefenses,
    hasInstructiveStrike,
    hasPairedLink,
    hasThaumaturgicRitualist,
    // Level 6 Feats
    hasOneMoreActivation,
    hasScrollEsoterica,
    getDailyScrollSlots,
    getScrollEsotericaRank,
    hasSympatheticVulnerabilities,
    // Level 8 Feats
    hasCursedEffigy,
    hasElaborateTalismanEsoterica,
    // Level 10 Feats
    hasShareWeakness,
    hasThaumaturgesInvestiture,
    hasTwinWeakness,
    // Level 12 Feats
    hasElaborateScrollEsoterica,
    hasIntensifyInvestiture,
    hasSharedWarding,
    hasThaumaturgesDemesne,
    // Level 14 Feats
    hasEsotericReflexes,
    hasGrandTalismanEsoterica,
    hasTrespassTeleportation,
    // Level 16 Feats
    hasImplementsFlight,
    hasSevenPartLink,
    hasSeverMagic,
    // Level 18 Feats
    hasGrandScrollEsoterica,
    hasImplementsAssault,
    hasIntenseImplement,
    // Level 20 Feats
    hasUbiquitousWeakness,
    hasUnlimitedDemesne,
    hasWonderWorker,
    // Utility functions
} from '../../utils/thaumaturgeSimpleFeats';

interface ThaumaturgeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'implements' | 'vulnerability' | 'feats';

export const ThaumaturgeModal: React.FC<ThaumaturgeModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { language, t } = useLanguage();
    const tierLevels = useMemo(() => getThaumaturgeTierLevels(), []);
    const adeptSlots = getAdeptImplementSlots(character);
    const paragonImplement = getParagonImplement(character);
    const thaumaturgicLevels = getThaumaturgicIncreaseLevels();
    const classDc = calculateClassDCWithConditions(character, ['cha'])?.value;
    const classDcEffect = classDc !== undefined ? `${t('thaumaturge.classDc')} ${classDc}` : undefined;
    const thirdAdept = getThirdAdeptImplement(character);
    const adeptPool = [...adeptSlots, thirdAdept].filter((id): id is string => !!id);
    const implName = (id: string) => (language === 'it' ? getImplementById(id)?.nameIt : getImplementById(id)?.name) ?? id;
    const tierSelect = (label: string, value: string | undefined, options: string[], onChange: (id: string | undefined) => void) => (
        <label className="implement-tier-choice">
            <span>{label}</span>
            <select value={value ?? ''} onChange={e => onChange(e.target.value || undefined)}>
                <option value="">{t('thaumaturge.tier.none')}</option>
                {options.map(id => <option key={id} value={id}>{implName(id)}</option>)}
            </select>
        </label>
    );
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Implements info
    const implementsList = useMemo(() => getThaumaturgeImplements(character), [character]);
    const implementCount = implementsList.length;
    const swingCenser = useMemo(() => getSwingTheCenserInfo(character), [character]);

    // Get Exploit Vulnerability info
    const activeExploitations = useMemo(() => getActiveExploitations(character), [character]);
    const personalAntithesisValue = useMemo(() => getPersonalAntithesisValue(character), [character]);

    // Get feat info
    const dailyTalismanSlots = useMemo(() => getEnhancedDailyTalismanSlots(character), [character]);
    const maxTalismanLevel = useMemo(() => getMaxTalismanLevel(character), [character]);
    const dailyScrollSlots = useMemo(() => getDailyScrollSlots(character), [character]);
    const scrollRank = useMemo(() => getScrollEsotericaRank(character), [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Taumaturgo' : 'Thaumaturge Management'}
            subtitle={
                activeTab === 'overview'
                    ? (implementCount > 0
                        ? `${implementCount} ${language === 'it' ? 'Implementi' : 'Implement(s)'}`
                        : language === 'it' ? 'Nessun implemento' : 'No Implements')
                    : activeTab === 'implements'
                        ? language === 'it' ? 'Implementi & Esoterica' : 'Implements & Esoterica'
                        : activeTab === 'vulnerability'
                            ? language === 'it' ? 'Sfruttare la Vulnerabilità' : 'Exploit Vulnerability'
                            : language === 'it' ? 'Talenti Taumaturgo' : 'Thaumaturge Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="thaumaturge-modal-content">
                {/* Tab Navigation */}
                <div className="thaumaturge-tabs">
                    <button
                        className={`thaumaturge-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`thaumaturge-tab ${activeTab === 'implements' ? 'active' : ''}`}
                        onClick={() => setActiveTab('implements')}
                    >
                        <Icon name="orb" /> {language === 'it' ? 'Implementi' : 'Implements'}
                        {implementCount > 0 && (
                            <span className="badge">({implementCount})</span>
                        )}
                    </button>
                    <button
                        className={`thaumaturge-tab ${activeTab === 'vulnerability' ? 'active' : ''}`}
                        onClick={() => setActiveTab('vulnerability')}
                    >
                        <Icon name="exploit-vulnerability" /> {language === 'it' ? 'Vulnerabilità' : 'Vulnerability'}
                        {activeExploitations.length > 0 && (
                            <span className="badge active">({activeExploitations.length})</span>
                        )}
                    </button>
                    <button
                        className={`thaumaturge-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Implements Summary */}
                        <div className="implements-summary">
                            <h3><Icon name="orb" /> {language === 'it' ? 'Implementi' : 'Implements'}</h3>
                            {implementCount === 0 ? (
                                <p className="empty-hint">
                                    {language === 'it'
                                        ? 'Nessun implemento selezionato'
                                        : 'No implements selected'}
                                </p>
                            ) : (
                                <div className="implements-grid">
                                    {implementsList.map(implId => {
                                        const impl = getImplementById(implId);
                                        if (!impl) return null;
                                        return (
                                            <div key={impl.id} className="implement-card">
                                                <span className="implement-icon"><Icon name={getImplementIcon(impl.implementType)} /></span>
                                                <span className="implement-name">
                                                    {language === 'it' ? impl.nameIt : impl.name}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Exploit Vulnerability Summary */}
                        <div className="vulnerability-summary">
                            <h3><Icon name="exploit-vulnerability" /> {language === 'it' ? 'Sfruttare la Vulnerabilità' : 'Exploit Vulnerability'}</h3>
                            <p className="personal-antithesis-value">
                                {language === 'it' ? 'Antitesi Personale' : 'Personal Antithesis'}: {personalAntithesisValue}
                            </p>
                            {activeExploitations.length > 0 ? (
                                <div className="active-exploitations">
                                    {activeExploitations.map(exp => (
                                        <div key={exp.creatureId} className="exploitation-item">
                                            <span className="creature-name">{exp.creatureId}</span>
                                            <span className="weakness-type">{exp.weaknessType}</span>
                                            <span className="weakness-value">{exp.weaknessValue}</span>
                                            <span className="rounds-remaining">{exp.exploitedRounds}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-hint">
                                    {language === 'it'
                                        ? 'Nessuna vulnerabilità attiva'
                                        : 'No active exploitations'}
                                </p>
                            )}
                        </div>

                        {/* Esoterica Summary */}
                        <div className="esoterica-summary">
                            <h3><Icon name="esoterica" /> {language === 'it' ? 'Esoterica' : 'Esoterica'}</h3>
                            {dailyTalismanSlots > 0 && (
                                <div className="esoterica-item">
                                    <span className="esoterica-name">
                                        {language === 'it' ? 'Talismani Giornalieri' : 'Daily Talismans'}
                                    </span>
                                    <span className="esoterica-value">{dailyTalismanSlots}</span>
                                    <span className="esoterica-detail">
                                        ({language === 'it' ? 'livello massimo' : 'max level'} {maxTalismanLevel})
                                    </span>
                                </div>
                            )}
                            {dailyScrollSlots > 0 && (
                                <div className="esoterica-item">
                                    <span className="esoterica-name">
                                        {language === 'it' ? 'Pergamene Giornaliere' : 'Daily Scrolls'}
                                    </span>
                                    <span className="esoterica-value">{dailyScrollSlots}</span>
                                    <span className="esoterica-detail">
                                        ({language === 'it' ? 'rango massimo' : 'max rank'} {scrollRank})
                                    </span>
                                </div>
                            )}
                            {dailyTalismanSlots === 0 && dailyScrollSlots === 0 && (
                                <p className="empty-hint">
                                    {language === 'it'
                                        ? 'Nessuna esoterica giornaliera'
                                        : 'No daily esoterica'}
                                </p>
                            )}
                        </div>

                        {/* Key Feats */}
                        <div className="key-feats-summary">
                            <h3><Icon name="feats" /> {language === 'it' ? 'Talenti Chiave' : 'Key Feats'}</h3>
                            <div className="key-feats-list">
                                {hasEsotericWarden(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Guardiano Esoterico' : 'Esoteric Warden'}
                                        </span>
                                    </div>
                                )}
                                {hasTalismanEsoterica(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Esoterica del Talismano' : 'Talisman Esoterica'}
                                        </span>
                                    </div>
                                )}
                                {hasScrollEsoterica(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Esoterica della Pergamena' : 'Scroll Esoterica'}
                                        </span>
                                    </div>
                                )}
                                {hasShareWeakness(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Condividi Debolezza' : 'Share Weakness'}
                                        </span>
                                    </div>
                                )}
                                {hasEsotericReflexes(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Riflessi Esoterici' : 'Esoteric Reflexes'}
                                        </span>
                                    </div>
                                )}
                                {hasImplementsFlight(character) && (
                                    <div className="key-feat">
                                        <span className="feat-name">
                                            {language === 'it' ? 'Volo dell\'Implemento' :"Implement's Flight"}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Implements Tab */}
                {activeTab === 'implements' && (
                    <div className="implements-tab">
                        <div className="implements-section">
                            <h3><Icon name="orb" /> {language === 'it' ? 'Implementi Taumaturgo' : 'Thaumaturge Implements'}</h3>

                            {/* Second / Third Implement: extra implements beyond the one chosen in the builder */}
                            {getMaxImplements(character) > 1 && (
                                <div className="implement-tier-choices">
                                    <h4>{t('thaumaturge.owned.title')} ({implementsList.length}/{getMaxImplements(character)})</h4>
                                    {implementsList.map(id => (
                                        <div key={id} className="implement-tier-choice">
                                            <span>{implName(id)}</span>
                                            {/* The implement chosen in the builder (first one) is listed but cannot be removed here */}
                                            {(character.thaumaturgeImplements?.implements || []).includes(id) && (
                                                <button type="button" onClick={() => onCharacterUpdate(removeImplement(character, id))}>
                                                    {t('thaumaturge.owned.remove')}
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    {canAddImplement(character) && (
                                        <label className="implement-tier-choice">
                                            <span>{t('thaumaturge.owned.add')}</span>
                                            <select value="" onChange={e => e.target.value && onCharacterUpdate(addImplement(character, e.target.value))}>
                                                <option value="">{t('thaumaturge.tier.none')}</option>
                                                {getAvailableImplementTypes(character).map(i => <option key={i.id} value={i.id}>{implName(i.id)}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    <p className="tier-description">{t('thaumaturge.owned.hint')}</p>
                                </div>
                            )}

                            {/* Thaumaturgic Expertise / Mastery: extra skill increase (Arcana, Nature, Occultism, Religion) */}
                            {character.level >= thaumaturgicLevels[0] && (
                                <div className="implement-tier-choices">
                                    <h4>{t('thaumaturge.skill.title')}</h4>
                                    {thaumaturgicLevels.map((lvl, i) => character.level >= lvl && (
                                        <label key={lvl} className="implement-tier-choice">
                                            <span>{`${i === 0 ? t('thaumaturge.skill.expertise') : t('thaumaturge.skill.mastery')} (${lvl})`}</span>
                                            <select value={character.thaumaturgeImplements?.extraSkillIncreases?.[i] ?? ''}
                                                onChange={e => onCharacterUpdate(recalculateCharacter(setThaumaturgicSkillIncrease(character, i as 0 | 1, e.target.value || undefined)))}>
                                                <option value="">{t('thaumaturge.tier.none')}</option>
                                                {THAUMATURGIC_SKILLS.map(sk => <option key={sk} value={sk}>{language === 'it' ? skills.find(s => s.name === sk)?.nameIt ?? sk : sk}</option>)}
                                            </select>
                                        </label>
                                    ))}
                                </div>
                            )}

                            {/* Adept / Paragon choices (builder mode: stored choices are kept when the level changes) */}
                            {character.level >= tierLevels.adept && (
                                <div className="implement-tier-choices">
                                    <h4>{t('thaumaturge.tier.title')}</h4>
                                    {tierSelect(`${t('thaumaturge.tier.adept')} (${tierLevels.adept})`, adeptSlots[0], implementsList,
                                        id => onCharacterUpdate(setAdeptImplement(character, 0, id)))}
                                    {character.level >= tierLevels.secondAdept && tierSelect(
                                        `${t('thaumaturge.tier.secondAdept')} (${tierLevels.secondAdept})`, adeptSlots[1], implementsList,
                                        id => onCharacterUpdate(setAdeptImplement(character, 1, id)))}
                                    {hasIntenseImplement(character) && character.level >= INTENSE_IMPLEMENT_LEVEL && tierSelect(
                                        `${t('thaumaturge.tier.thirdAdept')} (${INTENSE_IMPLEMENT_LEVEL})`, thirdAdept,
                                        implementsList.filter(id => !adeptSlots.includes(id)),
                                        id => onCharacterUpdate(setThirdAdeptImplement(character, id)))}
                                    {character.level >= tierLevels.paragon && tierSelect(
                                        `${t('thaumaturge.tier.paragon')} (${tierLevels.paragon})`, paragonImplement, adeptPool,
                                        id => onCharacterUpdate(setParagonImplement(character, id)))}
                                    <p className="tier-description">{t('thaumaturge.tier.hint')}</p>
                                </div>
                            )}

                            {/* All Available Implements */}
                            <div className="all-implements-section">
                                <h4>{language === 'it' ? 'Tutti gli Implementi' : 'All Implements'}</h4>
                                <div className="implements-grid">
                                    {THAUMATURGE_IMPLEMENTS.map(impl => {
                                        const isOwned = hasImplement(character, impl.id);
                                        return (
                                            <div
                                                key={impl.id}
                                                className={`implement-card ${isOwned ? 'owned' : ''}`}
                                            >
                                                <div className="implement-card-header">
                                                    <span className="implement-icon"><Icon name={getImplementIcon(impl.implementType)} /></span>
                                                    <span className="implement-card-name">
                                                        {language === 'it' ? impl.nameIt : impl.name}
                                                    </span>
                                                    {isOwned && (
                                                        <span className="owned-badge">
                                                            {language === 'it' ? 'Posseduto' : 'Owned'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="implement-card-body">
                                                    {/* Initiate Benefit (Level 2) */}
                                                    <div className="implement-tier">
                                                        <span className="tier-badge initiate">
                                                            {language === 'it' ? 'Iniziato' : 'Initiate'}
                                                        </span>
                                                        <p className="tier-description">{getImplementBenefitText(impl.id, 'initiate', language)}</p>
                                                    </div>

                                                    {/* Adept Benefit (Level 6) */}
                                                    <div className="implement-tier">
                                                        <span className="tier-badge adept">
                                                            {/* «Adepto» come il privilegio «Adepto dell'Implemento» e i «Benefici Adepto»: «Esperto» è il grado di competenza */}
                                                            {language === 'it' ? 'Adepto' : 'Adept'}
                                                        </span>
                                                        <p className="tier-description">{getImplementBenefitText(impl.id, 'adept', language)}</p>
                                                    </div>

                                                    {/* Intensify Vulnerability (Level 9) */}
                                                    <div className="implement-tier">
                                                        <span className="tier-badge intensify">
                                                            {language === 'it' ? 'Intensificare' : 'Intensify'}
                                                        </span>
                                                        <p className="tier-description">{getImplementBenefitText(impl.id, 'intensify', language)}</p>
                                                    </div>

                                                    {/* Paragon Benefit (Level 18) */}
                                                    {impl.paragonBenefit && (
                                                        <div className="implement-tier">
                                                            <span className="tier-badge paragon">
                                                                {language === 'it' ? 'Paragone' : 'Paragon'}
                                                            </span>
                                                            <p className="tier-description">{getImplementBenefitText(impl.id, 'paragon', language)}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Swing the Censer action */}
                            {swingCenser.available && (
                                <div className="implement-reactions-section">
                                    <h4>{language === 'it' ? 'Azioni degli Implementi' : 'Implement Actions'}</h4>
                                    <div className="reactions-list">
                                        <div className="reaction-item">
                                            <span className="reaction-name">
                                                {language === 'it' ? "Dondolare l'Incensiere" : 'Swing the Censer'} (1 {language === 'it' ? 'azione' : 'action'})
                                            </span>
                                            <span className="reaction-trigger">
                                                {language === 'it'
                                                    ? `Frequenza: ${swingCenser.frequency === 'once-per-round' ? 'una volta per round' : 'una volta ogni 10 minuti'}. Fino all'inizio del tuo prossimo turno le creature nel fumo (emanazione di ${formatDistance(swingCenser.emanationFeet, 'it')}) sono occultate e quelle fuori dal fumo sono occultate per chi è dentro.`
                                                    : `Frequency: ${swingCenser.frequency === 'once-per-round' ? 'once per round' : 'once per 10 minutes'}. Until the start of your next turn, creatures in the smoke (${swingCenser.emanationFeet}-foot emanation) are concealed, and creatures outside the smoke are concealed to those inside.`}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Implement Reactions */}
                            <div className="implement-reactions-section">
                                <h4>{language === 'it' ? 'Reazioni degli Implementi' : 'Implement Reactions'}</h4>
                                <div className="reactions-list">
                                    {hasImplement(character, 'mirror') && (
                                        <div className="reaction-item">
                                            <span className="reaction-name">
                                                {language === 'it' ? "Riflesso dello Specchio" : "Mirror's Reflection"}
                                            </span>
                                            <span className="reaction-trigger">
                                                {language === 'it'
                                                    ? 'Quando vieni colpito'
                                                    : 'When you are hit'}
                                            </span>
                                        </div>
                                    )}
                                    {hasImplement(character, 'lantern') && (
                                        <div className="reaction-item">
                                            <span className="reaction-name">
                                                {language === 'it' ? 'Lampo Abbagliante' : 'Dazzling Flash'}
                                            </span>
                                            <span className="reaction-trigger">
                                                {language === 'it'
                                                    ? 'Quando un nemico ti colpisce'
                                                    : 'When a foe hits you'}
                                            </span>
                                        </div>
                                    )}
                                    {hasImplement(character, 'shield') && (
                                        <div className="reaction-item">
                                            <span className="reaction-name">
                                                {language === 'it' ? 'Blocco con lo Scudo' : 'Shield Block'}
                                            </span>
                                            <span className="reaction-trigger">
                                                {language === 'it'
                                                    ? 'Quando subisci danni fisici'
                                                    : 'When you take physical damage'}
                                            </span>
                                        </div>
                                    )}
                                    {!hasImplement(character, 'mirror') &&
                                        !hasImplement(character, 'lantern') &&
                                        !hasImplement(character, 'shield') && (
                                        <p className="empty-hint">
                                            {language === 'it'
                                                ? 'Nessuna reazione di implemento disponibile'
                                                : 'No implement reactions available'}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Vulnerability Tab */}
                {activeTab === 'vulnerability' && (
                    <div className="vulnerability-tab">
                        <div className="vulnerability-section">
                            <h3><Icon name="exploit-vulnerability" /> {language === 'it' ? 'Sfruttare la Vulnerabilità' : 'Exploit Vulnerability'}</h3>

                            <p className="vulnerability-description">
                                {language === 'it'
                                    ? 'Sfruttare la vulnerabilità è il talento centrale del Taumaturgo. Sfrutti le debolezze dei nemici usando la tua Conoscenza Esoterica per scoprire cosa danneggia maggiormente i tuoi avversari.'
                                    : 'Exploit Vulnerability is the central thaumaturge ability. You exploit your foes\' vulnerabilities using your Esoteric Lore to discover what harms your enemies the most.'}
                            </p>

                            {/* Personal Antithesis */}
                            <div className="personal-antithesis-section">
                                <h4>
                                    {language === 'it' ? 'Antitesi Personale' : 'Personal Antithesis'}
                                </h4>
                                <p>
                                    {language === 'it'
                                        ? 'Scopri un\'antitesi unica per ogni creatura che applica una debolezza pari a 2 + metà del tuo livello.'
                                        : 'Discover a unique antithesis for each creature applying weakness equal to 2 + half your level.'}
                                </p>
                                <p className="antithesis-value">
                                    {language === 'it' ? 'Debolezza Attuale' : 'Current Weakness'}: <strong>{personalAntithesisValue}</strong>
                                </p>
                            </div>

                            {/* Mortal Weakness */}
                            <div className="mortal-weakness-section">
                                <h4>
                                    {language === 'it' ? 'Debolezza Mortale' : 'Mortal Weakness'}
                                </h4>
                                <p>
                                    {language === 'it'
                                        ? 'Scopri le debolezze materiali o magiche standard della creatura (es. argento, ferro freddo, ecc.)'
                                        : 'Discover the creature\'s standard material or magical weaknesses (e.g., silver, cold iron, etc.)'}
                                </p>
                            </div>

                            {/* Active Exploitations */}
                            <div className="active-exploitations-section">
                                <h4>
                                    {language === 'it' ? 'Sfruttamenti Attivi' : 'Active Exploitations'}
                                </h4>
                                {activeExploitations.length === 0 ? (
                                    <p className="empty-hint">
                                        {language === 'it'
                                            ? 'Nessuna vulnerabilità attiva al momento'
                                            : 'No active exploitations at this time'}
                                    </p>
                                ) : (
                                    <div className="exploitations-list">
                                        {activeExploitations.map(exp => (
                                            <div key={exp.creatureId} className="exploitation-card">
                                                <div className="exploitation-header">
                                                    <span className="creature-name">{exp.creatureId}</span>
                                                    <span className={`exploitation-type ${exp.personalAntithesis ? 'personal' : 'mortal'}`}>
                                                        {exp.personalAntithesis
                                                            ? (language === 'it' ? 'Antitesi' : 'Antithesis')
                                                            : (language === 'it' ? 'Mortale' : 'Mortal')}
                                                    </span>
                                                </div>
                                                <div className="exploitation-details">
                                                    <div className="detail-item">
                                                        <span className="detail-label">
                                                            {language === 'it' ? 'Tipo' : 'Type'}
                                                        </span>
                                                        <span className="detail-value">{exp.weaknessType}</span>
                                                    </div>
                                                    <div className="detail-item">
                                                        <span className="detail-label">
                                                            {language === 'it' ? 'Debolezza' : 'Weakness'}
                                                        </span>
                                                        <span className="detail-value">{exp.weaknessValue}</span>
                                                    </div>
                                                    <div className="detail-item">
                                                        <span className="detail-label">
                                                            {language === 'it' ? 'Round' : 'Rounds'}
                                                        </span>
                                                        <span className="detail-value">{exp.exploitedRounds}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Vulnerability Feats */}
                            <div className="vulnerability-feats-section">
                                <h4>
                                    {language === 'it' ? 'Talenti di Vulnerabilità' : 'Vulnerability Feats'}
                                </h4>
                                <div className="vulnerability-feats-list">
                                    {hasEsotericWarden(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Guardiano Esoterico' : 'Esoteric Warden'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? '+1 CA/TS vs creatura sfruttata' : '+1 AC/Save vs exploited creature'}
                                            </span>
                                        </div>
                                    )}
                                    {hasBreachedDefenses(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Difese Frante' : 'Breached Defenses'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Ignora resistenze' : 'Bypass resistances'}
                                            </span>
                                        </div>
                                    )}
                                    {hasShareWeakness(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Condividi Debolezza' : 'Share Weakness'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Condividi con 1 alleato' : 'Share with 1 ally'}
                                            </span>
                                        </div>
                                    )}
                                    {hasUbiquitousWeakness(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Debolezza Onnipresente' : 'Ubiquitous Weakness'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Condividi con tutti gli alleati' : 'Share with all allies'}
                                            </span>
                                        </div>
                                    )}
                                    {hasTwinWeakness(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Doppia Debolezza' : 'Twin Weakness'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Sfrutta due debolezze' : 'Exploit two weaknesses'}
                                            </span>
                                        </div>
                                    )}
                                    {hasSympatheticVulnerabilities(character) && (
                                        <div className="vulnerability-feat">
                                            <span className="feat-name">
                                                {language === 'it' ? 'Vulnerabilità Simpatiche' : 'Sympathetic Vulnerabilities'}
                                            </span>
                                            <span className="feat-effect">
                                                {language === 'it' ? 'Applica a creature vicine' : 'Apply to nearby creatures'}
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
                            <h3><Icon name="feats" /> {language === 'it' ? 'Talenti Taumaturgo' : 'Thaumaturge Feats'}</h3>

                            {/* Level 1 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 1' : 'Level 1 Feats'}
                                feats={[
                                    { name: 'Ammunition Thaumaturgy', nameIt: 'Taumaturgia Munizioni', has: hasAmmunitionThaumaturgy(character) },
                                    { name: 'Diverse Lore', nameIt: 'Conoscenza Diversa', has: hasDiverseLore(character) },
                                    { name: 'Divine Disharmony', nameIt: 'Disonanza Divina', has: hasDivineDisharmony(character) },
                                    { name: 'Haunt Ingenuity', nameIt: 'Ingegneria Infestata', has: hasHauntIngenuity(character) },
                                    { name: 'Root to Life', nameIt: 'Radice alla Vita', has: hasRootToLife(character) },
                                    { name: 'Scroll Thaumaturgy', nameIt: 'Taumaturgia Pergamena', has: hasScrollThaumaturgy(character), effect: classDcEffect },
                                ]}
                                language={language}
                            />

                            {/* Level 2 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 2' : 'Level 2 Feats'}
                                feats={[
                                    { name: 'Call Implement', nameIt: 'Chiamare Implemento', has: hasCallImplement(character) },
                                    { name: 'Esoteric Warden', nameIt: 'Guardiano Esoterico', has: hasEsotericWarden(character) },
                                    { name: 'Talisman Esoterica', nameIt: 'Esoterica del Talismano', has: hasTalismanEsoterica(character), effect: dailyTalismanSlots > 0 ? `${dailyTalismanSlots}/${language === 'it' ? 'giorno' : 'day'}` : undefined },
                                    { name: 'Turn Away Misfortune', nameIt: 'Respingere la Sfortuna', has: hasTurnAwayMisfortune(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 4 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 4' : 'Level 4 Feats'}
                                feats={[
                                    { name: 'Breached Defenses', nameIt: 'Difese Frante', has: hasBreachedDefenses(character) },
                                    { name: 'Instructive Strike', nameIt: 'Colpo Istruttivo', has: hasInstructiveStrike(character) },
                                    { name: 'Paired Link', nameIt: 'Legame Accoppiato', has: hasPairedLink(character) },
                                    { name: 'Thaumaturgic Ritualist', nameIt: 'Ritualista Taumaturgo', has: hasThaumaturgicRitualist(character), effect: t('thaumaturge.ritualist.effect') },
                                ]}
                                language={language}
                            />

                            {/* Level 6 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 6' : 'Level 6 Feats'}
                                feats={[
                                    { name: 'One More Activation', nameIt: 'Un\'Altra Attivazione', has: hasOneMoreActivation(character) },
                                    { name: 'Scroll Esoterica', nameIt: 'Esoterica della Pergamena', has: hasScrollEsoterica(character), effect: dailyScrollSlots > 0 ? `${dailyScrollSlots}/${language === 'it' ? 'giorno' : 'day'}` : undefined },
                                    { name: 'Sympathetic Vulnerabilities', nameIt: 'Vulnerabilità Simpatiche', has: hasSympatheticVulnerabilities(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 8 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 8' : 'Level 8 Feats'}
                                feats={[
                                    { name: 'Cursed Effigy', nameIt: 'Effigie Maledetta', has: hasCursedEffigy(character) },
                                    { name: 'Elaborate Talisman Esoterica', nameIt: 'Esoterica Elaborata del Talismano', has: hasElaborateTalismanEsoterica(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 10 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 10' : 'Level 10 Feats'}
                                feats={[
                                    { name: 'Share Weakness', nameIt: 'Condividi Debolezza', has: hasShareWeakness(character) },
                                    { name: "Thaumaturge's Investiture", nameIt: 'Investitura del Taumaturgo', has: hasThaumaturgesInvestiture(character) },
                                    { name: 'Twin Weakness', nameIt: 'Doppia Debolezza', has: hasTwinWeakness(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 12 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 12' : 'Level 12 Feats'}
                                feats={[
                                    { name: 'Elaborate Scroll Esoterica', nameIt: 'Esoterica Elaborata della Pergamena', has: hasElaborateScrollEsoterica(character) },
                                    { name: 'Intensify Investiture', nameIt: 'Intensificare Investitura', has: hasIntensifyInvestiture(character), effect: classDcEffect },
                                    { name: 'Shared Warding', nameIt: 'Protezione Condivisa', has: hasSharedWarding(character) },
                                    { name: "Thaumaturge's Demesne", nameIt: 'Dominio del Taumaturgo', has: hasThaumaturgesDemesne(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 14 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 14' : 'Level 14 Feats'}
                                feats={[
                                    { name: 'Esoteric Reflexes', nameIt: 'Riflessi Esoterici', has: hasEsotericReflexes(character) },
                                    { name: 'Grand Talisman Esoterica', nameIt: 'Esoterica Grandiosa del Talismano', has: hasGrandTalismanEsoterica(character) },
                                    { name: 'Trespass Teleportation', nameIt: 'Intrusione Teletrasporto', has: hasTrespassTeleportation(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 16 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 16' : 'Level 16 Feats'}
                                feats={[
                                    { name: "Implement's Flight", nameIt: 'Volo dell\'Implemento', has: hasImplementsFlight(character) },
                                    { name: 'Seven-Part Link', nameIt: 'Legame in Sette Parti', has: hasSevenPartLink(character) },
                                    { name: 'Sever Magic', nameIt: 'Recidere Magia', has: hasSeverMagic(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 18 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 18' : 'Level 18 Feats'}
                                feats={[
                                    { name: 'Grand Scroll Esoterica', nameIt: 'Esoterica Grandiosa della Pergamena', has: hasGrandScrollEsoterica(character) },
                                    { name: "Implement's Assault", nameIt: 'Assalto dell\'Implemento', has: hasImplementsAssault(character) },
                                    { name: 'Intense Implement', nameIt: 'Implemento Intenso', has: hasIntenseImplement(character) },
                                ]}
                                language={language}
                            />

                            {/* Level 20 Feats */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 20' : 'Level 20 Feats'}
                                feats={[
                                    { name: 'Ubiquitous Weakness', nameIt: 'Debolezza Onnipresente', has: hasUbiquitousWeakness(character) },
                                    { name: 'Unlimited Demesne', nameIt: 'Dominio Illimitato', has: hasUnlimitedDemesne(character) },
                                    { name: 'Wonder Worker', nameIt: 'Artigiano delle Meraviglie', has: hasWonderWorker(character) },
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
    feats: Array<{ name: string; nameIt: string; has: boolean; effect?: string }>;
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
                        {feat.effect && <span className="feat-effect">{feat.effect}</span>}
                    </div>
                ))}
            </div>
        </div>
    );
}

// Helper function to get implement icon
function getImplementIcon(type: string): IconName {
    const icons: Record<string, IconName> = {
        amulet: 'amulet',
        bell: 'bell',
        censer: 'censer',
        chalice: 'chalice',
        lantern: 'lantern',
        mirror: 'mirror',
        regalia: 'regalia',
        shield: 'implement-shield',
        tome: 'tome',
        wand: 'wand',
        weapon: 'implement-weapon',
    };
    return icons[type] || 'orb';
}
