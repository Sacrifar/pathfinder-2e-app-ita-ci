import React from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { formatDistance } from '../../utils/formatDistance';
import { getSpitAmbientMagic } from '../../utils/ostilliSpit';

interface Props {
    character: Character;
}

/**
 * Card of Spit Ambient Magic (Ostilli Host Dedication) under the Actions list: the dart's dice at the character level, its damage type (Versatile Mutation), the
 * basic Reflex save and its DC (higher of class DC and spell DC). The save, the target and the once-per-round frequency are played at the table.
 * Basic save: the damage roll is one per target, with the three results of a basic save (same scheme as Mind Shards).
 */
export const SpitAmbientMagicCard: React.FC<Props> = ({ character }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const spit = getSpitAmbientMagic(character);
    if (!spit) return null;

    const title = t('spitAmbient.title');
    const { dice, type } = spit.damage;
    const typeLabel = t(`damage.${type}`);
    // Critical failure: the same dice rolled once, the total doubled
    const doubled = `${dice} ×2`;
    const roll = (mode: 'normal' | 'crit' | 'half') => {
        const modeKey = mode === 'crit' ? 'dragonet.critFail' : mode === 'half' ? 'dragonet.successHalf' : 'dragonet.failure';
        const plan = mode === 'crit' ? planMultipliedRoll(dice, 2) : undefined;
        // «(2d6 piercing)»: in the dice window DamageLabel shows the formula and the type icon, as on the other damage rolls (QA g2)
        const formulaPart = ` (${dice} ${type})`;
        rollDice(plan ? plan.formula : dice, `${title} — ${t(modeKey)}${formulaPart}`, {
            element: type, halved: mode === 'half', isCrit: mode === 'crit', ...(plan ? { multiply: plan } : {}),
            labelParts: [{ k: 'spitAmbient.title' }, { s: ' — ' }, { k: modeKey }, { s: formulaPart }],
        });
    };

    return (
        <section className="spit-ambient-card dragonet-breath-card">
            <h4 className="subsection-title">{title}</h4>
            <p>
                <strong>{dice}</strong> {typeLabel} · {t('spitAmbient.range')} {formatDistance(spit.lengthFt, language)} · {t('dragonet.saveBasic.reflex')} {t('dragonet.dc')} {spit.dc}
            </p>
            <p className="dragonet-breath-hint">{t('spitAmbient.frequency')}</p>
            <div className="dragonet-breath-buttons">
                <button className="btn-primary" onClick={() => roll('normal')}>{t('dragonet.failure')} ({dice})</button>
                <button className="btn-secondary" onClick={() => roll('crit')}>{t('dragonet.critFail')} ({doubled})</button>
                <button className="btn-secondary" onClick={() => roll('half')}>{t('dragonet.successHalf')}</button>
            </div>
        </section>
    );
};

export default SpitAmbientMagicCard;
