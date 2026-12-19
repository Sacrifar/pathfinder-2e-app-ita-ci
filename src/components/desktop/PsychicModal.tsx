/**
 * Psychic Class Management Modal
 * Provides UI for managing Conscious Mind, Unleash Psyche, and Psychic-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import '../../styles/psychic-modal.css';
import { localizeSpellName } from '../../utils/spellText';
import { DetailModal } from './DetailModal';
import { PsychicAmpPanel } from './PsychicAmpPanel';
import { PsycheActionsPanel } from './PsycheActionsPanel';
import { PsychicBlastsPanel } from './PsychicBlastsPanel';
import { getUnleashPsycheSpellDamageBonus, getPsiCantripRank } from '../../utils/psychicAmps';
import { ChoiceRow } from './CharacterChoiceModal';
import { Character } from '../../types/character';
import {
    getPsychicConsciousMind,
    getConsciousMindName,
    PSYCHIC_CONSCIOUS_MINDS,
    getPsiCantrips,
    getAllGrantedSpells,
} from '../../utils/psychicConsciousMind';
import {
    getUnleashPsycheState,
    isPsycheUnleashed,
    canUnleashPsyche,
    getUnleashPsycheDuration,
} from '../../utils/psychicUnleashPsyche';
import {
    // Level 1
    hasAncestralMind,
    hasCounterThought,
    hasMentalBuffer,
    hasPsychicRapport,
    getMentalBufferResistance,
    getPsiBurstDamage,
    // Level 2
    hasMentalBalm,
    hasPsiBurst,
    hasWarpSpace,
    // Level 4
    hasAstralTether,
    hasHomingBeacon,
    hasPsiStrikes,
    hasThoughtformSummoning,
    hasViolentUnleash,
    // Level 6
    hasInertialBarrier,
    hasParallelBreakthrough,
    hasSixthSense,
    hasStrainMind,
    // Level 8
    hasBrainDrain,
    hasDarkPersonasPresence,
    hasMentalStatic,
    hasRemovePresence,
    hasThoughtsense,
    hasWhisperingSteps,
    // Level 10
    hasDreamGuise,
    hasEmotionalSurge,
    hasImposeOrderPsychic,
    hasScourTheLibrary,
    hasSignatureSpellExpansionPsychic,
    getPsychicSignatureSpellExpansion,
    // Level 12
    hasAmpFocus,
    hasForeseenFailure,
    hasNo,
    hasPsiCatastrophe,
    // Level 14
    hasConsciousSpellSpecialization,
    hasDeepRoots,
    hasShatterSpace,
    // Level 16
    hasConstantLevitation,
    hasTargetOfPsychicIre,
    hasWanderingThoughts,
    // Level 18
    hasAllInYourHead,
    hasCranialDetonation,
    hasTwinPsyche,
    // Level 20
    hasBecomeThought,
    hasMindOverMatter,
    hasAutonomicPsychicAction,
    hasUnlimitedPotential,
} from '../../utils/psychicSimpleFeats';
import { Icon } from '../common/Icon';

interface PsychicModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'mind' | 'amps' | 'psyche' | 'feats';

/** The duration text of the Unleashed Psyche comes in English from the rules util: the modal shows it in the UI language. */
function localizePsycheDuration(text: string, language: string): string {
    if (language !== 'it') return text;
    if (text === 'Ready') return 'Pronta';
    return text
        .replace(/^Recovering: /, 'Recupero: ')
        .replace(/(\d+) rounds? remaining$/, (_m, n) => `${n} round ${n === '1' ? 'rimanente' : 'rimanenti'}`)
        .replace(/(\d+) rounds?$/, '$1 round');
}

