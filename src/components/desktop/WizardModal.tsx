/**
 * Wizard Class Management Modal
 * Provides UI for managing arcane school, arcane thesis, spellbook, and Wizard-specific features
 */

import React, { useState, useMemo } from 'react';
import { getClassIdByName } from '../../data/classMetadata';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/wizard-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getAllArcaneSchools,
    getCharacterArcaneSchool,
    getArcaneSchoolName,
    getArcaneSchoolDescription,
    getInitialSchoolSpell,
    getAdvancedSchoolSpell,
    getAllCurriculumSpells,
    getRootedWisdomBranches,
    getCharacterRootedBranch,
    ROOTED_WISDOM_SCHOOL_ID,
} from '../../utils/wizardArcaneSchool';
import { WizardThesisPanels, BondConservationNotice } from './WizardThesisPanels';
import { DRAIN_RESOURCE_ID, LINKED_FOCUS_RESOURCE_ID, spendDrainBondedItem } from '../../utils/wizardBond';
import {
    getAllArcaneTheses,
    getCharacterArcaneThesis,
    getArcaneThesisName,
    getArcaneThesisDescription,
    canSelectDailySpellshape,
    hasSpellSubstitution,
    getStaffPreparationCapacity,
    thesisGrantsFeat,
} from '../../utils/wizardArcaneThesis';
import {
    getSpellbookStats,
    getSignatureSpells,
    hasSpellMastery,
    getAutoPreparedSpells,
    getSpellMasterySpells,
    getSpellMasteryChoices,
    getSpellMasteryCandidates,
    getInactiveSpellMasteryChoices,
    setSpellMasteryChoice,
    clearSpellMasteryChoice,
    clearSpellMasteryRank,
    resolveSpell,
    SPELL_MASTERY_MAX_SPELLS,
} from '../../utils/wizardSpellbook';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    getWizardFeatCount,
    hasSpellbookProdigy,
    hasArchwizardsMight,
    hasAdvancedSchoolSpell as hasAdvancedSchoolSpellFeat,
} from '../../utils/wizardSimpleFeats';
import { Icon } from '../common/Icon';

interface WizardModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'school' | 'thesis' | 'spellbook' | 'feats';

