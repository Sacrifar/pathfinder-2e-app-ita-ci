import { selectionRow } from './selectionRow';
import { useBackToClose } from '../../hooks/useBackToClose';
import { RichDescription } from '../common/RichDescription';
import { Icon } from '../common/Icon';
import React, { useState, useMemo, useContext } from 'react';
import { SheetDetailContext } from '../common/SheetDetailContext';
import { localizePrerequisiteLine } from '../../utils/spellText';
import { localizeTrait } from '../../utils/traitLabel';
import { customTraitLabel } from '../../utils/customTerms';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { DetailModal } from './DetailModal';
import { descriptionWithEffectiveFrequency, featFrequencyLines } from '../../utils/featFrequency';
import { featDamageNotes } from '../../utils/featInlineDamage';
import { getInvalidAncestryFeats } from '../../utils/characterRecalculator';
import { Character, CharacterFeat } from '../../types';
import { getFeats, LoadedFeat, getFeatById } from '../../data/pf2e-loader';
import { getCustomPackRevision, isCustomId } from '../../utils/customPack';
import { getUnmetDedicationFeats } from '../../utils/unmetFeatPrereqs';
import { getContentNameIt } from '../../data/translations';
import { FeatActionIcon } from '../../utils/actionIcons';
import { getFeatChoiceDisplayLabels, hasShownFeatChoices } from '../../utils/featChoiceDisplay';
import { getFeatsInPlay, getOwnedFeatEntries, getRedundantFeats, inactiveFeatNoteKey, isInactiveArchetypeFeat, isSupersededBackgroundTypo } from '../../utils/featSlotUsage';
import { getFeatPlanChoicesCached, isSameFeatEntry } from '../../utils/featPlanCache';
import { useWarmPlanCharacter } from '../../hooks/useWarmPlanCharacter';
import { matchesRemasterAlias } from '../../data/remasterAliases';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { isFeatTaken, isRepeatableFeat } from '../../utils/featAvailability';
import { makeDetailKey, resolveDetailFeat, type DetailKey } from '../../utils/featDetailKey';


interface FeatsPanelProps {
    character: Character;
    onFeatClick: (feat: CharacterFeat) => void;
    onAddFeat?: (feat: LoadedFeat, source: CharacterFeat['source']) => void;
    /** Touch sheet: feats are added from the plan, so hide the browse button and the sidebar hint. */
    hideBrowse?: boolean;
    /** Touch sheet (S10): a tap opens the feat read-only first; «Edit» in the detail then calls `onFeatClick` (the picker, where it can be removed). */
    detailFirst?: boolean;
}

interface FeatGroup {
    source: CharacterFeat['source'];
    label: string;
    feats: CharacterFeat[];
}

type CategoryFilter = 'all' | 'ancestry' | 'class' | 'skill' | 'general' | 'archetype';

