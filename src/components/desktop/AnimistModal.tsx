import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Animist Class Management Modal
 * Provides UI for managing apparitions, animistic practice, and Animist-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import type { IconName } from '../../icons/names';
import '../../styles/animist-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';

import {
    ANIMIST_APPARITIONS,
    ANIMISTIC_PRACTICES,
    getActiveApparitions,
    getActivePrimaryApparition,
    getActiveSpiritFamiliar,
    getMaxApparitions,
    setAttunedApparitions,
    setPrimaryApparition,
    getSavedPrimaryApparition,
    setSpiritFamiliar,
    getApparitionById,
    getApparitionLoreSkills,
    getVesselSpell,
    getVesselSpellNameIt,
    getPracticeInvocations,
    getAnimistSummary,
    toggleRelinquishControl,
    type AnimisticPractice,
    type Apparition,
} from '../../utils/animistApparitions';

import {
    hasApparitionSense,
    hasCircleOfSpirits,
    hasRelinquishControl,
    hasSpiritFamiliar,
    hasApparitionsEnhancement,
    hasSpiritWalk,
    getAnimistFeatCount,
} from '../../utils/animistSimpleFeats';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { Icon } from '../common/Icon';
import { getLoreNameIt } from '../../data/translations';

interface AnimistModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'apparitions' | 'practice' | 'feats';

