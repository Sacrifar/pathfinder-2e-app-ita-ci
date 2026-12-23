import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Thaumaturge Archetype Management Modal
 * Provides UI for managing Thaumaturge archetype dedication feats
 * For characters who have taken Thaumaturge Dedication but are not Thaumaturge class
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName, capitalizeFirst, useLocalizedDescription } from '../../hooks/useLanguage';
import '../../styles/thaumaturge-archetype-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getArchetypeImplement,
    getArchetypeSummary,
    hasThaumaturgeDedication,
    hasBasicThaumaturgy,
    hasImplementInitiate,
    getAdvancedThaumaturgyCount,
    hasMagicalKnowledge,
    hasResolute,
    getAvailableImplements,
} from '../../utils/thaumaturgeArchetype';
import { getImplementBenefitText, getImplementName } from '../../utils/thaumaturgeImplement';

interface ThaumaturgeArchetypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'implement' | 'esoterica' | 'feats';

export const ThaumaturgeArchetypeModal: React.FC<ThaumaturgeArchetypeModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const fn = useLocalizedFeatName();
    const ld = useLocalizedDescription();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get archetype state
    const implement = useMemo(() => getArchetypeImplement(character), [character]);
    const summary = useMemo(() => getArchetypeSummary(character), [character]);

    // Check for archetype feats
    const hasDedication = useMemo(() => hasThaumaturgeDedication(character), [character]);
    const hasBasic = useMemo(() => hasBasicThaumaturgy(character), [character]);
    const hasInitiate = useMemo(() => hasImplementInitiate(character), [character]);
    const advancedCount = useMemo(() => getAdvancedThaumaturgyCount(character), [character]);
    const hasMagical = useMemo(() => hasMagicalKnowledge(character), [character]);
    const hasRes = useMemo(() => hasResolute(character), [character]);

    // Count archetype feats
    const archetypeFeatCount = useMemo(() => {
        let count = 0;
        if (hasDedication) count++;
        if (hasBasic) count++;
        if (hasInitiate) count++;
        count += advancedCount;
        if (hasMagical) count++;
        if (hasRes) count++;
        return count;
    }, [hasDedication, hasBasic, hasInitiate, advancedCount, hasMagical, hasRes]);

    // All implements for selection
    const allImplements = useMemo(() => getAvailableImplements(), []);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Archetipo Taumaturgo' : 'Thaumaturge Archetype'}
            subtitle={
                activeTab === 'overview'
                    ? (hasDedication
                        ? language === 'it' ? 'Dedizione acquisita' : 'Dedication Taken'
                        : language === 'it' ? 'Nessuna Dedizione' : 'No Dedication')
                    : activeTab === 'implement'
                        ? language === 'it' ? 'Implemento' : 'Implement'
                        : activeTab === 'esoterica'
                            ? language === 'it' ? 'Esoterica' : 'Esoterica'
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
            <div className="thaumaturge-archetype-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['thaumaturge-dedication']} />
                {/* Tab Navigation */}
                <div className="thaumaturge-archetype-tabs">
                    <button
                        className={`thaumaturge-archetype-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`thaumaturge-archetype-tab ${activeTab === 'implement' ? 'active' : ''}`}
                        onClick={() => setActiveTab('implement')}
                    >
                        <Icon name="orb" /> {language === 'it' ? 'Implemento' : 'Implement'}
                        {implement && <span className="badge">({ln(implement)})</span>}
                    </button>
                    <button
                        className={`thaumaturge-archetype-tab ${activeTab === 'esoterica' ? 'active' : ''}`}
                        onClick={() => setActiveTab('esoterica')}
                    >
                        <Icon name="esoterica" /> {language === 'it' ? 'Esoterica' : 'Esoterica'}
                    </button>
                    <button
                        className={`thaumaturge-archetype-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Archetipo Taumaturgo' : 'Thaumaturge Archetype'}
                        </h2>
                        <p className="archetype-description">
                            {language === 'it'
                                ? 'L\'archetipo Taumaturgo permette ai personaggi di svelare i segreti magici attraverso l\'uso di implementi e l\'azione Intravedere la Vulnerabilità.'
                                : 'The Thaumaturge archetype allows characters to uncover magical secrets through the use of implements and the Glimpse Vulnerability action.'
                            }
                        </p>

                        {hasDedication && (
                            <>
                                {implement && (
                                    <div className="implement-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tuo Implemento' : 'Your Implement'}: {ln(implement)}
                                        </h3>
                                        <p className="implement-description">{ld(implement)}</p>
                                        <div className="implement-source">
                                            <small>{language === 'it' ? 'Fonte:' : 'Source:'} {implement.sourceIt || implement.source}</small>
                                        </div>
                                    </div>
                                )}

                                <div className="dc-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'CD del Taumaturgo' : 'Thaumaturge DC'}
                                    </h3>
                                    <div className="dc-value">{summary.glimpseVulnerabilityDC}</div>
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
                                        ? 'Non hai preso il talento Dedizione del Taumaturgo. Prendi quel talento per sbloccare le abilità dell\'archetipo.'
                                        : 'You have not taken the Thaumaturge Dedication feat. Take that feat to unlock archetype abilities.'
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Implement Tab */}
                {activeTab === 'implement' && (
                    <div className="implement-selection">
                        <h2 className="section-title">
                            {language === 'it' ? 'Selezione Implemento' : 'Implement Selection'}
                        </h2>

                        {hasDedication ? (
                            <>
                                {implement && (
                                    <div className="current-implement">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Implemento Selezionato' : 'Selected Implement'}
                                        </h3>
                                        <div className="implement-card selected">
                                            <h4 className="implement-name">{ln(implement)}</h4>
                                            <p className="implement-desc">{ld(implement)}</p>
                                            <p className="implement-type">
                                                <small>{language === 'it' ? 'Tipo:' : 'Type:'} {getImplementName(implement.implementType, language)}</small>
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="all-implements">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Tutti gli Implementi' : 'All Implements'}
                                    </h3>
                                    <div className="implement-grid">
                                        {allImplements.map(impl => (
                                            <div
                                                key={impl.id}
                                                className={`implement-card ${implement?.id === impl.id ? 'selected' : ''}`}
                                            >
                                                <h4 className="implement-name">{ln(impl)}</h4>
                                                <p className="implement-desc">{ld(impl)}</p>
                                                <p className="implement-type">
                                                    <small>{language === 'it' ? 'Tipo:' : 'Type:'} {getImplementName(impl.implementType, language)}</small>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione del Taumaturgo per selezionare un Implemento.'
                                    : 'You must take the Thaumaturge Dedication feat first to select an Implement.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Esoterica Tab */}
                {activeTab === 'esoterica' && (
                    <div className="esoterica-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Esoterica' : 'Esoterica'}
                        </h2>

                        {hasDedication ? (
                            <>
                                <div className="esoterica-description">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Cos\'è l\'Esoterica?' : 'What is Esoterica?'}
                                    </h3>
                                    <p>
                                        {language === 'it'
                                            ? 'L\'esoterica è la tua raccolta di piccoli oggetti soprannaturali. Le azioni con il tratto esoterica, come Intravedere la Vulnerabilità, richiedono che tu li abbia con te: non si consumano.'
                                            : 'Esoterica is your collection of small supernatural objects. Actions with the esoterica trait, such as Glimpse Vulnerability, require you to have them with you: they are not spent.'
                                        }
                                    </p>
                                </div>

                                {implement && hasInitiate && (
                                    <div className="implement-action">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Beneficio Iniziato' : 'Initiate Benefit'}
                                        </h3>
                                        <p>
                                            <strong>{ln(implement)}</strong>: {getImplementBenefitText(implement.id, 'initiate', language)}
                                        </p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione del Taumaturgo per usare l\'Esoterica.'
                                    : 'You must take the Thaumaturge Dedication feat first to use Esoterica.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Archetipo Taumaturgo' : 'Thaumaturge Archetype Feats'}
                            <span className="feat-count">({archetypeFeatCount})</span>
                        </h2>

                        {archetypeFeatCount > 0 ? (
                            <div className="feat-list">
                                {hasDedication && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Thaumaturge Dedication')}</h4>
                                            <span className="feat-level">{t('character.level')} 2</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Scegli un implemento. Ottieni l\'azione Intravedere la Vulnerabilità e alcuni oggetti esoterici per usare le azioni con il tratto esoterica.'
                                                : 'Choose an implement. Gain the Glimpse Vulnerability action and esoterica to use esoterica actions.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasBasic && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Basic Thaumaturgy')}</h4>
                                            <span className="feat-level">{t('character.level')} 4</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un talento taumaturgo di 1° o 2° livello.'
                                                : 'Gain a 1st- or 2nd-level thaumaturge feat.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasInitiate && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Implement Initiate')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni il beneficio iniziato del tuo implemento.'
                                                : 'Gain your implement\'s initiate benefit.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {advancedCount > 0 && Array.from({ length: advancedCount }).map((_, idx) => (
                                    <div key={idx} className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Advanced Thaumaturgy')}</h4>
                                            <span className="feat-level">{t('character.level')} 6</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Ottieni un altro talento taumaturgo.'
                                                : 'Gain another thaumaturge feat.'
                                            }
                                        </p>
                                    </div>
                                ))}
                                {hasMagical && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Magical Knowledge')}</h4>
                                            <span className="feat-level">{t('character.level')} 8</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Aumenta la competenza in Arcano/Natura/Occultismo/Religione.'
                                                : 'Increase proficiency in Arcana/Nature/Occultism/Religion.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasRes && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Resolute')}</h4>
                                            <span className="feat-level">{t('character.level')} 12</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'La tua competenza nei tiri salvezza su Volontà aumenta a maestro.'
                                                : 'Your proficiency rank for Will saves increases to master.'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento archetipo Taumaturgo selezionato.'
                                    : 'No Thaumaturge archetype feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