export const PsychicModal: React.FC<PsychicModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Conscious Mind info
    const consciousMind = useMemo(() => getPsychicConsciousMind(character), [character]);
    const consciousMindName = useMemo(() => getConsciousMindName(character, language), [character, language]);
    const psiCantrips = useMemo(() => getPsiCantrips(character), [character]);
    const grantedSpells = useMemo(() => getAllGrantedSpells(character), [character]);

    // Get Unleash Psyche state
    const psycheState = useMemo(() => getUnleashPsycheState(character), [character]);
    const isPsycheActive = useMemo(() => isPsycheUnleashed(character), [character]);
    const canUnleash = useMemo(() => canUnleashPsyche(character), [character]);
    const psycheDuration = localizePsycheDuration(useMemo(() => getUnleashPsycheDuration(character), [character]), language);

    // Get feat info
    const mentalBufferResist = useMemo(() => getMentalBufferResistance(character), [character]);
    const psiBurstDmg = useMemo(() => getPsiBurstDamage(character), [character]);
    const sigSpellExpansion = useMemo(() => getPsychicSignatureSpellExpansion(character), [character]);

    // Handle Unleash Psyche activation
    const handleUnleashPsyche = () => {
        if (canUnleash) {
            import('../../utils/psychicUnleashPsyche').then(({ unleashPsyche }) => {
                const updated = unleashPsyche(character);
                onCharacterUpdate(updated);
            });
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Psichico' : 'Psychic Management'}
            subtitle={
                activeTab === 'overview'
                    ? (consciousMind
                        ? consciousMindName
                        : language === 'it' ? 'Seleziona Mente Cosciente' : 'Select Conscious Mind')
                    : activeTab === 'mind'
                        ? language === 'it' ? 'Mente Cosciente & Amp' : 'Conscious Mind & Amps'
                        : activeTab === 'amps'
                            ? t('psychic.amp.title')
                            : activeTab === 'psyche'
                            ? language === 'it' ? 'Scatenare la Psiche' : 'Unleash Psyche'
                            : language === 'it' ? 'Talenti Psichici' : 'Psychic Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="psychic-modal-content">
                {/* Tab Navigation */}
                <div className="psychic-tabs">
                    <button
                        className={`psychic-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`psychic-tab ${activeTab === 'mind' ? 'active' : ''}`}
                        onClick={() => setActiveTab('mind')}
                    >
                        <Icon name="psychic" /> {language === 'it' ? 'Mente Cosciente' : 'Conscious Mind'}
                        {consciousMind && (
                            <span className="badge badge-nocase">({consciousMindName})</span>
                        )}
                    </button>
                    <button
                        className={`psychic-tab ${activeTab === 'amps' ? 'active' : ''}`}
                        onClick={() => setActiveTab('amps')}
                    >
                        <Icon name="sparkles" /> {t('psychic.amp.tab')}
                    </button>
                    <button
                        className={`psychic-tab ${activeTab === 'psyche' ? 'active' : ''}`}
                        onClick={() => setActiveTab('psyche')}
                    >
                        <Icon name="unleash-psyche" /> {language === 'it' ? 'Scatenare Psiche' : 'Unleash Psyche'}
                        {isPsycheActive && <span className="badge active">!</span>}
                    </button>
                    <button
                        className={`psychic-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        <ChoiceRow kind="psychicSubconscious" label={t('choice.psychicSubconscious')} character={character} onCharacterUpdate={onCharacterUpdate} />
                        {!consciousMind ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="psychic" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessuna Mente Cosciente selezionata'
                                        : 'No Conscious Mind selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona una Mente Cosciente dalle opzioni di specializzazione della classe'
                                        : 'Select a Conscious Mind from the class specialization options'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Conscious Mind Info */}
                                <div className="mind-info">
                                    <h3><Icon name="psychic" /> {consciousMindName}</h3>
                                    <p className="mind-description">
                                        {language === 'it' ? consciousMind.descriptionIt : consciousMind.description}
                                    </p>
                                    <div className="mind-source">
                                        <span className="source-badge">{consciousMind.source}</span>
                                    </div>
                                </div>

                                {/* Unleash Psyche Status */}
                                <div className="psyche-status">
                                    <h3><Icon name="unleash-psyche" /> {language === 'it' ? 'Stato della Psiche' : 'Psyche State'}</h3>
                                    <div className={`psyche-indicator ${isPsycheActive ? 'active' : 'inactive'}`}>
                                        <span className={`psyche-dot ${isPsycheActive ? 'active' : ''}`}></span>
                                        <span className="psyche-text">
                                            {isPsycheActive
                                                ? (language === 'it' ? 'SCATENATA' : 'UNLEASHED')
                                                : (language === 'it' ? 'Dormiente' : 'Dormant')}
                                        </span>
                                    </div>
                                    <p className="psyche-duration">{psycheDuration}</p>
                                    {isPsycheActive && (
                                        <p className="psyche-bonus">
                                            {language === 'it' ? 'Bonus Danno' : 'Damage Bonus'}: +{getUnleashPsycheSpellDamageBonus(character, getPsiCantripRank(character))} ({language === 'it' ? '2 x rango' : '2 x rank'})
                                        </p>
                                    )}
                                    {canUnleash && (
                                        <button className="btn-unleash" onClick={handleUnleashPsyche}>
                                            <Icon name="unleash-psyche" /> {language === 'it' ? 'Scatenare la Psiche' : 'Unleash Psyche'}
                                        </button>
                                    )}
                                </div>

                                {/* Mental Buffer */}
                                {hasMentalBuffer(character) && mentalBufferResist > 0 && (
                                    <div className="mental-buffer-info">
                                        <h3><Icon name="shield" /> {language === 'it' ? 'Ammortizzatore Mentale' : 'Mental Buffer'}</h3>
                                        <p>
                                            {language === 'it' ? 'Resistenza Mentale' : 'Mental Resistance'}: +{mentalBufferResist}
                                        </p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Mind Tab */}
                {activeTab === 'mind' && (
                    <div className="mind-tab">
                        {!consciousMind ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="psychic" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessuna Mente Cosciente selezionata'
                                        : 'No Conscious Mind selected'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Psi Cantrips */}
                                <div className="psi-cantrips-section">
                                    <h3><Icon name="sparkles" /> {language === 'it' ? 'Trucchetti psi' : 'Psi Cantrips'}</h3>
                                    <div className="cantrips-grid">
                                        {psiCantrips.map(cantrip => (
                                            <div key={cantrip} className="cantrip-item">
                                                <span className="cantrip-name">{localizeSpellName(cantrip, language)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Granted Spells */}
                                {grantedSpells.length > 0 && (
                                    <div className="granted-spells-section">
                                        <h3><Icon name="spellbook" /> {language === 'it' ? 'Incantesimi Concessi' : 'Granted Spells'}</h3>
                                        <div className="spells-grid">
                                            {grantedSpells.map((spell, index) => (
                                                <div key={index} className="granted-spell">
                                                    <span className="spell-level-badge">{language === 'it' ? 'Livello' : 'Level'} {index + 1}</span>
                                                    <span className="spell-name">{localizeSpellName(spell, language)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* All Conscious Minds */}
                                <div className="all-minds-section">
                                    <h3><Icon name="psychic" /> {language === 'it' ? 'Tutte le Menti Coscienti' : 'All Conscious Minds'}</h3>
                                    <div className="minds-grid">
                                        {PSYCHIC_CONSCIOUS_MINDS.map(mind => (
                                            <div
                                                key={mind.id}
                                                className={`mind-card ${consciousMind.id === mind.id ? 'selected' : ''}`}
                                            >
                                                <div className="mind-card-header">
                                                    <span className="mind-card-name">
                                                        {language === 'it' ? mind.nameIt : mind.name}
                                                    </span>
                                                    <span className="mind-card-source">{mind.source}</span>
                                                </div>
                                                <p className="mind-card-description">
                                                    {language === 'it' ? mind.descriptionIt : mind.description}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Amps Tab */}
                {activeTab === 'amps' && (
                    <PsychicAmpPanel character={character} onCharacterUpdate={onCharacterUpdate} />
                )}

                {/* Psyche Tab */}
                {activeTab === 'psyche' && (
                    <div className="psyche-tab">
                        <div className="psyche-info-section">
                            <h3><Icon name="unleash-psyche" /> {language === 'it' ? 'Scatenare la Psiche' : 'Unleash Psyche'}</h3>
                            <p className="psyche-description">
                                {language === 'it'
                                    ? 'Chiami le profondità della tua mente e lasci che il potere psichico inondi attraverso di te. La tua Psiche rimane Scatenata per 2 round o finché non cadi Inconscio.'
                                    : 'You call on the depths of your mind and let psychic power flood through. Your Psyche remains Unleashed for 2 rounds or until you fall Unconscious.'}
                            </p>

                            {/* Psyche State Display */}
                            <div className={`psyche-state-display ${isPsycheActive ? 'active' : 'inactive'}`}>
                                <div className="state-header">
                                    <span className="state-icon"><Icon name={isPsycheActive ? 'unleash-psyche' : 'sleep'} /></span>
                                    <span className="state-name">
                                        {isPsycheActive
                                            ? (language === 'it' ? 'PSICHE SCATENATA' : 'PSYCHE UNLEASHED')
                                            : (language === 'it' ? 'PSICHE DORMIENTE' : 'PSYCHE DORMANT')}
                                    </span>
                                </div>
                                <div className="state-details">
                                    <p>{language === 'it' ? 'Durata' : 'Duration'}: {psycheDuration}</p>
                                    {isPsycheActive && (
                                        <p>
                                            {language === 'it' ? 'Bonus Danno Incantesimi' : 'Spell Damage Bonus'}: +{getUnleashPsycheSpellDamageBonus(character, getPsiCantripRank(character))} ({language === 'it' ? '2 x rango' : '2 x rank'})
                                        </p>
                                    )}
                                    {psycheState.roundsUntilRecover > 0 && (
                                        <p className="recovering">
                                            {language === 'it' ? 'Recupero' : 'Recovering'}: {psycheState.roundsUntilRecover} {language === 'it' ? 'round' : 'rounds'}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            {canUnleash && (
                                <button className="btn-unleash-large" onClick={handleUnleashPsyche}>
                                    <Icon name="unleash-psyche" /> {language === 'it' ? 'SCATENARE LA PSICHE' : 'UNLEASH PSYCHE'}
                                </button>
                            )}

                            <PsycheActionsPanel character={character} onCharacterUpdate={onCharacterUpdate} />

                            {/* Psyche Feat Effects */}
                            <div className="psyche-feats-section">
                                <h4><Icon name="feats" /> {language === 'it' ? 'Effetti Talenti' : 'Feat Effects'}</h4>
                                <div className="psyche-feats-list">
                                    <PsychicBlastsPanel character={character} />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feats-section">
                            <h3><Icon name="feats" /> {language === 'it' ? 'Talenti Psichici' : 'Psychic Feats'}</h3>

                            {/* Level 1 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 1' : 'Level 1 Feats'}
                                feats={[
                                    { name: 'Ancestral Mind', has: hasAncestralMind(character) },
                                    { name: 'Counter Thought', has: hasCounterThought(character) },
                                    { name: 'Mental Buffer', has: hasMentalBuffer(character), effect: mentalBufferResist > 0 ? `${language === 'it' ? 'Resistenza' : 'Resist'} +${mentalBufferResist}` : undefined },
                                    { name: 'Psychic Rapport', has: hasPsychicRapport(character) },
                                ]}
                            />

                            {/* Level 2 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 2' : 'Level 2 Feats'}
                                feats={[
                                    { name: 'Mental Balm', has: hasMentalBalm(character) },
                                    { name: 'Psi Burst', has: hasPsiBurst(character), effect: psiBurstDmg },
                                    { name: 'Warp Space', has: hasWarpSpace(character) },
                                ]}
                            />

                            {/* Level 4 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 4' : 'Level 4 Feats'}
                                feats={[
                                    { name: 'Astral Tether', has: hasAstralTether(character) },
                                    { name: 'Homing Beacon', has: hasHomingBeacon(character) },
                                    { name: 'Psi Strikes', has: hasPsiStrikes(character) },
                                    { name: 'Thoughtform Summoning', has: hasThoughtformSummoning(character) },
                                    { name: 'Violent Unleash', has: hasViolentUnleash(character) },
                                ]}
                            />

                            {/* Level 6 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 6' : 'Level 6 Feats'}
                                feats={[
                                    { name: 'Inertial Barrier', has: hasInertialBarrier(character) },
                                    { name: 'Parallel Breakthrough', has: hasParallelBreakthrough(character) },
                                    { name: 'Sixth Sense', has: hasSixthSense(character) },
                                    { name: 'Strain Mind', has: hasStrainMind(character) },
                                ]}
                            />

                            {/* Level 8 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 8' : 'Level 8 Feats'}
                                feats={[
                                    { name: 'Brain Drain', has: hasBrainDrain(character) },
                                    { name: "Dark Persona's Presence", has: hasDarkPersonasPresence(character) },
                                    { name: 'Mental Static', has: hasMentalStatic(character) },
                                    { name: 'Remove Presence', has: hasRemovePresence(character) },
                                    { name: 'Thoughtsense', has: hasThoughtsense(character) },
                                    { name: 'Whispering Steps', has: hasWhisperingSteps(character) },
                                ]}
                            />

                            {/* Level 10 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 10' : 'Level 10 Feats'}
                                feats={[
                                    { name: 'Dream Guise', has: hasDreamGuise(character) },
                                    { name: 'Emotional Surge', has: hasEmotionalSurge(character) },
                                    { name: 'Impose Order', has: hasImposeOrderPsychic(character) },
                                    { name: 'Scour the Library', has: hasScourTheLibrary(character) },
                                    { name: 'Signature Spell Expansion', has: hasSignatureSpellExpansionPsychic(character), effect: `+${sigSpellExpansion}` },
                                ]}
                            />

                            {/* Level 12 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 12' : 'Level 12 Feats'}
                                feats={[
                                    { name: 'Amp Focus', has: hasAmpFocus(character) },
                                    { name: 'Foreseen Failure', has: hasForeseenFailure(character) },
                                    { name: 'No', has: hasNo(character) },
                                    { name: 'Psi Catastrophe', has: hasPsiCatastrophe(character) },
                                ]}
                            />

                            {/* Level 14 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 14' : 'Level 14 Feats'}
                                feats={[
                                    { name: 'Conscious Spell Specialization', has: hasConsciousSpellSpecialization(character) },
                                    { name: 'Deep Roots', has: hasDeepRoots(character), effect: t('psychic.deepRootsEffect') },
                                    { name: 'Shatter Space', has: hasShatterSpace(character) },
                                ]}
                            />

                            {/* Level 16 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 16' : 'Level 16 Feats'}
                                feats={[
                                    { name: 'Constant Levitation', has: hasConstantLevitation(character) },
                                    { name: 'Target of Psychic Ire', has: hasTargetOfPsychicIre(character) },
                                    { name: 'Wandering Thoughts', has: hasWanderingThoughts(character) },
                                ]}
                            />

                            {/* Level 18 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 18' : 'Level 18 Feats'}
                                feats={[
                                    { name: 'All in Your Head', has: hasAllInYourHead(character) },
                                    { name: 'Cranial Detonation', has: hasCranialDetonation(character) },
                                    { name: 'Twin Psyche', has: hasTwinPsyche(character) },
                                ]}
                            />

                            {/* Level 20 */}
                            <FeatCategory
                                title={language === 'it' ? 'Talenti Livello 20' : 'Level 20 Feats'}
                                feats={[
                                    { name: 'Become Thought', has: hasBecomeThought(character) },
                                    { name: 'Mind Over Matter', has: hasMindOverMatter(character) },
                                    { name: 'Autonomic Psychic Action', has: hasAutonomicPsychicAction(character) },
                                    { name: 'Unlimited Potential', has: hasUnlimitedPotential(character) },
                                ]}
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
    feats: Array<{ name: string; has: boolean; effect?: string }>;
}

function FeatCategory({ title, feats }: FeatCategoryProps) {
    const fn = useLocalizedFeatName();
    return (
        <div className="feat-category">
            <h4>{title}</h4>
            <div className="feat-grid">
                {feats.map(feat => (
                    <div key={feat.name} className={`feat-badge ${feat.has ? 'has' : 'missing'}`}>
                        <span className="feat-name">{fn(feat.name)}</span>
                        {feat.effect && <span className="feat-effect">{feat.effect}</span>}
                    </div>
                ))}
            </div>
        </div>
    );
}
