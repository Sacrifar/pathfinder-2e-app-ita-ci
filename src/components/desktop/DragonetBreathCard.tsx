import React from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { formatDistance } from '../../utils/formatDistance';
import { setSituationToggle } from '../../utils/situationalToggles';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    DRAGONET_BREATH_RECHARGE, INHALE_EXHALE_TOGGLE, getDragonetBreath, hasDragonetBreath, hasInhaleExhale, spendInhaleExhale,
} from '../../utils/dragonetBreath';

interface Props {
    character: Character;
    /** Without it the card still rolls, but «Inhale, Exhale!» cannot be switched on or spent */
    onCharacterUpdate?: (character: Character) => void;
}

/** "3d4" -> "3d4 ×2" (critical failure of a basic save: the same dice rolled once, the total doubled) */
const doubledDice = (dice: string): string => `${dice} ×2`;

/**
 * Card of the Dragonet Breath (ancestry feat) under the Actions list: damage dice, DC, save and shape of the breath of the character's
 * heritage, with the three damage rolls of a basic save (same scheme as the Barbarian's Dragon's Rage Breath) and the switch of
 * Inhale, Exhale!, which stays on for every target of the breath and is spent by «Breath used» (that button also rolls the 1d4-round wait). The save, the targets and the 1d4-round wait are played at the table.
 */
export const DragonetBreathCard: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    if (!hasDragonetBreath(character)) return null;

    const title = t('dragonet.breath');
    const breath = getDragonetBreath(character);
    if (!breath) return <section className="dragonet-breath-card"><h4 className="subsection-title">{title}</h4><p className="dragonet-breath-hint">{t('dragonet.noHeritage')}</p></section>;

    const canInhale = hasInhaleExhale(character) && !!onCharacterUpdate;
    const dist = (ft: number) => formatDistance(ft, language);
    const spend = () => { const spent = spendInhaleExhale(character); if (spent) onCharacterUpdate?.(spent); };

    const rollDamage = (mode: 'normal' | 'crit' | 'half') => {
        if (!breath.damage) return;
        const modeKey = mode === 'crit' ? 'dragonet.critFail' : mode === 'half' ? 'dragonet.successHalf' : 'dragonet.failure';
        const plan = mode === 'crit' ? planMultipliedRoll(breath.damage.dice, 2) : undefined;
        rollDice(plan ? plan.formula : breath.damage.dice, `${title} — ${t(modeKey)}`, {
            element: breath.damage.type, halved: mode === 'half', isCrit: mode === 'crit', ...(plan ? { multiply: plan } : {}),
            labelParts: [{ k: 'dragonet.breath' }, { s: ' — ' }, { k: modeKey }],
        });
        // No spend here: an area breath is rolled once per target, every roll keeps the Inhale, Exhale! die
    };
    // «Breath used»: the whole breath is over. It rolls the 1d4-round wait and switches Inhale, Exhale! off (the explicit end, like the «used» button of the Barbarian cards)
    const rollUsed = () => {
        rollDice(DRAGONET_BREATH_RECHARGE, `${title} — ${t('dragonet.used')}`, { labelParts: [{ k: 'dragonet.breath' }, { s: ' — ' }, { k: 'dragonet.used' }] });
        spend();
    };
    const toggleInhale = (on: boolean) => onCharacterUpdate?.(recalculateCharacter(setSituationToggle(character, INHALE_EXHALE_TOGGLE, on)));

    return (
        <section className="dragonet-breath-card">
            <h4 className="subsection-title">{title} · {t(`dragonet.heritage.${breath.heritage}`)}</h4>
            <p>
                {breath.damage && <><strong>{breath.damage.dice}</strong> {t(`damage.${breath.damage.type}`)} · </>}
                {t(`dragonet.shape.${breath.shape}`)} {dist(breath.lengthFt)} · {/* tiro base: una chiave sola, perché l'ordine cambia con la lingua («Reflex save (basic)», «TS base su Riflessi») */}
                {t(breath.save.basic ? `dragonet.saveBasic.${breath.save.stat}` : `dragonet.save.${breath.save.stat}`)} {t('dragonet.dc')} {breath.dc}
            </p>
            {breath.underwater && (
                <p className="dragonet-breath-hint">{t('dragonet.underwater').replace('{shape}', t(`dragonet.shape.${breath.underwater.shape}`)).replace('{length}', dist(breath.underwater.lengthFt))}</p>
            )}
            {breath.effect && <p className="dragonet-breath-hint">{t(`dragonet.effect.${breath.effect}`)}</p>}
            {breath.countsAsSilver && <p className="dragonet-breath-hint">{t('dragonet.silver')}</p>}
            <p className="dragonet-breath-hint">{t('dragonet.frequency')}</p>
            {canInhale && (
                <label className="dragonet-breath-inhale">
                    <input type="checkbox" checked={breath.inhaled} onChange={e => toggleInhale(e.target.checked)} />
                    <span>{t(breath.damage ? 'dragonet.inhale' : 'dragonet.inhaleLength')}</span>
                </label>
            )}
            <div className="dragonet-breath-buttons">
                {breath.damage && (
                    <>
                        <button className="btn-primary" onClick={() => rollDamage('normal')}>{t('dragonet.failure')} ({breath.damage.dice})</button>
                        <button className="btn-secondary" onClick={() => rollDamage('crit')}>{t('dragonet.critFail')} ({doubledDice(breath.damage.dice)})</button>                        <button className="btn-secondary" onClick={() => rollDamage('half')}>{t('dragonet.successHalf')}</button>
                    </>
                )}
                <button className="btn-secondary" onClick={rollUsed}>{t('dragonet.used')} ({DRAGONET_BREATH_RECHARGE})</button>
            </div>
        </section>
    );
};

export default DragonetBreathCard;
