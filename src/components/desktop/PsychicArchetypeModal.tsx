import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Psychic Archetype Management Modal
 * Provides UI for managing Psychic archetype dedication feats
 * For characters who have taken Psychic Dedication but are not Psychic class
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName, capitalizeFirst, useLocalizedDescription } from '../../hooks/useLanguage';
import '../../styles/psychic-archetype-modal.css';
import { localizeSpellName } from '../../utils/spellText';
import { DetailModal } from './DetailModal';
import { PsychicAmpPanel } from './PsychicAmpPanel';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { Character } from '../../types/character';
import {
    getArchetypeConsciousMind,
    getArchetypeSummary,
    hasPsychicDedication,
    hasBasicPsychicSpellcasting,
    hasExpertPsychicSpellcasting,
    hasMasterPsychicSpellcasting,
    hasBasicThoughtform,
    hasAdvancedThoughtform,
    hasPsiDevelopment,
    getAvailablePsiCantrips,
    addPsiCantrip,
} from '../../utils/psychicArchetype';
import { PSYCHIC_CONSCIOUS_MINDS } from '../../utils/psychicConsciousMind';

interface PsychicArchetypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'mind' | 'spells' | 'feats';

export const PsychicArchetypeModal: React.FC<PsychicArchetypeModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const fn = useLocalizedFeatName();
    const ld = useLocalizedDescription();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get archetype state
    const consciousMind = useMemo(() => getArchetypeConsciousMind(character), [character]);
    const summary = useMemo(() => getArchetypeSummary(character), [character]);

    // Check for archetype feats
    const hasDedication = useMemo(() => hasPsychicDedication(character), [character]);
    const hasBasic = useMemo(() => hasBasicPsychicSpellcasting(character), [character]);
    const hasExpert = useMemo(() => hasExpertPsychicSpellcasting(character), [character]);
    const hasMaster = useMemo(() => hasMasterPsychicSpellcasting(character), [character]);
    const hasBasicThought = useMemo(() => hasBasicThoughtform(character), [character]);
    const hasAdvancedThought = useMemo(() => hasAdvancedThoughtform(character), [character]);
    const hasPsiDev = useMemo(() => hasPsiDevelopment(character), [character]);

    const archetypeFeatCount = summary.feats.length;

    // Available psi cantrips
    const availableCantrips = useMemo(() => getAvailablePsiCantrips(character), [character]);

    const [first, second] = summary.psiCantrips;

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Archetipo Psichico' : 'Psychic Archetype'}
            subtitle={
                activeTab === 'overview'
                    ? (hasDedication
                        ? language === 'it' ? 'Dedizione acquisita' : 'Dedication Taken'
                        : language === 'it' ? 'Nessuna Dedizione' : 'No Dedication')
                    : activeTab === 'mind'
                        ? language === 'it' ? 'Mente Cosciente & Trucchetti psi' : 'Conscious Mind & Psi Cantrips'
                        : activeTab === 'spells'
                            ? language === 'it' ? 'Incantesimi' : 'Spells'
                            : `${language === 'it' ? 'Talenti Archetipo' : 'Archetype Feats'} (${archetypeFeatCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="psychic-archetype-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['psychic-dedication']} />
                {/* Tab Navigation */}
                <div className="psychic-archetype-tabs">
                    <button
                        className={`psychic-archetype-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`psychic-archetype-tab ${activeTab === 'mind' ? 'active' : ''}`}
                        onClick={() => setActiveTab('mind')}
                    >
                        <Icon name="brain" /> {language === 'it' ? 'Mente' : 'Mind'}
                        {consciousMind && <span className="badge">({ln(consciousMind)})</span>}
                    </button>
                    <button
                        className={`psychic-archetype-tab ${activeTab === 'spells' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spells')}
                    >
                        <Icon name="sparkles" /> {language === 'it' ? 'Incantesimi' : 'Spells'}
                        <span className="badge">({summary.spellcasting.rank})</span>
                    </button>
                    <button
                        className={`psychic-archetype-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({archetypeFeatCount})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="archetype-info">
                        <h2 className="section-title">
                            {language === 'it' ? 'Archetipo Psichico' : 'Psychic Archetype'}
                        </h2>
                        <p className="archetype-description">
                            {language === 'it'
                                ? 'L\'archetipo Psichico permette ai personaggi di sviluppare poteri mentali latenti, scegliendo una Mente Cosciente e guadagnando la capacità di lanciare incantesimi occulti.'
                                : 'The Psychic archetype allows characters to develop latent mental powers, choosing a Conscious Mind and gaining the ability to cast occult spells.'
                            }
                        </p>

                        {hasDedication && (
                            <>
                                {consciousMind && (
                                    <div className="mind-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tua Mente Cosciente' : 'Your Conscious Mind'}: {ln(consciousMind)}
                                        </h3>
                                        <p className="mind-description">{ld(consciousMind)}</p>
                                        <div className="mind-source">
                                            <small>{language === 'it' ? 'Fonte:' : 'Source:'} {consciousMind.source}</small>
                                        </div>
                                    </div>
                                )}

                                <div className="cantrip-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Trucchetti psi selezionati' : 'Selected Psi Cantrips'}
                                    </h3>
                                    <div className="cantrip-grid">
                                        {summary.psiCantrips.map((cantrip, idx) => (
                                            <div key={idx} className="cantrip-item">
                                                {localizeSpellName(cantrip, language)}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="focus-pool-display">
                                    <h3 className="subsection-title">
                                        {t('witch.focusPool')}
                                    </h3>
                                    <div className="focus-pool-value">
                                        {summary.focusPool.current} / {summary.focusPool.max}
                                    </div>
                                    {/* The pool is the sheet's own (spellcasting.focusPool): one place refocuses it, the Rest dialog */}
                                    <p className="focus-pool-hint">{language === 'it' ? 'Si rifocalizza dalla finestra Riposo.' : 'Refocus from the Rest dialog.'}</p>
                                </div>

                                <div className="feats-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Talenti Archetipo' : 'Archetype Feats'}
                                    </h3>
                                    <ul>
                                        {summary.feats.map((feat, idx) => (
                                            <li key={idx} className="feat-item">{fn(feat)}</li>
                                        ))}
                                    </ul>
                                </div>
                            </>
                        )}

                        {!hasDedication && (
                            <div className="no-dedication">
                                <p>
                                    {language === 'it'
                                        ? 'Non hai preso il talento Dedizione dello Psichico. Prendi quel talento per sbloccare le abilità dell\'archetipo.'
                                        : 'You have not taken the Psychic Dedication feat. Take that feat to unlock archetype abilities.'
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Mind Tab */}
                {activeTab === 'mind' && (
                    <div className="mind-selection">
                        <h2 className="section-title">
                            {language === 'it' ? 'Selezione Mente Cosciente' : 'Conscious Mind Selection'}
                        </h2>

                        {hasDedication ? (
                            <>
                                {consciousMind && (
                                    <div className="current-mind">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Mente Selezionata' : 'Selected Mind'}
                                        </h3>
                                        <div className="mind-card selected">
                                            <h4 className="mind-name">{ln(consciousMind)}</h4>
                                            <p className="mind-desc">{ld(consciousMind)}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="all-minds">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Tutte le Menti Coscienti' : 'All Conscious Minds'}
                                    </h3>
                                    <div className="mind-grid">
                                        {PSYCHIC_CONSCIOUS_MINDS.map(mind => (
                                            <div
                                                key={mind.id}
                                                className={`mind-card ${consciousMind?.id === mind.id ? 'selected' : ''}`}
                                            >
                                                <h4 className="mind-name">{ln(mind)}</h4>
                                                <p className="mind-desc">{ld(mind)}</p>
                                                <p className="mind-cantrips">
                                                    <small>{language === 'it' ? 'Trucchetti psi:' : 'Psi Cantrips:'} {mind.standardCantrips.length + Number(hasPsiDev)}</small>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione dello Psichico per selezionare una Mente Cosciente.'
                                    : 'You must take the Psychic Dedication feat first to select a Conscious Mind.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Spells Tab */}
                {activeTab === 'spells' && (
                    <div className="spells-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Incantesimi Psichici' : 'Psychic Spells'}
                        </h2>

                        {hasDedication ? (
                            <>
                                <div className="spellcasting-info">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Progressione Incantesimi' : 'Spellcasting Progression'}
                                    </h3>
                                    <div className="rank-display">
                                        <span className="rank-label">{language === 'it' ? 'Grado:' : 'Rank:'}</span>
                                        <span className="rank-value">{summary.spellcasting.rank}</span>
                                    </div>
                                    <div className="slots-display">
                                        {Object.entries(summary.spellcasting.slots).map(([rank, slots]) => (
                                            <div className="slot-item" key={rank}>
                                                <span className="slot-label">{language === 'it' ? `Slot ${rank}° Grado:` : `Rank ${rank} Slots:`}</span>
                                                <span className="slot-value">{slots}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {consciousMind && summary.grantedSpells.length > 0 && (
                                    <div className="granted-spells">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Incantesimi Garantiti dalla Mente' : 'Mind Granted Spells'}
                                        </h3>
                                        <div className="spells-grid">
                                            {summary.grantedSpells.map((spell, idx) => (
                                                <div key={idx} className="spell-item">
                                                    {localizeSpellName(spell, language)}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {availableCantrips.length > 0 && (
                                    <div className="available-cantrips">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Trucchetti psi disponibili' : 'Available Psi Cantrips'}
                                        </h3>
                                        {hasPsiDev && first && (
                                            <label>{t('psychic.development.second')}{' '}
                                                <select value={second ?? ''} disabled={!!character.psychicAmpTracking?.activeAmp}
                                                    onChange={event => onCharacterUpdate(recalculateCharacter(addPsiCantrip(character, event.target.value)))}>
                                                    <option value="">{t('psychic.development.choose')}</option>
                                                    {availableCantrips.filter(name => name !== first).map(name => (
                                                        <option key={name} value={name}>{localizeSpellName(name, language)}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                        <div className="cantrips-grid">
                                            {availableCantrips.map((cantrip, idx) => (
                                                <div key={idx} className="cantrip-chip">
                                                    {localizeSpellName(cantrip, language)}
                                                    {summary.psiCantrips.includes(cantrip) && <span className="selected-badge"><Icon name="check" /></span>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {hasPsiDev && first && <PsychicAmpPanel character={character} onCharacterUpdate={onCharacterUpdate} />}
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione dello Psichico per usare gli incantesimi.'
                                    : 'You must take the Psychic Dedication feat first to use spells.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Archetipo Psichico' : 'Psychic Archetype Feats'}
                            <span className="feat-count">({archetypeFeatCount})</span>
                        </h2>

                        {archetypeFeatCount > 0 ? (
                            <div className="feat-list">
                                {hasDedication && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Psychic Dedication')}</h4>
                                            <span className="feat-level">{t('character.level')} 2</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Scegli una mente cosciente. Ottieni un trucchetto psi standard dalla tua mente (senza gli altri benefici della mente cosciente).'
                                                : 'Choose a conscious mind. Gain one standard psi cantrip from your mind (no other conscious mind benefits).'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasBasic && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Basic Psychic Spellcasting')}</h4>
                                            <span className="feat-level">{t('character.level')} 4</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni uno slot per grado, dal 1° al 3°, con la progressione dell’archetipo.'
                                                : 'Gain one slot per rank for ranks 1–3 as the archetype progresses.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasExpert && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Expert Psychic Spellcasting')}</h4>
                                            <span className="feat-level">{t('character.level')} 12</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni uno slot per grado, dal 4° al 6°, con la progressione dell’archetipo.'
                                                : 'Gain one slot per rank for ranks 4–6 as the archetype progresses.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasMaster && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Master Psychic Spellcasting')}</h4>
                                            <span className="feat-level">{t('character.level')} 18</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni uno slot per grado, dal 7° all’8°, con la progressione dell’archetipo.'
                                                : 'Gain one slot per rank for ranks 7–8 as the archetype progresses.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasBasicThought && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Basic Thoughtform')}</h4>
                                            <span className="feat-level">{t('character.level')} 4</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un talento psionico di 1° o 2° livello.'
                                                : 'Gain a 1st- or 2nd-level psychic feat.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasAdvancedThought && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Advanced Thoughtform')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un talento psionico di 4° o 6° livello.'
                                                : 'Gain a 4th- or 6th-level psychic feat.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasPsiDev && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Psi Development')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un altro trucchetto psi dalla tua mente, la capacità di potenziare (amp) i tuoi trucchetti psi e, se non ne hai una, una Riserva di Focalizzazione di 1 Punto Focalizzazione.'
                                                : 'Gain another psi cantrip from your mind, the ability to amp your psi cantrips, and a focus pool of 1 Focus Point if you have none.'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento archetipo Psichico selezionato.'
                                    : 'No Psychic archetype feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
