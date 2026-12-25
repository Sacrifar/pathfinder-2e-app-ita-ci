import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { restrictedSlotAllowedLabels } from '../../../utils/restrictedSpellLabel';
import { getEmptySummonSlotHint, getRestrictedSlotSpells } from '../../../utils/restrictedSlotSpells';
import { applyFontHandsDice } from '../../../utils/clericDivineFont';
import { consumeRestrictedSlotOf, restoreRestrictedSlotOf } from '../../../utils/spellsPanelState';
import type { Character } from '../../../types';
import { SpellSlotCount, SpellSlotIcons } from '../SpellSlotIcons';

interface RestrictedSlotsProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    getSpellFromSlug: (id: string) => LoadedSpell | undefined;
    /** Versione potenziata di un incantesimo per la riga (cache nel pannello: l'identità conta, la riga è memoizzata) */
    getHeightenedDisplay: (base: LoadedSpell, level: number) => LoadedSpell;
    getFontHandsDisplay: (spell: LoadedSpell, damage: string | null) => LoadedSpell;
    renderSpellRow: (spell: LoadedSpell, key: string, heightenedLevel: number | undefined, restrictedIndex: number) => React.ReactNode;
}

/**
 * Slot dedicati a incantesimi precisi (Sorgente Divina del Chierico, Conjurer of Corpses): icona libera spende, usata ripristina.
 * Sotto, la riga di ogni incantesimo ammesso, al rango dello slot: il suo «Lancia» spende uno di questi slot.
 */
export const RestrictedSlots: React.FC<RestrictedSlotsProps> = ({ character, onCharacterUpdate, getSpellFromSlug, getHeightenedDisplay, getFontHandsDisplay, renderSpellRow }) => {
    const { t, language } = useLanguage();
    const list = character.spellcasting?.restrictedSlots || [];
    if (list.length === 0) return null;

    const consume = (index: number) => {
        const updated = consumeRestrictedSlotOf(character, index);
        if (updated) onCharacterUpdate(updated);
    };
    const restore = (index: number) => {
        const updated = restoreRestrictedSlotOf(character, index);
        if (updated) onCharacterUpdate(updated);
    };
    return (
        <div className="restricted-slots-section">
            {list.map((slot, index) => {
                const spells = getRestrictedSlotSpells(character, slot, getSpellFromSlug);
                const emptyHint = getEmptySummonSlotHint(character, slot, getSpellFromSlug);
                return (
                    <div key={`${slot.source}-${slot.rank}`} className="spell-level-group restricted-slot-group">
                        <div className="spell-level-header">
                            <h5>
                                {t(`spells.restrictedSource.${slot.source}`)} - {t('stats.spellRank') || 'Spell Rank'} {slot.rank}
                            </h5>
                            <div className="slot-icons">
                                <SpellSlotIcons
                                    max={slot.max}
                                    isAvailable={i => i < slot.max - slot.used}
                                    showCount={false}
                                    onActivate={i => (i < slot.max - slot.used ? consume(index) : restore(index))}
                                />
                                <SpellSlotCount max={slot.max} available={slot.max - slot.used} />
                            </div>
                        </div>
                        <p className="spell-description" style={{ margin: '4px 0 0' }}>
                            {t('spells.restrictedOnly') || 'These slots can only hold:'}{' '}
                            <strong>{restrictedSlotAllowedLabels(slot, t, language === 'it' ? 'it' : 'en').join(' / ')}</strong>
                            {emptyHint && <><br />{t(emptyHint)}</>}
                        </p>
                        {spells.length > 0 && (
                            <div className="spell-rows">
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
                                {spells.map(base => {
                                    const heightened = base.rank < slot.rank;
                                    const shown = heightened ? getHeightenedDisplay(base, slot.rank) : base;
                                    // Healing Hands / Harming Hands: d8 -> d10 su Heal / Harm
                                    const handsDamage = applyFontHandsDice(character, shown.id, shown.damage);
                                    const display = handsDamage !== shown.damage ? getFontHandsDisplay(shown, handsDamage) : shown;
                                    return renderSpellRow(display, `restricted-${index}-${base.id}`, heightened ? slot.rank : undefined, index);
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};
