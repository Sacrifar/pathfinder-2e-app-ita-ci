import React from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { getCryHavoc } from '../../utils/cryHavoc';

interface Props {
    character: Character;
    /** Without it the card rolls with the saved number, which cannot be changed */
    onCharacterUpdate?: (character: Character) => void;
}

/** Card under Cry Havoc! in the Actions list: how many squadmates take part and the damage they give. Same look as the other action cards. */
export const CryHavocCard: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const { rollDice } = useDiceRoller();
    const { squadmates, max, dice } = getCryHavoc(character);
    const damage = t('cryHavoc.damage').replace('{bludgeoning}', `${dice} ${t('damage.bludgeoning')}`).replace('{sonic}', `${dice} ${t('damage.sonic')}`);
    // keys, not translated text: the roll history follows the language of whoever reads it
    const roll = () => rollDice(`${dice}+${dice}`, damage, {
        labelParts: [{ k: 'cryHavoc.name' }, { s: `: ${dice} ` }, { k: 'damage.bludgeoning' }, { s: ` + ${dice} ` }, { k: 'damage.sonic' }],
    });

    return (
        <section className="dragonet-breath-card cry-havoc-card">
            <label className="dragonet-breath-inhale">
                <span>{t('cryHavoc.squadmates')}</span>
                <select value={squadmates} disabled={!onCharacterUpdate} onChange={e => onCharacterUpdate?.({ ...character, cryHavocSquadmates: Number(e.target.value) })}>
                    {Array.from({ length: max }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                </select>
            </label>
            <p>{damage}</p>
            <div className="dragonet-breath-buttons">
                <button className="btn-primary" onClick={roll}>{t('cryHavoc.roll')}</button>
            </div>
        </section>
    );
};

export default CryHavocCard;