export const AnimistModal: React.FC<AnimistModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { language } = useLanguage();
    const fn = useLocalizedFeatName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [selectedApparitions, setSelectedApparitions] = useState<string[]>(() => getActiveApparitions(character));
    // Con la lista modificata anche la primaria fa parte della bozza (vedi handleSetPrimaryApparition)
    const [draftPrimary, setDraftPrimary] = useState(() => getSavedPrimaryApparition(character));

    // Get animist summary
    const animistSummary = useMemo(() => getAnimistSummary(character, language), [character, language]);
    const maxApparitions = useMemo(() => getMaxApparitions(character.level), [character.level]);
    const featCount = useMemo(() => getAnimistFeatCount(character), [character]);

    // Get current practice invocations
    const practiceInvocations = useMemo(() => getPracticeInvocations(character), [character]);

    // Get all lore skills from bound apparitions
    const loreSkills = useMemo(() => getApparitionLoreSkills(character), [character]);

    // Get vessel spell
    const vesselSpell = useMemo(() => getVesselSpell(character), [character]);

    // Apparizioni salvate e attive a questo livello (la bozza della scheda Apparizioni è `selectedApparitions`, salvata solo con «Salva»)
    const boundApparitions = useMemo(() => getActiveApparitions(character), [character]);
    const hasUnsavedApparitions = useMemo(
        () => selectedApparitions.length !== boundApparitions.length || selectedApparitions.some(id => !boundApparitions.includes(id)),
        [selectedApparitions, boundApparitions],
    );

    // La primaria che ha una scelta di apparizioni: quella indicata se è ancora tra loro, altrimenti la prima (come setAttunedApparitions)
    const primaryAmong = (ids: string[], preferred: string | undefined): string | undefined =>
        preferred && ids.includes(preferred) ? preferred : ids[0];
    const shownDraftPrimary = primaryAmong(selectedApparitions, draftPrimary);
    // Sulla stessa lista della bozza: il solo ordine delle spunte non è una modifica (dati senza primaria salvata)
    const hasUnsavedPrimary = shownDraftPrimary !== primaryAmong(selectedApparitions, getSavedPrimaryApparition(character));

    // Check if selection is valid (at least 1 apparition selected)
    const isValidSelection = useMemo(() => selectedApparitions.length > 0, [selectedApparitions]);

    // Check if an apparition is selected
    const isApparitionSelected = (apparitionId: string): boolean => {
        return selectedApparitions.includes(apparitionId);
    };

    // Check if an apparition is primary
    const isApparitionPrimary = (apparitionId: string): boolean => {
        return getActivePrimaryApparition(character) === apparitionId;
    };

    // Toggle apparition selection
    const toggleApparition = (apparitionId: string): void => {
        setSelectedApparitions(prev => {
            if (prev.includes(apparitionId)) {
                return prev.filter(id => id !== apparitionId);
            } else if (prev.length < maxApparitions) {
                return [...prev, apparitionId];
            }
            return prev;
        });
    };

    // Lista invariata: la primaria si salva col clic (al tavolo si cambia in gioco, Cerchio degli Spiriti).
    // Lista modificata: resta nella bozza, che si muove subito a schermo e si scrive con «Salva».
    const handleSetPrimaryApparition = (apparitionId: string): void => {
        setDraftPrimary(apparitionId);
        if (!hasUnsavedApparitions) {
            onCharacterUpdate(setPrimaryApparition(character, apparitionId));
        }
    };

    // Save selected apparitions
    const saveApparitions = (): void => {
        let updatedCharacter = setAttunedApparitions(character, selectedApparitions);
        // Una primaria parcheggiata sopra il livello sopravvive a «Salva», a meno che non se ne sia scelta un'altra
        const savedPrimary = getSavedPrimaryApparition(character);
        const parked = !!savedPrimary && !boundApparitions.includes(savedPrimary);
        const picked = draftPrimary !== savedPrimary && selectedApparitions.includes(draftPrimary ?? '');
        // Dopo il legame: setPrimaryApparition accetta solo un'apparizione già legata
        if (shownDraftPrimary && (picked || !parked)) {
            updatedCharacter = setPrimaryApparition(updatedCharacter, shownDraftPrimary);
        }
        onCharacterUpdate(updatedCharacter);
        onClose();
    };

    // Set spirit familiar
    const handleSetSpiritFamiliar = (apparitionId: string | undefined): void => {
        const updatedCharacter = setSpiritFamiliar(character, apparitionId);
        onCharacterUpdate(updatedCharacter);
    };

    // Toggle Relinquish Control
    const handleToggleRelinquishControl = (): void => {
        const updatedCharacter = toggleRelinquishControl(character);
        onCharacterUpdate(updatedCharacter);
    };

    // Catalog icon of the apparition (the catalog uses the apparition id as icon name)
    const getApparitionIcon = (apparition: Apparition): IconName => {
        switch (apparition.id) {
            case 'crafter-in-the-vault':
            case 'custodian-of-groves':
            case 'echo-of-lost-moments':
            case 'impostor-in-hidden-places':
            case 'lurker-in-devouring-dark':
            case 'monarch-of-fey-courts':
            case 'reveler-in-lost-glee':
            case 'stalker-in-darkened-boughs':
            case 'steward-of-stone-and-fire':
            case 'vanguard-of-roaring-waters':
            case 'witness-to-ancient-battles':
                return apparition.id;
            default: return 'apparitions';
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Animista' : 'Animist Management'}
            subtitle={
                activeTab === 'overview'
                    ? (language === 'it' ? 'Panoramica' : 'Overview')
                    : activeTab === 'apparitions'
                        ? `${language === 'it' ? 'Apparizioni' : 'Apparitions'} (${selectedApparitions.length}/${maxApparitions})`
                        : activeTab === 'practice'
                            ? (language === 'it' ? 'Pratica Animica' : 'Animistic Practice')
                            : `${language === 'it' ? 'Talenti Animista' : 'Animist Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    {activeTab === 'apparitions' && (
                        <>
                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    setSelectedApparitions(boundApparitions);
                                    setDraftPrimary(getSavedPrimaryApparition(character));
                                }}
                            >
                                {language === 'it' ? 'Annulla' : 'Cancel'}
                            </button>
                            <button
                                className="btn-primary"
                                onClick={saveApparitions}
                                disabled={!isValidSelection}
                            >
                                {language === 'it' ? 'Salva' : 'Save'}
                            </button>
                        </>
                    )}
                    {activeTab !== 'apparitions' && (
                        <button className="btn-primary" onClick={onClose}>
                            {language === 'it' ? 'Chiudi' : 'Close'}
                        </button>
                    )}
                </div>
            }
        >
            <div className="animist-modal-content">
                <PlanChoiceSummary character={character} ids={['animist-practice']} />
                {/* Tab Navigation */}
                <div className="animist-tabs">
                    <button
                        className={`animist-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="apparitions" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`animist-tab ${activeTab === 'apparitions' ? 'active' : ''}`}
                        onClick={() => setActiveTab('apparitions')}
                    >
                        <Icon name="sparkles" /> {language === 'it' ? 'Apparizioni' : 'Apparitions'}
                        <span className="badge">({selectedApparitions.length}/{maxApparitions})</span>
                    </button>
                    <button
                        className={`animist-tab ${activeTab === 'practice' ? 'active' : ''}`}
                        onClick={() => setActiveTab('practice')}
                    >
                        <Icon name="masks" /> {language === 'it' ? 'Pratica' : 'Practice'}
                    </button>
                    <button
                        className={`animist-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({featCount})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="class-info">
                        <h2 className="section-title">
                            {language === 'it' ? 'Animista' : 'Animist'}
                        </h2>
                        <p className="class-description">
                            {language === 'it'
                                ? 'Sei l\'interlocutore tra il visto e l\'invisibile, la voce che collega il mortale e lo spiritico. Ti leghi agli spiriti, manifestando la loro magia distintiva e lasciando che le loro conoscenze fluiscano attraverso di te. Ogni giorno scegli due o più apparizioni a cui sintonizzarti, ottenendo abilità di Conoscenza e incantesimi da ciascuna.'
                                : 'You are the interlocutor between the seen and unseen, the voice that connects the mortal and the spiritual. You bond with spirits, manifesting their distinct magic and allowing their knowledge to flow through you. Each day you attune to two or more apparitions, gaining Lore skills and spells from each.'
                            }
                        </p>

                        {/* Bound Apparitions */}
                        <div className="apparitions-overview">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Apparizioni Legate' : 'Bound Apparitions'}
                            </h3>
                            {!hasUnsavedApparitions && hasUnsavedPrimary && (
                                <p className="no-apparitions apparitions-unsaved" role="status">
                                    {language === 'it'
                                        ? 'Hai modifiche non salvate (nuova apparizione primaria): nella scheda Apparizioni premi «Salva». Chiudendo senza salvare la bozza viene scartata.'
                                        : 'You have unsaved changes (new primary apparition): press “Save” in the Apparitions tab. Closing without saving discards the draft.'}
                                </p>
                            )}
                            {hasUnsavedApparitions && (
                                // La scelta nella scheda Apparizioni è una bozza: diventa legata solo con «Salva» (non è un errore di conteggio)
                                <p className="no-apparitions apparitions-unsaved" role="status">
                                    {language === 'it'
                                        ? (selectedApparitions.length > 0
                                            ? `Hai modifiche non salvate (${selectedApparitions.length} ${selectedApparitions.length === 1 ? 'apparizione scelta' : 'apparizioni scelte'}): nella scheda Apparizioni premi «Salva» per legarle. Chiudendo senza salvare la bozza viene scartata.`
                                            : 'Hai modifiche non salvate (nessuna apparizione scelta): nella scheda Apparizioni premi «Salva». Chiudendo senza salvare la bozza viene scartata.')
                                        : (selectedApparitions.length > 0
                                            ? `You have unsaved changes: ${selectedApparitions.length} ${selectedApparitions.length === 1 ? 'apparition picked, but it isn\'t' : 'apparitions picked, but they aren\'t'} bound yet. Press “Save” in the Apparitions tab to bind ${selectedApparitions.length === 1 ? 'it' : 'them'}. Closing without saving discards the draft.`
                                            : 'You have unsaved changes (no apparition picked): press “Save” in the Apparitions tab. Closing without saving discards the draft.')}
                                </p>
                            )}
                            {boundApparitions.length > 0 ? (
                                <div className="apparitions-grid">
                                    {boundApparitions.map(apparitionId => {
                                        const apparition = getApparitionById(apparitionId);
                                        if (!apparition) return null;
                                        const isPrimary = isApparitionPrimary(apparitionId);
                                        return (
                                            <div
                                                key={apparition.id}
                                                className={`apparition-card ${isPrimary ? 'primary' : ''}`}
                                            >
                                                <div className="apparition-header">
                                                    <span className="apparition-emoji"><Icon name={getApparitionIcon(apparition)} /></span>
                                                    <span className="apparition-name">
                                                        {language === 'it' ? apparition.nameIt : apparition.name}
                                                    </span>
                                                    {isPrimary && (
                                                        <span className="apparition-primary-badge">
                                                            <Icon name="star" /> {language === 'it' ? 'Primaria' : 'Primary'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="apparition-lore">
                                                    {apparition.loreSkills.map(skill => (
                                                        <span key={skill} className="lore-badge">{language === 'it' ? getLoreNameIt(skill) || skill : skill}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="no-apparitions">
                                    {language === 'it'
                                        ? 'Nessuna apparizione legata. Vai alla scheda Apparizioni per selezionare le tue apparizioni.'
                                        : 'No apparitions bound. Go to the Apparitions tab to select your apparitions.'}
                                </p>
                            )}
                        </div>

                        {/* Vessel Spell */}
                        {vesselSpell && (
                            <div className="vessel-spell-overview">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Incantesimo del Vaso' : 'Vessel Spell'}
                                </h3>
                                <div className="vessel-spell-card">
                                    <span className="vessel-icon"><Icon name="orb" /></span>
                                    <span className="vessel-name">{language === 'it' ? vesselSpell.nameIt || vesselSpell.name : vesselSpell.name}</span>
                                </div>
                            </div>
                        )}

                        {/* Practice Overview */}
                        {animistSummary.practiceName && (
                            <div className="practice-overview">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Pratica Animica' : 'Animistic Practice'}
                                </h3>
                                <div className="practice-card">
                                    <span className="practice-icon"><Icon name="masks" /></span>
                                    <span className="practice-name">{animistSummary.practiceName}</span>
                                </div>
                            </div>
                        )}

                        {/* Spirit Familiar */}
                        {animistSummary.hasSpiritFamiliar && (
                            <div className="familiar-overview">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Famiglio Spirituale' : 'Spirit Familiar'}
                                </h3>
                                <p className="familiar-status">
                                    {language === 'it' ? 'Attivo' : 'Active'} <Icon name="check" />
                                </p>
                            </div>
                        )}

                        {/* Relinquish Control */}
                        {animistSummary.hasRelinquishControl && (
                            <div className="relinquish-overview">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Stato Cedere il Controllo' : 'Relinquish Control Status'}
                                </h3>
                                <div className={`relinquish-status ${animistSummary.hasRelinquishControl ? 'active' : 'inactive'}`}>
                                    <Icon name={animistSummary.hasRelinquishControl ? 'check' : 'empty'} />
                                    {animistSummary.hasRelinquishControl
                                        ? (language === 'it' ? ' Attivo' : ' Active')
                                        : (language === 'it' ? ' Inattivo' : ' Inactive')}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Apparitions Tab */}
                {activeTab === 'apparitions' && (
                    <div className="apparitions-management">
                        {/* Selection counter */}
                        <div className="apparitions-counter">
                            {language === 'it' ? 'Selezionate' : 'Selected'}: {selectedApparitions.length} / {maxApparitions}
                        </div>
                        {!isValidSelection && selectedApparitions.length === 0 && (
                            <div className="warning-message">
                                <Icon name="warning" /> {language === 'it' ? 'Devi selezionare almeno 1 apparizione!' : 'You must select at least 1 apparition!'}
                            </div>
                        )}

                        {/* Apparitions List */}
                        <div className="apparitions-list">
                            {ANIMIST_APPARITIONS.map(apparition => (
                                <div
                                    key={apparition.id}
                                    className={`apparition-item ${isApparitionSelected(apparition.id) ? 'selected' : ''} ${shownDraftPrimary === apparition.id ? 'primary' : ''}`}
                                    onClick={() => toggleApparition(apparition.id)}
                                >
                                    <div className="apparition-checkbox">
                                        {isApparitionSelected(apparition.id) && <Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} />}
                                    </div>
                                    <div className="apparition-info">
                                        <div className="apparition-header-row">
                                            <span className="apparition-emoji"><Icon name={getApparitionIcon(apparition)} /></span>
                                            <span className="apparition-name">
                                                {language === 'it' ? apparition.nameIt : apparition.name}
                                            </span>
                                            {shownDraftPrimary === apparition.id && (
                                                <span className="apparition-primary-badge">
                                                    <Icon name="star" /> {language === 'it' ? 'Primaria' : 'Primary'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="apparition-description">
                                            {language === 'it' ? apparition.descriptionIt : apparition.description}
                                        </p>
                                        <div className="apparition-lore">
                                            <strong>{language === 'it' ? 'Abilità di Conoscenza:' : 'Lore Skills:'}</strong>
                                            {apparition.loreSkills.map(skill => (
                                                <span key={skill} className="lore-badge">{language === 'it' ? getLoreNameIt(skill) || skill : skill}</span>
                                            ))}
                                        </div>
                                        <div className="apparition-vessel">
                                            <strong>{language === 'it' ? 'Incantesimo del Vaso:' : 'Vessel Spell:'}</strong>
                                            <span className="vessel-name">
                                                {language === 'it' ? getVesselSpellNameIt(apparition) :apparition.vesselSpellName}
                                            </span>
                                        </div>
                                        {isApparitionSelected(apparition.id) && shownDraftPrimary !== apparition.id && (
                                            <button
                                                className="set-primary-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleSetPrimaryApparition(apparition.id);
                                                }}
                                            >
                                                {language === 'it' ? 'Imposta come Primaria' : 'Set as Primary'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Practice Tab */}
                {activeTab === 'practice' && (
                    <div className="practice-management">
                        <h3 className="subsection-title">
                            {language === 'it' ? 'Pratica Animica' : 'Animistic Practice'}
                        </h3>
                        <p className="practice-description">
                            {language === 'it'
                                ? 'Al livello 1 scegli una pratica animica che influenza il modo in cui il tuo potere cresce e si sviluppa. Guadagni un\'invocazione al livello 1, un\'altra al livello 9 e una terza al livello 17.'
                                : 'At 1st level, you choose an animistic practice that influences the way your power grows and develops. You gain its first invocation at 1st level, second at 9th, and third at 17th.'
                            }
                        </p>

                        {/* Practice Selection */}
                        <div className="practices-list">
                            {(Object.keys(ANIMISTIC_PRACTICES) as AnimisticPractice[]).map(practiceKey => {
                                const practice = ANIMISTIC_PRACTICES[practiceKey];
                                const isSelected = character.animistApparitions?.animisticPractice === practiceKey;
                                return (
                                    <div
                                        key={practiceKey}
                                        className={`practice-card ${isSelected ? 'selected' : ''}`}

                                    >
                                        <div className="practice-header">
                                            <span className="practice-icon"><Icon name="masks" /></span>
                                            <span className="practice-name">
                                                {language === 'it' ? practice.nameIt : practice.name}
                                            </span>
                                            {isSelected && <span className="practice-selected-badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                        </div>
                                        <p className="practice-description">
                                            {language === 'it' ? practice.descriptionIt : practice.description}
                                        </p>

                                        {/* Invocations */}
                                        <div className="practice-invocations">
                                            <div className="invocation-tier">
                                                <strong>{language === 'it' ? '1° Livello' : '1st Level'}:</strong>
                                                <span>{language === 'it' ? practice.firstInvocation.nameIt : practice.firstInvocation.name}</span>
                                                <p className="invocation-desc">
                                                    {language === 'it' ? practice.firstInvocation.descriptionIt : practice.firstInvocation.description}
                                                </p>
                                            </div>
                                            {practiceInvocations?.second && (
                                                <div className="invocation-tier">
                                                    <strong>{language === 'it' ? '9° Livello' : '9th Level'}:</strong>
                                                    <span>{language === 'it' ? practiceInvocations.second.nameIt : practiceInvocations.second.name}</span>
                                                    <p className="invocation-desc">
                                                        {language === 'it' ? practiceInvocations.second.descriptionIt : practiceInvocations.second.description}
                                                    </p>
                                                </div>
                                            )}
                                            {practiceInvocations?.third && (
                                                <div className="invocation-tier">
                                                    <strong>{language === 'it' ? '17° Livello' : '17th Level'}:</strong>
                                                    <span>{language === 'it' ? practiceInvocations.third.nameIt : practiceInvocations.third.name}</span>
                                                    <p className="invocation-desc">
                                                        {language === 'it' ? practiceInvocations.third.descriptionIt : practiceInvocations.third.description}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Spirit Familiar (Shaman Practice) */}
                        {hasSpiritFamiliar(character) && (
                            <div className="familiar-section">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Famiglio Spirituale' : 'Spirit Familiar'}
                                </h4>
                                <p className="section-description">
                                    {language === 'it'
                                        ? 'Puoi dedicare una piccola quantità della tua forza vitale per permettere a una delle tue apparizioni legate di manifestarsi fisicamente come un famiglio.'
                                        : 'You can dedicate a small amount of your life force to allow one of your bound apparitions to physically manifest as a familiar.'
                                    }
                                </p>
                                <div className="familiar-selection">
                                    <label>{language === 'it' ? 'Apparizione come Famiglio:' : 'Apparition as Familiar:'}</label>
                                    <select
                                        value={getActiveSpiritFamiliar(character)?.apparitionId || ''}
                                        onChange={(e) => handleSetSpiritFamiliar(e.target.value || undefined)}
                                    >
                                        <option value="">{language === 'it' ? 'Nessuno' : 'None'}</option>
                                        {/* Le legate, non la bozza: la scheda Pratica salva subito e il famiglio è un'apparizione legata */}
                                        {boundApparitions.map(apparitionId => {
                                            const apparition = getApparitionById(apparitionId);
                                            if (!apparition) return null;
                                            return (
                                                <option key={apparition.id} value={apparition.id}>
                                                    {language === 'it' ? apparition.nameIt : apparition.name}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                            </div>
                        )}

                        {/* Relinquish Control (Medium Practice) */}
                        {hasRelinquishControl(character) && (
                            <div className="relinquish-section">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Cedere il Controllo' : 'Relinquish Control'}
                                </h4>
                                <p className="section-description">
                                    {language === 'it'
                                        ? 'La tua apparizione prende il sopravvento e ti protegge da influenze esterne. +4 bonus di stato ai tiri salvezza contro effetti che ti danno la condizione Controllato.'
                                        : 'Your apparition takes over and shields you from outside influence. +4 status bonus to saves against effects that give you the Controlled condition.'
                                    }
                                </p>
                                <button
                                    className={`toggle-btn ${animistSummary.hasRelinquishControl ? 'active' : ''}`}
                                    onClick={handleToggleRelinquishControl}
                                >
                                    {animistSummary.hasRelinquishControl
                                        ? <><Icon name="check" /> {language === 'it' ? 'Attivo' : 'Active'}</>
                                        : <><Icon name="empty" /> {language === 'it' ? 'Inattivo' : 'Inactive'}</>
                                    }
                                </button>
                            </div>
                        )}

                        {/* Eternal Guide (Level 20) */}
                        {hasEternalGuide(character) && (
                            <div className="eternal-guide-section">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Guida Eterna' : 'Eternal Guide'}
                                </h4>
                                <p className="section-description">
                                    {language === 'it'
                                        ? 'Quando muori e non viene riportato in vita entro 24 ore, le tue apparizioni trasportano la tua anima, i tuoi resti e le tue attrezzature a un insediamento scelto.'
                                        : 'When you die and are not returned to life within 24 hours, your apparitions transport your soul, remains, and equipment to a chosen settlement.'
                                    }
                                </p>
                                <PlanChoiceSummary character={character} ids={['eternal-guide-']} />
                                {character.animistApparitions?.eternalGuideSettlement && (
                                    <p className="current-settlement">
                                        {language === 'it' ? 'Insediamento attuale:' : 'Current settlement:'} {character.animistApparitions.eternalGuideSettlement}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-list">
                        <h3 className="subsection-title">
                            {language === 'it' ? 'Talenti Animista' : 'Animist Feats'}
                        </h3>

                        {/* Detection Feats */}
                        <div className="feat-category">
                            <h4>{language === 'it' ? 'Talenti Rilevati' : 'Detected Feats'}</h4>
                            <div className="feat-list">
                                {hasApparitionSense(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="apparition-sense" /> {fn('Apparition Sense')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'Vedi e interagisci con spiriti, infestazioni e non morti' : 'See and interact with spirits, haunts, and undead'}
                                        </span>
                                    </div>
                                )}
                                {hasCircleOfSpirits(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="circle-of-spirits" /> {fn('Circle of Spirits')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'Cambia apparizione primaria una volta per round' : 'Switch primary apparition once per round'}
                                        </span>
                                    </div>
                                )}
                                {hasRelinquishControl(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="relinquish-control" /> {fn('Relinquish Control')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'La tua apparizione ti protegge da effetti di controllo' : 'Your apparition protects you from control effects'}
                                        </span>
                                    </div>
                                )}
                                {hasSpiritFamiliar(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="spirit-familiar" /> {fn('Spirit Familiar (Animist)')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'Manifesta un\'apparizione come famiglio' : 'Manifest an apparition as a familiar'}
                                        </span>
                                    </div>
                                )}
                                {hasApparitionsEnhancement(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="apparitions-enhancement" /> {fn('Apparition\'s Enhancement')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'Dopo aver lanciato un incantesimo, +1d6 danni spirituali' : 'After casting a spell, +1d6 spirit damage'}
                                        </span>
                                    </div>
                                )}
                                {hasSpiritWalk(character) && (
                                    <div className="feat-item">
                                        <span className="feat-name"><Icon name="spirit-walk" /> {fn('Spirit Walk')}</span>
                                        <span className="feat-desc">
                                            {language === 'it' ? 'Alleati in aura hanno bonus contro spiriti' : 'Allies in aura have bonus against spirits'}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Lore Skills */}
                        <div className="feat-category">
                            <h4>{language === 'it' ? 'Abilità di Conoscenza dalle Apparizioni' : 'Lore Skills from Apparitions'}</h4>
                            {loreSkills.length > 0 ? (
                                <div className="lore-skills-grid">
                                    {loreSkills.map(skill => (
                                        <span key={skill} className="lore-skill-badge">{language === 'it' ? getLoreNameIt(skill) || skill : skill}</span>
                                    ))}
                                </div>
                            ) : (
                                <p className="no-lore">
                                    {language === 'it'
                                        ? 'Nessuna abilità di Conoscenza. Lega almeno un\'apparizione.'
                                        : 'No Lore skills. Bind at least one apparition.'}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};

// Helper function for hasEternalGuide (not in simpleFeats.ts)
function hasEternalGuide(character: Character): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === '7VTVnJFV6btUiG3b' || feat.featId === 'eternal-guide');
}
