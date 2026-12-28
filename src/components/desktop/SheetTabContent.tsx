import React, { lazy, Suspense } from 'react';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyFeatSelection } from '../../utils/featSelection';
import { hasTactics } from '../../utils/commanderTactics';
import type { TabId } from './CharacterTabs';
import { RageToggle } from './RageToggle';
import { ArchetypeRageNotice } from './RageTempHpLockNotice';
import { RichTextEditor } from '../common/RichTextEditor';
import { ChunkBoundary } from '../common/ChunkBoundary';
import {
    WeaponsPanel, ImpulsePanel, DefensePanel, GearPanel, ResourcesPanel, SpellsPanel, PetsPanel, BattleFormTab,
    BiographyPanel, CraftingPanel, FeatsPanel, ActionsPanel, TacticsPanel, LoadingFallback,
} from './sheetPanels';

const RitualsPanel = lazy(() => import('./RitualsPanel').then(m => ({ default: m.RitualsPanel })));

type ActionClick = React.ComponentProps<typeof ActionsPanel>['onActionClick'];

interface SheetTabContentProps {
    activeTab: TabId;
    activeDetailsTab: 'biography' | 'notes';
    onDetailsTabChange: (tab: 'biography' | 'notes') => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    ac: number;
    formTabVisible: boolean;
    isBarbarian: boolean;
    onAddGear: () => void;
    onActionClick: ActionClick;
    onTogglePreparedTactic: (tacticId: string) => void;
    onOpenFeatBrowser?: (featId: string, entryLevel?: number, entryIndex?: number) => void;
    onDeitySelect: () => void;
}

// Lazy load BiographyPanel only when Details tab is accessed
const BiographyPanelContent: React.FC<{
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onDeitySelect: () => void;
}> = ({ character, onCharacterUpdate, onDeitySelect }) => (
    <BiographyPanel
        character={character}
        onBiographyUpdate={(biography) => {
            onCharacterUpdate({ ...character, biography });
        }}
        onDeitySelect={onDeitySelect}
        onSanctificationChange={(sanctification) => onCharacterUpdate(recalculateCharacter({ ...character, sanctification }))}
    />
);