export const FeatsPanel: React.FC<FeatsPanelProps> = React.memo(({
    character,
    onFeatClick,
    onAddFeat,
    hideBrowse = false,
    detailFirst = false,
}) => {
    const { t, language } = useLanguage();
    const findFormer = useFormerNames();
    const ln = useLocalizedName();
    const lrd = useLocalizedRawDescription();
    const openSheetDetail = useContext(SheetDetailContext);
    // Read-only detail of a taken feat (touch sheet only). Only the identity is kept: title, note and «Edit» are recomputed from the
    // current character at every render, so the open detail never shows a stale note.
    const [detailKey, setDetailKey] = useState<DetailKey | null>(null);
    const detailFeat: CharacterFeat | null = detailKey ? resolveDetailFeat(character.feats, detailKey) : null;

    // Browser state
    const [showBrowser, setShowBrowser] = useState(false);
    useBackToClose(showBrowser, () => setShowBrowser(false));

    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
    const [levelFilter, setLevelFilter] = useState<number | null>(null);
    const [selectedFeat, setSelectedFeat] = useState<LoadedFeat | null>(null);

    // Load all feats from pf2e data
    const customRevision = getCustomPackRevision();
    const allFeats = useMemo(() => getFeats(), [customRevision]); // eslint-disable-line react-hooks/exhaustive-deps

    // Get unique levels for filter dropdown
    const availableLevels = useMemo(() => {
        const levels = new Set(allFeats.map(f => f.level));
        return Array.from(levels).sort((a, b) => a - b);
    }, [allFeats]);

    // Filter feats based on search, category and level
    const filteredFeats = useMemo(() => {
        let feats = allFeats;

        // Filter by category
        if (categoryFilter !== 'all') {
            feats = feats.filter(f => f.category === categoryFilter);
        }

        // Filter by level
        if (levelFilter !== null) {
            feats = feats.filter(f => f.level === levelFilter);
        }

        // Filter by search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            feats = searchWithFormerNames(feats, searchQuery, f =>
                f.name.toLowerCase().includes(q) ||
                (f.nameIt || '').toLowerCase().includes(q) ||
                matchesRemasterAlias('feats', f.name, q) ||
                f.traits.some(t => t.toLowerCase().includes(q)) ||
                f.prerequisites.some(p => p.toLowerCase().includes(q)), 'feats', findFormer);
        }

        return feats.slice(0, 100); // Limit for performance
    }, [allFeats, categoryFilter, levelFilter, searchQuery, findFormer]);

    // Group character's feats by source
    const groupFeats = (): FeatGroup[] => {
        const groups: Record<CharacterFeat['source'], CharacterFeat[]> = {
            ancestry: [],
            class: [],
            general: [],
            skill: [],
            bonus: [],
            heritage: [],
        };

        character.feats.forEach(feat => {
            // Only show feats at or below current character level
            if (feat.level <= character.level && !isSupersededBackgroundTypo(feat)) {
                // A stored `source` outside the six groups (hand-edited / foreign sheet, e.g. 'archetype') must not crash the
                // panel: the entry goes to the group of its slot type when that is one, else to Class (archetype feats are class feats)
                const known = (key: unknown): key is CharacterFeat['source'] => typeof key === 'string' && Object.prototype.hasOwnProperty.call(groups, key);
                const group = known(feat.source) ? feat.source : known(feat.slotType) ? feat.slotType : 'class';
                groups[group].push(feat);
            }
        });

        return [
            { source: 'ancestry' as const, label: t('feats.ancestry') || 'Ancestry Feats', feats: groups.ancestry },
            { source: 'class' as const, label: t('feats.class') || 'Class Feats', feats: groups.class },
            { source: 'general' as const, label: t('feats.general') || 'General Feats', feats: groups.general },
            { source: 'skill' as const, label: t('feats.skill') || 'Skill Feats', feats: groups.skill },
            { source: 'bonus' as const, label: t('feats.bonus') || 'Bonus Feats', feats: groups.bonus },
            { source: 'heritage' as const, label: t('feats.heritage') || 'Heritage Feats', feats: groups.heritage },
        ].filter(group => group.feats.length > 0);
    };

    // Feats whose dedication is gone (kept, but flagged)
    const unmetFeats = useMemo(() => getUnmetDedicationFeats(character), [character]);
    /** Dedication names of the warning (Foundry names) in the sheet's language */
    const missingNames = (names: string[]): string =>
        names.map(n => (language === 'it' && getContentNameIt('feat', n)) || n).join(', ');

    // Stored choices shown with the same localized labels as the plan summary. The plan costs hundreds of ms: after a level
    // change or a pick it is computed in slices on the side (shared with the level plan) and the labels of the previous
    // character stay until it is ready, instead of freezing the first render.
    const hasChoices = hasShownFeatChoices(character);
    const planCharacter = useWarmPlanCharacter(character, { t, language, getName: ln }, hasChoices);
    const [choiceLabels, inactivePicks] = useMemo(
        () => {
            const labels = { t, language, getName: ln };
            const inactive = new Set<string>();
            // Same plan the level sidebar already built for this character (cached)
            const plan = hasShownFeatChoices(planCharacter) ? getFeatPlanChoicesCached(planCharacter, labels) : undefined;
            return [getFeatChoiceDisplayLabels(planCharacter, labels, plan, inactive), inactive] as const;
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [planCharacter, language],
    );
    /** Labels of this feat entry; a stale plan character only counts for entries that have not changed (same feat and choices at the same index) */
    const getChoiceLabels = (feat: CharacterFeat): string[] => {
        const index = character.feats.indexOf(feat);
        const same = planCharacter === character || isSameFeatEntry(planCharacter.feats[index], feat);
        return same ? choiceLabels.get(index) ?? [] : [];
    };

    /** Why an entry is set aside: the second class's grant or slot with Dual Class off, or an archetype-slot feat with Free Archetype off */
    const redundant = useMemo(() => getRedundantFeats(getFeatsInPlay(character)), [character]);
    const inactiveNote = (feat: CharacterFeat): string => t(redundant.has(feat) ? 'feats.redundant' : inactiveFeatNoteKey(character, feat));
    /** Subtitle of the read-only detail: every warning of the row (wrong ancestry, dedication missing, inactive Free Archetype) plus the stored sub-choices */
    const getDetailNote = (feat: CharacterFeat): string | undefined => {
        const parts: string[] = [];
        if (getInvalidAncestryFeats(character).includes(feat)) parts.push(t('builder.invalidAncestryFeat') || 'invalid: wrong ancestry, no effect');
        if (unmetFeats.some(u => u.feat === feat)) parts.push(t('feats.unmetDedicationShort') || 'dedication missing');
        if (redundant.has(feat) || isInactiveArchetypeFeat(character, feat)) parts.push(inactiveNote(feat));
        // A frequency another feat (or this one at a level) changes: ItemAlteration frequency-per (featFrequency.ts)
        // + the uses per day (frequency-max) and the actions its own rules change (lotto H4, L9)
        parts.push(...featFrequencyLines(character, feat, t, language), ...featDamageNotes(character, feat, t, language));
        // (the feat browser's note, featFrequencyNote, is these same lines)
        // (the same line is shown by the feat browser's detail on the desktop: featFrequencyNote)
        const choices = getChoiceLabels(feat);
        if (choices.length > 0) parts.push(choices.join(', '));
        return parts.length > 0 ? parts.join(' · ') : undefined;
    };
    /** Touch sheet: the feat opens in the sheet's own modal (outside the swipe track); standalone, in a modal of this panel */
    const openFeatDetail = (feat: CharacterFeat) => setDetailKey(makeDetailKey(feat, character.feats.indexOf(feat)));
    // In the sheet, the detail lives in the sheet's state: push it when it opens and again whenever what it shows changes
    // (character, language, plan labels); `onClose` tells us the sheet closed it.
    React.useEffect(() => {
        if (!openSheetDetail || !detailKey) return;
        const featData = detailFeat ? getFeatById(detailFeat.featId) : undefined;
        if (!detailFeat || !featData) { openSheetDetail(null); setDetailKey(null); return; }
        openSheetDetail({
            title: ln(featData), html: descriptionWithEffectiveFrequency(lrd(featData), character, detailFeat), action: featData.actionType ? { actionType: featData.actionType, actionCost: featData.actionCost } : undefined,
            edit: () => onFeatClick(detailFeat), note: getDetailNote(detailFeat), characterLevel: character.level, featLevel: featData.level,
            onClose: () => setDetailKey(null),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openSheetDetail, detailKey, detailFeat, character, language, choiceLabels, planCharacter, unmetFeats]);

    const featGroups = groupFeats().map(group => ({ ...group, count: getOwnedFeatEntries(character, group.feats).filter(f => !redundant.has(f)).length }));
    const totalFeats = featGroups.reduce((sum, group) => sum + group.count, 0);

    const getSourceColor = (source: CharacterFeat['source']): string => {
        switch (source) {
            case 'ancestry': return 'var(--desktop-accent-orange)';
            case 'class': return 'var(--desktop-accent-red)';
            case 'general': return 'var(--desktop-text-secondary)';
            case 'skill': return 'var(--desktop-accent-blue)';
            case 'bonus': return 'var(--desktop-accent-green)';
            case 'heritage': return 'var(--desktop-accent-purple)';
            default: return 'var(--desktop-text-secondary)';
        }
    };

    const categoryLabel = (category: string): string => {
        const key = 'label.' + category;
        const label = t(key);
        return label && label !== key ? label : category;
    };

    const getCategoryColor = (category: string): string => {
        switch (category) {
            case 'ancestry': return 'var(--desktop-accent-orange)';
            case 'class': return 'var(--desktop-accent-red)';
            case 'general': return 'var(--desktop-text-secondary)';
            case 'skill': return 'var(--desktop-accent-blue)';
            case 'archetype': return 'var(--desktop-accent-purple)';
            case 'mythic': return 'var(--desktop-accent-gold, #f1c40f)';
            default: return 'var(--desktop-accent-green)';
        }
    };

    /** A feat that can be taken only once and is already on the sheet (by slug or Foundry `_id`) cannot be added again */
    const alreadyTaken = (feat: LoadedFeat): boolean =>
        !isRepeatableFeat(feat) && isFeatTaken(character, feat);

    const handleAddFeat = (feat: LoadedFeat) => {
        if (onAddFeat) {
            // Map LoadedFeat category to CharacterFeat source
            let source: CharacterFeat['source'] = 'bonus';
            if (feat.category === 'ancestry') source = 'ancestry';
            else if (feat.category === 'class') source = 'class';
            else if (feat.category === 'general') source = 'general';
            else if (feat.category === 'skill') source = 'skill';

            onAddFeat(feat, source);
        }
        setShowBrowser(false);
        setSelectedFeat(null);
    };

    return (
        <div className="feats-panel">
            <div className="panel-header">
                <h3>{t('tabs.feats') || 'Feats'}</h3>
                <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="feat-count">{totalFeats} {t('feats.total') || 'total'}</span>
                    {!hideBrowse && <button className="header-btn" onClick={() => setShowBrowser(true)}>
                        + {t('actions.browseFeat') || 'Browse Feats'}
                    </button>}
                </div>
            </div>

            {featGroups.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon"><Icon name="feats" /></div>
                    <p>{t('builder.noFeats') || 'No feats selected yet.'}</p>
                    {!hideBrowse && <>
                        <p className="empty-state-hint">
                            {t('builder.addFeatHint') || 'Browse feats to add them to your character.'}
                        </p>
                        <button className="add-btn" onClick={() => setShowBrowser(true)}>
                            + {t('actions.browseFeat') || 'Browse Feats'}
                        </button>
                    </>}
                </div>
            ) : (
                <div className="feat-groups">
                    {featGroups.map(group => (
                        <div key={group.source} className="feat-group">
                            <div
                                className="feat-group-header"
                                style={{ borderLeftColor: getSourceColor(group.source) }}
                            >
                                <span className="group-name">{group.label}</span>
                                <span className="group-count">{group.count}</span>
                            </div>
                            <div className="feat-list">
                                {group.feats
                                    .sort((a, b) => a.level - b.level)
                                    .map((feat, featIdx) => {
                                        const featData = getFeatById(feat.featId);
                                        const featName = featData ? ln(featData) : isCustomId(feat.featId) ? `${t('customPackUi.missing')} · ${feat.featId}` : feat.featId;
                                        // Archetype-slot feats picked by hand are ignored when Free Archetype is off (granted ones stay active)
                                        const inactive = isInactiveArchetypeFeat(character, feat);
                                        const unmet = unmetFeats.find(u => u.feat === feat);
                                        return (
                                            <div
                                                key={`${feat.featId}-${feat.level}-${featIdx}`}
                                                className={`feat-item${inactive ? ' feat-inactive' : ''}`}
                                                style={inactive ? { opacity: 0.5, textDecoration: 'line-through' } : undefined}
                                                title={inactive || redundant.has(feat) ? inactiveNote(feat) : undefined}
                                                data-testid={`owned-${featData?.id ?? feat.featId}`}
                                                onClick={() => (detailFirst && featData ? openFeatDetail(feat) : onFeatClick(feat))}
                                                // Riga raggiungibile con Tab e attivabile con Invio / Spazio come il clic; il nome accessibile e' il testo della riga
                                                role="button"
                                                tabIndex={0}
                                                onKeyDown={e => {
                                                    if (e.target !== e.currentTarget) return;
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        if (detailFirst && featData) openFeatDetail(feat); else onFeatClick(feat);
                                                    }
                                                }}
                                            >
                                                <span className="feat-level">{t('ui.levelAbbr')} {feat.level}</span>
                                                <span className="feat-name">{featName}{redundant.has(feat) && ` (${inactiveNote(feat)})`}</span>
                                                {unmet && (
                                                    <span
                                                        className="feat-warning"
                                                        style={{ color: 'var(--desktop-accent-orange)', marginLeft: 6 }}
                                                        title={`${t('feats.unmetDedication') || 'Prerequisite not met'}: ${missingNames(unmet.missing)}`}
                                                    ><Icon name="warning" label={`${t('feats.unmetDedication') || 'Prerequisite not met'}: ${missingNames(unmet.missing)}`} /></span>
                                                )}
                                                {(() => {
                                                    const readableChoices = getChoiceLabels(feat);
                                                    return readableChoices.length > 0 ? (
                                                        <span className="feat-choices">
                                                            ({readableChoices.map((choice, i) => (
                                                                <React.Fragment key={i}>
                                                                    {i > 0 && ', '}
                                                                    {inactivePicks.has(choice) ? <span className="feat-choice-off">{choice}</span> : choice}
                                                                </React.Fragment>
                                                            ))})
                                                        </span>
                                                    ) : null;
                                                })()}
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Standalone only: inside the touch sheet the detail is drawn by the sheet (a track with will-change: transform would confine the overlay) */}
            {detailFirst && !openSheetDetail && (() => {
                const detailData = detailFeat ? getFeatById(detailFeat.featId) : undefined;
                return <DetailModal
                    isOpen={detailFeat !== null && detailData !== undefined}
                    onClose={() => setDetailKey(null)}
                    title={detailData ? ln(detailData) : ''}
                    subtitle={detailFeat ? getDetailNote(detailFeat) : undefined}
                    actions={<button type="button" className="btn-primary" onClick={() => { const feat = detailFeat; setDetailKey(null); if (feat) onFeatClick(feat); }}>{t('actions.edit')}</button>}
                >
                    {detailData?.actionType && detailData.actionType !== 'passive' && <div className="action-cost-display"><span className="cost-icon"><FeatActionIcon actionType={detailData.actionType} actionCost={detailData.actionCost} /></span></div>}
                    <RichDescription className="action-full-description" html={detailData && detailFeat ? descriptionWithEffectiveFrequency(lrd(detailData), character, detailFeat) : ''} language={language} characterLevel={character.level} featLevel={detailData?.level} empty={t('mobileSheet.noDescription')} />
                </DetailModal>;
            })()}

            {/* Feat Browser Modal */}
            {showBrowser && (
                <div className="modal-overlay" onClick={() => setShowBrowser(false)}>
                    <div className="feat-browser-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{t('browser.feats') || 'Feat Browser'}</h3>
                            <button className="modal-close" onClick={() => setShowBrowser(false)} aria-label={t('ui.close')}><Icon name="close" /></button>
                        </div>

                        <div className="browser-filters">
                            <input
                                type="text"
                                placeholder={t('search.placeholder') || 'Search feats...'}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="search-input"
                            />
                            <BrowserFiltersToggle />
                            <div className="filter-row">
                                <div className="category-filters">
                                    {(['all', 'ancestry', 'class', 'skill', 'general', 'archetype'] as const).map(cat => (
                                        <button
                                            key={cat}
                                            className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                                            onClick={() => setCategoryFilter(cat)}
                                        >
                                            {cat === 'all' ? t('filters.all') || 'All' : categoryLabel(cat)}
                                        </button>
                                    ))}
                                </div>
                                <select
                                    className="level-filter"
                                    value={levelFilter ?? ''}
                                    onChange={e => setLevelFilter(e.target.value ? Number(e.target.value) : null)}
                                >
                                    <option value="">{t('filters.allLevels') || 'All Levels'}</option>
                                    {availableLevels.map(level => (
                                        <option key={level} value={level}>
                                            {t('filters.level') || 'Level'} {level}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="browser-content">
                            <div className="feat-browser-list">
                                {filteredFeats.length === 0 ? (
                                    <div className="no-results">
                                        {t('search.noResults') || 'No feats found matching your criteria.'}
                                    </div>
                                ) : (
                                    filteredFeats.map(feat => (
                                        <div
                                            key={feat.rawId || feat.id}
                                            {...selectionRow(selectedFeat?.id === feat.id)}
                                            className={`feat-list-item ${selectedFeat?.id === feat.id ? 'selected' : ''}`}
                                            onClick={() => setSelectedFeat(feat)}
                                        >
                                            <div className="feat-item-header">
                                                <span className="feat-item-name">{ln(feat)}<FormerNameNote find={findFormer} category="feats" item={feat} query={searchQuery} /></span>
                                                {feat.actionType !== 'passive' && (
                                                    <span
                                                        className="feat-item-action"
                                                        title={t(`actions.${feat.actionType}`)}
                                                    >
                                                        <FeatActionIcon actionType={feat.actionType} actionCost={feat.actionCost} />
                                                    </span>
                                                )}
                                            </div>
                                            <div className="feat-item-meta">
                                                <span className="feat-item-level">{t('ui.levelAbbr')} {feat.level}</span>
                                                <span
                                                    className="feat-item-category"
                                                    style={{ color: getCategoryColor(feat.category) }}
                                                >
                                                    {categoryLabel(feat.category)}
                                                </span>
                                                {feat.rarity !== 'common' && (
                                                    <span className={`feat-item-rarity rarity-${feat.rarity}`}>
                                                        {localizeTrait(feat.rarity, language, t)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {selectedFeat && (
                                <div className="feat-detail">
                                    <div className="feat-detail-header">
                                        <h4>{ln(selectedFeat)}</h4>
                                        {selectedFeat.actionType !== 'passive' && (
                                            <span className="feat-detail-action">
                                                <FeatActionIcon actionType={selectedFeat.actionType} actionCost={selectedFeat.actionCost} />
                                            </span>
                                        )}
                                    </div>

                                    <div className="feat-detail-meta">
                                        <span className="detail-level">{t('feat.level')} {selectedFeat.level}</span>
                                        <span
                                            className="detail-category"
                                            style={{ color: getCategoryColor(selectedFeat.category) }}
                                        >
                                            {categoryLabel(selectedFeat.category)}
                                        </span>
                                        {selectedFeat.rarity !== 'common' && (
                                            <span className={`detail-rarity rarity-${selectedFeat.rarity}`}>
                                                {localizeTrait(selectedFeat.rarity, language, t)}
                                            </span>
                                        )}
                                    </div>

                                    {selectedFeat.traits.length > 0 && (
                                        <div className="feat-traits-section">
                                            <div className="traits-list">
                                                {selectedFeat.traits.map(trait => (
                                                    <span key={trait} className="trait-tag">{customTraitLabel(trait, language, t, selectedFeat.id)}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {selectedFeat.prerequisites.length > 0 && (
                                        <div className="feat-prerequisites">
                                            <span className="prereq-label">
                                                {t('feats.prerequisites') || 'Prerequisites'}:
                                            </span>
                                            <span className="prereq-list">
                                                {localizePrerequisiteLine(selectedFeat.prerequisites, language)}
                                            </span>
                                        </div>
                                    )}

                                    <RichDescription className="feat-description" html={lrd(selectedFeat)} language={language} characterLevel={character.level} featLevel={selectedFeat.level} />

                                    <button
                                        className="add-feat-btn"
                                        onClick={() => handleAddFeat(selectedFeat)}
                                        disabled={alreadyTaken(selectedFeat)}
                                    >
                                        {alreadyTaken(selectedFeat) ? t('feats.alreadyTaken') : `+ ${t('actions.addToCharacter') || 'Add to Character'}`}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default FeatsPanel;
