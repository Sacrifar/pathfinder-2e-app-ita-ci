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
import { getPsychicBlasts, mindshiftChoices, type PsychicBlast } from '../../utils/psychicBlasts';
import { hasConservationOfEnergy } from '../../utils/psychicAmps';

interface Props {
    character: Character;
}

function BlastRow({ blast, wave }: { blast: PsychicBlast; wave: boolean }) {
    const { t, language } = useLanguage();
    const fn = useLocalizedFeatName();
    const { rollDice } = useDiceRoller();
    const [choice, setChoice] = React.useState('');
    const options = mindshiftChoices(blast, wave);
    const selected = options.find(o => o.damageType === choice) ?? options[0];
    const label = (o: typeof selected) => t(o.trait ? `gm.damageType.${o.trait}` : `psychic.blast.${o.damageType}`);
    const save = selected.save && t(selected.save === 'will' ? 'psychic.blast.will' : 'psychic.blast.save');
    const name = fn(blast.featName);
    return (
        <div className="psyche-feat">
            <span className="feat-name">{name}</span>
            <span className="feat-effect">
                <label>{t('traits.mindshift')}{' '}
                    <select value={selected.damageType} aria-label={`${name} · ${t('traits.mindshift')}`}
                        onChange={event => setChoice(event.target.value)}>
                        {options.map(o => <option key={o.damageType} value={o.damageType}>{label(o)}</option>)}
                    </select>
                </label>{' '}
                {blast.formula} <DamageTypeIcon type={selected.damageType} language={language} label={label(selected)} />
                {selected.trait && <> · {t('psychic.blast.trait').replace('{type}', label(selected))}</>}
                {save && <> · {save}</>}
                {blast.areaFeet && <> · {t(`psychic.blast.area.${blast.areaFeet}`)}</>}
                {blast.kind === 'burst' && <> · {t('psychic.blast.burstRange')}</>}
                {blast.kind === 'strike' && <> · {t('psychic.blast.strikeNote')}</>}
            </span>
            <button className="btn-primary" onClick={() => {
                rollDice(blast.formula, `${name} (${label(selected)}${save ? ' · ' + save : ''})`);
                setChoice('');
            }}>
                {t('psychic.blast.roll')}
            </button>
        </div>
    );
}

export const PsychicBlastsPanel: React.FC<Props> = ({ character }) => {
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
            {blasts.map(b => <BlastRow key={b.featName} blast={b} wave={hasConservationOfEnergy(character)} />)}
        </div>
    );
};
