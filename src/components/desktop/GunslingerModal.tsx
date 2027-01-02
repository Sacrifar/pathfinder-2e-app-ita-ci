/**
 * Gunslinger Class Management Modal
 * Provides UI for managing way, deeds, and Gunslinger-specific features
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import '../../styles/gunslinger-modal.css';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { getContentNameIt } from '../../data/translations';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getGunslingerWay,
    GUNSLINGER_WAYS,
    GunslingerWay,
} from '../../utils/gunslingerWay';
import {
    getGunslingerFeats,
} from '../../utils/gunslingerSimpleFeats';

interface GunslingerModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'way' | 'feats';

export const GunslingerModal: React.FC<GunslingerModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { language, t } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    // Deed / Slinger's reload names: Italian from the action/feat dictionaries, English otherwise
    const deedLabel = (name: string): string => language === 'it' ? (getContentNameIt('action', name) || getContentNameIt('feat', name) || name) : name;

    type Way = typeof GUNSLINGER_WAYS[GunslingerWay];
    const wayName = (w: Way) => language === 'it' ? w.nameIt || w.name : w.name;
    const wayDescription = (w: Way) => language === 'it' ? w.descriptionIt || w.description : w.description;
    const waySkill = (w: Way, selected?: Character['pistoleroSkill']) => {
        if (w.id === 'pistolero') return selected ? t(`effects.choiceValue.${selected}`) : t('gunslinger.pistoleroSkillNone');
        return language === 'it' ? w.skillIt : w.skill[0].toUpperCase() + w.skill.slice(1);
    };

    // Get way info
    const way = useMemo(() => getGunslingerWay(character), [character]);
    const allWays = useMemo(() => {
        return (Object.keys(GUNSLINGER_WAYS) as GunslingerWay[]).map(key => GUNSLINGER_WAYS[key]);
    }, []);

    // Get feat info
    const gunslingerFeats = useMemo(() => getGunslingerFeats(character), [character]);
    const featCount = gunslingerFeats.length;

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Tiratore' : 'Gunslinger Management'}
            subtitle={
                activeTab === 'overview'
                    ? (way
                        ? wayName(way)
                        : language === 'it' ? 'Seleziona Via' : 'Select Way')
                    : activeTab === 'way'
                        ? language === 'it' ? 'Via & Imprese' : 'Way & Deeds'
                        : `${language === 'it' ? 'Talenti Tiratore' : 'Gunslinger Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="gunslinger-modal-content">
                {/* Tab Navigation */}
                <div className="gunslinger-tabs">
                    <button
                        className={`gunslinger-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`gunslinger-tab ${activeTab === 'way' ? 'active' : ''}`}
                        onClick={() => setActiveTab('way')}
                    >
                        <Icon name="target" /> {language === 'it' ? 'Via' : 'Way'}
                        {way && <span className="badge">({wayName(way)})</span>}
                    </button>
                    <button
                        className={`gunslinger-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Tiratore' : 'Gunslinger'}
                        </h2>
                        <p className="class-description">
                            {t('gunslinger.introduction')}
                        </p>

                        {way && (
                            <div className="way-display">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Tua Via' : 'Your Way'}: {wayName(way)}
                                </h3>
                                <p className="way-description">{wayDescription(way)}</p>
                                <div className="way-details">
                                    <div className="way-skill">
                                        <h5>{language === 'it' ? 'Abilità' : 'Skill'}:</h5>
                                        <span className="way-skill-name">{waySkill(way, character.pistoleroSkill)}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="precision-damage-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Precisione del Tiratore' : 'Slinger\'s Precision'}
                            </h3>
                            <p className="precision-note">
                                {language === 'it'
                                    ? 'Con balestre non a ripetizione: +2 danni di precisione (+3 con Leggenda del Tiratore). Con armi da fuoco non a ripetizione: +1d4 danni di precisione (1d6 con Leggenda del Tiratore). Applicato automaticamente ai danni dell\'arma.'
                                    : 'Non-repeating crossbows: +2 precision damage (+3 with Gunslinging Legend). Non-repeating firearms: +1d4 precision damage (1d6 with Gunslinging Legend). Applied automatically to weapon damage.'
                                }
                            </p>
                        </div>
                    </div>
                )}

                {/* Way Tab */}
                {activeTab === 'way' && (
                    <div className="way-details">
                        <h2 className="section-title">
                            {language === 'it' ? 'Dettagli Via' : 'Way Details'}
                        </h2>
                        {way ? (
                            <>
                                <p className="way-description-full">{wayDescription(way)}</p>

                                <div className="way-benefits">
                                    <div className="way-skill">
                                        <h5>{language === 'it' ? 'Abilità Addestrata' : 'Trained Skill'}:</h5>
                                        {way.id === 'pistolero' ? (
                                            <select
                                                value={character.pistoleroSkill || ''}
                                                onChange={e => onCharacterUpdate(recalculateCharacter({
                                                    ...character,
                                                    pistoleroSkill: (e.target.value || undefined) as Character['pistoleroSkill'],
                                                }))}
                                            >
                                                <option value="">{t('gunslinger.pistoleroSkillNone')}</option>
                                                <option value="deception">{t('effects.choiceValue.deception')}</option>
                                                <option value="intimidation">{t('effects.choiceValue.intimidation')}</option>
                                            </select>
                                        ) : (
                                            <span className="way-skill-name">{waySkill(way, character.pistoleroSkill)}</span>
                                        )}
                                    </div>

                                    <div className="way-deeds">
                                        <h5>{language === 'it' ? 'Imprese' : 'Deeds'}:</h5>
                                        <ul>
                                            {[
                                                { label: language === 'it' ? 'Ricarica del Tiratore' : "Slinger's Reload", name: way.slingersReload, level: 1 },
                                                { label: language === 'it' ? 'Impresa iniziale' : 'Initial Deed', name: way.initialDeed, level: 1 },
                                                { label: language === 'it' ? 'Impresa avanzata' : 'Advanced Deed', name: way.advancedDeed, level: 9 },
                                                { label: language === 'it' ? 'Impresa maggiore' : 'Greater Deed', name: way.greaterDeed, level: 15 },
                                            ].map(d => {
                                                const unlocked = character.level >= d.level;
                                                return (
                                                    <li key={d.label} style={unlocked ? undefined : { opacity: 0.5 }}>
                                                        <strong>{d.label} ({t('ui.levelAbbr')} {d.level}):</strong> <span className="deed-name">{deedLabel(d.name)}</span>
                                                        {!unlocked && <em> — {t('gunslinger.deedLocked')}</em>}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                        <p className="precision-note">{t('gunslinger.deedsTableNote')}</p>
                                        {way.id === 'spellshot' && <p className="precision-note">{t('gunslinger.energyShotNote')}</p>}
                                    </div>
                                </div>

                            </>
                        ) : (
                            <p className="no-way">
                                {language === 'it'
                                    ? 'Nessuna via selezionata. Seleziona una Via dalle opzioni della specializzazione della classe.'
                                    : 'No way selected. Select a way from the class specialization options.'
                                }
                            </p>
                        )}

                        <div className="all-ways">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Tutte le Vie' : 'All Ways'}
                            </h3>
                            <div className="way-grid">
                                {allWays.map(w => (
                                    <div key={w.id} className={`way-card ${way?.id === w.id ? 'selected' : ''}`}>
                                        <h4 className="way-name">{wayName(w)}</h4>
                                        <p className="way-skill">{waySkill(w)}</p>
                                        <p className="way-desc">{wayDescription(w)}</p>
                                        <p className="way-deeds">
                                            <small>{language === 'it' ? 'Impresa' : 'Deed'}: {deedLabel(w.initialDeed)}</small>
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Tiratore' : 'Gunslinger Feats'}
                            <span className="feat-count">({featCount})</span>
                        </h2>

                        {featCount > 0 ? (
                            <div className="feat-grid">
                                {gunslingerFeats.map((featId, i) => (
                                    <div key={`${featId}-${i}`} className="feat-card">
                                        <span className="feat-name">{getFeatDisplayName(featId, language)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento Tiratore selezionato.'
                                    : 'No Gunslinger feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
