/**
 * Psychic amp panel: psi cantrips of the conscious mind with their amps (standard, alternate from feats, Strain Mind).
 * Amping spends the cost and prepares the amp; the number effects are listed so the player can apply them at the table.
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName, useLocalizedName } from '../../hooks/useLanguage';
import { getSpells } from '../../data';
import type { Character } from '../../types/character';
import {
    applyAmp, clearActiveAmp, getActiveAmp, getAmpNumerics, getAvailableAlternateAmps, getPsiCantripInfos,
    getPsiCantripRank, getStrainMindHpCost, canUseStrainMind, getFocusPointsCurrent, hasPsychicFeat,
    isAlternateAmpApplicable, getUnleashPsycheSpellDamageBonus, type AmpKind,
} from '../../utils/psychicAmps';
import { getAlternateAmp, getStandardAmp } from '../../utils/psychicAmpData';
import { resolveAmpNumericRoll } from '../../utils/psychicAmpDamage';
import { getParallelBreakthroughCantrip, getParallelBreakthroughOptions } from '../../utils/psychicConsciousMind';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    hasPsychicFeat as hasFeat,
    applyActiveAmpToSelf, getActiveAmpSelfBuffs, hasAmpSelfBuffsOnSheet, removeAmpSelfBuffs,
    hasConservationOfEnergy, getAllowedEnergyChoices, castWithEnergy, resetEnergyPolarity,
} from '../../utils/psychicAmps';
import { Icon } from '../common/Icon';

interface Props {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const PsychicAmpPanel: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const fn = useLocalizedFeatName();
    const getName = useLocalizedName();
    const [error, setError] = useState<string | null>(null);
    const { rollDice } = useDiceRoller();
    // Alternate amp chosen per cantrip slug ('standard' by default)
    const [choice, setChoice] = useState<Record<string, string>>({});

    const cantrips = useMemo(() => getPsiCantripInfos(character), [character]);
    const alternates = useMemo(() => getAvailableAlternateAmps(character), [character]);
    const rank = getPsiCantripRank(character);
    const active = getActiveAmp(character);
    const focus = getFocusPointsCurrent(character);
    const strainOk = hasPsychicFeat(character, 'strain-mind') && canUseStrainMind(character);
    const unleashBonus = getUnleashPsycheSpellDamageBonus(character, rank);
    const it = language === 'it';

    const spellName = (name: string) => {
        const sp = getSpells().find(s => s.name === name);
        return sp ? getName(sp) : name;
    };

    const run = (slug: string, kind: AmpKind) => {
        const selected = getAlternateAmp(choice[slug])?.id ?? 'standard';
        const r = applyAmp(character, slug, kind, Date.now(), selected);
        if (r.error) { setError(t(`psychic.amp.err.${r.error}`)); return; }
        setError(null);
        onCharacterUpdate(r.character);
    };

    if (cantrips.length === 0) {
        return <div className="empty-state"><p className="empty-state-text">{t('psychic.amp.noMind')}</p></div>;
    }

    const renderNumerics = (slug: string, kind: string) => {
        const cantripName = cantrips.find(c => c.slug === slug)?.name ?? slug;
        return getAmpNumerics(slug, kind, rank).map(({ numeric, value: baseValue }) => {
            // Same damage as the spell rows: Unleash Psyche + damage buffs (resolveSpellDamage)
            const value = resolveAmpNumericRoll(character, cantripName, numeric, baseValue, rank);
            return (
                <div key={numeric.labelEn + baseValue} className="feat-effect amp-numeric">
                    <span className="amp-numeric-text">{it ? numeric.labelIt : numeric.labelEn}: <strong>{value}</strong></span>
                    {/^\d+d\d+(?:\s*[+-]\s*\d+)?$/.test(value) && (numeric.kind === 'damage' || numeric.kind === 'splash' || numeric.kind === 'aura-damage' || numeric.kind === 'persistent-damage') && (
                        <button className="btn-secondary"
                            onClick={() => rollDice(value, `${it ? numeric.labelIt : numeric.labelEn}`)}>
                            {t('psychic.blast.roll')}
                        </button>
                    )}
                </div>
            );
        });
    };
    const selfBuffs = getActiveAmpSelfBuffs(character);
    const energyChoices = getAllowedEnergyChoices(character);
    const lastEnergy = character.psychicAmpTracking?.energyPolarity;

    return (
        <div className="amps-tab">
            <h3><Icon name="sparkles" /> {t('psychic.amp.title')}</h3>
            <p>{t('psychic.amp.intro')}</p>
            <p>
                {t('psychic.amp.focus')}: <strong>{focus}</strong> · {t('psychic.amp.rank')}: <strong>{rank}</strong>
                {unleashBonus > 0 && <> · {t('psychic.amp.unleashBonus')}: <strong>+{unleashBonus}</strong></>}
            </p>
            {error && <p role="alert" style={{ color: 'var(--color-error)' }}>{error}</p>}

            {hasFeat(character, 'parallel-breakthrough') && (
                <p data-testid="parallel-breakthrough">
                    <label>{t('psychic.parallel.label')}{' '}
                        <select
                            value={getParallelBreakthroughCantrip(character) || ''}
                            onChange={e => onCharacterUpdate(recalculateCharacter({ ...character, psychicParallelBreakthrough: e.target.value }))}
                        >
                            <option value="">—</option>
                            {getParallelBreakthroughOptions(character).map(n => <option key={n} value={n}>{spellName(n)}</option>)}
                        </select>
                    </label>
                </p>
            )}

            {hasConservationOfEnergy(character) && (
                <div className="psyche-state-display" style={{ marginBottom: 12 }} data-testid="conservation-of-energy">
                    <strong>{t('psychic.energy.title')}</strong>
                    <p style={{ margin: '4px 0' }}>
                        {lastEnergy ? t(`psychic.energy.last.${lastEnergy}`) : t('psychic.energy.neutral')}
                    </p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {(['add', 'remove'] as const).map(choice => (
                            <button key={choice} className="btn-secondary" disabled={!energyChoices.includes(choice)}
                                onClick={() => { const u = castWithEnergy(character, choice); if (u) onCharacterUpdate(u); }}>
                                {t(`psychic.energy.cast.${choice}`)}
                            </button>
                        ))}
                        {lastEnergy && (
                            <button className="btn-secondary" onClick={() => onCharacterUpdate(resetEnergyPolarity(character))}>
                                {t('psychic.energy.reset')}
                            </button>
                        )}
                    </div>
                </div>
            )}

            {active && (
                <div className="psyche-state-display active" style={{ marginBottom: 12 }}>
                    <div className="state-header">
                        <span className="state-name">
                            {t('psychic.amp.active')}: {spellName(cantrips.find(c => c.slug === active.cantrip)?.name || active.cantrip)}
                            {' · '}{active.kind === 'standard' ? t('psychic.amp.standard') : fn(getAlternateAmp(active.kind)?.featName || active.kind)}
                            {active.hpLost ? ` · ${t('psychic.amp.hpLost')}: ${active.hpLost}` : ''}
                        </span>
                    </div>
                    <div className="state-details">{renderNumerics(active.cantrip, active.kind)}</div>
                    {selfBuffs.length > 0 && (
                        <button className="btn-secondary" onClick={() => onCharacterUpdate(recalculateCharacter(applyActiveAmpToSelf(character)))}>
                            {t('psychic.amp.applySelf')}
                        </button>
                    )}
                    <button className="btn-secondary" onClick={() => { setError(null); onCharacterUpdate(clearActiveAmp(character)); }}>
                        {t('psychic.amp.done')}
                    </button>
                </div>
            )}

            {hasAmpSelfBuffsOnSheet(character) && (
                <p>
                    <button className="btn-secondary" onClick={() => onCharacterUpdate(recalculateCharacter(removeAmpSelfBuffs(character)))}>
                        {t('psychic.amp.removeSelf')}
                    </button>
                </p>
            )}

            <div className="cantrips-grid">
                {cantrips.map(c => {
                    const sel = choice[c.slug] || 'standard';
                    const alt = sel === 'standard' ? undefined : getAlternateAmp(sel);
                    const std = getStandardAmp(c.slug);
                    const shown = alt ? (it ? alt.textIt : alt.textEn) : std ? (it ? std.textIt : std.textEn) : '';
                    return (
                        <div key={c.slug} className="cantrip-item" style={{ display: 'block' }}>
                            <div className="cantrip-name"><strong>{spellName(c.name)}</strong></div>
                            <p style={{ margin: '4px 0' }}>{shown}</p>
                            {alt && (alt.reminderEn || alt.reminderIt) && (
                                <p style={{ margin: '4px 0', fontStyle: 'italic' }}>
                                    {t('psychic.amp.reminder')}: {it ? alt.reminderIt : alt.reminderEn}
                                </p>
                            )}
                            <div>{renderNumerics(c.slug, sel)}</div>
                            {alternates.length > 0 && (
                                <select
                                    aria-label={t('psychic.amp.alternate')}
                                    value={sel}
                                    onChange={e => setChoice(prev => ({ ...prev, [c.slug]: e.target.value }))}
                                >
                                    <option value="standard">{t('psychic.amp.standard')}</option>
                                    {alternates.map(a => (
                                        <option key={a.id} value={a.id} disabled={!isAlternateAmpApplicable(a, c.name)}>
                                            {fn(a.featName)}
                                        </option>
                                    ))}
                                </select>
                            )}
                            <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button className="btn-primary" disabled={!!active || focus < 1} onClick={() => run(c.slug, sel as AmpKind)}>
                                    {t('psychic.amp.button')}
                                </button>
                                {hasPsychicFeat(character, 'strain-mind') && (
                                    <button
                                        className="btn-secondary"
                                        disabled={!!active || !strainOk}
                                        title={t('psychic.amp.strainHint').replace('{hp}', String(getStrainMindHpCost(rank)))}
                                        onClick={() => run(c.slug, 'strain-mind')}
                                    >
                                        {t('psychic.amp.strain')} (−{getStrainMindHpCost(rank)})
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