/** Body of the desktop sheet's tabs: the panel of the active tab (main-content-area children) */
export const SheetTabContent: React.FC<SheetTabContentProps> = ({
    activeTab, activeDetailsTab, onDetailsTabChange, character, onCharacterUpdate, ac, formTabVisible, isBarbarian,
    onAddGear, onActionClick, onTogglePreparedTactic, onOpenFeatBrowser, onDeitySelect,
}) => {
    const { t } = useLanguage();
    return (
        // A tab whose lazy chunk is gone (old build after a deploy) leaves the rest of the sheet; changing tab resets the boundary (lotto H9b)
        <ChunkBoundary resetKey={activeTab}>
            {activeTab === 'weapons' && (
                <Suspense fallback={<LoadingFallback />}>
                    <WeaponsPanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'impulse' && (
                <Suspense fallback={<LoadingFallback />}>
                    <ImpulsePanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'defense' && (
                <Suspense fallback={<LoadingFallback />}>
                    <DefensePanel
                        character={character}
                        ac={ac}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'gear' && (
                <Suspense fallback={<LoadingFallback />}>
                    <GearPanel
                        character={character}
                        onAddGear={onAddGear}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'resources' && (
                <Suspense fallback={<LoadingFallback />}>
                    <ResourcesPanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'spells' && (
                <Suspense fallback={<LoadingFallback />}>
                    <SpellsPanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'pets' && (
                <Suspense fallback={<LoadingFallback />}>
                    <PetsPanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'form' && formTabVisible && (
                <Suspense fallback={<LoadingFallback />}>
                    <BattleFormTab
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'crafting' && (
                <Suspense fallback={<LoadingFallback />}>
                    <CraftingPanel
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {activeTab === 'rituals' && (
                <Suspense fallback={<LoadingFallback />}>
                    <RitualsPanel
                        rituals={character.spellcasting?.rituals || []}
                        onAddRitual={(id) => onCharacterUpdate({
                            ...character,
                            spellcasting: {
                                ...(character.spellcasting as NonNullable<Character['spellcasting']>),
                                rituals: Array.from(new Set([...(character.spellcasting?.rituals || []), id])),
                            },
                        })}
                        onRemoveRitual={(id) => onCharacterUpdate({
                            ...character,
                            spellcasting: {
                                ...(character.spellcasting as NonNullable<Character['spellcasting']>),
                                rituals: (character.spellcasting?.rituals || []).filter(r => r !== id),
                            },
                        })}
                    />
                </Suspense>
            )}

            {activeTab === 'feats' && (
                <Suspense fallback={<LoadingFallback />}>
                    <FeatsPanel
                        character={character}
                        // feats-grezzo: posizione della voce cliccata nella lista salvata
                        onFeatClick={(feat) =>onOpenFeatBrowser?.(feat.featId, feat.level, character.feats.indexOf(feat))}
                        onAddFeat={(feat, source) => {
                            // Added outside any plan slot: always appended (a slot index past the end never replaces another feat)
                            const updated = applyFeatSelection(character, { feat, source, slotType: undefined, level: character.level }, Number.MAX_SAFE_INTEGER);
                            if (updated) onCharacterUpdate(updated);
                        }}
                    />
                </Suspense>
            )}

            {activeTab === 'notes' && (
                <div className="notes-panel">
                    <div className="panel-header">
                        <h3>{t('tabs.notes') || 'Notes'}</h3>
                    </div>
                    <div className="notes-content">
                        <RichTextEditor
                            value={character.notes || ''}
                            onChange={(notes) => {
                                onCharacterUpdate({
                                    ...character,
                                    notes,
                                });
                            }}
                            placeholder={t('notes.startTyping') || 'Start typing...'}
                            maxLength={10000}
                        />
                    </div>
                </div>
            )}

            {activeTab === 'details' && (
                <div className="details-container">
                    {/* Internal tabs for Biography and Notes */}
                    <div className="details-tabs">
                        <button
                            className={`details-tab ${activeDetailsTab === 'biography' ? 'active' : ''}`}
                            onClick={() => onDetailsTabChange('biography')}
                        >
                            {t('details.biography') || 'Biography'}
                        </button>
                        <button
                            className={`details-tab ${activeDetailsTab === 'notes' ? 'active' : ''}`}
                            onClick={() => onDetailsTabChange('notes')}
                        >
                            {t('tabs.notes') || 'Notes'}
                        </button>
                    </div>

                    {/* Biography Tab Content */}
                    {activeDetailsTab === 'biography' && (
                        <Suspense fallback={<LoadingFallback />}>
                            <BiographyPanelContent character={character} onCharacterUpdate={onCharacterUpdate} onDeitySelect={onDeitySelect} />
                        </Suspense>
                    )}

                    {/* Notes Tab Content */}
                    {activeDetailsTab === 'notes' && (
                        <div className="notes-content-wrapper">
                            <RichTextEditor
                                value={character.notes || ''}
                                onChange={(notes) => {
                                    onCharacterUpdate({
                                        ...character,
                                        notes,
                                    });
                                }}
                                placeholder={t('notes.startTyping') || 'Start typing...'}
                                maxLength={10000}
                            />
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'actions' && (isBarbarian
                ? <RageToggle character={character} onCharacterUpdate={onCharacterUpdate} />
                : <ArchetypeRageNotice character={character} onCharacterUpdate={onCharacterUpdate} />)}

            {activeTab === 'actions' && (
                <Suspense fallback={<LoadingFallback />}>
                    <ActionsPanel
                        character={character}
                        onActionClick={onActionClick}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}

            {/* Commander Tactics Panel - Commander class or Commander Dedication */}
            {hasTactics(character) && activeTab === 'actions' && (
                <Suspense fallback={<LoadingFallback />}>
                    <TacticsPanel
                        character={character}
                        onTogglePreparedTactic={onTogglePreparedTactic}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                </Suspense>
            )}
        </ChunkBoundary>
    );
};
