import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Swashbuckler Archetype Management Modal
 * Provides UI for managing Swashbuckler archetype dedication feats
 * For characters who have taken Swashbuckler Dedication but are not Swashbuckler class
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName, capitalizeFirst, useLocalizedDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import '../../styles/swashbuckler-archetype-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { getFeatById } from '../../data';
import { getBravadoOrFeatName } from '../../utils/swashbucklerDisplay';
import {
    getArchetypeStyle,
    getArchetypeSummary,
    archetypeGainPanache,
    archetypeLosePanache,
    hasSwashbucklerDedication,
    hasSwashbucklersSpeed,
    getAvailableBravadoActions,
    getArchetypeFeatList,
} from '../../utils/swashbucklerArchetype';
import { RichDescription } from '../common/RichDescription';
import { SWASHBUCKLER_STYLES, type SwashbucklerStyle } from '../../utils/swashbucklerPanache';

interface SwashbucklerArchetypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'style' | 'panache' | 'feats';

export const SwashbucklerArchetypeModal: React.FC<SwashbucklerArchetypeModalProps> = ({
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
    const style = useMemo(() => getArchetypeStyle(character), [character]);
    const summary = useMemo(() => getArchetypeSummary(character), [character]);

    // Check for archetype feats
    const hasDedication = useMemo(() => hasSwashbucklerDedication(character), [character]);
    const hasSpeed = useMemo(() => hasSwashbucklersSpeed(character), [character]);

    // Archetype feats taken, plus the class feats obtained through them
    const archetypeFeats = useMemo(() => getArchetypeFeatList(character), [character]);
    const archetypeFeatCount = archetypeFeats.length;

    // Short summaries for some feats; every other card shows the text of the loaded feat
    const featSummaries: Record<string, string> = {
        'swashbuckler-dedication': language === 'it'
            ? 'Scegli uno stile spadaccino. Ottieni il privilegio di classe Panache. Diventi addestrato nell\'abilità associata al tuo stile o in un\'abilità a tua scelta.'
            : 'Choose a swashbuckler style. You gain the Panache class feature. Become trained in your style\'s associated skill or a skill of your choice.',
        'swashbuckler\'s-riposte': language === 'it'
            ? 'Ottieni la reazione Risposta Opportuna.'
            : 'Gain the Opportune Riposte reaction.',
        'swashbuckler\'s-speed': language === 'it'
            ? 'Aumenti della Velocità: +3 m quando hai Panache, +1,5 m quando non ce l\'hai.'
            : 'Speed increases: +10 feet when you have panache, +5 feet when you don\'t.',
    };

    // All styles for selection
    const allStyles = useMemo(() => {
        return (Object.keys(SWASHBUCKLER_STYLES) as SwashbucklerStyle[]).map(key => SWASHBUCKLER_STYLES[key]);
    }, []);

    // Get available bravado actions
    const bravadoActions = useMemo(() => getAvailableBravadoActions(character), [character]);

    // Failed bravado check (not critical): panache only until the end of your next turn
    const [failedCheck, setFailedCheck] = useState(false);

    const handleGainPanache = () => {
        const updated = archetypeGainPanache(character, 'manual', failedCheck ? 'end-of-next-turn' : 'encounter');
        onCharacterUpdate(updated);
    };

    // Handle lose panache
    const handleLosePanache = () => {
        const updated = archetypeLosePanache(character);
        onCharacterUpdate(updated);
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Archetipo Spadaccino' : 'Swashbuckler Archetype'}
            subtitle={
                activeTab === 'overview'
                    ? (hasDedication
                        ? language === 'it' ? 'Dedizione acquisita' : 'Dedication Taken'
                        : language === 'it' ? 'Nessuna dedizione' : 'No Dedication')
                    : activeTab === 'style'
                        ? language === 'it' ? 'Stile e azioni con Spavalderia' : 'Style & Bravado Actions'
                        : activeTab === 'panache'
                            ? language === 'it' ? 'Panache' : 'Panache'
                            : `${language === 'it' ? 'Talenti dell\'archetipo' : 'Archetype Feats'} (${archetypeFeatCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="swashbuckler-archetype-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['swashbuckler-dedication']} />
                {/* Tab Navigation */}
                <div className="swashbuckler-archetype-tabs">
                    <button
                        className={`swashbuckler-archetype-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`swashbuckler-archetype-tab ${activeTab === 'style' ? 'active' : ''}`}
                        onClick={() => setActiveTab('style')}
                    >
                        <Icon name="masks" /> {language === 'it' ? 'Stile' : 'Style'}
                        {style && <span className="badge">({ln(style)})</span>}
                    </button>
                    <button
                        className={`swashbuckler-archetype-tab ${activeTab === 'panache' ? 'active' : ''}`}
                        onClick={() => setActiveTab('panache')}
                    >
                        <Icon name="panache" /> {language === 'it' ? 'Panache' : 'Panache'}
                        {summary.panache.hasPanache && <span className="badge active"><Icon name="check" /></span>}
                    </button>
                    <button
                        className={`swashbuckler-archetype-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Archetipo Spadaccino' : 'Swashbuckler Archetype'}
                        </h2>
                        <p className="archetype-description">
                            {language === 'it'
                                ? 'L\'archetipo Spadaccino permette ai personaggi di combinare grazia e carisma in combattimento, usando lo stile e il panache per sopraffare gli avversari.'
                                : 'The Swashbuckler archetype allows characters to combine grace and charisma in combat, using style and panache to outwit opponents.'
                            }
                        </p>

                        {hasDedication && (
                            <>
                                {style && (
                                    <div className="style-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Il tuo stile' : 'Your Style'}: {ln(style)}
                                        </h3>
                                        <p className="style-description">{ld(style)}</p>
                                        <div className="style-details">
                                            <div className="style-skill">
                                                <h5>{language === 'it' ? 'Abilità' : 'Skill'}:</h5>
                                                <span className="style-skill-name">{language === 'it' ? style.skillIt || style.skill : capitalizeFirst(style.skill)}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {hasSpeed && summary.bonuses.speedBonus > 0 && (
                                    <div className="bonus-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Bonus attivi' : 'Active Bonuses'}
                                        </h3>
                                        <div className="bonus-grid">
                                            <div className="bonus-item">
                                                <span className="bonus-label">{language === 'it' ? 'Velocità' : 'Speed'}:</span>
                                                <span className="bonus-value">+{formatDistance(summary.bonuses.speedBonus, language)}</span>
                                                <small>({summary.panache.hasPanache
                                                    ? language === 'it' ? 'con Panache' : 'with Panache'
                                                    : language === 'it' ? 'senza Panache' : 'without Panache'
                                                })</small>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="feats-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Talenti dell\'archetipo' : 'Archetype Feats'}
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
                                        ? 'Non hai preso il talento Dedizione dello Spadaccino. Prendi quel talento per sbloccare le abilità dell\'archetipo.'
                                        : 'You have not taken the Swashbuckler Dedication feat. Take that feat to unlock archetype abilities.'
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Style Tab */}
                {activeTab === 'style' && (
                    <div className="style-selection">
                        <h2 className="section-title">
                            {language === 'it' ? 'Scelta dello stile' : 'Style Selection'}
                        </h2>

                        {hasDedication ? (
                            <>
                                {style && (
                                    <div className="current-style">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Stile scelto' : 'Selected Style'}
                                        </h3>
                                        <div className="style-card selected">
                                            <h4 className="style-name">{ln(style)}</h4>
                                            <p className="style-skill">{language === 'it' ? style.skillIt || style.skill : capitalizeFirst(style.skill)}</p>
                                            <p className="style-desc">{ld(style)}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="all-styles">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Tutti gli stili' : 'All Styles'}
                                    </h3>
                                    <div className="style-grid">
                                        {allStyles.map(s => (
                                            <div
                                                key={s.id}
                                                className={`style-card ${style?.id === s.id ? 'selected' : ''}`}
                                            >
                                                <h4 className="style-name">{ln(s)}</h4>
                                                <p className="style-skill">{language === 'it' ? s.skillIt || s.skill : capitalizeFirst(s.skill)}</p>
                                                <p className="style-desc">{ld(s)}</p>
                                                <p className="style-bravado">
                                                    <small>{language === 'it' ? 'Azioni con Spavalderia:' : 'Bravado Actions:'} {s.bravadoActions.map(a => getBravadoOrFeatName(a, language === 'it' ? 'it' : 'en')).join(', ')}</small>
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {bravadoActions.length > 0 && (
                                    <div className="bravado-actions">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Azioni con Spavalderia' : 'Bravado Actions'}
                                        </h3>
                                        <ul>
                                            {bravadoActions.map((action, idx) => (
                                                <li key={idx} className="bravado-action">{getBravadoOrFeatName(action, language === 'it' ? 'it' : 'en')}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione dello Spadaccino per selezionare uno Stile.'
                                    : 'You must take the Swashbuckler Dedication feat first to select a Style.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Panache Tab */}
                {activeTab === 'panache' && (
                    <div className="panache-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Panache' : 'Panache'}
                        </h2>

                        {hasDedication ? (
                            <>
                                <div className="panache-status">
                                    <div className={`panache-indicator ${summary.panache.hasPanache ? 'active' : 'inactive'}`}>
                                        {summary.panache.hasPanache ? <Icon name="panache" /> : <Icon name="empty" />}
                                    </div>
                                    <p>
                                        {summary.panache.hasPanache
                                            ? language === 'it' ? 'Hai Panache!' : 'You have Panache!'
                                            : language === 'it' ? 'Non hai Panache' : 'You don\'t have Panache'
                                        }
                                    </p>
                                </div>

                                <div className="panache-actions">
                                    <h3 className="subsection-title">
                                        {t('swashbuckler.managePanache')}
                                    </h3>
                                    <label>
                                        <input type="checkbox" checked={failedCheck} onChange={e => setFailedCheck(e.target.checked)} /> {t('swashbuckler.panacheFailed')}
                                    </label>
                                    <div className="test-buttons">
                                        <button
                                            className="btn-secondary"
                                            onClick={handleGainPanache}
                                            disabled={summary.panache.hasPanache && character.swashbucklerPanache?.turnsRemaining === undefined}
                                        >
                                            {language === 'it' ? 'Ottieni Panache' : 'Gain Panache'}
                                        </button>
                                        <button
                                            className="btn-secondary"
                                            onClick={handleLosePanache}
                                            disabled={!summary.panache.hasPanache}
                                        >
                                            {language === 'it' ? 'Perdi Panache' : 'Lose Panache'}
                                        </button>
                                    </div>
                                </div>

                                <div className="panache-info">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Cos\'è Panache?' : 'What is Panache?'}
                                    </h3>
                                    <p>
                                        {language === 'it'
                                            ? 'Panache è la risorsa principale dello Spadaccino. Guadagni Panache riuscendo nelle azioni di spavalderia del tuo stile, e la spendi per usare abilità speciali come i Finalizzatori.'
                                            : 'Panache is the Swashbuckler\'s primary resource. You gain panache by succeeding at your style\'s bravado actions, and spend it on special abilities like finishers.'
                                        }
                                    </p>
                                    <p>{t('swashbuckler.panacheDuration')}</p>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione dello Spadaccino per usare Panache.'
                                    : 'You must take the Swashbuckler Dedication feat first to use Panache.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti dell\'archetipo Spadaccino' : 'Swashbuckler Archetype Feats'}
                            <span className="feat-count">({archetypeFeatCount})</span>
                        </h2>

                        {archetypeFeatCount > 0 ? (
                            <div className="feat-list">
                                {archetypeFeats.map((feat, idx) => (
                                    <div key={`${feat.id}-${idx}`} className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn(feat.name)}</h4>
                                            <span className="feat-level">{t('character.level')} {feat.level}</span>
                                        </div>
                                        {featSummaries[feat.id]
                                            ? <p className="feat-description">{featSummaries[feat.id]}</p>
                                            : <RichDescription className="feat-description" language={language} featLevel={feat.level} characterLevel={character.level} html={ld(getFeatById(feat.id) ?? feat)} />}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento archetipo Spadaccino selezionato.'
                                    : 'No Swashbuckler archetype feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
