import React from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import type { Character } from '../../../types';
import { applyFontHandsDice } from '../../../utils/clericDivineFont';
import {
    getVisiblePreparedSlots, clearAltSpellInSlot, castPreparedSlot, hasMiraculousPossibility, getMiraculousSlot, setMiraculousSlot, clearMiraculousSlot, miraculousSpellRank,
} from '../../../utils/preparedSlots';
import { getSecondSpellMode } from '../../../utils/wizardBond';
import { getReanimatorSwapSlots, swapForSummonUndead } from '../../../utils/reanimator';
import { getRanksMissingCurriculumSpell } from '../../../utils/wizardCurriculumSlot';
import { applySpellshapesOnCast } from '../../../utils/spellshapeBar';
import { Icon } from '../../common/Icon';
import { SpellSlotIcons } from '../SpellSlotIcons';
import { SpellModificationSelect } from '../SpellModificationSelect';

/** Come si apre il browser degli incantesimi da una riga di slot: lo stato del browser e' nel pannello */
export type PreparedSlotBrowserMode = 'slot' | 'miraculous' | 'alt';

interface PreparedSlotGroupProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    level: number;
    onOpenBrowser: (rank: number, index: number, mode: PreparedSlotBrowserMode) => void;
    isRankOpen: (key: string, rank: number, highest?: number) => boolean;
    renderRankToggle: (key: string, rank: number, title: string, highest?: number) => React.ReactNode;
    getSpellFromSlug: (id: string) => LoadedSpell | undefined;
    /** Versione potenziata di un incantesimo per la riga (cache nel pannello: l'identita' conta, la riga e' memoizzata) */
    getHeightenedDisplay: (base: LoadedSpell, level: number) => LoadedSpell;
    getFontHandsDisplay: (spell: LoadedSpell, damage: string | null) => LoadedSpell;
    renderSpellRow: (spell: LoadedSpell | null, isPlaceholder?: boolean, key?: string, heightenedLevel?: number, slotRank?: number, prep?: { rank: number; index: number; expended: boolean }) => React.ReactNode;
}