export const WizardModal: React.FC<WizardModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Wizard info
    const wizardInfo = useMemo(() => {
        const isWizard = !!character.classId && character.classId === getClassIdByName('Wizard');

        return {
            isWizard,
            level: character.level,
        };
    }, [character]);

    // Get arcane school info
    const schoolInfo = useMemo(() => {
        const school = getCharacterArcaneSchool(character);
        const allSchools = getAllArcaneSchools();
        const initialSpell = getInitialSchoolSpell(character);
        const advancedSpell = getAdvancedSchoolSpell(character);
        const curriculumSpells = getAllCurriculumSpells(character);

        return {
            school,
            allSchools,
            schoolName: school ? getArcaneSchoolName(school.id, language) : '',
            hasSchool: !!school,
            initialSpell,
            hasAdvancedSpell: !!advancedSpell,
            advancedSpell,
            curriculumCount: curriculumSpells.length,
        };
    }, [character, language]);

    const drain = (character.customResources || []).find(r => r.id === DRAIN_RESOURCE_ID);
    const linkedFocus = (character.customResources || []).find(r => r.id === LINKED_FOCUS_RESOURCE_ID);
    const drainFamiliar = drain?.name === 'Drain Familiar';
    const rootedBranches = getRootedWisdomBranches();
    const chosenBranch = getCharacterRootedBranch(character);
    const isRootedWisdom = schoolInfo.school?.id === ROOTED_WISDOM_SCHOOL_ID;

    const handleDrain = (curriculumSpell: boolean) => {
        const next = spendDrainBondedItem(character, curriculumSpell);
        if (next) onCharacterUpdate(next);
    };
    const handleBranch = (branchId: string) => {
        onCharacterUpdate({ ...character, wizardRootedBranch: branchId || undefined });
    };

    // Get arcane thesis info
    const thesisInfo = useMemo(() => {
        const thesis = getCharacterArcaneThesis(character);
        const allTheses = getAllArcaneTheses();
        const thesisName = thesis ? getArcaneThesisName(thesis.id, language) : '';
        const grantsFeat = thesis ? thesisGrantsFeat(thesis.id) : false;
        const hasDailySelection = thesis ? canSelectDailySpellshape(character) : false;
        const dailySubstitutions = hasSpellSubstitution(character) ? 1 : 0;
        const staffCapacity = getStaffPreparationCapacity(character);

        return {
            thesis,
            allTheses,
            thesisName,
            hasThesis: !!thesis,
            grantsFeat,
            hasDailySelection,
            dailySubstitutions,
            staffCapacity,
        };
    }, [character, language]);

    // Get spellbook info
    const spellbookInfo = useMemo(() => {
        const stats = getSpellbookStats(character);
        const signatureSpells = getSignatureSpells(character);
        const hasMastery = hasSpellMastery(character);
        const autoPrepared = getAutoPreparedSpells(character);

        return {
            stats,
            signatureSpells,
            hasMastery,
            autoPrepared,
            hasProdigy: hasSpellbookProdigy(character),
            // Spell Mastery: the picks that count (4 at most, one per rank), the book spells that can be picked by rank, the saved picks that do not count
            masterySpells: getSpellMasterySpells(character),
            masteryCandidates: getSpellMasteryCandidates(character),
            masteryChoices: getSpellMasteryChoices(character),
            masteryInactive: getInactiveSpellMasteryChoices(character),
        };
    }, [character]);

    /** Localized name of a spell id (the id itself when the data does not know it). */
    const spellName = (spellId: string): string => {
        const spell = resolveSpell(spellId);
        return spell ? ln(spell) : spellId;
    };
    /** Spell Mastery: remove a saved pick that does not count (no longer in the book...). */
    const handleMasteryRemove = (spellId: string) => {
        const next = clearSpellMasteryChoice(character, spellId);
        if (next !== character) onCharacterUpdate(recalculateCharacter(next));
    };
    /** Spell Mastery: pick `spellId` (replaces the pick of the same rank) or clear the pick of `rank` when `spellId` is empty. */
    const handleMasteryPick = (rank: number, spellId: string) => {
        // the rank is emptied first (also the older picks of that rank, so none takes it over later); then the new pick, if any
        let next = clearSpellMasteryRank(character, rank);
        if (spellId) next = setSpellMasteryChoice(next, spellId);
        if (next !== character) onCharacterUpdate(recalculateCharacter(next));
    };

    // Get feats info
    const featsInfo = useMemo(() => {
        const featCount = getWizardFeatCount(character);
        const hasArchmight = hasArchwizardsMight(character);
        const hasAdvancedSpell = hasAdvancedSchoolSpellFeat(character);

        return {
            featCount,
            hasArchmight,
            hasAdvancedSpell,
        };
    }, [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Mago' : 'Wizard Management'}
            subtitle={activeTab === 'overview'
                ? (language === 'it' ? 'Panoramica' : 'Overview')
                : activeTab === 'school'
                    ? language === 'it' ? 'Scuola Arcana' : 'Arcane School'
                    : activeTab === 'thesis'
                        ? language === 'it' ? 'Tesi Arcana' : 'Arcane Thesis'
                        : activeTab === 'spellbook'
                            ? language === 'it' ? 'Libro degli Incantesimi' : 'Spellbook'
                            : language === 'it' ? 'Talenti' : 'Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="wizard-modal-content">
                {/* Tab Navigation */}
                <div className="wizard-tabs">
                    <button
                        className={`wizard-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`wizard-tab ${activeTab === 'school' ? 'active' : ''}`}
                        onClick={() => setActiveTab('school')}
                    >
                        <Icon name="school" /> {language === 'it' ? 'Scuola' : 'School'}
                        {schoolInfo.hasSchool && (
                            <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>
                        )}
                    </button>
                    <button
                        className={`wizard-tab ${activeTab === 'thesis' ? 'active' : ''}`}
                        onClick={() => setActiveTab('thesis')}
                    >
                        <Icon name="school-thesis" /> {language === 'it' ? 'Tesi' : 'Thesis'}
                        {thesisInfo.hasThesis && (
                            <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>
                        )}
                    </button>
                    <button
                        className={`wizard-tab ${activeTab === 'spellbook' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spellbook')}
                    >
                        <Icon name="book" /> {language === 'it' ? 'Libro degli incantesimi' : 'Spellbook'}
                        <span className="badge">({spellbookInfo.stats.totalSpells})</span>
                    </button>
                    <button
                        className={`wizard-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({featsInfo.featCount})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="wizard" /> {language === 'it' ? 'Mago' : 'Wizard'} - {t('ui.levelAbbr')} {wizardInfo.level}
                            </h3>
                            <p className="class-description">
                                {language === 'it'
                                    ? 'Il Mago è un maestro della magia arcana, che ha studiato per anni per dominare le arti mistiche. Attraverso la scelta della Scuola Arcana e della Tesi Arcana, il Mago può specializzarsi in vari tipi di magia, dalla distruzione di massa alla manipolazione sottile della realtà.'
                                    : 'The Wizard is a master of arcane magic, having studied for years to master mystical arts. Through the choice of Arcane School and Arcane Thesis, the Wizard can specialize in various types of magic, from mass destruction to subtle reality manipulation.'
                                }
                            </p>
                        </div>

                        {/* Arcane Bond: Drain Bonded Item */}
                        {drain && (
                            <div className="key-features" data-testid="wizard-bond">
                                <h3 className="section-title">
                                    {language === 'it' ? 'Legame Arcano' : 'Arcane Bond'}
                                </h3>
                                <p className="tab-description">
                                    {t(drainFamiliar ? 'wizard.drainFamiliar.status' : 'wizard.drainBondedItem.status').replace('{current}', String(drain.current)).replace('{max}', String(drain.max))}
                                </p>
                                <div className="wizard-bond-actions">
                                    <button type="button" className="btn-secondary" disabled={drain.current <= 0} onClick={() => handleDrain(false)}>
                                        {t(drainFamiliar ? 'wizard.drainFamiliar.use' : 'wizard.drainBondedItem.use')}
                                    </button>
                                    {linkedFocus && (
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            disabled={drain.current <= 0 || linkedFocus.current <= 0}
                                            onClick={() => handleDrain(true)}
                                        >
                                            {t('wizard.drainBondedItem.curriculum').replace('{current}', String(linkedFocus.current)).replace('{max}', String(linkedFocus.max))}
                                        </button>
                                    )}
                                </div>
                                <BondConservationNotice character={character} onCharacterUpdate={onCharacterUpdate} />
                            </div>
                        )}

                        {/* Key Features */}
                        <div className="key-features">
                            <h3 className="section-title">
                                {language === 'it' ? 'Caratteristiche Chiave' : 'Key Features'}
                            </h3>
                            <div className="feature-grid">
                                {/* Arcane School */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="school" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Scuola Arcana' : 'Arcane School'}
                                    </div>
                                    <div className="feature-value">
                                        {schoolInfo.schoolName || (language === 'it' ? 'Non selezionata' : 'Not selected')}
                                    </div>
                                    <div className="feature-description">
                                        {schoolInfo.curriculumCount > 0 && (
                                            <>
                                                {schoolInfo.curriculumCount} {language === 'it' ? 'incantesimi curricolari' : 'curriculum spells'}
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Arcane Thesis */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="school-thesis" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Tesi Arcana' : 'Arcane Thesis'}
                                    </div>
                                    <div className="feature-value">
                                        {thesisInfo.thesisName || (language === 'it' ? 'Non selezionata' : 'Not selected')}
                                    </div>
                                    <div className="feature-description">
                                        {thesisInfo.grantsFeat && (
                                            <span className="badge feat-badge">
                                                {language === 'it' ? 'Talento' : 'Feat'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Spellbook */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="book" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Libro degli incantesimi' : 'Spellbook'}
                                    </div>
                                    <div className="feature-value">
                                        {spellbookInfo.stats.totalSpells}
                                    </div>
                                    <div className="feature-description">
                                        {language === 'it' ? 'incantesimi appresi' : 'learned spells'}
                                        {spellbookInfo.hasProdigy && (
                                            <span className="badge prodigy-badge">
                                                {language === 'it' ? 'Prodigio' : 'Prodigy'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Spell Mastery */}
                                {spellbookInfo.hasMastery && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="signature-spell" /></div>
                                        <div className="feature-name">
                                            {t('wizard.spellMastery')}
                                        </div>
                                        <div className="feature-value">
                                            {spellbookInfo.masterySpells.length}/{SPELL_MASTERY_MAX_SPELLS}
                                        </div>
                                        <div className="feature-description">
                                            {t('wizard.mastery.mastered')}
                                        </div>
                                        {spellbookInfo.masterySpells.length > 0 ? (
                                            <ul className="mastery-card-list">
                                                {spellbookInfo.masterySpells.map(entry => (
                                                    <li key={entry.spellId}>
                                                        <span className="mastery-rank">{t('wizard.mastery.rank').replace('{rank}', String(entry.rank))}</span> {spellName(entry.spellId)}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <div className="feature-description">{t('wizard.mastery.noneChosen')}</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* School Spells */}
                        {(schoolInfo.initialSpell || schoolInfo.advancedSpell) && (
                            <div className="school-spells">
                                <h3 className="section-title">
                                    {language === 'it' ? 'Incantesimi della Scuola' : 'School Spells'}
                                </h3>
                                <div className="spells-grid">
                                    {schoolInfo.initialSpell && (
                                        <div className="spell-card">
                                            <div className="spell-rank">1</div>
                                            <div className="spell-name">
                                                {language === 'it' ? 'Incantesimo Iniziale' : 'Initial Spell'}
                                            </div>
                                            <div className="spell-description">
                                                {language === 'it' ? 'Incantesimo di focalizzazione' : 'Focus spell'}
                                            </div>
                                        </div>
                                    )}
                                    {schoolInfo.advancedSpell && (
                                        <div className="spell-card">
                                            <div className="spell-rank">8+</div>
                                            <div className="spell-name">
                                                {language === 'it' ? 'Incantesimo Avanzato' : 'Advanced Spell'}
                                            </div>
                                            <div className="spell-description">
                                                {language === 'it' ? 'Incantesimo di focalizzazione avanzato' : 'Advanced focus spell'}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* School Tab */}
                {activeTab === 'school' && (
                    <div className="school-tab">
                        <h3 className="section-title">
                            {language === 'it' ? 'Scuole Arcane' : 'Arcane Schools'}
                        </h3>
                        <p className="tab-description">
                            {language === 'it'
                                ? 'La Scuola Arcana determina il tipo di magia che hai studiato, fornendoti incantesimi curricolari e incantesimi della scuola unici.'
                                : 'Your Arcane School determines the type of magic you studied, granting you curriculum spells and unique school spells.'
                            }
                        </p>

                        {isRootedWisdom && (
                            <div className="rooted-branch" data-testid="wizard-rooted-branch">
                                <h3 className="section-title">
                                    {language === 'it' ? 'Ramo secondario' : 'Secondary branch'}
                                </h3>
                                <p className="tab-description">
                                    {language === 'it'
                                        ? 'Scegli un ramo: ne aggiunge gli incantesimi al curriculum (e al libro degli incantesimi).'
                                        : 'Pick a branch: its spells are added to your curriculum (and spellbook).'}
                                </p>
                                <select value={chosenBranch?.id || ''} onChange={e => handleBranch(e.target.value)}>
                                    <option value="">{language === 'it' ? 'Nessuno' : 'None'}</option>
                                    {rootedBranches.map(b => (
                                        <option key={b.id} value={b.id}>{language === 'it' ? b.nameIt : b.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="schools-grid">
                            {schoolInfo.allSchools.map(school => (
                                <div
                                    key={school.id}
                                    className={`school-card ${schoolInfo.school?.id === school.id ? 'selected' : ''}`}
                                    style={{ cursor: 'default' }}

                                >
                                    <div className="school-name">
                                        {language === 'it' ? school.nameIt : school.name}
                                    </div>
                                    <div className="school-source">{school.source}</div>
                                    <div className="school-description">
                                        {getArcaneSchoolDescription(school.id, language)}
                                    </div>
                                    {schoolInfo.school?.id === school.id && (
                                        <div className="selected-badge">
                                            {language === 'it' ? 'Selezionato' : 'Selected'}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Thesis Tab */}
                {activeTab === 'thesis' && (
                    <div className="thesis-tab">
                        <h3 className="section-title">
                            {language === 'it' ? 'Tesi Arcane' : 'Arcane Theses'}
                        </h3>
                        <p className="tab-description">
                            {language === 'it'
                                ? 'La Tesi Arcana rappresenta il tuo studio magico unico, fornendo benefici speciali e abilità distintive.'
                                : 'Your Arcane Thesis represents your unique magical study, granting special benefits and distinctive abilities.'
                            }
                        </p>

                        <div className="theses-grid">
                            {thesisInfo.allTheses.map(thesis => (
                                <div
                                    key={thesis.id}
                                    className={`thesis-card ${thesisInfo.thesis?.id === thesis.id ? 'selected' : ''}`}
                                >
                                    <div className="thesis-name">
                                        {language === 'it' ? thesis.nameIt : thesis.name}
                                    </div>
                                    <div className="thesis-source">{thesis.source}</div>
                                    <div className="thesis-description">
                                        {getArcaneThesisDescription(thesis.id, language)}
                                    </div>
                                    {thesis.grantsFeat && (
                                        <div className="thesis-feat-badge">
                                            {language === 'it' ? 'Concede Talento' : 'Grants Feat'}
                                        </div>
                                    )}
                                    {thesisInfo.thesis?.id === thesis.id && (
                                        <div className="selected-badge">
                                            {language === 'it' ? 'Selezionato' : 'Selected'}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Thesis-specific abilities */}
                        {thesisInfo.hasThesis && (
                            <div className="thesis-abilities">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Abilità della Tesi' : 'Thesis Abilities'}
                                </h4>
                                {thesisInfo.hasDailySelection && (
                                    <div className="ability-item">
                                        <div className="ability-name">
                                            {language === 'it' ? 'Selezione Magimorfica Giornaliera' : 'Daily Spellshape Selection'}
                                        </div>
                                        <div className="ability-description">
                                            {language === 'it'
                                                ? `Puoi selezionare un talento magimorfico fino al livello ${Math.floor(character.level / 2)} durante la preparazione giornaliera.`
                                                : `Can select a spellshape feat up to level ${Math.floor(character.level / 2)} during daily preparations.`
                                            }
                                        </div>
                                    </div>
                                )}
                                {thesisInfo.dailySubstitutions > 0 && (
                                    <div className="ability-item">
                                        <div className="ability-name">
                                            {language === 'it' ? 'Rimpiazzo di Incantesimi' : 'Spell Substitution'}
                                        </div>
                                        <div className="ability-description">
                                            {language === 'it'
                                                ? 'Puoi spendere 10 minuti per svuotare uno slot preparato e preparare al suo posto un altro incantesimo del libro (nessun limite giornaliero).'
                                                : 'Spend 10 minutes to empty a prepared slot and prepare a different spellbook spell in its place (no daily limit).'
                                            }
                                        </div>
                                    </div>
                                )}
                                {thesisInfo.staffCapacity > 0 && (
                                    <div className="ability-item">
                                        <div className="ability-name">
                                            {language === 'it' ? 'Preparazione Bastone' : 'Staff Preparation'}
                                        </div>
                                        <div className="ability-description">
                                            {language === 'it'
                                                ? `Puoi spendere fino a ${thesisInfo.staffCapacity} incantesimo/i per caricare il tuo bastone.`
                                                : `Can expend up to ${thesisInfo.staffCapacity} spell(s) to charge your staff.`
                                            }
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        {thesisInfo.hasThesis && <WizardThesisPanels character={character} onCharacterUpdate={onCharacterUpdate} />}
                    </div>
                )}

                {/* Spellbook Tab */}
                {activeTab === 'spellbook' && (
                    <div className="spellbook-tab">
                        <h3 className="section-title">
                            {language === 'it' ? 'Libro degli Incantesimi' : 'Spellbook'}
                        </h3>

                        {/* Spellbook Stats */}
                        <div className="spellbook-stats">
                            <div className="stat-item">
                                <div className="stat-label">
                                    {language === 'it' ? 'Incantesimi Totali' : 'Total Spells'}
                                </div>
                                <div className="stat-value">{spellbookInfo.stats.totalSpells}</div>
                            </div>
                            <div className="stat-item">
                                <div className="stat-label">
                                    {language === 'it' ? 'Curricolari' : 'Curriculum'}
                                </div>
                                <div className="stat-value">{spellbookInfo.stats.bySource.curriculum || 0}</div>
                            </div>
                            <div className="stat-item">
                                <div className="stat-label">
                                    {language === 'it' ? 'Appresi' : 'Learned'}
                                </div>
                                <div className="stat-value">{spellbookInfo.stats.bySource.learned || 0}</div>
                            </div>
                            {spellbookInfo.hasProdigy && (
                                <div className="stat-item">
                                    <div className="stat-label">
                                        {language === 'it' ? 'Prodigio' : 'Prodigy'}
                                    </div>
                                    <div className="stat-value"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></div>
                                </div>
                            )}
                        </div>

                        {/* Spells by Rank */}
                        <div className="spells-by-rank">
                            <h4 className="subsection-title">
                                {language === 'it' ? 'Incantesimi per Grado' : 'Spells by Rank'}
                            </h4>
                            <div className="rank-grid">
                                {Object.entries(spellbookInfo.stats.byRank).map(([rank, count]) => (
                                    <div key={rank} className="rank-item">
                                        <div className="rank-label">
                                            {language === 'it' ? 'Grado' : 'Rank'} {rank}
                                        </div>
                                        <div className="rank-count">{count}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Spell Mastery (level 20): pick four spells of different ranks from the spellbook */}
                        {spellbookInfo.hasMastery && (
                            <div className="spell-mastery-section">
                                <h4 className="subsection-title">{t('wizard.spellMastery')}</h4>
                                <p className="signature-description">{t('wizard.mastery.description')}</p>
                                <p className="signature-description">
                                    {t('wizard.mastery.chosen').replace('{count}', String(spellbookInfo.masterySpells.length))}
                                    {spellbookInfo.masterySpells.length >= SPELL_MASTERY_MAX_SPELLS ? ` · ${t('wizard.mastery.full')}` : ''}
                                </p>
                                <div className="mastery-rows">
                                    {Object.keys(spellbookInfo.masteryCandidates).map(Number).sort((a, b) => a - b).map(rank => {
                                        const picked = spellbookInfo.masterySpells.find(e => e.rank === rank);
                                        const full = spellbookInfo.masterySpells.length >= SPELL_MASTERY_MAX_SPELLS;
                                        return (
                                            <label key={rank} className="mastery-row">
                                                <span className="mastery-rank">{t('wizard.mastery.rank').replace('{rank}', String(rank))}</span>
                                                <select
                                                    className="mastery-select"
                                                    value={picked?.spellId ?? ''}
                                                    disabled={!picked && full}
                                                    onChange={e => handleMasteryPick(rank, e.target.value)}
                                                >
                                                    <option value="">{t('wizard.mastery.none')}</option>
                                                    {spellbookInfo.masteryCandidates[rank].map(entry => (
                                                        <option key={entry.spellId} value={entry.spellId}>{spellName(entry.spellId)}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        );
                                    })}
                                </div>
                                {spellbookInfo.masteryInactive.length > 0 && (
                                    <div className="mastery-inactive">
                                        <p className="signature-description">{t('wizard.mastery.inactive')}</p>
                                        <ul className="mastery-inactive-list">
                                            {spellbookInfo.masteryInactive.map(spellId => (
                                                <li key={spellId} className="mastery-inactive-item">
                                                    <span className="mastery-inactive-name">{spellName(spellId)}</span>
                                                    <button type="button" className="mastery-remove-btn" onClick={() => handleMasteryRemove(spellId)}>
                                                        {t('wizard.mastery.remove')}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                <p className="signature-description">{t('wizard.mastery.cast')}</p>
                            </div>
                        )}

                        {/* Signature Spells */}
                        {spellbookInfo.signatureSpells.length > 0 && (
                            <div className="signature-spells">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Incantesimi Distintivi' : 'Signature Spells'}
                                </h4>
                                <p className="signature-description">
                                    {language === 'it'
                                        ? 'Incantesimi che hai segnato come incantesimi distintivi.'
                                        : 'Spells you marked as signature spells.'
                                    }
                                </p>
                                <div className="signature-list">
                                    {spellbookInfo.signatureSpells.map(spellId => (
                                        <div key={spellId} className="signature-item">
                                            {spellName(spellId)}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h3 className="section-title">
                            {language === 'it' ? 'Talenti di Classe' : 'Class Feats'}
                        </h3>
                        <p className="tab-description">
                            {language === 'it'
                                ? `Hai ${featsInfo.featCount} talento/i di classe.`
                                : `You have ${featsInfo.featCount} class feat(s).`
                            }
                        </p>

                        {/* Key Feats */}
                        <div className="key-feats">
                            {featsInfo.hasAdvancedSpell && (
                                <div className="feat-badge">
                                    {language === 'it' ? 'Incantesimo Scuola Avanzato' : 'Advanced School Spell'}
                                </div>
                            )}
                            {featsInfo.hasArchmight && (
                                <div className="feat-badge legendary">
                                    {language === 'it' ? 'Potere dell\'Arcimago' : 'Archwizard\'s Might'}
                                </div>
                            )}
                        </div>

                        {/* Feat list would go here */}
                        <div className="feat-list">
                            <p className="empty-state">
                                {language === 'it'
                                    ? 'Visualizza tutti i talenti del Mago nel pannello Talenti.'
                                    : 'View all Wizard feats in the Feats panel.'
                                }
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
