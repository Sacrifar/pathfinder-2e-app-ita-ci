import { selectionRow } from '../selectionRow';
import React from 'react';
import { RichDescription } from '../../common/RichDescription';
import { Icon } from '../../common/Icon';
import { RitualFacts } from './RitualFacts';
import { BrowserFiltersToggle } from '../BrowserFiltersToggle';
import { renderSpellActionIcon } from '../spellActionIcon';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../../hooks/useLanguage';
import { useFormerNames } from '../../../hooks/useFormerNames';
import { FormerNameNote } from '../../common/FormerNameNote';
import { customTraitLabel } from '../../../utils/customTerms';
import { getDisplayedSpellDamage } from '../../../utils/spellDisplayDamage';
import { getSpellPersistentRolls, persistentRollText } from '../../../utils/spellFailurePersistent';
import { localizeSpellRange, localizeSpellArea, localizeSpellSave, applySpellcastingModifier, localizeRankBadge, localizeSpellDuration } from '../../../utils/spellText';
import { getSpellDamageRank } from '../../../utils/spellRollModifiers';
import { isHealingSpell } from '../../../utils/spellHealingLabel';
import { getPreparationSource } from '../../../utils/preparedSlots';
import { addBrowserSpellTo, type BrowserAddContext } from '../../../utils/spellsPanelState';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import type { Character } from '../../../types';

export interface SpellBrowserModalProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onClose: () => void;
    /** Dove va l'incantesimo scelto (tab, voce d'archetipo, slot in preparazione) */
    addContext: BrowserAddContext;
    /** Stato dei filtri e della selezione: resta nel pannello, quindi sopravvive alla chiusura della modale come prima */
    searchQuery: string;
    onSearchQueryChange: (query: string) => void;
    rankFilter: number | 'all';
    onRankFilterChange: (rank: number | 'all') => void;
    traditionFilter: string;
    onTraditionFilterChange: (tradition: string) => void;
    showFullList: boolean;
    onShowFullListChange: (show: boolean) => void;
    bloodragerCantripMustAttack: boolean;
    filteredSpells: LoadedSpell[];
    visibleSpells: LoadedSpell[];
    renderLimit: number;
    selectedSpell: LoadedSpell | null;
    onSelectSpell: (spell: LoadedSpell | null) => void;
    /** Riferimento al riquadro di dettaglio: il pannello riporta lo scorrimento in cima a ogni nuova selezione */
    spellDetailRef: React.RefObject<HTMLDivElement>;
    keyMod: number;
    /** Testo del danno con il segno e le regole del pannello (stesso formatter della scheda) */
    spellDamageDisplay: (spell: LoadedSpell, damage: string | null | undefined, heightenedLevel?: number, healingNote?: string, omitLabel?: 'healing' | 'damage') => string;
}

