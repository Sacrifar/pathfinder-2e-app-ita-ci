import { useBackToClose } from '../../hooks/useBackToClose';
import { isTouchDevice } from '../../hooks/useTouchDevice';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { localizeTrait } from '../../utils/traitLabel';
import { Icon } from '../common/Icon';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import '../../styles/esoteric-polymath.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getEsotericPolymathAvailableSpells,
    getPolymathSwap, keepPolymathSpell,
    polymathTraditionFilter,
    setEsotericPolymathDailyPreparation,
    addSpellToEsotericPolymathBook,
    removeSpellFromEsotericPolymathBook,
} from '../../utils/esotericPolymath';
import { matchesSpellSearch } from '../../utils/spellOffers';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { cleanDescriptionForDisplay, getSpells } from '../../data/pf2e-loader';

interface EsotericPolymathModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'spellbook' | 'daily';

export const EsotericPolymathModal: React.FC<EsotericPolymathModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const getLocalizedName = useLocalizedName();
    const localizedRaw = useLocalizedRawDescription();

    const [activeTab, setActiveTab] = useState<ModalTab>('spellbook');
    const [showSpellBrowser, setShowSpellBrowser] = useState(false);
    const addButton = React.useRef<HTMLButtonElement>(null);
    const closeBrowser = () => {
        setShowSpellBrowser(false);
        addButton.current?.focus({ preventScroll: true });
    };
    useBackToClose(isOpen && showSpellBrowser, closeBrowser);

    const [searchQuery, setSearchQuery] = useState('');
    const [rankFilter, setRankFilter] = useState<number | 'all'>('all');
    const [addAsManual, setAddAsManual] = useState(false);

    const allSpells = useMemo(() => getSpells(), []);
    const findFormer = useFormerNames();

    // Get all spells in the spellbook
    const spellbookSpells = useMemo(() => {
        return getEsotericPolymathAvailableSpells(character);
    }, [character]);

    const dailySpells = spellbookSpells.filter(s => s.canPrepare);
    const swap = getPolymathSwap(character);
    const currentDailyPrep = spellbookSpells.find(s => s.isDailyPreparation);

    const availableSpells = useMemo(() => {
        const spellbookIds = new Set(spellbookSpells.map(s => s.spell.id));
        const allowed = polymathTraditionFilter(character);

        const offered = allSpells
            .filter(spell => {
                if (!allowed(spell)) return false;
                // Cantrips (rank 0) cannot be added
                if (spell.rank === 0) return false;
                // Already in spellbook
                if (spellbookIds.has(spell.id)) return false;
                // Rituals cannot be added
                if (spell.isRitual) return false;

                return true;
            })
            // Apply rank filter
            .filter(spell => rankFilter === 'all' || spell.rank === rankFilter);
        return searchWithFormerNames(offered, searchQuery, spell => !searchQuery || matchesSpellSearch(spell, searchQuery.toLowerCase()), 'spells', findFormer)
            .slice(0, 50); // Limit for performance
    }, [character, allSpells, spellbookSpells, rankFilter, searchQuery, findFormer]);

    // Handle selecting daily preparation
    const handleSelectDailyPrep = (spellId: string) => {
        const updated = setEsotericPolymathDailyPreparation(character, spellId);
        onCharacterUpdate(updated);
    };

    // Handle clearing daily preparation
    const handleClearDailyPrep = () => {
        const updated = setEsotericPolymathDailyPreparation(character, null);
        onCharacterUpdate(updated);
    };

    // Handle adding spell to spellbook
    const handleAddSpell = (spellId: string) => {
        const updated = addSpellToEsotericPolymathBook(character, spellId, addAsManual);
        onCharacterUpdate(updated);
        closeBrowser();
        setAddAsManual(false); // Reset after adding
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={showSpellBrowser ? closeBrowser : onClose}
            title={t('esotericPolymath.title') || 'Esoteric Polymath'}
            subtitle={activeTab === 'spellbook'
                ? (t('esotericPolymath.spellbook') || 'Manage your spellbook')
                : (t('esotericPolymath.dailyPreparation') || 'Select your daily preparation spell')
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="esoteric-polymath-modal-content">
                {/* Tab Navigation */}
                <div className="esoteric-tabs">
                    <button
                        className={`esoteric-tab ${activeTab === 'spellbook' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spellbook')}
                    >
                        <Icon name="book" /> {t('esotericPolymath.spellbook') || 'Spellbook'} ({spellbookSpells.length})
                    </button>
                    <button
                        className={`esoteric-tab ${activeTab === 'daily' ? 'active' : ''}`}
                        onClick={() => setActiveTab('daily')}
                    >
                        <Icon name="prepared" /> {t('esotericPolymath.dailyPreparation') || 'Daily Preparation'}
                        {currentDailyPrep && <span className="active-badge"><Icon name="check" /></span>}
                    </button>
                </div>

                {/* Spellbook Tab */}
                {activeTab === 'spellbook' && (
                    <div className="esoteric-spellbook-tab">
                        <div className="spellbook-header">
                            <p className="spellbook-description">
                                {t('esotericPolymath.spellbookDescription')}
                            </p>
                            <button
                                className="btn-secondary"
                                ref={addButton}
                                onClick={() => setShowSpellBrowser(true)}
                                style={{ whiteSpace: 'nowrap' }}
                            >
                                + {t('esotericPolymath.addSpell') || 'Add Spell'}
                            </button>
                        </div>

                        {spellbookSpells.length === 0 ? (
                            <p className="no-spells-message">
                                {t('esotericPolymath.noSpells') || 'No spells in your spellbook yet.'}
                            </p>
                        ) : (
                            <div className="esoteric-spells-list" style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                                gap: '12px'
                            }}>
                                {spellbookSpells.map(({ spell, signature, isDailyPreparation, fromScroll, removable }) => (
                                    <div key={spell.id} className="esoteric-spell-item" style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        height: '100%'
                                    }}>
                                        <div className="spell-header">
                                            <h4 className="spell-name">
                                                {getLocalizedName(spell)}
                                                {signature && isDailyPreparation && (
                                                    <span className="repertoire-badge" title={t('esotericPolymath.inRepertoire')}>
                                                        <Icon name="check" /> {t('esotericPolymath.signature') || 'Signature'}
                                                    </span>
                                                )}
                                                {fromScroll && (
                                                    <span className="manual-badge" title={t('esotericPolymath.manualSpell')}>
                                                        <Icon name="scroll" /> {t('esotericPolymath.manual')}
                                                    </span>
                                                )}
                                            </h4>
                                            <div className="spell-meta">
                                                <span className="spell-rank">{t('spell.rank')} {spell.rank}</span>
                                                {removable && (
                                                    <button
                                                        className="remove-spell-btn"
                                                        onClick={() => onCharacterUpdate(removeSpellFromEsotericPolymathBook(character, spell.id))}
                                                        title={t('esotericPolymath.removeFromSpellbook')}
                                                        aria-label={t('esotericPolymath.removeFromSpellbook')}
                                                    >
                                                        <Icon name="close" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div className="spell-traits">
                                            {spell.traits?.map((trait: string) => (
                                                <span key={trait} className="trait-badge">
                                                    {localizeTrait(trait, language, t)}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Spell Browser */}
                        {showSpellBrowser && (
                            <div className="spell-browser-overlay" data-escape-managed>
                                <div className="spell-browser-panel" role="dialog" aria-modal="true" aria-label={t('esotericPolymath.addSpell')}>
                                    <div className="browser-header">
                                        <h3>{t('esotericPolymath.addSpell') || 'Add Spell to Spellbook'}</h3>
                                        <button
                                            className="close-browser-btn"
                                            onClick={closeBrowser}
                                            aria-label={t('ui.close')}
                                        >
                                            <Icon name="close" />
                                        </button>
                                    </div>

                                    <div className="browser-filters">
                                        <input
                                            type="text"
                                            placeholder={t('search.placeholder') || 'Search occult spells...'}
                                            autoFocus={!isTouchDevice()}
                                            onKeyDown={e => {
                                                if (e.key === 'ArrowDown') {
                                                    e.preventDefault();
                                                    e.currentTarget.closest('.spell-browser-panel')?.querySelector<HTMLElement>('.browser-spell-item')?.focus();
                                                }
                                            }}
                                            value={searchQuery}
                                            onChange={e => setSearchQuery(e.target.value)}
                                            className="search-input"
                                        />
                                        <BrowserFiltersToggle />
                                        <div className="rank-filters">
                                            <button
                                                className={`filter-btn ${rankFilter === 'all' ? 'active' : ''}`}
                                                onClick={() => setRankFilter('all')}
                                            >
                                                {t('filter.all')}
                                            </button>
                                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(rank => (
                                                <button
                                                    key={rank}
                                                    className={`filter-btn ${rankFilter === rank ? 'active' : ''}`}
                                                    onClick={() => setRankFilter(rank)}
                                                >
                                                    {rank}
                                                </button>
                                            ))}
                                        </div>
                                        <label className="manual-spell-checkbox" style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            padding: '10px 12px',
                                            background: addAsManual ? 'var(--desktop-bg-tertiary)' : 'var(--desktop-bg-secondary)',
                                            borderRadius: '6px',
                                            border: `1px solid ${addAsManual ? 'var(--desktop-accent-orange)' : 'var(--desktop-border)'}`,
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            marginTop: '8px'
                                        }}>
                                            <input
                                                type="checkbox"
                                                checked={addAsManual}
                                                onChange={(e) => setAddAsManual(e.target.checked)}
                                                style={{ cursor: 'pointer' }}
                                            />
                                            <Icon name="scroll" />
                                            <span>{t('esotericPolymath.addAsManual')}</span>
                                        </label>
                                    </div>

                                    <div className="browser-spell-list">
                                        {availableSpells.length === 0 ? (
                                            <p className="no-results">
                                                {t('search.noResults') || 'No spells found'}
                                            </p>
                                        ) : (
                                            availableSpells.map(spell => (
                                                <div
                                                    key={spell.id}
                                                    className="browser-spell-item"
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault();
                                                            handleAddSpell(spell.id);
                                                        }
                                                    }}
                                                    onClick={() => handleAddSpell(spell.id)}
                                                    style={{
                                                        cursor: 'pointer',
                                                        padding: '8px 12px',
                                                        borderRadius: '4px',
                                                        border: '1px solid var(--desktop-border)',
                                                        marginBottom: '8px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px'
                                                    }}
                                                >
                                                    <span className="spell-rank" style={{
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontSize: '12px',
                                                        fontWeight: 'bold'
                                                    }}>{spell.rank}</span>
                                                    <span className="spell-name">{getLocalizedName(spell)}<FormerNameNote find={findFormer} category="spells" item={spell} query={searchQuery} /></span>
                                                    <div className="spell-traits-mini">
                                                        {spell.traits.slice(0, 3).map(trait => (
                                                            <span key={trait} className="trait-badge-mini">
                                                                {localizeTrait(trait, language, t)}
                                                            </span>
                                                        ))}
                                                    </div>
                                                    {addAsManual && (
                                                        <span style={{
                                                            marginLeft: 'auto',
                                                            fontSize: '11px',
                                                            color: 'var(--desktop-text-muted)'
                                                        }}><Icon name="scroll" /></span>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Daily Preparation Tab */}
                {activeTab === 'daily' && (
                    <div className="esoteric-daily-tab">
                        <p className="daily-description">
                            {t('esotericPolymath.dailyDescription') ||
                                'During your daily preparations, choose any one spell from your book of occult spells.'}
                        </p>

                        {swap && (
                            <div className="current-prep-card">
                                <h4>{t('esotericPolymath.keep').replace('{spell}', getLocalizedName(swap.spell))}</h4>
                                <div className="esoteric-swap-actions">
                                    {swap.choices.map(spell => (
                                        <button type="button" className="btn-secondary" key={spell.id}
                                            onClick={() => onCharacterUpdate(keepPolymathSpell(character, spell.id))}>
                                            {t('esotericPolymath.replace').replace('{spell}', getLocalizedName(spell))}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {currentDailyPrep && (
                            <div className="current-prep-card">
                                <h4>{t('esotericPolymath.currentPrep') || 'Current Preparation'}</h4>
                                <div className="current-prep-spell">
                                    <strong>{getLocalizedName(currentDailyPrep.spell)}</strong>
                                    <span className="spell-rank">{t('spell.rank')} {currentDailyPrep.spell.rank}</span>
                                </div>
                                <button
                                    className="btn-secondary"
                                    onClick={handleClearDailyPrep}
                                >
                                    {t('esotericPolymath.clear') || 'Clear Selection'}
                                </button>
                            </div>
                        )}

                        {dailySpells.length === 0 ? (
                            <p className="no-spells-message">
                                {t('esotericPolymath.noSpellsForDaily')}
                            </p>
                        ) : (
                            <div className="esoteric-spells-list">
                                <h4>{t('esotericPolymath.selectFromBook') || 'Select from Spellbook'}</h4>
                                {dailySpells.map(({ spell, isDailyPreparation, effect }) => (
                                    <div
                                        key={spell.id}
                                        className={`esoteric-spell-item ${isDailyPreparation ? 'selected' : ''}`}
                                        role="button"
                                        aria-pressed={isDailyPreparation}
                                        tabIndex={0}
                                        onKeyDown={e => {
                                            if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                                            e.preventDefault();
                                            if (!e.repeat) e.currentTarget.click();
                                        }}
                                        onClick={() => !isDailyPreparation && handleSelectDailyPrep(spell.id)}
                                    >
                                        <div className="spell-header">
                                            <h4 className="spell-name">{getLocalizedName(spell)}</h4>
                                            <div className="spell-meta">
                                                <span className="spell-rank">{t('spell.rank')} {spell.rank}</span>
                                                {isDailyPreparation && (
                                                    <span className="daily-badge">
                                                        {t('esotericPolymath.current') || 'Current'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="spell-traits">
                                            {spell.traits?.map((trait: string) => (
                                                <span key={trait} className="trait-badge">
                                                    {localizeTrait(trait, language, t)}
                                                </span>
                                            ))}
                                        </div>
                                        <p className="spell-effect">{t(effect)}</p>
                                        <div
                                            className="esoteric-spell-preview"
                                            dangerouslySetInnerHTML={{
                                                __html: cleanDescriptionForDisplay(localizedRaw(spell), language, character.level),
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};

export default EsotericPolymathModal;
