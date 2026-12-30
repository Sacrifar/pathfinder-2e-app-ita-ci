import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { localizeTrait } from '../../utils/traitLabel';
import { getHeritagesForAncestry, getVersatileHeritages, TranslatedHeritage, ancestries } from '../../data';
import type { Character } from '../../types';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { groupHeritages, heritageDisplayName } from './heritageBrowserLogic';
import '../../styles/desktop.css';

interface HeritageBrowserProps {
    ancestryId: string;
    currentHeritageId?: string;
    onClose: () => void;
    currentSkillChoice?: string;
    /** Character, to offer the skill/Lore picks of heritages with a curated skill grant (Lorekeeper Shisk) */
    character?: Character;
    onSelect: (heritageId: string, skillChoice?: string, grantPicks?: string[]) => void;
}

export const HeritageBrowser: React.FC<HeritageBrowserProps> = ({
    ancestryId,
    currentHeritageId,
    onClose,
    onSelect,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();

    const groups = useMemo(() => groupHeritages(getHeritagesForAncestry(ancestryId), getVersatileHeritages()), [ancestryId]);
    const availableHeritages = useMemo(() => [...groups.ancestry, ...groups.versatile], [groups]);
    // Names without the English source tag («(BB)»)
    const heritageName = (h: TranslatedHeritage) => heritageDisplayName(getName(h));

    const [selectedHeritage, setSelectedHeritage] = useState<TranslatedHeritage | null>(
        currentHeritageId ? availableHeritages.find(h => h.id === currentHeritageId) || null : null
    );

    const ancestry = ancestries.find(a => a.id === ancestryId);
    const ancestryName = ancestry ? getName(ancestry) : '';
    const title = `${t('builder.chooseHeritage') || 'Choose Heritage'}${ancestryName ? ` ${ancestryName}` : ''}`;

    const handleSelect = () => {
        if (selectedHeritage) {
            onSelect(selectedHeritage.id);
        }
    };

    if (availableHeritages.length === 0) {
        return (
            <div className="modal-overlay" onClick={onClose}>
                <div className="selection-modal heritage-browser" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2>{title}</h2>
                        <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                    </div>
                    <div className="modal-content">
                        <div className="empty-state">
                            <p>{t('builder.noHeritages') || 'No heritages available for this ancestry.'}</p>
                            <button className="modal-btn modal-btn-primary" onClick={() => onSelect('')}>
                                {t('actions.continue') || 'Continue'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal heritage-browser" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-content">
                    <div className="browser-sidebar">
                        <div className="selection-list">
                            {([
                                ['ancestry', groups.ancestry, t('builder.heritageGroupAncestry')],
                                ['versatile', groups.versatile, t('builder.heritageGroupVersatile')],
                            ] as const).filter(([, list]) => list.length > 0).map(([key, list, heading]) => (
                                <React.Fragment key={key}>
                                    {/* the headings only make sense when both groups are present */}
                                    {groups.ancestry.length > 0 && groups.versatile.length > 0 && (
                                        <div className="feat-group-header" role="heading" aria-level={4}>{heading}</div>
                                    )}
                                    {list.map(heritage => (
                                        <div
                                            key={heritage.id}
                                            {...selectionRow(selectedHeritage?.id === heritage.id)}
                                            className={`selection-list-item ${selectedHeritage?.id === heritage.id ? 'selected' : ''}`}
                                            data-testid={`heritage-${heritage.id}`}
                                            onClick={() => setSelectedHeritage(prev => (prev?.id === heritage.id ? null : heritage))}
                                        >
                                            <div className="item-name">{heritageName(heritage)}</div>
                                        </div>
                                    ))}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>

                    <div className="browser-detail">
                        {selectedHeritage ? (
                            <div className="detail-content">
                                <div className="detail-header">
                                    <h3>{heritageName(selectedHeritage)}</h3>
                                    {selectedHeritage.traits.length > 0 && (
                                        <div className="detail-badges">
                                            {selectedHeritage.traits.map(tr => (
                                                <span key={tr} className="badge trait badge-nocase">{localizeTrait(tr, language, t)}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="description-section">
                                    <p>{getDescription(selectedHeritage)}</p>
                                </div>

                                <p>{t('builder.choicesInPlan')}</p>

                                {selectedHeritage.features.length > 0 && (
                                    <div className="features-section">
                                        <h4>{t('browse.features')}</h4>
                                        {selectedHeritage.features.map((feature, i) => (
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
                                {t('browser.selectHeritage') || 'Select a heritage to view details'}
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
                        disabled={!selectedHeritage}
                    >
                        {t('actions.select') || 'Select'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HeritageBrowser;
