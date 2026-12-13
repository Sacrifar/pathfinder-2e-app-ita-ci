/**
 * Commander Class Management Modal
 * Provides UI for managing tactics, banner, and Commander-specific features
 */

import { Icon } from '../common/Icon';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import '../../styles/commander-modal.css';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { hasCompanionFeat } from '../../utils/animalCompanion';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';

import {
    getKnownTactics,
    setPreparedTactics,
    getTacticName,
    getTacticDescription,
    formatTacticActions,
    getMaxPreparedTactics,
    getTacticsSummary,
    getPreparedTacticIds,
    hasDedicationTactics,
    getAllowedTacticTiers,
} from '../../utils/commanderTactics';

import {
    getCommanderFeats,
    hasPlantBanner,
    getPlantBannerTempHp,
    getPlantBannerHardness,
    getDrilledReactionsMaxTargets,
    setDrilledReactionsGiven,
    getMaxSquadmates,
    setSquadmates,
    applyPennantOfVictory,
    PENNANT_OF_VICTORY_TEMP_HP,
} from '../../utils/commanderSimpleFeats';

interface CommanderModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Tab open at the start (default: the overview) */
    initialTab?: ModalTab;
}

type ModalTab = 'overview' | 'tactics' | 'banner' | 'companion' | 'feats';

