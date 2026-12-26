import React, { useMemo } from 'react';
import type { Character } from '../../../types';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { matchesItemKey } from '../../../utils/equipmentInstance';
import { scrollInfo, scrollSpellOptions } from '../../../utils/scrolls';
import { getSpells } from '../../../data/pf2e-loader';

interface Props {
    character: Character;
    itemId: string;
    instanceKey: string;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * The spell a generic scroll holds (lotto I3, GM Core «Scrolls»): chosen on the item among the spells a scroll can hold (no cantrips, focus spells or rituals; base rank up to the scroll's).
 * The row to cast it is in the Innate tab: casting consumes one scroll of the stack.
 */
export const ScrollConfig: React.FC<Props> = ({ character, itemId, instanceKey, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const entry = (character.equipment ?? []).find(e => e.id === itemId && matchesItemKey(e, instanceKey));
    const info = scrollInfo(entry?.name);
    const options = useMemo(() => (info ? scrollSpellOptions(info) : []), [info?.rank]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!entry || !info) return null;
    const byId = new Map(getSpells().map(s => [s.id, s]));
    const update = (spellId: string | undefined) => onCharacterUpdate({
        ...character,
        equipment: character.equipment.map(e => (e === entry ? { ...e, scroll: { spellId } } : e)),
    });
    return (
        <div className="spell-granting-config wand-config" data-testid="scroll-config">
            <h4>{t('scroll.title')}</h4>
            <div className="choice-selector">
                <label>{t('scroll.heldSpell')}:</label>
                <select value={entry.scroll?.spellId ?? ''} onChange={e => update(e.target.value || undefined)}>
                    <option value="">{t('wand.chooseSpell')}</option>
                    {options.map(o => {
                        const s = byId.get(o.id);
                        return <option key={o.id} value={o.id}>{s ? getName(s) : o.name} ({o.rank})</option>;
                    })}
                </select>
            </div>
            <p className="description-text">{t('scroll.rule')}</p>
        </div>
    );
};
