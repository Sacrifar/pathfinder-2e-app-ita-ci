import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Gunslinger Archetype Management Modal
 * Provides UI for managing Gunslinger archetype dedication feats
 * For characters who have taken Gunslinger Dedication but are not Gunslinger class
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName, capitalizeFirst, useLocalizedDescription } from '../../hooks/useLanguage';
import '../../styles/gunslinger-archetype-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getArchetypeWay,
    getArchetypeDeedDisplay,
    getArchetypeSummary,
    hasGunslingerDedication,
    hasBasicShooting,
    hasAdvancedShooting,
    hasSlingersReadiness,
    hasPracticedReloads,
    hasAdvancedFirearmFamiliarity,
    hasEagleEye,
} from '../../utils/gunslingerArchetype';
import { GUNSLINGER_WAYS, GunslingerWay } from '../../utils/gunslingerWay';
import { getContentNameIt } from '../../data/translations';
import { getFeats } from '../../data/pf2e-loader';

interface GunslingerArchetypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'way' | 'deeds' | 'feats';

export const GunslingerArchetypeModal: React.FC<GunslingerArchetypeModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const fn = useLocalizedFeatName();
    const ld = useLocalizedDescription();
    // Deed names (initial deed of a Way): Italian from the action/feat dictionaries, English otherwise
    const deedLabel = (name: string): string => language === 'it' ? (getContentNameIt('action', name) || getContentNameIt('feat', name) || name) : name;
    // Source feat of a deed is stored as a slug ("slingers-readiness"): show the localized feat name
    const featBySlug = (slug: string): string => {
        const feat = getFeats().find(f => f.id === slug);
        return feat ? fn(feat.name) : slug;
    };
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get archetype state
    const way = useMemo(() => getArchetypeWay(character), [character]);
    const deeds = useMemo(() => getArchetypeDeedDisplay(character), [character]);
    const summary = useMemo(() => getArchetypeSummary(character), [character]);

    // Check for archetype feats
    const hasDedication = useMemo(() => hasGunslingerDedication(character), [character]);
    const hasBasic = useMemo(() => hasBasicShooting(character), [character]);
    const hasAdvanced = useMemo(() => hasAdvancedShooting(character), [character]);
    const hasReadiness = useMemo(() => hasSlingersReadiness(character), [character]);
    const hasReloads = useMemo(() => hasPracticedReloads(character), [character]);
    const hasFirearmFam = useMemo(() => hasAdvancedFirearmFamiliarity(character), [character]);
    const hasEagle = useMemo(() => hasEagleEye(character), [character]);

    // Count archetype feats
    const archetypeFeatCount = useMemo(() => {
        let count = 0;
        if (hasDedication) count++;
        if (hasBasic) count++;
        if (hasAdvanced) count++;
        if (hasReadiness) count++;
        if (hasReloads) count++;
        if (hasFirearmFam) count++;
        if (hasEagle) count++;
        return count;
    }, [hasDedication, hasBasic, hasAdvanced, hasReadiness, hasReloads, hasFirearmFam, hasEagle]);

    // All ways for selection
    const allWays = useMemo(() => {
        return (Object.keys(GUNSLINGER_WAYS) as GunslingerWay[]).map(key => GUNSLINGER_WAYS[key]);
    }, []);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Archetipo Pistolero' : 'Gunslinger Archetype'}
            subtitle={
                activeTab === 'overview'
                    ? (hasDedication
                        ? language === 'it' ? 'Dedizione acquisita' : 'Dedication Taken'
                        : language === 'it' ? 'Nessuna Dedizione' : 'No Dedication')
                    : activeTab === 'way'
                        ? language === 'it' ? 'Via & Imprese' : 'Way & Deeds'
                        : activeTab === 'deeds'
                            ? `${language === 'it' ? 'Imprese' : 'Deeds'} (${deeds.length})`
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
            <div className="gunslinger-archetype-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['gunslinger-dedication']} />
                {/* Tab Navigation */}
                <div className="gunslinger-archetype-tabs">
                    <button
                        className={`gunslinger-archetype-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`gunslinger-archetype-tab ${activeTab === 'way' ? 'active' : ''}`}
                        onClick={() => setActiveTab('way')}
                    >
                        <Icon name="target" /> {language === 'it' ? 'Via' : 'Way'}
                        {way && <span className="badge">({ln(way)})</span>}
                    </button>
                    <button
                        className={`gunslinger-archetype-tab ${activeTab === 'deeds' ? 'active' : ''}`}
                        onClick={() => setActiveTab('deeds')}
                    >
                        <Icon name="swords" /> {language === 'it' ? 'Imprese' : 'Deeds'}
                        <span className="badge">({deeds.length})</span>
                    </button>
                    <button
                        className={`gunslinger-archetype-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Archetipo Pistolero' : 'Gunslinger Archetype'}
                        </h2>
                        <p className="archetype-description">
                            {language === 'it'
                                ? 'L\'archetipo Pistolero permette ai personaggi di eccellere con armi da fuoco e balestre, offrendo diverse vie di combattimento specializzate.'
                                : 'The Gunslinger archetype allows characters to excel with firearms and crossbows, offering various specialized combat styles.'
                            }
                        </p>

                        {hasDedication && (
                            <>
                                {way && (
                                    <div className="way-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tua Via' : 'Your Way'}: {ln(way)}
                                        </h3>
                                        <p className="way-description">{ld(way)}</p>
                                        <div className="way-details">
                                            <div className="way-skill">
                                                <h5>{language === 'it' ? 'Abilità' : 'Skill'}:</h5>
                                                <span className="way-skill-name">{language === 'it' ? way.skillIt || way.skill : capitalizeFirst(way.skill)}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="proficiency-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Competenze' : 'Proficiencies'}
                                    </h3>
                                    <div className="proficiency-grid">
                                        <div className="proficiency-item">
                                            <span className="prof-label">{language === 'it' ? 'CD del Pistolero' : 'Gunslinger DC'}:</span>
                                            <span className="prof-value">
                                                {summary.proficiencies.gunslingerDC === 'trained'
                                                    ? language === 'it' ? 'Addestrato' : 'Trained'
                                                    : language === 'it' ? 'Non Addestrato' : 'Untrained'}
                                            </span>
                                        </div>
                                        {hasEagle && (
                                            <div className="proficiency-item">
                                                <span className="prof-label">{language === 'it' ? 'Percezione' : 'Perception'}:</span>
                                                <span className="prof-value">
                                                    {language === 'it' ? 'Maestro' : 'Master'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {deeds.length > 0 && (
                                    <div className="deeds-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Imprese Accessibili' : 'Accessible Deeds'}
                                        </h3>
                                        <ul>
                                            {deeds.map((deed, idx) => (
                                                <li key={idx} className="deed-item">
                                                    <strong>{ln(deed)}</strong>
                                                    <span className="deed-source">
                                                        ({language === 'it' ? 'Livello' : 'Level'} {deed.level})
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </>
                        )}

                        {!hasDedication && (
                            <div className="no-dedication">
                                <p>
                                    {language === 'it'
                                        ? 'Non hai preso il talento Dedizione del Pistolero. Prendi quel talento per sbloccare le abilità dell\'archetipo.'
                                        : 'You have not taken the Gunslinger Dedication feat. Take that feat to unlock archetype abilities.'
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Way Tab */}
                {activeTab === 'way' && (
                    <div className="way-selection">
                        <h2 className="section-title">
                            {language === 'it' ? 'Selezione Via' : 'Way Selection'}
                        </h2>

                        {hasDedication ? (
                            <>
                                {way && (
                                    <div className="current-way">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Via Selezionata' : 'Selected Way'}
                                        </h3>
                                        <div className="way-card selected">
                                            <h4 className="way-name">{ln(way)}</h4>
                                            <p className="way-skill">{language === 'it' ? way.skillIt || way.skill : capitalizeFirst(way.skill)}</p>
                                            <p className="way-desc">{ld(way)}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="all-ways">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Tutte le Vie' : 'All Ways'}
                                    </h3>
                                    <div className="way-grid">
                                        {allWays.map(w => (
                                            <div
                                                key={w.id}
                                                className={`way-card ${way?.id === w.id ? 'selected' : ''}`}
                                            >
                                                <h4 className="way-name">{ln(w)}</h4>
                                                <p className="way-skill">{language === 'it' ? w.skillIt || w.skill : capitalizeFirst(w.skill)}</p>
                                                <p className="way-desc">{ld(w)}</p>
                                                <p className="way-deeds">
                                                    <small>{language === 'it' ? 'Impresa:' : 'Deed:'} {deedLabel(w.initialDeed)}</small>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione del Pistolero per selezionare una Via.'
                                    : 'You must take the Gunslinger Dedication feat first to select a Way.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Deeds Tab */}
                {activeTab === 'deeds' && (
                    <div className="deeds-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Imprese Archetipo' : 'Archetype Deeds'}
                            <span className="deed-count">({deeds.length})</span>
                        </h2>

                        {deeds.length > 0 ? (
                            <div className="deed-list">
                                {deeds.map((deed, idx) => (
                                    <div key={idx} className="deed-card">
                                        <div className="deed-header">
                                            <h4 className="deed-name">{ln(deed)}</h4>
                                            <span className="deed-level">{language === 'it' ? 'Livello' : 'Level'} {deed.level}</span>
                                        </div>
                                        <p className="deed-source">
                                            {language === 'it' ? 'Talento:' : 'Feat:'} {featBySlug(deed.sourceFeat)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-deeds">
                                {language === 'it'
                                    ? `Nessuna impresa dell'archetipo Pistolero ottenuta. Prendi i talenti ${fn('Slinger\'s Readiness')} (Livello 6) o ${fn('Practiced Reloads')} (Livello 10) per ottenere delle imprese.`
                                    : 'No Gunslinger archetype deeds obtained. Take Slinger\'s Readiness (Level 6) or Practiced Reloads (Level 10) feats to gain deeds.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Archetipo Pistolero' : 'Gunslinger Archetype Feats'}
                            <span className="feat-count">({archetypeFeatCount})</span>
                        </h2>

                        {archetypeFeatCount > 0 ? (
                            <div className="feat-list">
                                {hasDedication && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Gunslinger Dedication')}</h4>
                                            <span className="feat-level">{t('character.level')} 2</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Eccelli con armi da fuoco e balestre, trattando le armi marziali come semplici. Diventi addestrato nella CD del Pistolero e scegli una Via.'
                                                : 'Excel with firearms and crossbows, treating martial weapons as simple. Become trained in Gunslinger DC and choose a Way.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasBasic && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Basic Shooting')}</h4>
                                            <span className="feat-level">{t('character.level')} 4</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un talento Pistolero di 1° o 2° livello.'
                                                : 'Gain a 1st- or 2nd-level Gunslinger feat.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasAdvanced && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Advanced Shooting')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un talento Pistolero. Il tuo livello Pistolero è pari alla metà del tuo livello.'
                                                : 'Gain a Gunslinger feat. Your Gunslinger level equals half your level.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasReadiness && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Slinger\'s Readiness')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? "Ottieni l'impresa iniziale della Via selezionata con Dedizione del Pistolero."
                                                : 'Gain the initial deed for the way you selected with Gunslinger Dedication.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasReloads && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Practiced Reloads')}</h4>
                                            <span className="feat-level">{t('character.level')} 10</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni la Ricarica del Frombolieri per la Via selezionata.'
                                                : 'Gain Slinger\'s Reload for the way you selected.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasFirearmFam && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Advanced Firearm Familiarity')}</h4>
                                            <span className="feat-level">{t('character.level')} 12</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Tratti le armi da fuoco avanzate come marziali. Ottieni accesso a tutte le armi da fuoco non comuni.'
                                                : 'Treat advanced firearms as martial. Gain access to all uncommon firearms.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasEagle && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Eagle Eye')}</h4>
                                            <span className="feat-level">{t('character.level')} 12</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Diventi maestro in Percezione.'
                                                : 'Become a master in Perception.'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento archetipo Pistolero selezionato.'
                                    : 'No Gunslinger archetype feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
