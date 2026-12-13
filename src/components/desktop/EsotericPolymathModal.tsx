import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { localizeTrait } from '../../utils/traitLabel';
import { Icon } from '../common/Icon';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import '../../styles/esoteric-polymath.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getEsotericPolymathAvailableSpells,
    setEsotericPolymathDailyPreparation,
    addSpellToEsotericPolymathBook,
    removeSpellFromEsotericPolymathBook,
    removeManualSpellFromEsotericPolymathBook,
    initializeEsotericPolymathSpellbook,
    isManualSpell,
} from '../../utils/esotericPolymath';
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
    useBackToClose(isOpen && showSpellBrowser, () => setShowSpellBrowser(false));

    const [searchQuery, setSearchQuery] = useState('');
    const [rankFilter, setRankFilter] = useState<number | 'all'>('all');
    const [addAsManual, setAddAsManual] = useState(false);

    const allSpells = useMemo(() => getSpells(), []);

    // Get all spells in the spellbook
    const spellbookSpells = useMemo(() => {
        return getEsotericPolymathAvailableSpells(character);
    }, [character]);

    // Check if a spell is manual (from scroll)
    const checkIsManual = (spellId: string) => isManualSpell(character, spellId);

    // Get current daily preparation
    const currentDailyPrep = useMemo(() => {
        const dailyId = character.spellbook?.esotericPolymath?.dailyPreparation;
        if (!dailyId) return null;
        return spellbookSpells.find(s => s.spell.id === dailyId);
    }, [character, spellbookSpells]);

    // Filter occult spells for adding to spellbook
    const availableOccultSpells = useMemo(() => {
        const spellbookIds = new Set(spellbookSpells.map(s => s.spell.id));

        return allSpells
            .filter(spell => {
                // Must be occult tradition
                if (!spell.traditions.includes('occult')) return false;
                // Cantrips (rank 0) cannot be added
                if (spell.rank === 0) return false;
                // Already in spellbook
                if (spellbookIds.has(spell.id)) return false;
                // Rituals cannot be added
                if (spell.isRitual) return false;

                return true;
            })
            .filter(spell => {
                // Apply rank filter
                if (rankFilter !== 'all' && spell.rank !== rankFilter) return false;
                // Apply search
                if (searchQuery) {
                    const q = searchQuery.toLowerCase();
                    return spell.name.toLowerCase().includes(q) ||
                        spell.traits.some(t => t.toLowerCase().includes(q));
                }
                return true;
            })
            .slice(0, 50); // Limit for performance
    }, [allSpells, spellbookSpells, rankFilter, searchQuery]);

    // Initialize spellbook when modal opens (if not already initialized)
    useEffect(() => {
        if (isOpen && !character.spellbook?.esotericPolymath) {
            const initialized = initializeEsotericPolymathSpellbook(character);
            onCharacterUpdate(initialized);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onCharacterUpdate identity is unstable; adding it could re-trigger init
    }, [isOpen, character]);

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
        setShowSpellBrowser(false);
        setAddAsManual(false); // Reset after adding
    };

    // Handle removing spell from spellbook
    const handleRemoveSpell = (spellId: string, event: React.MouseEvent) => {
        event.stopPropagation();

        // Check if it's a manual spell and use appropriate removal function
        if (isManualSpell(character, spellId)) {
            const updated = removeManualSpellFromEsotericPolymathBook(character, spellId);
            onCharacterUpdate(updated);
        } else {
            const updated = removeSpellFromEsotericPolymathBook(character, spellId);
            onCharacterUpdate(updated);
        }
    };

    // Handle toggling manual status of a spell
    const handleToggleManual = (spellId: string, event: React.MouseEvent) => {
        event.stopPropagation();

        const manualSpells = character.spellbook?.esotericPolymath?.manualSpells || [];
        const isManual = manualSpells.includes(spellId);

        if (isManual) {
            // Convert to automatic by removing from manual spells list
            let updated = {
                ...character,
                spellbook: {
                    ...character.spellbook!,
                    esotericPolymath: {
                        ...character.spellbook!.esotericPolymath!,
                        manualSpells: manualSpells.filter(id => id !== spellId),
                    },
                },
            };
            // Also add to repertoire if not already there
            const knownSpells = updated.spellcasting?.knownSpells || [];
            if (!knownSpells.includes(spellId)) {
                updated = {
                    ...updated,
                    spellcasting: {
                        ...updated.spellcasting!,
                        knownSpells: [...knownSpells, spellId],
                    },
                };
            }
            onCharacterUpdate(updated);
        } else {
            // Convert to manual
            const updated = {
                ...character,
                spellbook: {
                    ...character.spellbook!,
                    esotericPolymath: {
                        ...character.spellbook!.esotericPolymath!,
                        manualSpells: [...manualSpells, spellId],
                    },
                },
            };
            onCharacterUpdate(updated);
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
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
                                {t('esotericPolymath.spellbookDescription') ||
                                    'Your spellbook contains all the occult spells you have learned. You can add new spells using the Occultism skill.'}
                            </p>
                            <button
                                className="btn-secondary"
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
                                {spellbookSpells.map(({ spell, isInRepertoire, effect }) => {
                                    const isManual = checkIsManual(spell.id);
                                    return (
                                    <div key={spell.id} className="esoteric-spell-item" style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        height: '100%'
                                    }}>
                                        <div className="spell-header">
                                            <h4 className="spell-name">
                                                {getLocalizedName(spell)}
                                                {isInRepertoire && (
                                                    <span className="repertoire-badge" title={t('esotericPolymath.inRepertoire')}>
                                                        <Icon name="check" /> {t('esotericPolymath.signature') || 'Signature'}
                                                    </span>
                                                )}
                                                {isManual && (
                                                    <span className="manual-badge" title={t('esotericPolymath.manualSpell') || 'From scroll/campaign'}>
                                                        <Icon name="scroll" /> {t('esotericPolymath.manual') || 'Manual'}
                                                    </span>
                                                )}
                                            </h4>
                                            <div className="spell-meta">
                                                <span className="spell-rank">{t('spell.rank')} {spell.rank}</span>
                                                <button
                                                    className="toggle-manual-btn"
                                                    onClick={(e) => handleToggleManual(spell.id, e)}
                                                    title={isManual
                                                        ? (t('esotericPolymath.makeAutomatic') || 'Mark as automatic (from repertoire)')
                                                        : (t('esotericPolymath.makeManual') || 'Mark as manual (from scroll)')
                                                    }
                                                    style={{ marginRight: '8px', fontSize: '11px', padding: '2px 6px' }}
                                                >
                                                    {isManual ? <><Icon name="sync" />→Auto</> : <><Icon name="scroll" />{language === 'it' ? '→Manuale' : '→Manual'}</>}
                                                </button>
                                                <button
                                                    className="remove-spell-btn"
                                                    onClick={(e) => handleRemoveSpell(spell.id, e)}
                                                    title={t('esotericPolymath.removeFromSpellbook') || 'Remove from spellbook'}
                                                    aria-label={t('esotericPolymath.removeFromSpellbook') || 'Remove from spellbook'}
                                                >
                                                    <Icon name="close" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="spell-traits">
                                            {spell.traits?.map((trait: string) => (
                                                <span key={trait} className="trait-badge">
                                                    {localizeTrait(trait, language, t)}
                                                </span>
                                            ))}
                                        </div>
                                        {/* Show effect description if not in repertoire, or if we want to explain what signature means */}
                                        <p className="spell-effect" style={{
                                            fontSize: '13px',
                                            color: 'var(--desktop-accent-blue)',
                                            margin: '0 0 8px 0'
                                        }}>
                                            {t(effect) || effect}
                                        </p>
                                    </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Spell Browser */}
                        {showSpellBrowser && (
                            <div className="spell-browser-overlay">
                                <div className="spell-browser-panel">
                                    <div className="browser-header">
                                        <h3>{t('esotericPolymath.addSpell') || 'Add Spell to Spellbook'}</h3>
                                        <button
                                            className="close-browser-btn"
                                            onClick={() => setShowSpellBrowser(false)}
                                            aria-label={t('ui.close')}
                                        >
                                            <Icon name="close" />
                                        </button>
                                    </div>

                                    <div className="browser-filters">
                                        <input
                                            type="text"
                                            placeholder={t('search.placeholder') || 'Search occult spells...'}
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
                                            padding: '8px 12px',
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
                                            <span>{t('esotericPolymath.addAsManual') || 'Add as scroll spell (protected from removal)'}</span>
                                        </label>
                                    </div>

                                    <div className="browser-spell-list">
                                        {availableOccultSpells.length === 0 ? (
                                            <p className="no-results">
                                                {t('search.noResults') || 'No spells found'}
                                            </p>
                                        ) : (
                                            availableOccultSpells.map(spell => (
                                                <div
                                                    key={spell.id}
                                                    className="browser-spell-item"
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
                                                    <span className="spell-name">{getLocalizedName(spell)}</span>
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

                        {spellbookSpells.length === 0 ? (
                            <p className="no-spells-message">
                                {t('esotericPolymath.noSpellsForDaily') || 'No spells in your spellbook. Add spells first.'}
                            </p>
                        ) : (
                            <div className="esoteric-spells-list">
                                <h4>{t('esotericPolymath.selectFromBook') || 'Select from Spellbook'}</h4>
                                {spellbookSpells.map(({ spell, isDailyPreparation, effect }) => (
                                    <div
                                        key={spell.id}
                                        className={`esoteric-spell-item ${isDailyPreparation ? 'selected' : ''}`}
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
                                            className="spell-description"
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
