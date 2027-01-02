/**
 * Swashbuckler Class Management Modal
 * Provides UI for managing style, panache state, and Swashbuckler-specific features
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { capitalizeFirst, useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import '../../styles/swashbuckler-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getSwashbucklerStyle,
    hasPanache,
    getPanacheStatus,
    SWASHBUCKLER_STYLES,
    SwashbucklerStyle,
    gainPanache,
    losePanache,
    getPreciseStrikeDamage,
    getPreciseStrikeFinisherDice,
    getExemplaryFinisherEffect,
} from '../../utils/swashbucklerPanache';
import {
    getSwashbucklerFeats,
} from '../../utils/swashbucklerSimpleFeats';
import { getActionDisplayName, getBravadoOrFeatName } from '../../utils/swashbucklerDisplay';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { STYLISH_TRICKS_LEVELS, getStylishTricksSkills, setStylishTricksIncrease } from '../../utils/swashbucklerStylishTricks';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { skills as skillData } from '../../data/skills';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { applyRevitalizingFinisher, getRevitalizingFinisherTempHp, getVivaciousBravadoTempHp, hasSwashbucklerFeat } from '../../utils/swashbucklerStrike';
import { grantTimedTempHp } from '../../utils/tempHpFromEffect';

interface SwashbucklerModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'style' | 'panache' | 'feats';

export const SwashbucklerModal: React.FC<SwashbucklerModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const ld = useLocalizedDescription();
    const skillName = (s: typeof SWASHBUCKLER_STYLES[SwashbucklerStyle]) => language === 'it' ? s.skillIt : capitalizeFirst(s.skill);
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get style info
    const style = useMemo(() => getSwashbucklerStyle(character), [character]);
    const allStyles = useMemo(() => {
        return (Object.keys(SWASHBUCKLER_STYLES) as SwashbucklerStyle[]).map(key => SWASHBUCKLER_STYLES[key]);
    }, []);

    // Get panache info
    const panacheStatus = useMemo(() => getPanacheStatus(character), [character]);
    const hasPanacheActive = useMemo(() => hasPanache(character), [character]);

    // Get precise strike info
    const preciseStrikeDamage = useMemo(() => getPreciseStrikeDamage(character), [character]);
    const preciseStrikeFinisherDice = useMemo(() => getPreciseStrikeFinisherDice(character), [character]);
    const exemplaryFinisherEffect = useMemo(() => getExemplaryFinisherEffect(character, language === 'it' ? 'it' : 'en'), [character, language]);

    // Get feat info
    const swashbucklerFeats = useMemo(() => getSwashbucklerFeats(character), [character]);
    const featCount = swashbucklerFeats.length;

    // Failed bravado check (not critical): panache only until the end of your next turn
    const [failedCheck, setFailedCheck] = useState(false);

    const handleGainPanache = (source: string) => {
        const updates = gainPanache(character, source, failedCheck ? 'end-of-next-turn' : 'encounter');
        onCharacterUpdate({ ...character, ...updates });
    };

    const handleLosePanache = () => {
        const updates = losePanache(character);
        onCharacterUpdate({ ...character, ...updates });
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Spadaccino' : 'Swashbuckler Management'}
            subtitle={
                activeTab === 'overview'
                    ? (style
                        ? ln(style)
                        : language === 'it' ? 'Seleziona lo stile' : 'Select Style')
                    : activeTab === 'style'
                        ? language === 'it' ? 'Stile e abilità' : 'Style & Abilities'
                        : activeTab === 'panache'
                            ? language === 'it' ? 'Stato del Panache' : 'Panache State'
                            : `${language === 'it' ? 'Talenti dello Spadaccino' : 'Swashbuckler Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="swashbuckler-modal-content">
                {/* Tab Navigation */}
                <div className="swashbuckler-tabs">
                    <button
                        className={`swashbuckler-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`swashbuckler-tab ${activeTab === 'style' ? 'active' : ''}`}
                        onClick={() => setActiveTab('style')}
                    >
                        <Icon name="masks" /> {language === 'it' ? 'Stile' : 'Style'}
                        {style && <span className="badge">({ln(style)})</span>}
                    </button>
                    <button
                        className={`swashbuckler-tab ${activeTab === 'panache' ? 'active' : ''}`}
                        onClick={() => setActiveTab('panache')}
                    >
                        <Icon name="panache" /> {language === 'it' ? 'Panache' : 'Panache'}
                        {hasPanacheActive && <span className="badge active"><Icon name="check" /></span>}
                    </button>
                    <button
                        className={`swashbuckler-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Spadaccino' : 'Swashbuckler'}
                        </h2>
                        <p className="class-description">
                            {language === 'it'
                                ? 'Molti guerrieri si affidano alla forza bruta, armature pesanti o armi ingombranti. Per te, il combattimento è una danza in cui ti muovi tra i nemici con stile e grazia. Sfrecci con eleganza tra i combattenti e infliggi colpi mortali con un gesto del polso e un lampo di lama.'
                                : 'Many warriors rely on brute force, weighty armor, or cumbersome weapons. For you, battle is a dance where you move among foes with style and grace. You dart among combatants with flair and land powerful finishing moves with a flick of the wrist and a flash of the blade.'
                            }
                        </p>

                        {style && (
                            <div className="style-display">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Il tuo stile' : 'Your Style'}: {ln(style)}
                                </h3>
                                <p className="style-description">{ld(style)}</p>
                                <div className="style-details">
                                    <div className="style-skill">
                                        <h5>{language === 'it' ? 'Abilità' : 'Skill'}:</h5>
                                        <span className="style-skill-name">{skillName(style)}</span>
                                    </div>
                                    <div className="style-bravado">
                                        <h5>{language === 'it' ? 'Azioni con Spavalderia' : 'Bravado Actions'}:</h5>
                                        <ul>
                                            {style.bravadoActions.map(action => (
                                                <li key={action}>{getBravadoOrFeatName(action, language)}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="precise-strike-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Colpo Preciso' : 'Precise Strike'}
                            </h3>
                            <p>
                                {language === 'it' ? 'Danno extra' : 'Extra Damage'}: +{preciseStrikeDamage} {language === 'it' ? 'precisione' : 'precision'}
                            </p>
                            <p>
                                {language === 'it' ? 'Danno del Finalizzatore' : 'Finisher Damage'}: {preciseStrikeFinisherDice}d6 {language === 'it' ? 'precisione' : 'precision'}
                            </p>
                        </div>

                        {exemplaryFinisherEffect && (
                            <div className="exemplary-finisher-display">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Finalizzatore Esemplare' : 'Exemplary Finisher'}
                                </h3>
                                <p>{exemplaryFinisherEffect}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Style Tab */}
                {activeTab === 'style' && (
                    <div className="style-details">
                        <h2 className="section-title">
                            {language === 'it' ? 'Dettagli dello stile' : 'Style Details'}
                        </h2>
                        {style ? (
                            <>
                                <p className="style-description-full">{ld(style)}</p>

                                <div className="style-benefits">
                                    <div className="style-skill">
                                        <h5>{language === 'it' ? 'Abilità addestrata' : 'Trained Skill'}:</h5>
                                        <span className="style-skill-name">{skillName(style)}</span>
                                    </div>

                                    {style.grantedFeat && (
                                        <div className="style-feat">
                                            <h5>{language === 'it' ? 'Talento gratuito' : 'Granted Feat'}:</h5>
                                            <span>{getFeatDisplayName(style.grantedFeat, language)}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="style-bravado-actions">
                                    <h5>{language === 'it' ? 'Azioni con Spavalderia' : 'Bravado Actions'}:</h5>
                                    <ul>
                                        {style.bravadoActions.map(action => (
                                            <li key={action}>{getBravadoOrFeatName(action, language)}</li>
                                        ))}
                                    </ul>
                                    <p className="style-note">
                                        {language === 'it'
                                            ? 'Queste azioni guadagnano il tratto Spavalderia quando le usi. Se riesci, guadagni Panache!'
                                            : 'These actions gain the Bravado trait when you use them. If you succeed, you gain Panache!'
                                        }
                                    </p>
                                </div>
                            </>
                        ) : (
                            <p className="no-style">
                                {language === 'it'
                                    ? 'Nessuno stile selezionato. Seleziona uno stile dalle opzioni della classe.'
                                    : 'No style selected. Select a style from your class options.'
                                }
                            </p>
                        )}

                        {/* Stylish Tricks: extra skill increase at 3rd / 7th / 15th level, only Acrobatics or the style skill */}
                        {character.level >= STYLISH_TRICKS_LEVELS[0] && (
                            <div className="stylish-tricks">
                                <h3 className="subsection-title">
                                    {ln({ name: 'Stylish Tricks', nameIt: getClassFeatureNameIt('Stylish Tricks') })}: {t('swashbuckler.extraIncreases')}
                                </h3>
                                {STYLISH_TRICKS_LEVELS.map((lvl, i) => character.level >= lvl && (
                                    <label key={lvl} className="stylish-tricks-choice">
                                        <span>{`${language === 'it' ? 'Livello' : 'Level'} ${lvl}`}</span>
                                        <select
                                            value={character.swashbucklerStylishTricks?.[i] ?? ''}
                                            onChange={e => onCharacterUpdate(recalculateCharacter(setStylishTricksIncrease(character, i as 0 | 1 | 2, e.target.value || undefined)))}
                                        >
                                            <option value="">{language === 'it' ? 'Nessuno' : 'None'}</option>
                                            {getStylishTricksSkills(character).map(sk => (
                                                <option key={sk} value={sk}>{language === 'it' ? skillData.find(x => x.name === sk)?.nameIt ?? sk : sk}</option>
                                            ))}
                                        </select>
                                    </label>
                                ))}
                            </div>
                        )}

                        <div className="all-styles">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Tutti gli stili' : 'All Styles'}
                            </h3>
                            <div className="style-grid">
                                {allStyles.map(s => (
                                    <div key={s.id} className={`style-card ${style?.id === s.id ? 'selected' : ''}`}>
                                        <h4 className="style-name">{ln(s)}</h4>
                                        <p className="style-skill">{skillName(s)}</p>
                                        <p className="style-desc">{ld(s)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Panache Tab */}
                {activeTab === 'panache' && (
                    <div className="panache-state">
                        <h2 className="section-title">
                            {language === 'it' ? 'Stato del Panache' : 'Panache State'}
                        </h2>

                        <div className={`panache-status ${hasPanacheActive ? 'active' : ''}`}>
                            {hasPanacheActive ? (
                                <div className="panache-active">
                                    <h3 className="panache-title">
                                        <Icon name="check" /> {language === 'it' ? 'Hai Panache!' : 'You Have Panache!'}
                                    </h3>
                                    {panacheStatus.source && panacheStatus.source !== 'manual' && (
                                        <p>
                                            {language === 'it' ? 'Fonte' : 'Source'}: {getActionDisplayName(panacheStatus.source, language)}
                                        </p>
                                    )}
                                    {panacheStatus.timeRemaining && (
                                        <p>
                                            {language === 'it' ? 'Tempo rimanente' : 'Time Remaining'}: {panacheStatus.timeRemaining}
                                        </p>
                                    )}
                                    <button className="btn-secondary" onClick={handleLosePanache}>
                                        {language === 'it' ? 'Usa un Finalizzatore (perdi il Panache)' : 'Use Finisher (Lose Panache)'}
                                    </button>
                                </div>
                            ) : (
                                <div className="panache-inactive">
                                    <h3 className="panache-title">
                                        <Icon name="negative" /> {language === 'it' ? 'Non hai Panache' : 'No Panache'}
                                    </h3>
                                    <p className="panache-hint">
                                        {language === 'it'
                                            ? 'Guadagna Panache riuscendo in un\'azione con Spavalderia!'
                                            : 'Gain Panache by succeeding on a Bravado action!'
                                        }
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="panache-actions">
                            <h3 className="subsection-title">
                                {t('swashbuckler.managePanache')}
                            </h3>
                            <label>
                                <input type="checkbox" checked={failedCheck} onChange={e => setFailedCheck(e.target.checked)} /> {t('swashbuckler.panacheFailed')}
                            </label>
                            <div className="action-buttons">
                                <button
                                    className="btn-primary"
                                    onClick={() => handleGainPanache('tumble-through')}
                                >
                                    {getActionDisplayName('tumble-through', language)}
                                </button>
                                {style?.bravadoActions.map(action => (
                                    <button
                                        key={action}
                                        className="btn-primary"
                                        onClick={() => handleGainPanache(action)}
                                    >
                                        {getBravadoOrFeatName(action, language)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {(hasSwashbucklerFeat(character, 'vivacious-bravado') || hasSwashbucklerFeat(character, 'revitalizing-finisher')) && (
                            <div className="panache-actions">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'PF temporanei' : 'Temporary HP'}
                                </h3>
                                <div className="action-buttons">
                                    {hasSwashbucklerFeat(character, 'vivacious-bravado') && (
                                        <button className="btn-primary" onClick={() => onCharacterUpdate(grantTimedTempHp(character, getVivaciousBravadoTempHp(character), 'vivacious-bravado', 'turn-start'))}>
                                            {language === 'it'
                                                ? `Bravata Vivace: +${getVivaciousBravadoTempHp(character)} PF temp. (fino al prossimo turno)`
                                                : `Vivacious Bravado: +${getVivaciousBravadoTempHp(character)} temp HP (until your next turn)`}
                                        </button>
                                    )}
                                    {hasSwashbucklerFeat(character, 'revitalizing-finisher') && (
                                        <button className="btn-primary" onClick={() => onCharacterUpdate(applyRevitalizingFinisher(character))}>
                                            {language === 'it'
                                                ? `Finalizzatore Rivitalizzante: +${getRevitalizingFinisherTempHp(character)} PF temp.`
                                                : `Revitalizing Finisher: +${getRevitalizingFinisherTempHp(character)} temp HP`}
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="panache-info">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Informazioni sul Panache' : 'Panache Information'}
                            </h3>
                            <ul>
                                <li>
                                    {language === 'it'
                                        ? 'Guadagni Panache quando riesci in un\'azione con Spavalderia'
                                        : 'You gain Panache when you succeed at a Bravado action'
                                    }
                                </li>
                                <li>
                                    {language === 'it'
                                        ? 'Perdi Panache quando usi un Finalizzatore'
                                        : 'You lose Panache when you use a Finisher'
                                    }
                                </li>
                                <li>
                                    {t('swashbuckler.panacheDuration')}
                                </li>
                            </ul>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti dello Spadaccino' : 'Swashbuckler Feats'}
                            <span className="feat-count">({featCount})</span>
                        </h2>

                        {featCount > 0 ? (
                            <div className="feat-grid">
                                {swashbucklerFeats.map((featId, i) => (
                                    <div key={`${featId}-${i}`} className="feat-card">
                                        <span className="feat-name">{getFeatDisplayName(featId, language)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento Spadaccino selezionato.'
                                    : 'No Swashbuckler feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
