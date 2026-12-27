import React from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { getClassNameById } from '../../../data/classSpecializations';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import type { Character } from '../../../types';
import { isPreparedCaster, getPreparationSource } from '../../../utils/preparedSlots';
import { getSpellbookSpells } from '../../../utils/wizardSpellbook';
import { Icon } from '../../common/Icon';
import { SpellModificationSelect } from '../SpellModificationSelect';

interface RepertoireSectionProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Elenco aperto o chiuso: stato nel pannello */
    open: boolean;
    onToggle: () => void;
    /** Apre il browser sulla lista di classe */
    onAddSpell: () => void;
    onViewDetails: (spell: LoadedSpell, event: React.SyntheticEvent) => void;
    onRemoveSpell: (spellId: string, event: React.MouseEvent) => void;
    /** Risolve un id o uno slug nell'incantesimo (stesso indice del pannello) */
    getSpellFromSlug: (id: string) => LoadedSpell | undefined;
}

/** Collapsible repertoire of book casters: known spells (+ wizard curriculum), by rank */
export const RepertoireSection: React.FC<RepertoireSectionProps> = ({ character, onCharacterUpdate, open, onToggle, onAddSpell, onViewDetails, onRemoveSpell, getSpellFromSlug }) => {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    if (!isPreparedCaster(character) || getPreparationSource(character) !== 'book') return null;
    const known = new Set<string>();
    const entries: { spell: LoadedSpell; removable: boolean }[] = [];
    for (const id of character.spellcasting?.knownSpells ?? []) {
        const sp = getSpellFromSlug(id);
        if (sp && sp.rank >= 1 && !known.has(sp.id)) { known.add(sp.id); entries.push({ spell: sp, removable: true }); }
    }
    for (const e of getSpellbookSpells(character)) {
        const sp = getSpellFromSlug(e.spellId);
        if (sp && sp.rank >= 1 && !known.has(sp.id)) { known.add(sp.id); entries.push({ spell: sp, removable: false }); }
    }
    const isFamiliar = getClassNameById(character.classId) === 'Witch';
    const title = isFamiliar ? (t('spells.repertoireFamiliar') || 'Familiar') : (t('spells.repertoireBook') || 'Spellbook');
    return (
        <div className="repertoire-section">
            <button className="repertoire-toggle" onClick={onToggle}>
                <Icon name={open ? 'chevron-down' : 'chevron-right'} /> {title} ({entries.length})
            </button>
            {open && (
                <div className="repertoire-list">
                    <button className="spell-action-btn" onClick={onAddSpell}>
                        + {t('actions.addSpell') || 'Add Spell'}
                    </button>
                    {Array.from({ length: 10 }, (_, k) => k + 1).map(rank => {
                        const list = entries.filter(e => e.spell.rank === rank);
                        if (list.length === 0) return null;
                        return (
                            <div key={rank} className="repertoire-rank">
                                <h6>{`${t('stats.spellRank') || 'Spell Rank'} ${rank}`}</h6>
                                {list.map(({ spell, removable }) => (
                                    <div key={spell.id} className="repertoire-item">
                                        <span className="spell-row-name clickable" title={getName(spell)} onClick={(e) => onViewDetails(spell, e)}>{getName(spell)}</span>
                                        {removable && (
                                            <button className="spell-remove-btn" onClick={(e) => onRemoveSpell(spell.id, e)} title={t('actions.removeSpell') || 'Remove Spell'} aria-label={t('actions.removeSpell') || 'Remove Spell'}><Icon name="close" /></button>
                                        )}
                                        {/* Spell Trickster: a full-width line under the entry, at the rank of the list */}
                                        <SpellModificationSelect character={character} spell={spell} rank={rank} onCharacterUpdate={onCharacterUpdate} />
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
