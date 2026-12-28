import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { localizeTrait } from '../../utils/traitLabel';
import { ancestries, TranslatedAncestry } from '../../data';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { abilityLabel } from '../../utils/uiLabels';
import { languageLabel } from '../../data/languages';
import '../../styles/desktop.css';
import { isTouchDevice } from '../../hooks/useTouchDevice';

interface AncestryBrowserProps {
    currentAncestryId?: string;
    onClose: () => void;
    onSelect: (ancestryId: string) => void;
}

export const AncestryBrowser: React.FC<AncestryBrowserProps> = ({
    currentAncestryId,
    onClose,
    onSelect,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAncestry, setSelectedAncestry] = useState<TranslatedAncestry | null>(
        currentAncestryId ? ancestries.find(a => a.id === currentAncestryId) || null : null
    );

    const filteredAncestries = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return ancestries.filter(a =>
            a.name.toLowerCase().includes(q) ||
            a.nameIt?.toLowerCase().includes(q)
        );
    }, [searchQuery]);

    const handleSelect = () => {
        if (selectedAncestry) {
            onSelect(selectedAncestry.id);
        }
    };

    const formatBoosts = (boosts: string[]) => {
        return boosts.map(b => abilityLabel(t, b)).join(', ');
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal ancestry-browser" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.chooseAncestry') || 'Choose Ancestry'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-content">
                    <div className="browser-sidebar">
                        <div className="search-box">
                            <input
                                type="text"
                                placeholder={t('search.placeholder') || 'Search...'}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                autoFocus={!isTouchDevice()}
                            />
                        </div>

                        <div className="selection-list">
                            {filteredAncestries.map(ancestry => (
                                <div
                                    key={ancestry.id}
                                    {...selectionRow(selectedAncestry?.id === ancestry.id)}
                                    className={`selection-list-item ${selectedAncestry?.id === ancestry.id ? 'selected' : ''}`}
                                    data-testid={`ancestry-${ancestry.id}`}
                                    onClick={() => setSelectedAncestry(prev => (prev?.id === ancestry.id ? null : ancestry))}
                                >
                                    <div className="item-name">{getName(ancestry)}</div>
                                    <div className="item-badges">
                                        <span className="badge hp">{t('stats.hpShort')} {ancestry.hitPoints}</span>
                                        <span className="badge">{t('pets.size.' + String(ancestry.size).toLowerCase())}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="browser-detail">
                        {selectedAncestry ? (
                            <div className="detail-content">
                                <div className="detail-header">
                                    <h3>{getName(selectedAncestry)}</h3>
                                    <div className="detail-badges">
                                        <span className="badge rarity">{localizeTrait(selectedAncestry.rarity, language, t)}</span>
                                        {selectedAncestry.traits.map(tr => (
                                            <span key={tr} className="badge trait">{localizeTrait(tr, language, t)}</span>
                                        ))}
                                    </div>
                                </div>

                                <div className="stats-row">
                                    <div className="stat-item">
                                        <span className="stat-label">{t('ui.hitPoints')}</span>
                                        <span className="stat-value hp">{selectedAncestry.hitPoints}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">{t('common.size')}</span>
                                        <span className="stat-value">{t('pets.size.' + String(selectedAncestry.size).toLowerCase())}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">{t('common.speed')}</span>
                                        <span className="stat-value">{formatDistance(selectedAncestry.speed, language)}</span>
                                    </div>
                                </div>

                                <div className="boosts-section">
                                    <div className="boost-group">
                                        <span className="boost-label">{t('ui.abilityBoosts')}:</span>
                                        <span className="boost-value positive">
                                            {formatBoosts(selectedAncestry.abilityBoosts)}
                                        </span>
                                    </div>
                                    {selectedAncestry.abilityFlaws.length > 0 && (
                                        <div className="boost-group">
                                            <span className="boost-label">{t('ui.abilityFlaw')}:</span>
                                            <span className="boost-value negative">
                                                {selectedAncestry.abilityFlaws.map(f => abilityLabel(t, f)).join(', ')}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="languages-section">
                                    <span className="section-label">{t('ui.languages')}:</span>
                                    <span className="languages-value">
                                        {selectedAncestry.languages.map(l => languageLabel(l, language)).join(', ')}
                                    </span>
                                </div>

                                <div className="description-section">
                                    <p>{getDescription(selectedAncestry)}</p>
                                </div>

                                {selectedAncestry.features.length > 0 && (
                                    <div className="features-section">
                                        <h4>{t('browse.features')}</h4>
                                        {selectedAncestry.features.map((feature, i) => (
                                            <div key={i} className="feature-item">
                                                <strong>{getName(feature)}</strong>
                                                <p>{getDescription(feature)}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="empty-state">
                                {t('browser.selectAncestry') || 'Select an ancestry to view details'}
                            </div>
                        )}
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleSelect}
                        disabled={!selectedAncestry}
                    >
                        {t('actions.select') || 'Select'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AncestryBrowser;
