import React from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { archetypeSpellcastingHeading } from '../../../utils/archetypeSpellFlags';
import { localizeArchetypeName } from '../../../utils/archetypeDedication';
import { spellRowTraditionMismatch } from '../../../utils/spellPanelStats';
import { getSpellcastingStats, type SpellcastingStats } from '../../../utils/spellStats';
import { getArchetypeEntryView, setDirgeCantrip, type ArchetypeEntryView } from '../../../utils/spellListData';
import { isReanimatorArchetypeSignature } from '../../../utils/reanimatorFeats';
import { getSpellDamageRank } from '../../../utils/spellRollModifiers';
import { getVariantMaxActions, hasActionVariants } from '../../../utils/spellVariants';
import { spellVariantKey } from '../../../utils/spellVariantKey';
import { SpellVariantSelect } from '../SpellVariantSelect';
import { toggleArchetypeSlotOf, removeArchetypeSpellOf, setArchetypeSpellRankOf } from '../../../utils/spellsPanelState';
import { getSpellById } from '../../../data/pf2e-loader';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { classes } from '../../../data';
import type { Character } from '../../../types';
import type { ArchetypeSpellcastingEntry } from '../../../types/character';
import { Icon } from '../../common/Icon';
import { SpellSlotCount, SpellSlotIcons } from '../SpellSlotIcons';
import { SpellModificationSelect } from '../SpellModificationSelect';
import { SummonPickerModal } from '../SummonPickerModal';
import { getSpelldrinkerSummon } from '../../../utils/summonSources';
import { renderSpellActionIcon } from '../spellActionIcon';
import { abilityAbbrev, formatModifier } from './spellFormat';

interface DirgeControlsProps {
    character: Character;
    entry?: ArchetypeSpellcastingEntry;
    dirge: NonNullable<ArchetypeEntryView['dirge']>;
    onRemove: (id: string, event: React.MouseEvent) => void;
    onCharacterUpdate: (character: Character) => void;
}

export function DirgeControls({ character, entry, dirge, onRemove, onCharacterUpdate }: DirgeControlsProps) {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    if (!dirge.known.length && !dirge.prepared.length) return null;
    return <>
        <div className="spell-actions-row">
            <span>{t('stats.knownSpells')} {dirge.known.length}{dirge.bookLimit > 0 && `/${dirge.bookLimit}`}</span>
            {dirge.known.map(s => dirge.protectedIds.has(s.id) ? <span key={s.id}>{getName(s)}</span> : <button key={s.id} className="spell-action-btn"
                title={t('actions.removeSpell')} onClick={e => onRemove(s.id, e)}>
                {getName(s)} <Icon name="close" />
            </button>)}
        </div>
        <div className="spell-actions-row">
            <span>{t('spells.preparedCantrips')} {dirge.prepared.length}/{dirge.limit}</span>
            {dirge.slots.map((spell, i) => <select key={i} value={spell?.id ?? ''}
                aria-label={`${t('spells.preparedCantrips')} ${i + 1}`}
                onChange={e => onCharacterUpdate(setDirgeCantrip(character, i, e.target.value || null, entry))}>
                <option value="">{t('spell.notPrepared')}</option>
                {spell && !dirge.known.includes(spell) && <option value={spell.id} disabled>{getName(spell)}</option>}
                {dirge.known.map(s => <option key={s.id} value={s.id}
                    disabled={!dirge.canPrepare(i, s)}>{getName(s)}</option>)}
            </select>)}
        </div>
    </>;
}

interface ArchetypeSpellEntryProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    archetypeEntry: ArchetypeSpellcastingEntry;
    variantActions: Record<string, number>;
    onVariantActionsChange: (update: (prev: Record<string, number>) => Record<string, number>) => void;
    /** Apre il browser degli incantesimi sulla voce d'archetipo `slug` (lo stato del browser sta nel pannello) */
    onAddSpell: (archetypeSlug: string) => void;
    onOpenDiceBox: (spell: LoadedSpell, event: React.MouseEvent, rank: number | undefined, stats: SpellcastingStats) => void;
    /** Rango aperto/chiuso e titolo comprimibile: la scelta e' memorizzata nel pannello, per personaggio */
    isRankOpen: (key: string, rank: number, highest?: number) => boolean;
    renderRankToggle: (key: string, rank: number, title: string, highest?: number) => React.ReactNode;
}

