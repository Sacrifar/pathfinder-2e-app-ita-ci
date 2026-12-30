import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import type { Character } from '../../types/character';
import { subscribeConsumedModifiers } from '../../utils/optionalRollStore';
import { describeSpellSave } from '../../utils/magusSpellstrikeStrike';
import {
    getEldritchShotOptions, getSelectedEldritchShot, hasEldritchShot, isEldritchShotModifierId, setSelectedEldritchShot, spendEldritchShot,
} from '../../utils/eldritchShotStrike';

interface Props {
    character: Character;
    onCharacterUpdate: (c: Character) => void;
    /** At least one equipped weapon is a bow or crossbow (the damage tick lives on those weapon cards) */
    hasBowOrCrossbow: boolean;
}

/** Eldritch Archer: pick the attack spell for the Eldritch Shot (the damage tick lives on each bow / crossbow card). */
export const EldritchShotRow: React.FC<Props> = ({ character, onCharacterUpdate, hasBowOrCrossbow }) => {
    const { t, language } = useLanguage();
    const options = useMemo(() => getEldritchShotOptions(character), [character]);
    const selected = getSelectedEldritchShot(character);
    const latest = useRef(character);
    latest.current = character;

    // A damage roll that used the Eldritch Shot dice expends the slot of the spell
    useEffect(() => subscribeConsumedModifiers(used => {
        if (used.some(m => isEldritchShotModifierId(m.id))) onCharacterUpdate(spendEldritchShot(latest.current));
    }), [onCharacterUpdate]);

    const [rulesOpen, setRulesOpen] = useState(false);
    if (!hasEldritchShot(character) || !hasBowOrCrossbow) return null;
    const sel = character.eldritchShot?.selectedSpell;
    const value = selected && sel ? selected.option.key : '';
    const entries = new Set(options.map(o => o.source));
    return (
        <div className="eldritch-shot-row weapon-card">
            <span className="weapon-name eldritch-shot-title">{t('eldritchShot.title')}</span>
            <div className="eldritch-shot-controls">
                <select className="eldritch-shot-select" value={value} aria-label={t('eldritchShot.title')}
                    onChange={e => onCharacterUpdate(setSelectedEldritchShot(character, e.target.value || null))}>
                    <option value="">{t('eldritchShot.noSpell')}</option>
                    {options.map(o => (
                        <option key={o.key} value={o.key}>
                            {(language === 'it' && o.spell.nameIt) || o.spell.name} ({t('eldritchShot.rank')} {o.rank}{entries.size > 1 ? `, ${o.sourceLabel}` : ''})
                        </option>
                    ))}
                </select>
                <button type="button" className="eldritch-shot-info" aria-expanded={rulesOpen} aria-controls="eldritch-shot-rules"
                    aria-label={t('eldritchShot.rules')} title={t('eldritchShot.rules')} onClick={() => setRulesOpen(o => !o)}>
                    <Icon name="info" />
                </button>
            </div>
            {options.length === 0 && <small className="eldritch-shot-note">{t('eldritchShot.noOptions')}</small>}
            {selected && (selected.save || selected.parts.length === 0 || selected.usesAttackRoll) && (
                <div className="eldritch-shot-facts">
                    {selected.save && <span>{describeSpellSave(selected.save, language === 'it' ? 'it' : 'en')} {t('ui.dcShort')} {selected.option.dc}</span>}
                    {!selected.parts.length && !selected.separate.length && <span>{t('eldritchShot.noDamage')}</span>}
                    {selected.usesAttackRoll && <span>{t('eldritchShot.attackSpell')}</span>}
                </div>
            )}
            {rulesOpen && (
                <ul id="eldritch-shot-rules" className="eldritch-shot-rules">
                    <li>{t('eldritchShot.requirement')}</li>
                    <li>{t('eldritchShot.slotNote')}</li>
                    <li>{t('eldritchShot.mapNote')}</li>
                </ul>
            )}
        </div>
    );
};

export default EldritchShotRow;
