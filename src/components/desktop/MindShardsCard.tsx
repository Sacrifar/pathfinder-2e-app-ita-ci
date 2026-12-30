import React from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { formatDistance } from '../../utils/formatDistance';
import { getMindShards } from '../../utils/mindShards';

interface Props {
    character: Character;
}

/**
 * Card of Mind Shards (Mind Smith archetype feat) under the Actions list: damage dice for the character level, the basic Will save
 * and its DC (higher of class DC and spell DC) and the 1-minute reminder. The save is rolled by the targets; the wait is played at the table.
 * Basic save: the damage roll is one per target, with the three results of a basic save.
 */
export const MindShardsCard: React.FC<Props> = ({ character }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const shards = getMindShards(character);
    if (!shards) return null;

    const title = t('mindShards.title');
    const dice = shards.damage.dice;
    // Critical failure: the same dice rolled once, the total doubled
    const doubled = `${dice} ×2`;
    const roll = (mode: 'normal' | 'crit' | 'half') => {
        const modeKey = mode === 'crit' ? 'mindShards.critFail' : mode === 'half' ? 'mindShards.successHalf' : 'mindShards.failure';
        const plan = mode === 'crit' ? planMultipliedRoll(dice, 2) : undefined;
        rollDice(plan ? plan.formula : dice, `${title} — ${t(modeKey)}`, {
            element: shards.damage.type, halved: mode === 'half', isCrit: mode === 'crit', ...(plan ? { multiply: plan } : {}),
            labelParts: [{ k: 'mindShards.title' }, { s: ' — ' }, { k: modeKey }],
        });
    };

    return (
        <section className="mind-shards-card dragonet-breath-card">
            <h4 className="subsection-title">{title}</h4>
            <p>
                <strong>{dice}</strong> {t('damage.mental')} · {t('mindShards.cone')} {formatDistance(shards.lengthFt, language)} · {t('mindShards.saveBasic')} {t('mindShards.dc')} {shards.dc}
            </p>
            <p className="dragonet-breath-hint">{t('mindShards.frequency')}</p>
            <div className="dragonet-breath-buttons">
                <button className="btn-primary" onClick={() => roll('normal')}>{t('mindShards.failure')} ({dice})</button>
                <button className="btn-secondary" onClick={() => roll('crit')}>{t('mindShards.critFail')} ({doubled})</button>
                <button className="btn-secondary" onClick={() => roll('half')}>{t('mindShards.successHalf')}</button>
            </div>
        </section>
    );
};

export default MindShardsCard;