export const CommanderModal: React.FC<CommanderModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
    initialTab = 'overview',
}) => {
    const { language, t } = useLanguage();
    const fn = useLocalizedFeatName();
    const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
    const [selectedTactics, setSelectedTactics] = useState<string[]>(() => {
        return [...getPreparedTacticIds(character)];
    });
    // Commander Dedication without the class: tactics and a banner that only serves them (no fear bonus, no Drilled Reactions)
    const archetype = hasDedicationTactics(character);
    const tiers = archetype ? getAllowedTacticTiers(character) : undefined;
    const hasTier = (tier: 'basic' | 'expert' | 'master' | 'legendary') => !tiers || tiers.includes(tier);
    const showBannerStatus = !archetype || hasPlantBanner(character);
    const [filterTier, setFilterTier] = useState<'all' | 'basic' | 'expert' | 'master' | 'legendary'>('all');
    const [filterCategory, setFilterCategory] = useState<'all' | 'mobility' | 'offensive'>('all');

    // Get tactics summary
    const tacticsSummary = useMemo(() => getTacticsSummary(character, language), [character, language]);
    const commanderFeats = useMemo(() => getCommanderFeats(character, language), [character, language]);
    const featCount = commanderFeats.length;

    // Filter tactics based on current filters
    const filteredTactics = useMemo(() => {
        // Si preparano solo tattiche del folio (character.tactics.known)
        let tactics = getKnownTactics(character);

        if (filterTier !== 'all') {
            tactics = tactics.filter(tactic => tactic.tier === filterTier);
        }
        if (filterCategory !== 'all') {
            tactics = tactics.filter(tactic => tactic.category === filterCategory);
        }

        return tactics;
    }, [character, filterTier, filterCategory]);

    // Check if a tactic is selected
    const isTacticSelected = (tacticId: string): boolean => {
        return selectedTactics.includes(tacticId);
    };

    // Toggle tactic selection
    const toggleTactic = (tacticId: string): void => {
        const maxTactics = getMaxPreparedTactics(character);
        setSelectedTactics(prev => {
            if (prev.includes(tacticId)) {
                return prev.filter(id => id !== tacticId);
            } else if (prev.length < maxTactics) {
                return [...prev, tacticId];
            }
            return prev;
        });
    };

    // Save selected tactics
    const saveTactics = (): void => {
        const updatedCharacter = setPreparedTactics(character, selectedTactics);
        onCharacterUpdate(updatedCharacter);
        onClose();
    };

    // Get tier color
    const getTierColor = (tier: string): string => {
        switch (tier) {
            // usati come testo su carta bianca e come fondo sotto testo bianco: >=4.5:1 col bianco
            case 'basic': return '#2e7d32';
            case 'expert': return '#1565c0';
            case 'master': return '#9C27B0';
            case 'legendary': return '#b45309';
            default: return '#757575';
        }
    };

    // Get tier label
    const getTierLabel = (tier: string): string => {
        switch (tier) {
            case 'basic': return language === 'it' ? 'Base' : 'Basic';
            case 'expert': return language === 'it' ? 'Esperto' : 'Expert';
            case 'master': return language === 'it' ? 'Maestro' : 'Master';
            case 'legendary': return language === 'it' ? 'Leggendario' : 'Legendary';
            default: return tier;
        }
    };

    // Get category label
    const getCategoryLabel = (category: string): string => {
        switch (category) {
            case 'mobility': return language === 'it' ? 'Mobilità' : 'Mobility';
            case 'offensive': return language === 'it' ? 'Offensivo' : 'Offensive';
            default: return category;
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={archetype ? t('commander.archetype.title') : language === 'it' ? 'Gestione Comandante' : 'Commander Management'}
            subtitle={
                activeTab === 'overview'
                    ? (language === 'it' ? 'Panoramica' : 'Overview')
                    : activeTab === 'tactics'
                        ? `${language === 'it' ? 'Tattiche' : 'Tactics'} (${selectedTactics.length}/${getMaxPreparedTactics(character)})`
                        : activeTab === 'banner'
                            ? (language === 'it' ? 'Stendardo' : 'Banner')
                            : `${language === 'it' ? 'Talenti Comandante' : 'Commander Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    {activeTab === 'tactics' && (
                        <>
                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    setSelectedTactics(getPreparedTacticIds(character));
                                }}
                            >
                                {language === 'it' ? 'Annulla' : 'Cancel'}
                            </button>
                            <button className="btn-primary" onClick={saveTactics}>
                                {language === 'it' ? 'Salva' : 'Save'}
                            </button>
                        </>
                    )}
                    {(activeTab !== 'tactics') && (
                        <button className="btn-primary" onClick={onClose}>
                            {language === 'it' ? 'Chiudi' : 'Close'}
                        </button>
                    )}
                </div>
            }
        >
            <div className="commander-modal-content">
                {/* Tab Navigation */}
                <div className="commander-tabs">
                    <button
                        className={`commander-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`commander-tab ${activeTab === 'tactics' ? 'active' : ''}`}
                        onClick={() => setActiveTab('tactics')}
                    >
                        <Icon name="tactics" /> {language === 'it' ? 'Tattiche' : 'Tactics'}
                        <span className="badge">({selectedTactics.length}/{getMaxPreparedTactics(character)})</span>
                    </button>
                    <button
                        className={`commander-tab ${activeTab === 'banner' ? 'active' : ''}`}
                        onClick={() => setActiveTab('banner')}
                    >
                        <Icon name="banner" /> {language === 'it' ? 'Stendardo' : 'Banner'}
                    </button>
                    {hasCompanionFeat(character, 'commander') && (
                        <button
                            className={`commander-tab ${activeTab === 'companion' ? 'active' : ''}`}
                            onClick={() => setActiveTab('companion')}
                        >
                            <Icon name="animal-companion" /> {t('commander.companion.tab')}
                        </button>
                    )}
                    <button
                        className={`commander-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {archetype ? t('commander.archetype.title') : language === 'it' ? 'Comandante' : 'Commander'}
                        </h2>
                        <p className="class-description">
                            {archetype
                                ? t('commander.archetype.overview').replace('{max}', String(getMaxSquadmates(character)))
                                : language === 'it'
                                ? 'Affronti la battaglia sapendo che tattica e strategia contano quanto la forza bruta o il numero. Forse hai studiato le teorie classiche della guerra e della strategia in un\'accademia militare, oppure hai affinato le tue tecniche con un\'esperienza conquistata a caro prezzo in un esercito o in una compagnia mercenaria. Comunque tu abbia acquisito le tue conoscenze, hai il dono di fare segnali agli alleati da un capo all\'altro del campo di battaglia e di impartire ordini capaci di sbaragliare l\'avversario anche negli scontri più disperati, spingendo la tua squadra a superare i propri limiti e a conquistare la vittoria.'
                                : 'You approach battle with the knowledge that tactics and strategy are every bit as crucial as brute strength or numbers. You might have trained in classical theories of warfare and strategy at a military academy, or you might have refined your techniques through hard-won experience as part of an army or mercenary company. Regardless of how you came by your knowledge, you have a gift for signaling your allies from across the battlefield and deploying commands to rout even the most desperate conflicts, empowering your squad to exceed their limits and claim victory.'
                            }
                        </p>

                        <div className="tactics-overview">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Tattiche Preparate' : 'Prepared Tactics'}
                            </h3>
                            {tacticsSummary.prepared.length > 0 ? (
                                <div className="tactics-grid">
                                    {tacticsSummary.prepared.map(tactic => (
                                        <div key={tactic.id} className="tactic-card">
                                            <div className="tactic-header">
                                                <span className="tactic-name">{getTacticName(tactic, language)}</span>
                                                <span
                                                    className="tactic-tier"
                                                    style={{ color: getTierColor(tactic.tier) }}
                                                >
                                                    {getTierLabel(tactic.tier)}
                                                </span>
                                            </div>
                                            <div className="tactic-meta">
                                                <span className="tactic-actions">{formatTacticActions(tactic, language)}</span>
                                                <span className="tactic-category">{getCategoryLabel(tactic.category)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="no-tactics">
                                    {language === 'it'
                                        ? 'Nessuna tattica preparata. Vai alla scheda Tattiche per preparare le tue tattiche giornaliere dal folio.'
                                        : 'No tactics prepared. Go to the Tactics tab to prepare your daily tactics from your folio.'}
                                </p>
                            )}
                        </div>

                        {showBannerStatus && (
                            <div className="banner-overview">
                                <h3 className="subsection-title">
                                    {language === 'it' ? "Stato dello Stendardo" : 'Banner Status'}
                                </h3>
                                <div className={`banner-status ${character.commanderTactics?.bannerPlanted ? 'planted' : 'not-planted'}`}>
                                    <span className="banner-indicator">
                                        {character.commanderTactics?.bannerPlanted ? <Icon name="banner-planted" /> : <Icon name="banner" />}
                                    </span>
                                    <span className="banner-text">
                                        {character.commanderTactics?.bannerPlanted
                                            ? (language === 'it' ? 'Piantato' : 'Planted')
                                            : (language === 'it' ? 'Non Piantato' : 'Not Planted')}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Tactics Tab */}
                {activeTab === 'tactics' && (
                    <div className="tactics-management">
                        {/* Filters */}
                        <div className="tactics-filters">
                            <div className="filter-group">
                                <label>{language === 'it' ? 'Livello:' : 'Tier:'}</label>
                                <select
                                    value={filterTier}
                                    onChange={(e) => setFilterTier(e.target.value as typeof filterTier)}
                                >
                                    <option value="all">{language === 'it' ? 'Tutti' : 'All'}</option>
                                    {hasTier('basic') && <option value="basic">{language === 'it' ? 'Base' : 'Basic'}{!archetype && ` (${t('ui.levelAbbr')} 1+)`}</option>}
                                    {hasTier('expert') && <option value="expert">{language === 'it' ? 'Esperto' : 'Expert'}{!archetype && ` (${t('ui.levelAbbr')} 7+)`}</option>}
                                    {hasTier('master') && <option value="master">{language === 'it' ? 'Maestro' : 'Master'} ({t('ui.levelAbbr')} 15+)</option>}
                                    {hasTier('legendary') && <option value="legendary">{language === 'it' ? 'Leggendario' : 'Legendary'} ({t('ui.levelAbbr')} 19+)</option>}
                                </select>
                            </div>
                            <div className="filter-group">
                                <label>{language === 'it' ? 'Categoria:' : 'Category:'}</label>
                                <select
                                    value={filterCategory}
                                    onChange={(e) => setFilterCategory(e.target.value as typeof filterCategory)}
                                >
                                    <option value="all">{language === 'it' ? 'Tutte' : 'All'}</option>
                                    <option value="mobility">{language === 'it' ? 'Mobilità' : 'Mobility'}</option>
                                    <option value="offensive">{language === 'it' ? 'Offensivo' : 'Offensive'}</option>
                                </select>
                            </div>
                        </div>

                        {/* Selection Counter */}
                        <div className="tactics-counter">
                            {language === 'it' ? 'Selezionate' : 'Selected'}: {selectedTactics.length} / {getMaxPreparedTactics(character)}
                        </div>

                        {/* Tactics List */}
                        <div className="tactics-list">
                            {filteredTactics.map(tactic => (
                                <div
                                    key={tactic.id}
                                    className={`tactic-item ${isTacticSelected(tactic.id) ? 'selected' : ''}`}
                                    onClick={() => toggleTactic(tactic.id)}
                                >
                                    <div className="tactic-checkbox">
                                        {isTacticSelected(tactic.id) && <Icon name="check" />}
                                    </div>
                                    <div className="tactic-info">
                                        <div className="tactic-header-row">
                                            <span className="tactic-name">{getTacticName(tactic, language)}</span>
                                            <span
                                                className="tactic-tier-badge"
                                                style={{ backgroundColor: getTierColor(tactic.tier) }}
                                            >
                                                {getTierLabel(tactic.tier)}
                                            </span>
                                        </div>
                                        <div className="tactic-meta-row">
                                            <span className="tactic-actions">{formatTacticActions(tactic, language)}</span>
                                            <span className="tactic-category-badge">{getCategoryLabel(tactic.category)}</span>
                                        </div>
                                        <p className="tactic-description">
                                            {getTacticDescription(tactic, language)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {filteredTactics.length === 0 && (
                            <p className="no-results">
                                {language === 'it'
                                    ? 'Nessuna tattica nel folio con i filtri correnti. Aggiungi tattiche al folio dalla scelta delle tattiche nella scheda.'
                                    : 'No tactics in your folio with the current filters. Add tactics to the folio from the tactics choice on the sheet.'}
                            </p>
                        )}
                    </div>
                )}

                {/* Banner Tab */}
                {activeTab === 'banner' && (
                    <div className="banner-management">
                        <h3 className="subsection-title">
                            {language === 'it' ? "Stendardo del Comandante" : "Commander's Banner"}
                        </h3>
                        <p className="banner-description">
                            {archetype
                                ? t('commander.archetype.bannerNote')
                                : language === 'it'
                                ? 'Il tuo stendardo è un simbolo del tuo comando e ispira i tuoi alleati. Quando pianti il tuo stendardo, crea un\'aura che conferisce benefici a tutti gli alleati entro il suo raggio. L\'aura base è di 9 m, ma può essere estesa da certi talenti.'
                                : 'Your banner is a symbol of your command and inspires your allies. When you plant your banner, it creates an aura that grants benefits to all allies within its range. The base aura is 30 feet, but can be extended by certain feats.'
                            }
                        </p>

                        {showBannerStatus && <div className="banner-status-card">
                            <h4>{language === 'it' ? 'Stato Attuale' : 'Current Status'}</h4>
                            <div className={`banner-status-large ${character.commanderTactics?.bannerPlanted ? 'planted' : 'not-planted'}`}>
                                <span className="banner-icon">
                                    {character.commanderTactics?.bannerPlanted ? <Icon name="banner-planted" /> : <Icon name="banner" />}
                                </span>
                                <span className="banner-status-text">
                                    {character.commanderTactics?.bannerPlanted
                                        ? (language === 'it' ? 'Piantato' : 'Planted')
                                        : (language === 'it' ? 'Non Piantato' : 'Not Planted')}
                                </span>
                            </div>
                            <button
                                className="btn-secondary"
                                onClick={() => onCharacterUpdate({
                                    ...character,
                                    commanderTactics: {
                                        preparedTactics: character.commanderTactics?.preparedTactics || [],
                                        ...character.commanderTactics,
                                        bannerPlanted: !character.commanderTactics?.bannerPlanted,
                                    },
                                })}
                            >
                                {character.commanderTactics?.bannerPlanted
                                    ? (language === 'it' ? 'Ritira lo stendardo' : 'Retrieve banner')
                                    : (language === 'it' ? 'Pianta lo stendardo' : 'Plant banner')}
                            </button>
                            {character.commanderTactics?.bannerLocation && (
                                <p className="banner-location">
                                    {language === 'it' ? 'Posizione:' : 'Location:'} {character.commanderTactics.bannerLocation}
                                </p>
                            )}
                        </div>}

                        {hasPlantBanner(character) && (
                            <div className="banner-benefits">
                                <h4>{t('commander.plantBanner.title')}</h4>
                                <ul>
                                    <li>{t('commander.plantBanner.tempHp').replace('{hp}', String(getPlantBannerTempHp(character.level)))}</li>
                                    <li>{t('commander.plantBanner.hardness').replace('{n}', String(getPlantBannerHardness(character)))}</li>
                                    <li>{t('commander.plantBanner.larger')}</li>
                                </ul>
                            </div>
                        )}

                        <div className="banner-benefits">
                            <h4>{t('commander.squadmates.title')} ({(character.commanderTactics?.squadmates ?? []).length} / {getMaxSquadmates(character)})</h4>
                            <input
                                type="text"
                                defaultValue={(character.commanderTactics?.squadmates ?? []).join(', ')}
                                placeholder={t('commander.squadmates.placeholder')}
                                onBlur={e => onCharacterUpdate(setSquadmates(character, e.target.value.split(',')))}
                            />
                        </div>

                        {character.level >= 20 && getEffectiveFeats(character).some(f => f.featId === 'pennant-of-victory' || f.featId === 'J2KKsWrNR2tMqLFB') && (
                            <div className="banner-benefits">
                                <h4>{t('commander.pennant.title')}</h4>
                                <p>{t('commander.pennant.desc').replace('{hp}', String(PENNANT_OF_VICTORY_TEMP_HP))}</p>
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(applyPennantOfVictory(character))}>{t('commander.pennant.apply')}</button>
                            </div>
                        )}

                        {!archetype && <div className="banner-benefits">
                            <h4>{t('commander.drilled.title')}</h4>
                            <p>{t('commander.drilled.desc').replace('{max}', String(getDrilledReactionsMaxTargets(character)))}</p>
                            <div>
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(setDrilledReactionsGiven(character, (character.commanderTactics?.drilledReactionsGiven ?? 0) - 1))}>-</button>
                                <span style={{ margin: '0 8px' }}>{character.commanderTactics?.drilledReactionsGiven ?? 0} / {getDrilledReactionsMaxTargets(character)}</span>
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(setDrilledReactionsGiven(character, (character.commanderTactics?.drilledReactionsGiven ?? 0) + 1))}>+</button>
                                <button className="btn-secondary" style={{ marginLeft: 8 }} onClick={() => onCharacterUpdate(setDrilledReactionsGiven(character, 0))}>{t('commander.drilled.reset')}</button>
                            </div>
                        </div>}

                        {!archetype && <div className="banner-benefits">
                            <h4>{language === 'it' ? 'Benefici dell\'Aura' : 'Aura Benefits'}</h4>
                            <ul>
                                <li>{language === 'it' ? 'Emanazione di 9 m' : '30-foot emanation'}</li>
                                <li>{language === 'it'
                                    ? "Tu e gli alleati nell'aura avete bonus di stato +1 ai tiri salvezza su Volontà e alle CD contro gli effetti di paura (modificatore opzionale sul tiro, attivo con l'interruttore dello stendardo nel pannello situazionale)"
                                    : 'You and allies in the aura get a +1 status bonus to Will saves and DCs against fear effects (optional roll modifier, enabled by the banner toggle in the situational panel)'}</li>
                            </ul>
                        </div>}

                        <div className="banner-feats">
                            <h4>{language === 'it' ? 'Talenti Relativi allo Stendardo' : 'Banner-Related Feats'}</h4>
                            <p className="banner-feats-note">
                                {language === 'it'
                                    ? `Vari talenti migliorano il tuo stendardo, inclusi ${fn('Plant Banner')}, ${fn('Banner Twirl')}, ${fn("Banner's Inspiration")}, e altri.`
                                    : `Various feats improve your banner, including ${fn('Plant Banner')}, ${fn('Banner Twirl')}, ${fn("Banner's Inspiration")}, and more.`}
                            </p>
                        </div>
                    </div>
                )}

                {activeTab === 'companion' && (
                    <>
                        <p>{t('commander.companion.note')}</p>
                        <ClassCompanionPanel character={character} onCharacterUpdate={onCharacterUpdate} source="commander" />
                    </>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-list">
                        {commanderFeats.length > 0 ? (
                            commanderFeats.map((featName, index) => (
                                <div key={index} className="feat-item">
                                    <span className="feat-name">{featName}</span>
                                </div>
                            ))
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento del Comandante selezionato.'
                                    : 'No Commander feats selected.'}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
