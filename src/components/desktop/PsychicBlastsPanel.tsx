/**
 * Area damage rolls of Psychic feats (Violent Unleash, Psi Catastrophe, Cranial Detonation).
 * Formulas follow the feat text; targets, templates and saves are resolved at the table (the app is not a VTT).
 */

import React from 'react';
import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { DamageTypeIcon } from '../common/DamageFormula';
import type { Character } from '../../types/character';
import { hasViolentUnleash, hasPsiCatastrophe, hasCranialDetonation, hasPsiBurst, hasPsiStrikes } from '../../utils/psychicSimpleFeats';
import { getPsychicBlasts } from '../../utils/psychicBlasts';

interface Props {
    character: Character;
}

export const PsychicBlastsPanel: React.FC<Props> = ({ character }) => {
    const { t, language } = useLanguage();
    const fn = useLocalizedFeatName();
    const { rollDice } = useDiceRoller();
    const blasts = getPsychicBlasts({
        violentUnleash: hasViolentUnleash(character),
        psiCatastrophe: hasPsiCatastrophe(character),
        cranialDetonation: hasCranialDetonation(character),
        psiBurst: hasPsiBurst(character),
        psiStrikes: hasPsiStrikes(character),
    }, character.level || 1);
    if (blasts.length === 0) return null;
    return (
        <div className="psychic-blasts">
            {blasts.map(b => (
                <div key={b.featName} className="psyche-feat">
                    <span className="feat-name">{fn(b.featName)}</span>
                    <span className="feat-effect">
                        {b.formula} <DamageTypeIcon type={b.damageType} language={language} label={t(`psychic.blast.${b.damageType}`)} />
                        {b.save && <> · {t('psychic.blast.save')}</>}
                        {b.areaFeet && <> · {t(`psychic.blast.area.${b.areaFeet}`)}</>}
                        {b.kind === 'burst' && <> · {t('psychic.blast.burstRange')}</>}
                        {b.kind === 'strike' && <> · {t('psychic.blast.strikeNote')}</>}
                    </span>
                    <button className="btn-primary" onClick={() => rollDice(b.formula, `${fn(b.featName)} (${t(`psychic.blast.${b.damageType}`)})`)}>
                        {t('psychic.blast.roll')}
                    </button>
                </div>
            ))}
        </div>
    );
};
