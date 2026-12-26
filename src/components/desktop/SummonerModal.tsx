/**
 * Summoner Class Management Modal
 * Provides UI for managing eidolon, shared actions, and Summoner-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import { getFeatById } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { hasEvolutionFeat } from '../../utils/eidolonFeats';
import { getMasterSummonerRanks } from '../../utils/summonerSpells';
import '../../styles/summoner-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getEidolonType,
    canActTogether,
    getSharedHp,
    getEvolutionFeatCount,
    getAllEidolonTypes,
} from '../../utils/summonerEidolon';
import {
    getSummonerFeats,
} from '../../utils/summonerSimpleFeats';
import { Icon } from '../common/Icon';

interface SummonerModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'eidolon' | 'abilities' | 'feats';

export const SummonerModal: React.FC<SummonerModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { language, t } = useLanguage();
    const traditionLabel = (tr?: string) => (tr ? (t(`traditions.${tr}`) || tr) : '');
    const fn = useLocalizedFeatName();
    const featLabel = (id: string) => fn(getFeatById(id)?.name ?? id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get eidolon info
    const eidolon = useMemo(() => getEidolonType(character), [character]);
    const allEidolons = useMemo(() => getAllEidolonTypes(), []);

    // Get shared abilities info
    const sharedHp = useMemo(() => getSharedHp(character), [character]);
    const canAct = useMemo(() => canActTogether(character), [character]);
    const evolutionCount = useMemo(() => getEvolutionFeatCount(character), [character]);

    // Get feat info
    const summonerFeats = useMemo(() => getSummonerFeats(character), [character]);
    const featCount = summonerFeats.length;

    const masterRanks = getMasterSummonerRanks(character.level || 1);
    const unavailableRank = character.masterSummonerRank && !masterRanks.includes(character.masterSummonerRank)
        ? character.masterSummonerRank
        : undefined;

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Convocatore' : 'Summoner Management'}
            subtitle={
                activeTab === 'overview'
                    ? (eidolon
                        ? (language === 'it' ? eidolon.nameIt || eidolon.name : eidolon.name)
                        : language === 'it' ? 'Seleziona Eidolon' : 'Select Eidolon')
                    : activeTab === 'eidolon'
                        ? language === 'it' ? 'Eidolon & Evoluzioni' : 'Eidolon & Evolutions'
                        : activeTab === 'abilities'
                            ? language === 'it' ? 'Abilità Condivise' : 'Shared Abilities'
                            : `${language === 'it' ? 'Talenti Convocatore' : 'Summoner Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="summoner-modal-content">
                {/* Tab Navigation */}
                <div className="summoner-tabs">
                    <button
                        className={`summoner-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="orb" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`summoner-tab ${activeTab === 'eidolon' ? 'active' : ''}`}
                        onClick={() => setActiveTab('eidolon')}
                    >
                        <Icon name="ghost" /> {language === 'it' ? 'Eidolon' : 'Eidolon'}
                        {eidolon && <span className="badge">({(language === 'it' ? eidolon.nameIt || eidolon.name : eidolon.name)})</span>}
                    </button>
                    <button
                        className={`summoner-tab ${activeTab === 'abilities' ? 'active' : ''}`}
                        onClick={() => setActiveTab('abilities')}
                    >
                        <Icon name="handshake" /> {language === 'it' ? 'Abilità' : 'Abilities'}
                    </button>
                    <button
                        className={`summoner-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Convocatore' : 'Summoner'}
                        </h2>
                        <p className="class-description">
                            {language === 'it'
                                ? 'Puoi evocare magicamente un\'entità potente chiamata eidolon al tuo fianco, servendo come condotto mortale che lo ancora al mondo. Che il tuo eidolon sia un amico, un servitore o persino un dio personale, la tua connessione con esso ti segna come straordinario.'
                                : 'You can magically beckon a powerful being called an eidolon to your side, serving as the mortal conduit that anchors it to the world. Whether your eidolon is a friend, a servant, or even a personal god, your connection to it marks you as extraordinary.'
                            }
                        </p>

                        {/* Lo slot sacrificato di Master Summoner non dipende dall'eidolon: il riquadro c'è anche senza */}
                        {(eidolon || hasEvolutionFeat(character, 'master-summoner')) && (
                            <div className="eidolon-display">
                                {eidolon && (
                                    <>
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tuo Eidolon' : 'Your Eidolon'}: {(language === 'it' ? eidolon.nameIt || eidolon.name : eidolon.name)}
                                        </h3>
                                        <p className="eidolon-description">{language === 'it' ? eidolon.descriptionIt || eidolon.description : eidolon.description}</p>
                                    </>
                                )}
                                <div className="eidolon-details">
                                    {eidolon && (
                                        <div className="eidolon-tradition">
                                            <h5>{language === 'it' ? 'Tradizione' : 'Tradition'}:</h5>
                                            <span>{traditionLabel(eidolon.tradition || (character.eidolonTradition ?? 'arcane'))}</span>
                                        </div>
                                    )}
                                    {eidolon?.id === 'dragon' && (
                                        <label className="eidolon-tradition">
                                            {t('summoner.eidolonTraditionChoice')}{' '}
                                            <select
                                                value={character.eidolonTradition ?? 'arcane'}
                                                onChange={e => onCharacterUpdate(recalculateCharacter({ ...character, eidolonTradition: e.target.value as NonNullable<Character['eidolonTradition']> }))}
                                            >
                                                {(['arcane', 'divine', 'occult', 'primal'] as const).map(tr => <option key={tr} value={tr}>{t(`traditions.${tr}`) || tr}</option>)}
                                            </select>
                                        </label>
                                    )}
                                    {hasEvolutionFeat(character, 'master-summoner') && (
                                        <label className="eidolon-tradition">
                                            {t('summoner.masterSummonerRank')}{' '}
                                            <select
                                                value={character.masterSummonerRank ?? 0}
                                                onChange={e => onCharacterUpdate(recalculateCharacter({ ...character, masterSummonerRank: Number(e.target.value) || undefined }))}
                                            >
                                                <option value={0}>{t('summoner.masterSummonerNone')}</option>
                                                {masterRanks.map(r => <option key={r} value={r}>{r}</option>)}
                                                {/* Scelta di un livello più alto: resta salvata (builder), il calcolo la ignora */}
                                                {unavailableRank && (
                                                    <option value={unavailableRank} disabled>{t('summoner.masterSummonerUnavailable').replace('{rank}', String(unavailableRank))}</option>
                                                )}
                                            </select>
                                        </label>
                                    )}

                                </div>
                            </div>
                        )}

                        <div className="shared-hp-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'PF Condivisi' : 'Shared HP'}
                            </h3>
                            <p>
                                {language === 'it' ? 'PF' : 'HP'}: {sharedHp}
                            </p>
                            <p className="shared-note">
                                {language === 'it'
                                    ? 'Tu e il tuo eidolon condividete un\'unica riserva di PF. Il danno a uno di voi riduce i vostri PF.'
                                    : 'You and your eidolon share a single HP pool. Damage to either reduces your HP.'
                                }
                            </p>
                        </div>

                        <div className="evolution-feats-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Talento Evoluzione' : 'Evolution Feats'}
                            </h3>
                            <p>
                                {language === 'it' ? 'Evoluzioni Selezionate' : 'Evolutions Selected'}: {evolutionCount}
                            </p>
                        </div>
                    </div>
                )}

                {/* Eidolon Tab */}
                {activeTab === 'eidolon' && (
                    <div className="eidolon-details">
                        <h2 className="section-title">
                            {language === 'it' ? 'Dettagli Eidolon' : 'Eidolon Details'}
                        </h2>
                        {eidolon ? (
                            <>
                                <p className="eidolon-description-full">{language === 'it' ? eidolon.descriptionIt || eidolon.description : eidolon.description}</p>
                            </>
                        ) : (
                            <p className="no-eidolon">
                                {language === 'it'
                                    ? 'Nessun eidolon selezionato. Seleziona un eidolon dalle opzioni della classe.'
                                    : 'No eidolon selected. Select an eidolon from your class options.'
                                }
                            </p>
                        )}

                        <div className="all-eidolons">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Tutti gli Eidolon' : 'All Eidolons'}
                            </h3>
                            <div className="eidolon-grid">
                                {allEidolons.map(eid => (
                                    <div key={eid.id} className={`eidolon-card ${eidolon?.id === eid.id ? 'selected' : ''}`}>
                                        <h4 className="eidolon-name">{language === 'it' ? eid.nameIt || eid.name : eid.name}</h4>
                                        <p className="eidolon-tradition">{traditionLabel(eid.tradition)}</p>
                                        <p className="eidolon-desc">{language === 'it' ? eid.descriptionIt || eid.description : eid.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Abilities Tab */}
                {activeTab === 'abilities' && (
                    <div className="shared-abilities">
                        <h2 className="section-title">
                            {language === 'it' ? 'Abilità Condivise' : 'Shared Abilities'}
                        </h2>

                        <div className="shared-actions">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Azioni Condivise' : 'Shared Actions'}
                            </h3>
                            <p>
                                {language === 'it' ? 'Azioni' : 'Actions'}: 3
                            </p>
                            <p className="shared-note">
                                {language === 'it'
                                    ? 'Tu e il tuo eidolon condividete le azioni. Potete usare qualsiasi azione per te o il tuo eidolon.'
                                    : 'You and your eidolon share your actions. You can use any action for yourself or your eidolon.'
                                }
                            </p>
                            {canAct && (
                                <p className="ability-available">
                                    {language === 'it' ? 'Agire Insieme' : 'Act Together'}: <Icon name="check" />
                                </p>
                            )}
                        </div>

                        <div className="shared-hp">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'PF Condivisi' : 'Shared HP'}
                            </h3>
                            <p>
                                {language === 'it' ? 'PF' : 'HP'}: {sharedHp}
                            </p>
                            <p className="shared-note">
                                {language === 'it'
                                    ? 'Il danno a te o al tuo eidolon riduce i tuoi PF. La guarigione cura entrambi.'
                                    : 'Damage to either of you reduces your HP. Healing either recovers your HP.'
                                }
                            </p>
                        </div>

                        <div className="link-spells">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Incantesimi di collegamento' : 'Link Spells'}
                            </h3>
                            <p className="shared-note">
                                {language === 'it'
                                    ? 'Gli incantesimi di collegamento (Potenziare Eidolon e quelli dei talenti) sono incantesimi di focalizzazione lanciati da te con il tuo eidolon come bersaglio o fonte. La Riserva di Focalizzazione è di 1 Punto Focalizzazione.'
                                    : 'Link spells (Boost Eidolon and those from feats) are focus spells you cast with your eidolon as target or source. Your focus pool is 1 point.'
                                }
                            </p>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Convocatore' : 'Summoner Feats'}
                            <span className="feat-count">({featCount})</span>
                        </h2>

                        {featCount > 0 ? (
                            <div className="feat-grid">
                                {summonerFeats.map((featId, i) => (
                                    <div key={`${featId}-${i}`} className="feat-card">
                                        <span className="feat-name">{featLabel(featId)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento Convocatore selezionato.'
                                    : 'No Summoner feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
