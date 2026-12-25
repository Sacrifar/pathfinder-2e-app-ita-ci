import React from 'react';
import type { Character, EquippedItem } from '../../../types/character';
import { useLanguage } from '../../../hooks/useLanguage';
import { getContentNameIt } from '../../../data/translations';
import { getSpellGrantingItem } from '../../../data/spellGrantingItems';
import { itemKey } from '../../../utils/equipmentInstance';
import { affixRuleOf, consumeTalisman, getAffix, getAffixHosts, lacksNeededAffixed, setSpellheartAffix } from '../../../utils/spellheartAffix';

interface Props {
    character: Character;
    spellheart: EquippedItem;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * A cosa è applicato il cuore incantato o il talismano (utils/spellheartAffix.ts): senza un ospite indossato o impugnato non si attiva,
 * e la riga sotto il menu dice perché. Un talismano senza incantesimi si consuma da qui; quello che lancia, dalla sua riga negli Innati.
 */
export const SpellheartAffixSelect: React.FC<Props> = ({ character, spellheart, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const hosts = getAffixHosts(character, spellheart);
    const { status, host } = getAffix(character, spellheart);
    const rule = affixRuleOf(spellheart.id);
    const talisman = rule === 'talisman';
    // A talisman whose spell needs other talismans too, without them, is consumed from here like one without spells
    const def = getSpellGrantingItem(spellheart.id);
    const casts = !!def && !lacksNeededAffixed(character, def.needsAffixed);
    const statusKey = !talisman ? `spellheart.status.${status}`
        : status === 'active' && casts ? 'talisman.status.activeSpell'
            : `talisman.status.${status}`;
    const nameOf = (name: string) => (language === 'it' ? getContentNameIt('equipment', name) ?? name : name);
    // Two copies of the same weapon are told apart by their number
    const label = (index: number) => {
        const h = hosts[index];
        const copies = hosts.filter(o => o.name === h.name);
        const number = copies.length > 1 ? ` ${copies.indexOf(h) + 1}` : '';
        const notes = [h.inUse ? '' : t('spellheart.notInUse'), h.takenBy ? t('spellheart.taken') : ''].filter(Boolean);
        return `${nameOf(h.name)}${number}${notes.length ? ` (${notes.join(', ')})` : ''}`;
    };
    return (
        <div className="choice-selector" data-testid="spellheart-affix">
            <label htmlFor={`affix-${itemKey(spellheart)}`}>{t('spellheart.affixedTo')}:</label>
            <select
                id={`affix-${itemKey(spellheart)}`}
                value={host?.key ?? ''}
                onChange={e => onCharacterUpdate(setSpellheartAffix(character, itemKey(spellheart), e.target.value || undefined))}
            >
                <option value="">{t('spellheart.none')}</option>
                {hosts.map((h, i) => <option key={h.key} value={h.key}>{label(i)}</option>)}
            </select>
            {rule === 'metalArmorOrWeapon' && <p className="description-text">{t('spellheart.metalOnly')}</p>}
            {rule === 'nonMetalArmorOrWeapon' && <p className="description-text">{t('spellheart.nonMetalOnly')}</p>}
            <p className="description-text" data-testid="spellheart-affix-status">{t(statusKey)}</p>
            {talisman && !casts && status === 'active' && (
                <button type="button" onClick={() => onCharacterUpdate(consumeTalisman(character, itemKey(spellheart)))}>
                    {t('talisman.use')}
                </button>
            )}
        </div>
    );
};
