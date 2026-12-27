import React, { useState } from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { getChosenSpellModification, getSpellModificationsFor, setSpellModification, spellModificationAppliesAtRank } from '../../utils/spellModifications';

const CLIP = 220;

interface Props {
    character: Character;
    /** the spell of the row (any copy of it: the choice is per spell, keyed by the slug of its name) */
    spell: { name: string };
    /** the rank the row casts the spell at (slot, heightened copy or item): under the minimum rank of the chosen modification it reads «Normal» (the choice stays) */
    rank?: number;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * Spell Trickster: «Normal / <modification>» of a spell (spellModifications.ts), in a full-width line UNDER the row of the spell (a last child of `.spell-row`: the
 * name cell is nowrap + ellipsis and would cut the text, desktop.css «Spell Trickster»). Renders NOTHING when the character has no modification for the spell. The
 * choice is the character's, per spell: another row of the same spell shows it too. The numbers of the chosen modification are in the damage column and in the dice
 * window (lot 3a: `resolveSpellDamage`), so there is no «different dice» marker any more. Under the minimum rank of the chosen one (Smoldering Explosion 4+,
 * Beacon Mark 4+, Drenching Mist 3+, Choking Smoke 6+) the spell works as «Normal» at this rank: the select then reads «Normal», the feat text is hidden and a note
 * names the saved choice (it comes back with the rank). Otherwise, under the select, the text of the feat (Italian in Italian, shortened with «Show» for the
 * long ones). Using it never opens the spell's detail or the dice window (the row has click handlers).
 */
export const SpellModificationSelect: React.FC<Props> = ({ character, spell, rank, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const mods = getSpellModificationsFor(character, spell);
    if (mods.length === 0) return null;
    const chosen = getChosenSpellModification(character, spell);
    const belowMinimum = !!chosen && !spellModificationAppliesAtRank(chosen, rank);
    const nameOf = (m: { name: string; nameIt: string }) => (language === 'it' ? m.nameIt : m.name);
    const text = chosen ? (language === 'it' ? chosen.descriptionIt : chosen.description) : '';
    const clipped = text.length > CLIP && !open;
    // Divine Castigation (Chierico) è la stessa scelta con un'altra etichetta: il tratto sacro/empio aggiunto e il danno spirituale
    const selectLabel = t(mods.some(m => m.addsTrait) ? 'spells.modification.labelCastigation' : 'spells.modification.label');
    return (
        <div className="spell-modification" data-testid="spell-modification" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
            <select
                className="spell-modification-select"
                aria-label={selectLabel}
                title={selectLabel}
                value={belowMinimum ? '' : (chosen?.feat ?? '')}
                onChange={e => onCharacterUpdate(setSpellModification(character, spell, e.target.value || undefined))}
            >
                <option value="">{t('spells.modification.normal')}</option>
                {mods.map(m => {
                    // Below the minimum rank (Choking Smoke 6+) the modification is not offered: disabled, with the reason in its label (a saved choice is kept, see the note)
                    const available = spellModificationAppliesAtRank(m, rank);
                    return (
                        <option key={m.feat} value={m.feat} disabled={!available}>
                            {available ? nameOf(m) : t('spells.modification.minRankOption').replace('{name}', nameOf(m)).replace('{rank}', String(m.minRank))}
                        </option>
                    );
                })}
            </select>
            {belowMinimum && chosen?.minRank && (
                <small className="spell-modification-rank-note" data-testid="spell-modification-rank-note">
                    {' ⚠ '}{t('spells.modification.belowRank').replace('{name}', nameOf(chosen)).replace('{rank}', String(chosen.minRank))}
                </small>
            )}
            {chosen?.addsTrait && !belowMinimum && (
                <small className="spell-modification-dice-note" data-testid="spell-modification-trait-note">
                    {' '}{t('spells.modification.addedTrait').replace('{trait}', t(`deity.sanct.${chosen.addsTrait}`))}
                </small>
            )}
            {chosen && !belowMinimum && (
                <span className="spell-modification-text" data-testid="spell-modification-text">
                    <strong>{nameOf(chosen)}:</strong> {clipped ? `${text.slice(0, CLIP).trimEnd()}…` : text}
                    {text.length > CLIP && (
                        <button type="button" className="spell-action-btn spellshape-more" onClick={() => setOpen(o => !o)}>
                            {open ? t('spells.shape.hide') : t('spells.shape.show')}
                        </button>
                    )}
                </span>
            )}
        </div>
    );
};
