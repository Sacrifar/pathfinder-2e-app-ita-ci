import React, { useEffect, useMemo, useRef } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { localizeArchetypeName } from '../../utils/archetypeDedication';
import type { Character } from '../../types/character';
import { getMagusStudyData } from '../../utils/magusSpellcasting';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import { getSpellstrikeFeatEffects } from '../../utils/magusFeatEffects';
import { hasSupremeSpellstrike } from '../../utils/magusSimpleFeats';
import { subscribeConsumedModifiers } from '../../utils/optionalRollStore';
import {
    DOUBLE_SPELLSTRIKE_MAX_RANK, describeSpellSave, getSelectedSpellstrike, getSpellstrikeOptions, hasDoubleSpellstrike, isMagus,
    getSpellstrikeRechargeSources, isSpellstrikeCharged, isSpellstrikeModifierId, setDoubleSpellstrikeArmed, setDoubleSpellstrikeUsed, setSelectedSpellstrike,
    setSpellstrikeCharged, spellstrikeOptionKey, spendSpellstrike,
} from '../../utils/magusSpellstrikeStrike';

interface Props {
    character: Character;
    onCharacterUpdate: (c: Character) => void;
}

/** Magus: pick the spell for the Spellstrike and track its charge (the damage tick lives on each weapon card). */
export const SpellstrikeRow: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const options = useMemo(() => getSpellstrikeOptions(character), [character]);
    const selected = getSelectedSpellstrike(character);
    const charged = isSpellstrikeCharged(character);
    const latest = useRef(character);
    latest.current = character;

    // A damage roll that used the Spellstrike dice spends the charge
    useEffect(() => subscribeConsumedModifiers(used => {
        if (used.some(m => isSpellstrikeModifierId(m.id)) && isSpellstrikeCharged(latest.current)) {
            onCharacterUpdate(spendSpellstrike(latest.current));
        }
    }), [onCharacterUpdate]);

    if (!isMagus(character)) return null;
    const sel = character.magusSpellstrike?.selectedSpell;
    const value = sel ? spellstrikeOptionKey(sel.spellId, sel.rank) : '';
    return (
        <div className="spellstrike-row" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '6px 0' }}>
            <strong>{t('spellstrike.title')}</strong>
            <label>
                <input type="checkbox" checked={charged} onChange={e => onCharacterUpdate(setSpellstrikeCharged(character, e.target.checked))} />
                {' '}{t(charged ? 'spellstrike.charged' : 'spellstrike.spent')}
            </label>
            <select value={value} onChange={e => onCharacterUpdate(setSelectedSpellstrike(character, e.target.value || null))}>
                <option value="">{t('spellstrike.noSpell')}</option>
                {options.map(o => (
                    <option key={o.key} value={o.key}>
                        {(language === 'it' && o.spell.nameIt) || o.spell.name} ({t('spellstrike.rank')} {o.rank}{o.source && `, ${localizeArchetypeName(o.source, getName, language)}`})
                    </option>
                ))}
            </select>
            {selected?.save && (
                <span>{describeSpellSave(selected.save, language === 'it' ? 'it' : 'en')} {t('ui.dcShort')} {selected.dc}</span>
            )}
            {selected && !selected.parts.length && !selected.separate.length && <span>{t('spellstrike.noDamage')}</span>}
            {selected?.usesAttackRoll && <span>{t('spellstrike.attackSpell')}</span>}
            {hasDoubleSpellstrike(character) && (() => {
                const ms = character.magusSpellstrike;
                const secondOptions = ms?.doubleActive && !ms.doubleUsed ? getSpellstrikeOptions(character, true) : [];
                const sel2 = ms?.selectedSpell2;
                const second = sel2 && secondOptions.find(o => o.key === spellstrikeOptionKey(sel2.spellId, sel2.rank));
                const rankSum = (selected?.option.rank ?? 0) + (second?.rank ?? 0);
                return (
                    <>
                        <label>
                            <input type="checkbox" checked={!!ms?.doubleActive} disabled={!!ms?.doubleUsed}
                                onChange={e => onCharacterUpdate(setDoubleSpellstrikeArmed(character, e.target.checked))} />
                            {' '}{t('spellstrike.double')}
                        </label>
                        <label title={t('spellstrike.doubleUsedHint')}>
                            <input type="checkbox" checked={!!ms?.doubleUsed}
                                onChange={e => onCharacterUpdate(setDoubleSpellstrikeUsed(character, e.target.checked))} />
                            {' '}{t('spellstrike.doubleUsed')}
                        </label>
                        {ms?.doubleActive && !ms?.doubleUsed && (
                            <>
                                <select value={second?.key ?? ''} onChange={e => onCharacterUpdate(setSelectedSpellstrike(character, e.target.value || null, true))}>
                                    <option value="">{t('spellstrike.noSpell')}</option>
                                    {secondOptions.map(o => (
                                        <option key={o.key} value={o.key}>
                                            {(language === 'it' && o.spell.nameIt) || o.spell.name} ({t('spellstrike.rank')} {o.rank}{o.source && `, ${localizeArchetypeName(o.source, getName, language)}`})
                                        </option>
                                    ))}
                                </select>
                                {rankSum > DOUBLE_SPELLSTRIKE_MAX_RANK && <span>{t('spellstrike.doubleRankTooHigh')}</span>}
                            </>
                        )}
                    </>
                );
            })()}
            {!charged && getSpellstrikeRechargeSources(character).map(src => (
                <button key={src.id} type="button" className="btn-secondary"
                    onClick={() => onCharacterUpdate(setSpellstrikeCharged(character, true))}>
                    {t('spellstrike.rechargeVia')} {language === 'it' ? src.nameIt : src.name}
                </button>
            ))}
            {getMagusStudyData(character)?.slug === 'volatile-spark' && (
                <button type="button" className="btn-secondary" disabled={isToggleOn(character, 'self:effect:arcane-cascade')}
                    title={t('spellstrike.reloadingCascadeHint')}
                    onClick={() => onCharacterUpdate(setSituationToggle(character, 'self:effect:arcane-cascade', true))}>
                    {t('spellstrike.reloadingCascade')}
                </button>
            )}
            {getSpellstrikeFeatEffects(character).map(e => (
                <small key={e.id} className="spellstrike-feat-effect">
                    <strong>{language === 'it' ? e.nameIt : e.name}:</strong> {language === 'it' ? e.textIt : e.text}
                </small>
            ))}
            {hasSupremeSpellstrike(character) && <small>{t('spellstrike.supremeNote')}</small>}
            <small>{t('spellstrike.slotNote')}</small>
            {selected?.save && <small>{t('spellstrike.critFailNote')}</small>}
            <small>{t('spellstrike.mapNote')}</small>
        </div>
    );
};

export default SpellstrikeRow;