/** Prepared casters (rank >= 1): one row per slot, from spellcasting.preparedSlots (lotto C5, estratta senza cambiare il markup) */
export const PreparedSlotGroup: React.FC<PreparedSlotGroupProps> = ({
    character, onCharacterUpdate, level, onOpenBrowser, isRankOpen, renderRankToggle, getSpellFromSlug, getHeightenedDisplay, getFontHandsDisplay, renderSpellRow,
}) => {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const slots = getVisiblePreparedSlots(character, level);
    const openSlot = (i: number) => onOpenBrowser(level, i, 'slot');
    const openMiraculous = (i: number) => onOpenBrowser(level, i, 'miraculous');
    const canDesignate = hasMiraculousPossibility(character) && level >= 3 && !getMiraculousSlot(character);
    const openAltSlot = (i: number) => onOpenBrowser(level, i, 'alt');
    // Reanimator Dedication: 10 minuti per sostituire un incantesimo preparato con Evoca Non Morto dello stesso rango
    const swapSlots = getReanimatorSwapSlots(character, level);
    // Wizard Split Slot / Spell Combination: second spell of a slot (null mode for every other class)
    const renderSecondSpell = (sl: (typeof slots)[number], i: number) => {
        const mode = getSecondSpellMode(character, level, i);
        if (!mode || !sl.spellId) return null;
        const alt = sl.altSpellId ? getSpellFromSlug(sl.altSpellId) : undefined;
        const label = mode === 'combination'
            ? (t('spells.secondSpellCombination') || 'Spell Combination: second spell (2+ ranks lower)')
            : (t('spells.secondSpellSplit') || 'Split Slot: second spell');
        return (
            <div key={`alt-${level}-${i}`} className="spell-row second-spell-row" data-testid="second-spell-row">
                <span className="spell-row-name">
                    {alt ? `${label}: ${getName(alt)}` : label}
                </span>
                {!alt && !sl.expended && (
                    <button className="spell-action-btn" onClick={() => openAltSlot(i)}>+ {t('actions.addSpell') || 'Add Spell'}</button>
                )}
                {alt && mode === 'split' && !sl.expended && (
                    <button className="spell-action-btn" onClick={() => { const cast = castPreparedSlot(character, level, i, 'alt'); onCharacterUpdate(cast === character ? cast : applySpellshapesOnCast(cast, alt, level)); }}>
                        {t('spells.castThisOne') || 'Cast this one'}
                    </button>
                )}
                {alt && mode === 'combination' && !sl.expended && (
                    <button className="spell-cast-btn" data-testid="cast-combined" title={t('spells.castCombinedHint') || 'Both spells are cast together with this slot'}
                        onClick={() => { const main = sl.spellId ? getSpellFromSlug(sl.spellId) : undefined; const cast = castPreparedSlot(character, level, i); onCharacterUpdate(cast === character ? cast : applySpellshapesOnCast(cast, main, level)); }}>
                        {t('spells.castCombined') || 'Cast both'}
                    </button>
                )}
                {alt && !sl.expended && (
                    <button className="spell-remove-btn" onClick={() => onCharacterUpdate(clearAltSpellInSlot(character, level, i))} title={t('actions.removeSpell') || 'Remove Spell'} aria-label={t('actions.removeSpell') || 'Remove Spell'}><Icon name="close" /></button>
                )}
                {/* Spell Trickster: a full-width line under the row, at the rank of the slot */}
                {alt && <SpellModificationSelect character={character} spell={alt} rank={level} onCharacterUpdate={onCharacterUpdate} />}
            </div>
        );
    };
    return (
        <div className="spell-level-group">
            <div className="spell-level-header">
                {renderRankToggle(String(level), level, `${t('stats.spellRank') || 'Spell Rank'} ${level}`)}
                {getRanksMissingCurriculumSpell(character).includes(level) && (
                    <span className="curriculum-warning" data-testid="curriculum-warning">{t('spells.curriculumSlotWarning') || 'One slot of this rank must hold a curriculum spell'}</span>
                )}
                <div className="slot-icons">
                    <SpellSlotIcons max={slots.length} isAvailable={i => !slots[i].expended} />
                </div>
            </div>
            {isRankOpen(String(level), level) && <div className="spell-rows" id={`spell-rank-rows-${level}`}>
                {swapSlots.length > 0 && (
                    <div className="reanimator-swap">
                        <label className="reanimator-swap-label" htmlFor={`reanimator-swap-${level}`}>{t('reanimator.swap.label')}</label>
                        <select
                            id={`reanimator-swap-${level}`} className="reanimator-swap-select" data-testid={`reanimator-swap-${level}`}
                            value="" title={t('reanimator.swap.hint')}
                            onChange={e => { if (e.target.value !== '') onCharacterUpdate(swapForSummonUndead(character, level, Number(e.target.value))); }}
                        >
                            <option value="">{t('reanimator.swap.choose')}</option>
                            {swapSlots.map(s => {
                                const replaced = getSpellFromSlug(s.spellId);
                                return <option key={s.index} value={s.index}>{`${s.index + 1}. ${replaced ? getName(replaced) : s.spellId}`}</option>;
                            })}
                        </select>
                    </div>
                )}
                <div className="spell-row-header">
                    <span className="spell-row-name">{t('spell.name') || 'Spell'}</span>
                    <span className="spell-row-actions">{t('spell.actions') || 'Actions'}</span>
                    <span className="spell-row-duration">{t('spell.duration') || 'Duration'}</span>
                    <span className="spell-row-range">{t('spell.range') || 'Range'}</span>
                    <span className="spell-row-damage">{t('spell.damage') || 'Damage'}</span>
                    <span className="spell-row-area">{t('spell.area') || 'Area'}</span>
                    <span className="spell-row-cast"></span>
                    <span></span>
                </div>
                {slots.map((sl, i) => {
                    const base = sl.spellId ? getSpellFromSlug(sl.spellId) : undefined;
                    if (sl.miraculous && !sl.spellId) {
                        // Miraculous Possibility: the slot holds divine potential until a known divine spell (rank <= slot - 2) is cast
                        return (
                            <div key={`slot-${level}-${i}`} className="spell-row placeholder miraculous-slot">
                                <span className="spell-row-name">
                                    {`${t('spell.miraculousSlot') || 'Miraculous Possibility'} (${t('stats.spellRank') || 'Spell Rank'} ≤ ${miraculousSpellRank(level)})`}
                                </span>
                                <span className="spell-row-actions">—</span>
                                <span className="spell-row-duration">—</span>
                                <span className="spell-row-range">—</span>
                                <span className="spell-row-damage">—</span>
                                <span className="spell-row-area">—</span>
                                <span className="spell-row-cast">
                                    <button className="spell-action-btn" onClick={() => openMiraculous(i)}>{t('actions.cast') || 'Cast'}</button>
                                </span>
                                <span>
                                    <button className="spell-action-btn" title={t('spell.miraculousCancel') || 'Stop holding this slot'} onClick={() => onCharacterUpdate(clearMiraculousSlot(character))} aria-label={t('spell.miraculousCancel') || 'Stop holding this slot'}><Icon name="close" /></button>
                                </span>
                            </div>
                        );
                    }
                    if (!base) {
                        return (
                            <div key={`slot-${level}-${i}`} className="spell-row placeholder" onClick={() => openSlot(i)}>
                                <span className="spell-row-name">{t('spell.notPrepared') || 'Not prepared'}</span>
                                <span className="spell-row-actions">—</span>
                                <span className="spell-row-duration">—</span>
                                <span className="spell-row-range">—</span>
                                <span className="spell-row-damage">—</span>
                                <span className="spell-row-area">—</span>
                                <span className="spell-row-cast">
                                    {canDesignate && (
                                        <button className="spell-action-btn" title={t('spell.miraculousHold') || 'Hold this slot as divine potential (Miraculous Possibility)'}
                                            onClick={(e) => { e.stopPropagation(); onCharacterUpdate(setMiraculousSlot(character, level, i)); }} aria-label={t('spell.miraculousHold') || 'Hold this slot as divine potential (Miraculous Possibility)'}><Icon name="sparkles" /></button>
                                    )}
                                </span>
                                <span></span>
                            </div>
                        );
                    }
                    // A Miraculous Possibility spell acts as a spell 2 ranks lower than the slot
                    const effRank = sl.miraculous ? miraculousSpellRank(level) : level;
                    const heightened = base.rank < effRank;
                    const shown = heightened ? getHeightenedDisplay(base, effRank) : base;
                    // Healing Hands / Harming Hands: d8 -> d10 on Heal / Harm
                    const handsDamage = applyFontHandsDice(character, shown.id, shown.damage);
                    const display = handsDamage !== shown.damage ? getFontHandsDisplay(shown, handsDamage) : shown;
                    return (
                        <React.Fragment key={`slotwrap-${level}-${i}`}>
                            {renderSpellRow(display, false, `slot-${level}-${i}`, heightened ? effRank : undefined, undefined,
                                { rank: level, index: i, expended: !!sl.expended })}
                            {renderSecondSpell(sl, i)}
                        </React.Fragment>
                    );
                })}
            </div>}
        </div>
    );
};
