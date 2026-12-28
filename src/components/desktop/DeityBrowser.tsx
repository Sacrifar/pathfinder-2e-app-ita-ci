/**
 * DeityBrowser Component
 * Browse and select deities for your character
 */

import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { Deity, DeityRef } from '../../types/deity';
import { getDeities } from '../../data/deities';
import { DOMAINS } from '../../utils/clericDomainSystem';
import { getDeityText, getDeityGroupLabel, getDeitySpellName, getDeityRefName } from '../../data/deityTranslations';

interface DeityBrowserProps {
    onSelectDeity: (deity: Deity) => void;
    onClose: () => void;
}

export const DeityBrowser: React.FC<DeityBrowserProps> = ({
    onSelectDeity,
    onClose,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [searchQuery, setSearchQuery] = useState('');
    const [fontFilter, setFontFilter] = useState<'all' | 'heal' | 'harm' | 'both'>('all');
    const [groupFilter, setGroupFilter] = useState('');
    const [selectedDeity, setSelectedDeity] = useState<Deity | null>(null);

    const allDeities = useMemo(() => getDeities(), []);
    const groups = useMemo(
        () => [...new Set(allDeities.map(d => d.group))].sort((a, b) => getDeityGroupLabel(a, language).localeCompare(getDeityGroupLabel(b, language))),
        [allDeities, language],
    );
    const txt = (d: Deity, f: Parameters<typeof getDeityText>[1]) => getDeityText(d, f, language);

    const domainName = (id: string) => {
        const d = DOMAINS[id];
        if (!d) return id;
        return language === 'it' ? d.nameIt : d.name;
    };
    const refName = (r: DeityRef) => getDeityRefName(r, language);
    const spellName = (name: string) => getDeitySpellName(name, language);

    // Filter deities
    const filteredDeities = useMemo(() => {
        let deities = allDeities;

        // Filter by font
        if (fontFilter !== 'all') {
            deities = deities.filter(d => d.font === fontFilter);
        }

        if (groupFilter) {
            deities = deities.filter(d => d.group === groupFilter);
        }

        // Filter by search (name, domain, area of concern)
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            deities = deities.filter(d =>
                d.name.toLowerCase().includes(q) ||
                (d.nameIt && d.nameIt.toLowerCase().includes(q)) ||
                (d.areasOfConcern && d.areasOfConcern.toLowerCase().includes(q)) ||
                (txt(d, 'areasOfConcern') || '').toLowerCase().includes(q) ||
                [...d.domains, ...(d.alternateDomains || [])].some(id =>
                    id.includes(q) || (DOMAINS[id]?.nameIt || '').toLowerCase().includes(q))
            );
        }

        return deities;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allDeities, fontFilter, groupFilter, searchQuery, language]);

    const getDeityName = (deity: Deity) => {
        return language === 'it' && deity.nameIt ? deity.nameIt : deity.name;
    };

    /** Text of the divine font icon: aria-label of the icon and mouse tooltip of its wrapper */
    const fontLabel = (deity: Deity): string | undefined => {
        if (deity.font === 'heal') return `${t('deity.font')}: ${t('deity.fontHeal')}`;
        if (deity.font === 'harm') return `${t('deity.font')}: ${t('deity.fontHarm')}`;
        if (deity.font === 'both') return `${t('deity.font')}: ${t('deity.fontBoth')}`;
        return undefined;
    };
    const fontIcon = (deity: Deity) => (
        <>
            {deity.font === 'heal' && <Icon name="heal-font" label={fontLabel(deity)} />}
            {deity.font === 'harm' && <Icon name="harm-font" label={fontLabel(deity)} />}
            {deity.font === 'both' && <Icon name="dual-font" label={fontLabel(deity)} />}
        </>
    );

    const row = (label: string, value: React.ReactNode, className = '') => (
        <div className={`detail-row ${className}`}>
            <span className="detail-label">{label}</span>
            <span className="detail-value">{value}</span>
        </div>
    );

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="deity-browser-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{t('deity.selectDeity') || 'Select Deity'}</h3>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-filters">
                    <input
                        type="text"
                        placeholder={t('deity.searchDeities') || 'Search deities...'}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                    <BrowserFiltersToggle />

                    <div className="filter-row">
                        {/* Font Filter */}
                        <div className="font-filters">
                            <button
                                className={`filter-btn ${fontFilter === 'all' ? 'active' : ''}`}
                                onClick={() => setFontFilter('all')}
                            >
                                {t('deity.allFonts') || 'All Fonts'}
                            </button>
                            <button
                                className={`filter-btn font-btn heal ${fontFilter === 'heal' ? 'active' : ''}`}
                                onClick={() => setFontFilter('heal')}
                            >
                                {t('deity.fontHeal') || 'Heal'}
                            </button>
                            <button
                                className={`filter-btn font-btn harm ${fontFilter === 'harm' ? 'active' : ''}`}
                                onClick={() => setFontFilter('harm')}
                            >
                                {t('deity.fontHarm') || 'Harm'}
                            </button>
                            <button
                                className={`filter-btn font-btn both ${fontFilter === 'both' ? 'active' : ''}`}
                                onClick={() => setFontFilter('both')}
                            >
                                {t('deity.fontBoth') || 'Both'}
                            </button>
                        </div>
                        <select
                            className="deity-group-select"
                            value={groupFilter}
                            onChange={e => setGroupFilter(e.target.value)}
                        >
                            <option value="">{t('deity.allGroups') || 'All groups'}</option>
                            {groups.map(g => <option key={g} value={g}>{getDeityGroupLabel(g, language)}</option>)}
                        </select>
                    </div>
                </div>

                <div className="browser-content">
                    <div className="deity-list">
                        {filteredDeities.map(deity => (
                            <div
                                key={deity.id}
                                {...selectionRow(selectedDeity?.id === deity.id)}
                                className={`deity-list-item ${selectedDeity?.id === deity.id ? 'selected' : ''}`}
                                data-testid={`deity-${deity.id}`}
                                onClick={() => setSelectedDeity(prev => (prev?.id === deity.id ? null : deity))}
                            >
                                <span className="deity-name">{getDeityName(deity)}</span>
                                <span className="deity-font" title={fontLabel(deity)}>{fontIcon(deity)}</span>
                            </div>
                        ))}
                    </div>

                    {selectedDeity && (
                        <div className="deity-detail">
                            <div className="deity-detail-header">
                                <h4>{getDeityName(selectedDeity)}</h4>
                                <span className="deity-font-badge" title={fontLabel(selectedDeity)}>{fontIcon(selectedDeity)}</span>
                            </div>

                            {selectedDeity.title && <div className="deity-title"><em>{txt(selectedDeity, 'title')}</em></div>}
                            <div className="deity-source">
                                {t(`deity.category.${selectedDeity.category}`) || selectedDeity.category} · {getDeityGroupLabel(selectedDeity.group, language)}
                                {selectedDeity.source && ` · ${selectedDeity.source}`}
                            </div>

                            <div className="deity-detail-grid">
                                {row(t('deity.font') || 'Font',
                                    selectedDeity.font === 'heal' ? (t('deity.fontHeal') || 'Heal')
                                        : selectedDeity.font === 'harm' ? (t('deity.fontHarm') || 'Harm')
                                            : selectedDeity.font === 'both' ? (t('deity.fontBoth') || 'Both')
                                                : (t('deity.fontNone') || 'None'))}

                                {row(t('deity.sanctification') || 'Sanctification',
                                    selectedDeity.sanctification
                                        ? `${selectedDeity.sanctification.modal === 'must' ? (t('deity.sanctMust') || 'Must be') : (t('deity.sanctCan') || 'Can be')} ${selectedDeity.sanctification.what.map(w => t(`deity.sanct.${w}`) || w).join(' / ')}`
                                        : (t('deity.sanctNone') || 'None'))}

                                {selectedDeity.attributes && selectedDeity.attributes.length > 0 &&
                                    row(t('deity.divineAttribute') || 'Divine Attribute',
                                        selectedDeity.attributes.map(a => t(`ability.${a}`) || a).join(` ${t('deity.or') || 'or'} `))}

                                {selectedDeity.favoredWeapons.length > 0 &&
                                    row(t('deity.favoredWeapon') || 'Favored Weapon', selectedDeity.favoredWeapons.map(refName).join(', '))}

                                {selectedDeity.skills.length > 0 &&
                                    row(t('deity.skill') || 'Divine Skill', selectedDeity.skills.map(refName).join(', '))}

                                {selectedDeity.domains.length > 0 && (
                                    <div className="detail-row domains-row">
                                        <span className="detail-label">{t('deity.domains') || 'Domains'}</span>
                                        <div className="detail-value domain-tags">
                                            {selectedDeity.domains.map(domain => (
                                                <span key={domain} className="domain-tag">{domainName(domain)}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedDeity.alternateDomains && selectedDeity.alternateDomains.length > 0 && (
                                    <div className="detail-row domains-row">
                                        <span className="detail-label">{t('deity.alternateDomains') || 'Alternate Domains'}</span>
                                        <div className="detail-value domain-tags">
                                            {selectedDeity.alternateDomains.map(domain => (
                                                <span key={domain} className="domain-tag">{domainName(domain)}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedDeity.spells && selectedDeity.spells.length > 0 &&
                                    row(t('deity.clericSpells') || 'Cleric Spells',
                                        selectedDeity.spells.map(s => `${s.rank}: ${spellName(s.name)}`).join(', '))}

                                {selectedDeity.areasOfConcern &&
                                    row(t('deity.areasOfConcern') || 'Areas of Concern', txt(selectedDeity, 'areasOfConcern'))}

                                {selectedDeity.symbol &&
                                    row(t('deity.symbol') || 'Symbol', txt(selectedDeity, 'symbol'))}

                                {selectedDeity.sacredAnimal &&
                                    row(t('deity.sacredAnimal') || 'Sacred Animal', txt(selectedDeity, 'sacredAnimal'))}

                                {selectedDeity.sacredColors &&
                                    row(t('deity.sacredColors') || 'Sacred Colors', txt(selectedDeity, 'sacredColors'))}

                                {selectedDeity.members &&
                                    row(t('deity.members') || 'Members', selectedDeity.members)}
                            </div>

                            {selectedDeity.edicts && (
                                <div className="deity-edicts">
                                    <span className="edicts-label">{t('deity.edicts') || 'Edicts'}:</span> {txt(selectedDeity, 'edicts')}
                                </div>
                            )}

                            {selectedDeity.anathema && (
                                <div className="deity-anathema">
                                    <span className="anathema-label">{t('deity.anathema') || 'Anathema'}:</span> {txt(selectedDeity, 'anathema')}
                                </div>
                            )}

                            <button
                                className="select-deity-btn"
                                onClick={() => {
                                    onSelectDeity(selectedDeity);
                                    onClose();
                                }}
                            >
                                + {t('deity.select') || 'Select'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DeityBrowser;