/** Browser degli incantesimi (modale): ricerca, filtri per rango e tradizione, dettaglio e «Impara / Prepara / Lancia» (lotto C5, estratto senza cambiare il markup) */
export const SpellBrowserModal: React.FC<SpellBrowserModalProps> = ({
    character, onCharacterUpdate, onClose, addContext, searchQuery, onSearchQueryChange, rankFilter, onRankFilterChange, traditionFilter, onTraditionFilterChange,
    showFullList, onShowFullListChange, bloodragerCantripMustAttack, filteredSpells, visibleSpells, renderLimit, selectedSpell, onSelectSpell, spellDetailRef, keyMod, spellDamageDisplay,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const findFormer = useFormerNames();
    const lrd = useLocalizedRawDescription();
    const { activeSubTab, slotMode, browserMiraculous } = addContext;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="spell-browser-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{activeSubTab === 'rituals' ? t('rituals.browser') : t('browser.spells')}</h3>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-filters">
                    {/* Ordine del Tab come nel browser dei talenti: ricerca, poi «Filtri» (mobile), poi la lista completa */}
                    <input
                        type="text"
                        placeholder={t('search.placeholder') || 'Search spells...'}
                        value={searchQuery}
                        data-testid="spell-search"
                        onChange={e => onSearchQueryChange(e.target.value)}
                        className="search-input"
                    />
                    <BrowserFiltersToggle />
                    {slotMode && getPreparationSource(character) === 'book' && (
                        <label className="browser-full-list-toggle">
                            <input type="checkbox" checked={showFullList} onChange={e => onShowFullListChange(e.target.checked)} />
                            {' '}{t('spells.showFullList') || 'Show full list'}
                        </label>
                    )}
                    {bloodragerCantripMustAttack && <p className="spell-description" data-testid="bloodrager-cantrip-filter">{t('bloodrager.cantripFilter')}</p>}
                    <div className="filter-row">
                        <div className="rank-filters">
                            <button
                                className={`filter-btn ${rankFilter === 'all' ? 'active' : ''}`}
                                onClick={() => onRankFilterChange('all')}
                            >
                                {t('filter.all')}
                            </button>
                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(rank => (
                                <button
                                    key={rank}
                                    className={`filter-btn rank-btn ${rankFilter === rank ? 'active' : ''}`}
                                    data-testid={`filter-rank-${rank}`}
                                    onClick={() => onRankFilterChange(rank)}
                                >
                                    {rank === 0 ? 'C' : rank}
                                </button>
                            ))}
                        </div>
                        <div className="tradition-filters">
                            {['mine', 'all', 'arcane', 'divine', 'occult', 'primal'].map(trad => (
                                <button
                                    key={trad}
                                    className={`filter-btn tradition-btn ${traditionFilter === trad ? 'active' : ''} ${trad !== 'all' && trad !== 'mine' ? `tradition-${trad}` : ''}`}
                                    onClick={() => onTraditionFilterChange(trad)}
                                >
                                    {trad === 'all' ? (t('spells.allTraditions') || 'All traditions') : trad === 'mine' ? (t('spells.myTraditions') || 'My tradition only') : (t('traditions.' + trad) || trad)}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="browser-content">
                    <div className="spell-list">
                        {filteredSpells.length > renderLimit && (
                            <div className="spell-list-note" style={{ padding: '4px 8px', opacity: 0.7, fontSize: '0.85em' }}>
                                {t('spell.browserShowing') || 'Showing'} {renderLimit} / {filteredSpells.length} — {t('spell.browserRefine') || 'refine the search to see the rest'}
                            </div>
                        )}
                        {visibleSpells.map((spell, idx) => (
                            <div
                                key={`${spell.id}-${idx}`}
                                {...selectionRow(selectedSpell?.id === spell.id)}
                                className={`spell-list-item ${selectedSpell?.id === spell.id ? 'selected' : ''}`}
                                data-testid={`spell-${spell.id}`}
                                onClick={() => onSelectSpell(spell)}
                            >
                                <span className="spell-item-rank">{spell.rank === 0 ? 'C' : spell.rank}</span>
                                <span className="spell-item-name">{getName(spell)}<FormerNameNote find={findFormer} category="spells" item={spell} query={searchQuery} /></span>
                                <div className="spell-item-traditions">
                                    {spell.traditions.map(trad => (
                                        <span key={trad} className={`tradition-dot ${trad}`} title={t('traditions.' + trad)} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {selectedSpell && (
                        <div className="spell-detail" ref={spellDetailRef}>
                            <div className="spell-detail-header-row">
                                <div className="spell-detail-title-section">
                                    <h4>{getName(selectedSpell)}</h4>
                                    <div className="spell-badges">
                                        <span className="spell-rank-badge">
                                            {localizeRankBadge(selectedSpell.rank, language)}
                                        </span>
                                        {selectedSpell.traditions.map(trad => (
                                            <span key={trad} className={`tradition-tag ${trad}`}>{t('traditions.' + trad)}</span>
                                        ))}
                                    </div>
                                </div>

                                {selectedSpell.traits.length > 0 && (
                                    <div className="spell-detail-traits">
                                        {selectedSpell.traits.map(trait => (
                                            <span key={trait} className="trait-tag">{customTraitLabel(trait, language, t, selectedSpell.id)}</span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="spell-detail-stats-grid">
                                <div className="detail-stat-box">
                                    <span className="stat-label">{t('spell.cast') || 'Cast'}</span>
                                    <div className="stat-value-row">
                                        {/* Icona per le azioni standard, altrimenti il testo localizzato: lo fa già renderSpellActionIcon (un secondo span lo ripeteva) */}
                                        {renderSpellActionIcon(selectedSpell.castTime, language)}
                                    </div>
                                </div>

                                {selectedSpell.range && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.range') || 'Range'}</span>
                                        <span className="stat-value">{localizeSpellRange(selectedSpell.range, language)}</span>
                                    </div>
                                )}

                                {selectedSpell.area && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.area') || 'Area'}</span>
                                        <span className="stat-value">{localizeSpellArea(selectedSpell.area, language)}</span>
                                    </div>
                                )}

                                {selectedSpell.duration && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.duration') || 'Duration'}</span>
                                        <span className="stat-value">{localizeSpellDuration(selectedSpell.duration, language)}</span>
                                    </div>
                                )}

                                {selectedSpell.isRitual && <RitualFacts spell={selectedSpell} />}

                                {selectedSpell.save && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.save') || 'Save'}</span>
                                        <span className="stat-value">{localizeSpellSave(selectedSpell.save, language)}</span>
                                    </div>
                                )}

                                {selectedSpell.damage && (
                                    <div className="detail-stat-box full-width">
                                        <span className="stat-label">{isHealingSpell(selectedSpell) ? (t('spell.healingLabel') || 'Healing') : (t('spell.damage') || 'Damage')}</span>
                                        <span className="stat-value damage-text">{spellDamageDisplay(selectedSpell, applySpellcastingModifier(getDisplayedSpellDamage(selectedSpell, character.level || 1), keyMod), undefined, '', isHealingSpell(selectedSpell) ? 'healing' : 'damage')}</span>
                                    </div>
                                )}
                                {getSpellPersistentRolls(selectedSpell, getSpellDamageRank(character, selectedSpell, selectedSpell.heightenedLevel), character).map((p, i) => (
                                    <div className="detail-stat-box full-width" data-testid="spell-failure-persistent" key={`${p.on}-${i}`}>
                                        <span className="stat-label">{t('spell.persistentDamage')}</span>
                                        <span className="stat-value damage-text">{persistentRollText(selectedSpell, p, language, t)}</span>
                                    </div>
                                ))}
                            </div>
                            <RichDescription className="spell-description" html={lrd(selectedSpell)} language={language} characterLevel={character.level} itemRank={selectedSpell.rank} targetRolls={Boolean(selectedSpell.save)} />
                            <button data-testid="add-spell" className="add-spell-btn" onClick={() => {
                                // Add spell to appropriate list based on active tab (utils/spellsPanelState.addBrowserSpellTo)
                                onCharacterUpdate(addBrowserSpellTo(character, selectedSpell, addContext));
                                onClose();
                                onSelectSpell(null);
                            }}>
                                + {activeSubTab === 'rituals'
                                    ? (t('actions.learnRitual') || 'Learn Ritual')
                                    : slotMode && browserMiraculous
                                        ? (t('spell.miraculousCast') || 'Cast')
                                    : slotMode
                                        ? (t('actions.prepareSpell') || 'Prepare')
                                        : (t('actions.learnSpell') || 'Learn Spell')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