/** Incantesimi di una voce d'archetipo (es. Mago con Dedizione del Chierico): statistiche, cantrip e ranghi con slot */
export const ArchetypeSpellEntry: React.FC<ArchetypeSpellEntryProps> = ({
    character, onCharacterUpdate, archetypeEntry, onAddSpell, onOpenDiceBox, isRankOpen, renderRankToggle,
    variantActions, onVariantActionsChange,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();

    const handleToggleSlot = (entry: ArchetypeSpellcastingEntry, rank: number, free: boolean) => {
        const updated = toggleArchetypeSlotOf(character, entry, rank, free);
        if (updated) onCharacterUpdate(updated);
    };
    const handleRemoveSpell = (entry: ArchetypeSpellcastingEntry, spellId: string) => {
        onCharacterUpdate(removeArchetypeSpellOf(character, entry, spellId));
    };
    // Place a known spell at a higher rank (heightened); the base rank clears the override
    const handleSetSpellRank = (entry: ArchetypeSpellcastingEntry, sp: LoadedSpell, rank: number) => {
        onCharacterUpdate(setArchetypeSpellRankOf(character, entry, sp, rank));
    };

    // Spell picked under another dedication tradition: kept (builder invariant) but flagged
    const renderTraditionWarning = (sp: LoadedSpell, entry: ArchetypeSpellcastingEntry) => {
        if (!spellRowTraditionMismatch(character, sp, false, entry)) return null;
        return (
            <span
                className="locked-icon"
                title={`${t('spells.traditionMismatch') || 'Not on the spell list of this tradition'}: ${t('traditions.' + entry.tradition) || entry.tradition}`}
            > <Icon name="warning" label={t('spells.traditionMismatch') || 'Not on the spell list of this tradition'} /></span>
        );
    };

    // Italian name of the class/archetype of an archetype spellcasting entry ("Cleric" -> "Chierico")
    const localizeArchetypeEntryName = (name: string): string | undefined => {
        const cls = classes.find(c => c.name.toLowerCase() === name.toLowerCase());
        return cls ? getName(cls) : localizeArchetypeName(name.toLowerCase(), getName, language);
    };

    const entryStats = getSpellcastingStats(character, { kind: 'archetype', entry: archetypeEntry });
    const summon = archetypeEntry.archetypeSlug === 'bloodrager' ? getSpelldrinkerSummon(character) : undefined;
    const [showSummonPicker, setShowSummonPicker] = React.useState(false);
    const actionSelect = (spell: LoadedSpell) => {
        if (!hasActionVariants(spell)) return null;
        const key = spellVariantKey(spell.id, 'archetype', archetypeEntry.archetypeSlug);
        return <SpellVariantSelect value={variantActions[key] || 1} max={getVariantMaxActions(spell)}
            onChange={n => onVariantActionsChange(prev => ({ ...prev, [key]: n }))} />;
    };
    const diceButton = (spell: LoadedSpell, rank?: number) => (
        <button type="button" className="spell-row-actions clickable" title={t('actions.openDiceBox')}
            aria-label={t('actions.openDiceBox') + ' ' + getName(spell)}
            onClick={event => onOpenDiceBox(spell, event, rank, entryStats)}>
            {renderSpellActionIcon(spell.castTime, language)}
        </button>
    );
    const isReanimatorGrant = (spellId: string) => isReanimatorArchetypeSignature(character, archetypeEntry, spellId);
    const { ranks, cantrips, spellsAtRank, dirge, preparation, forms, bardSignature } = getArchetypeEntryView(archetypeEntry, getSpellById, isReanimatorGrant, character);
    return (
        <div className="archetype-spellcasting-section">
            <h4>{archetypeEntry.readOnly ? t('spells.apparitionSpellcasting') : archetypeSpellcastingHeading(archetypeEntry.archetype, language, t('spells.archetypeSpellcasting') || 'Archetype Spellcasting', localizeArchetypeEntryName)}</h4>
            <div className="stat-breakdown">
                <span>{t('traditions.' + archetypeEntry.tradition)}</span>
                <span className="separator">|</span>
                <span>{abilityAbbrev(archetypeEntry.keyAbility, t)} {formatModifier(entryStats.keyMod)}</span>
                <span className="separator">|</span>
                <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(entryStats.spellAttack)}</span>
                <span className="separator">|</span>
                <span>{t('stats.spellDC') || 'Spell DC'} {entryStats.spellDC}</span>
                <span className="separator">|</span>
                <span>{t(`proficiency.${entryStats.proficiency}`)}</span>
            </div>
            {!archetypeEntry.readOnly && <div className="spell-actions-row">
                <button className="spell-action-btn" onClick={() => onAddSpell(archetypeEntry.archetypeSlug)}>
                    + {t('actions.addSpell') || 'Add Spell'}
                </button>
            </div>}
            {ranks.length === 0 && (
                <p className="spell-description">{t('spells.archetypeNoSlots') || 'Slots appear once you take Basic Spellcasting.'}</p>
            )}
            {dirge && <DirgeControls character={character} entry={archetypeEntry} dirge={dirge}
                onRemove={id => handleRemoveSpell(archetypeEntry, id)} onCharacterUpdate={onCharacterUpdate} />}
            {cantrips.length > 0 && (
                <div className="spell-level-group">
                    <div className="spell-level-header"><h5>{t('spells.cantrips') || 'Cantrips'} ({cantrips.length}/{dirge?.limit ?? archetypeEntry.cantrips})</h5></div>
                    <div className="spell-rows" id={`spell-rank-rows-a:${archetypeEntry.archetypeSlug}:0`}>
                        {cantrips.map(sp => (
                            <div key={sp.id} className="spell-row">
                                <span className="spell-row-name">
                                    <span className="spell-name-text" title={getName(sp)}>{getName(sp)}</span>
                                    {renderTraditionWarning(sp, archetypeEntry)}
                                </span>
                                {diceButton(sp)}
                                {!archetypeEntry.readOnly && !dirge && <button className="spell-remove-btn" onClick={() => handleRemoveSpell(archetypeEntry, sp.id)} aria-label={t('actions.removeSpell') || 'Remove Spell'}><Icon name="close" /></button>}
                                {/* Spell Trickster: a full-width line under the row, at the automatic rank of the cantrip (Sigil at level 4-6 is rank 2-3: Beacon Mark needs 4) */}
                                <SpellModificationSelect character={character} spell={sp} rank={getSpellDamageRank(character, sp)} onCharacterUpdate={onCharacterUpdate} />
                            </div>
                        ))}
                    </div>
                </div>
            )}
            {ranks.map(rank => {
                const slot = archetypeEntry.spellSlots[rank];
                const rankKey = `a:${archetypeEntry.archetypeSlug}:${rank}`;
                const highestEntryRank = Math.max(...ranks);
                return (
                    <div key={rank} className="spell-level-group">
                        <div className="spell-level-header">
                            {renderRankToggle(rankKey, rank, `${t('stats.spellRank') || 'Spell Rank'} ${rank}`, highestEntryRank)}
                            <div className="slot-icons">
                                {/* Each icon is a control (click, Enter or Space): a free one spends ONE slot, a used one restores ONE, as its label says; the counter is a sibling, outside the controls */}
                                <SpellSlotIcons
                                    max={slot.max}
                                    isAvailable={i => i < slot.max - slot.used}
                                    showCount={false}
                                    onActivate={i => handleToggleSlot(archetypeEntry, rank, i < slot.max - slot.used)}
                                />
                                <SpellSlotCount max={slot.max} available={slot.max - slot.used} />
                            </div>
                        </div>
                        {isRankOpen(rankKey, rank, highestEntryRank) && <div className="spell-rows" id={`spell-rank-rows-${rankKey}`}>
                            {spellsAtRank(rank).map(sp => (
                                <div key={sp.spelldrinker ? sp.id + '-spelldrinker' : sp.id} className="spell-row">
                                    <span className="spell-row-name">
                                        <span className="spell-name-text" title={getName(sp)}>{getName(sp)}</span>
                                        {sp.spelldrinker && <span className="locked-icon" title={t('spell.spelldrinker')}><Icon name="lock" label={t('spell.spelldrinker')} /></span>}
                                        {renderTraditionWarning(sp, archetypeEntry)}
                                        {bardSignature(sp.id) && <span className="signature-icon" title={t('ui.signatureSpell')}><Icon name="star" label={t('ui.signatureSpell')} /></span>}
                                        {isReanimatorGrant(sp.id) && <span className="signature-icon" title={t('reanimator.signature')}> <Icon name="star" label={t('reanimator.signature')} /></span>}
                                    </span>
                                    {diceButton(sp, rank)}
                                    {summon?.spellId === sp.id && summon.rank === rank && (
                                        <button type="button" className="spell-cast-btn spell-summon-btn"
                                            title={t('summon.castTitle')} onClick={() => setShowSummonPicker(true)}>
                                            {t('summon.cast')}
                                        </button>
                                    )}
                                    {actionSelect(sp)}
                                    {!archetypeEntry.readOnly && !sp.spelldrinker && !forms.includes(sp.id) && preparation?.id !== sp.id && !isReanimatorGrant(sp.id) && ranks.some(r => r > sp.rank) && (
                                        <select
                                            className="spell-rank-select"
                                            value={rank}
                                            title={t('spells.heightenedRank') || 'Heightened rank'}
                                            onChange={e => handleSetSpellRank(archetypeEntry, sp, Number(e.target.value))}
                                        >
                                            {ranks.filter(r => r >= sp.rank).map(r => <option key={r} value={r}>{r}</option>)}
                                            {!ranks.includes(rank) && <option value={rank}>{rank}</option>}
                                        </select>
                                    )}
                                    {!archetypeEntry.readOnly && !sp.spelldrinker && !forms.includes(sp.id) && !(preparation?.id === sp.id && !preparation.isInRepertoire) && <button className="spell-remove-btn" onClick={() => handleRemoveSpell(archetypeEntry, sp.id)} aria-label={t('actions.removeSpell') || 'Remove Spell'}><Icon name="close" /></button>}
                                    {/* Spell Trickster: a full-width line under the row, at the rank this entry casts the spell at */}
                                    <SpellModificationSelect character={character} spell={sp} rank={rank} onCharacterUpdate={onCharacterUpdate} />
                                </div>
                            ))}
                        </div>}
                    </div>
                );
            })}
            {showSummonPicker && summon && (
                <SummonPickerModal character={character} onCharacterUpdate={onCharacterUpdate}
                    onClose={() => setShowSummonPicker(false)} initialSpellSlug={summon.rule.slug} initialRank={summon.rank} />
            )}
        </div>
    );
};
