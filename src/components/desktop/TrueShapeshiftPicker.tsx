import { useState } from 'react';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { getBattleFormNameIt, type BattleFormDef } from '../../data/battleForms';
import { getAvailableWildShapeForms } from '../../utils/druidWildShape';
import { defaultBattleFormChoices, getUntamedFormVariants, trueShapeshift, trueShapeshiftDuration, untamedFormUsesFormControl } from '../../utils/druidWildShapeBattleForm';
import { getBattleFormChoices, getBattleFormChoiceOptionLabel, getBattleFormChoiceTitleKey } from '../../utils/battleFormTab';
import { recalculateCharacter } from '../../utils/characterRecalculator';

/**
 * True Shapeshift (True Shapeshifter), shown in the Form tab while an Untamed Form shape is on: pick any other shape of the
 * list and change into it. The time already gone and the temporary HP left stay (utils/druidWildShapeBattleForm.ts).
 */
export function TrueShapeshiftPicker({ character, onCharacterUpdate }: { character: Character; onCharacterUpdate: (c: Character) => void }) {
    const { t, language } = useLanguage();
    const [pick, setPick] = useState('');
    const [picks, setPicks] = useState<Record<string, string>>({});

    const formControl = untamedFormUsesFormControl(character);
    const shapes = getAvailableWildShapeForms(character, formControl)
        .flatMap(family => getUntamedFormVariants(character, family.id, formControl).map(def => ({ familyId: family.id, def })));
    const shape = shapes.find(s => s.def.id === pick) ?? shapes.find(s => s.def.id !== character.battleForm?.formId) ?? shapes[0];
    if (!shape) return null;

    const rank = character.battleForm!.rank;
    const choices = getBattleFormChoices(character, shape.def, 'untamed-form', rank).filter(c => c.options.length > 0)
        .map(c => ({ choice: c, key: picks[c.flag] && c.options.some(o => o.key === picks[c.flag]) ? picks[c.flag] : c.options[0].key }));
    const chosen = { ...defaultBattleFormChoices(shape.def), ...Object.fromEntries(choices.map(c => [c.choice.flag, c.key])) };
    const same = shape.def.id === character.battleForm?.formId && choices.every(c => character.battleForm?.choices?.[c.choice.flag] === c.key);
    const { left } = trueShapeshiftDuration(character, shape.familyId);
    const noTime = left === 0 || left < -1;

    const label = (def: BattleFormDef) => `${language === 'it' ? getBattleFormNameIt(def) : def.name}${def.legacy ? ` [${t('battleForm.legacy')}]` : ''}`;
    const change = () => {
        const next = trueShapeshift(character, shape.familyId, { variantId: shape.def.id, choices: chosen });
        if (next !== character) onCharacterUpdate(recalculateCharacter(next));
    };

    return (
        <section className="battle-form-true-shapeshift">
            <h4>{t('battleForm.trueShapeshift')}</h4>
            <p className="battle-form-hint">{t('battleForm.trueShapeshiftHint')}</p>
            <div className="battle-form-picker">
                <label>
                    <span>{t('battleForm.trueShapeshiftInto')}</span>
                    <select value={shape.def.id} onChange={e => { setPick(e.target.value); setPicks({}); }}>
                        {shapes.map(s => <option key={s.def.id} value={s.def.id}>{label(s.def)}</option>)}
                    </select>
                </label>
                {choices.map(({ choice, key }) => (
                    <label key={choice.flag}>
                        <span>{t(getBattleFormChoiceTitleKey(choice.flag))}</span>
                        <select value={key} onChange={e => setPicks({ ...picks, [choice.flag]: e.target.value })}>
                            {choice.options.map(o => <option key={o.key} value={o.key}>{getBattleFormChoiceOptionLabel(o.key, o.label, language, t)}</option>)}
                        </select>
                    </label>
                ))}
                <button type="button" className="btn btn-primary" onClick={change} disabled={same || noTime}>{t('battleForm.trueShapeshiftDo')}</button>
            </div>
            {noTime
                ? <p className="battle-form-warning" role="status">{t('battleForm.trueShapeshiftNoTime')}</p>
                : <p className="battle-form-meta">{left < 0 ? t('battleForm.noExpiry') : t('battleForm.trueShapeshiftLeft').replace('{n}', String(left))}</p>}
        </section>
    );
}
