import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import { Icon } from '../../common/Icon';
import {
    armWizardSpellshape, endWizardSpellshape, getAvailableWizardSpellshapes,
    getWizardSpellshapeResistances, setEnergyAblationType, ENERGY_TYPES,
    hasIrresistibleMagic, clearWizardSpellshapeReminder, arrivalTypeLabel, EXPLOSIVE_ARRIVAL_DAMAGE_TYPES, getExplosiveArrivalType, setExplosiveArrivalType,
} from '../../../utils/wizardSpellshape';
import { getAvailableDruidSpellshapes, getArmedDruidSpellshape, armDruidSpellshape } from '../../../utils/druidGaps';
import {
    armBarSpellshape, clearCastSpellshape, getArmedBarSpellshape, getAvailableBarSpellshapes, getCastSpellshape,
    ARRIVAL_DAMAGE_TYPES, OSTENTATIOUS_ARRIVAL, getArrivalDamageType, setArrivalDamageType,
    getSpellshapeFrequency, isSpellshapeSpent, restoreSpellshapeUse, type BarSpellshape, type SpellshapeFrequency,
} from '../../../utils/spellshapeBar';
import { deactivateEffect } from '../../../utils/effectActivation';
import { TERRAIN_ATTUNEMENT, TERRAIN_TRAIT_LABEL, getTerrainAttunement, getTerrainEffectDef } from '../../../utils/geomancerAttunement';
import { activateTerrainAttunementEffect, getActiveTerrainEffect } from '../../../utils/terrainAttunementEffect';
import { getAutoHeightenRank } from '../../../utils/spellRanks';
import { generateId } from '../../../utils/uuid';
import { wizardBarShown } from '../../../utils/spellsPanelState';

/**
 * Le barre «Plasmaggio» e la sintonia del terreno del pannello Incantesimi (lotto C5, estratte senza cambiare il markup).
 * Lo stato di interfaccia (testo aperto, riferimenti ai pulsanti, rango di sintonia) resta nel pannello: un figlio che si smonta cambiando sotto-tab lo azzererebbe.
 */

interface BarProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** Wizard Elemental Defense / Energy Ablation: arm before casting; the resistance is computed on cast */
export const WizardSpellshapeBar: React.FC<BarProps> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const available = getAvailableWizardSpellshapes(character);
    const active = getWizardSpellshapeResistances(character);
    const reminder = character.wizardSpellshapeReminder;
    const irresistible = hasIrresistibleMagic(character);
    if (!wizardBarShown(character)) return null;
    const names: Record<string, string> = {
        'elemental-defense': t('spells.shape.elementalDefense') || 'Elemental Defense',
        'energy-ablation': t('spells.shape.energyAblation') || 'Energy Ablation',
        'forcible-energy': t('spells.shape.forcibleEnergy') || 'Forcible Energy',
        'dizzying-spell': t('spells.shape.dizzyingSpell') || 'Dizzying Spell',
        'secondary-detonation': t('spells.shape.secondaryDetonation') || 'Secondary Detonation Array',
        'knockback-spell': t('spells.shape.knockbackSpell') || 'Knockback Spell',
        'explosive-arrival': t('spells.shape.explosiveArrival') || 'Explosive Arrival',
    };
    const armed = character.wizardArmedSpellshape;
    const energy = active.find(r => r.id === 'wizard:spellshape:energy-ablation');
    return (
        <div className="wizard-spellshape-bar" data-testid="wizard-spellshape-bar">
            <strong>{t('spells.shape.title') || 'Spellshape (next spell)'}</strong>
            {available.map(kind => (
                <button
                    key={kind}
                    className={`spell-action-btn ${armed === kind ? 'active' : ''}`}
                    onClick={() => onCharacterUpdate(armWizardSpellshape(character, armed === kind ? undefined : kind))}
                >
                    {armed === kind && <><Icon name="check" /> </>}{names[kind]}
                </button>
            ))}
            {armed && <span>{t('spells.shape.armedHint') || 'Armed: cast the spell to get the effect.'}</span>}
            {armed === 'explosive-arrival' && (
                <label className="wizard-spellshape-reminder" data-testid="wizard-arrival-damage">
                    {t('spells.shape.arrivalDamage')}{' '}
                    <select value={getExplosiveArrivalType(character)} onChange={e => onCharacterUpdate(setExplosiveArrivalType(character, e.target.value))}>
                        {EXPLOSIVE_ARRIVAL_DAMAGE_TYPES.map(d => <option key={d} value={d}>{t(`damage.${d}`) || d}</option>)}
                    </select>
                </label>
            )}
            {irresistible && <span data-testid="irresistible-magic-note">{t('spells.shape.irresistibleMagic') || 'Irresistible Magic: status bonuses to saves against your spells are reduced by 1.'}</span>}
            {reminder && (
                <span className="wizard-spellshape-reminder" data-testid="wizard-spellshape-reminder">
                    {language === 'it' ? reminder.it : reminder.en}
                    <button className="spell-remove-btn" onClick={() => onCharacterUpdate(clearWizardSpellshapeReminder(character))} title={t('spells.shape.end') || 'End effect'} aria-label={t('spells.shape.end') || 'End effect'}><Icon name="close" /></button>
                </span>
            )}
            {active.length > 0 && (
                <span>
                    {active.map(r => `${r.source?.name || ''}: ${r.type} ${r.value}`).join(', ')}
                    {energy && (
                        <select value={energy.type} onChange={e => onCharacterUpdate(setEnergyAblationType(character, e.target.value))}>
                            {ENERGY_TYPES.map(et => <option key={et} value={et}>{et}</option>)}
                        </select>
                    )}
                    <button className="spell-remove-btn" onClick={() => onCharacterUpdate(endWizardSpellshape(character))} title={t('spells.shape.end') || 'End effect'} aria-label={t('spells.shape.end') || 'End effect'}><Icon name="close" /></button>
                </span>
            )}
        </div>
    );
};

/** Druid spellshapes (Current Spell, Garland Spell, ...): armed for the next Cast a Spell, effect shown as a reminder */
export const DruidSpellshapeBar: React.FC<BarProps> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const available = getAvailableDruidSpellshapes(character);
    if (!available.length) return null;
    const armed = getArmedDruidSpellshape(character);
    return (
        <div className="wizard-spellshape-bar" data-testid="druid-spellshape-bar">
            <strong>{t('druid.spellshape.title')}</strong>
            {available.map(s => (
                <button
                    key={s.id}
                    className={`spell-action-btn ${armed?.id === s.id ? 'active' : ''}`}
                    onClick={() => onCharacterUpdate(armDruidSpellshape(character, s.id))}
                >
                    {armed?.id === s.id && <><Icon name="check" /> </>}{language === 'it' ? s.nameIt : s.name}
                </button>
            ))}
            {armed && (
                <span className="wizard-spellshape-reminder" data-testid="druid-spellshape-reminder">
                    {language === 'it' ? armed.reminderIt : armed.reminder}
                    <button className="spell-remove-btn" onClick={() => onCharacterUpdate(armDruidSpellshape(character, undefined))} title={t('druid.spellshape.clear')} aria-label={t('druid.spellshape.clear')}><Icon name="close" /></button>
                </span>
            )}
        </div>
    );
};

interface GenericBarProps extends BarProps {
    /** Il testo lungo del plasmaggio armato e' esteso (stato nel pannello) */
    textOpen: boolean;
    onToggleText: () => void;
    /** Riferimenti ai pulsanti dei plasmaggi, per rimettere il fuoco dopo «Ripristina» (nel pannello) */
    pillRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}

/**
 * Generic «Plasmaggio» bar (spellshapeBar.ts): the spellshape feats no class bar covers. One armed at a time per character (also across the Wizard's and the
 * Druid's bars); the armed one shows the feat's own text (Italian in Italian), long texts shortened behind «Mostra»; the Cast consumes it and leaves a chip
 */
export const GenericSpellshapeBar: React.FC<GenericBarProps> = ({ character, onCharacterUpdate, textOpen, onToggleText, pillRefs }) => {
    const { t, language } = useLanguage();
    const available = getAvailableBarSpellshapes(character);
    const armed = getArmedBarSpellshape(character);
    const cast = getCastSpellshape(character);
    if (!available.length && !cast) return null;
    // A character with a class bar too gets a second bar: the title says which one it is
    const classBar = wizardBarShown(character) || getAvailableDruidSpellshapes(character).length > 0;
    const nameOf = (s: BarSpellshape) => (language === 'it' ? s.nameIt : s.name);
    const textOf = (s: BarSpellshape) => (language === 'it' ? s.descriptionIt : s.description);
    const spellshapeFrequencyLabel = (f: SpellshapeFrequency): string => (f === 'day'
        ? t('customItem.spellFrequency.once-per-day')
        : f === 'hour' ? t('customItem.spellFrequency.once-per-hour') : t('spells.shape.frequency.10min'));
    const CLIP = 220;
    const full = armed ? textOf(armed) : '';
    const clipped = full.length > CLIP && !textOpen;
    return (
        <div className="wizard-spellshape-bar" data-testid="spellshape-bar">
            <strong>{classBar ? t('spells.shape.other') : t('spells.shape.title')}</strong>
            {available.map(s => {
                // Frequency (lot 3b): the five spellshapes that have one say how often; a spent one says so and gets «Available again» NEXT to its pill (not inside it)
                const freq = getSpellshapeFrequency(s.id);
                const spent = !!freq && isSpellshapeSpent(character, s.id);
                return (
                    <React.Fragment key={s.id}>
                        <button
                            ref={el => { pillRefs.current[s.id] = el; }}
                            className={`spell-action-btn ${armed?.id === s.id ? 'active' : ''} ${spent ? 'spent' : ''}`}
                            aria-pressed={armed?.id === s.id}
                            onClick={() => onCharacterUpdate(armBarSpellshape(character, s.id))}
                        >
                            {armed?.id === s.id && <><Icon name="check" /> </>}{nameOf(s)}
                            {freq && <small> · {spellshapeFrequencyLabel(freq)}{spent ? ` · ${t('spells.shape.spent')}` : ''}</small>}
                        </button>
                        {spent && (
                            <button
                                className="spell-action-btn spellshape-restore"
                                data-testid={`spellshape-restore-${s.id}`}
                                aria-label={`${t('spells.shape.restore')}: ${nameOf(s)}`}
                                onClick={() => { onCharacterUpdate(restoreSpellshapeUse(character, s.id)); pillRefs.current[s.id]?.focus(); }}
                            >
                                {t('spells.shape.restore')}
                            </button>
                        )}
                    </React.Fragment>
                );
            })}
            {armed && getSpellshapeFrequency(armed.id) && isSpellshapeSpent(character, armed.id) && (
                <span className="wizard-spellshape-reminder" data-testid="spellshape-spent-warning">
                    ⚠ {t('spells.shape.spentWarning').replace('{frequency}', spellshapeFrequencyLabel(getSpellshapeFrequency(armed.id)!).toLocaleLowerCase(language))}
                </span>
            )}
            {armed && (
                <span className="wizard-spellshape-reminder" data-testid="spellshape-armed-text">
                    {t('spells.shape.armedHintGeneric')} <strong>{nameOf(armed)}:</strong> {clipped ? `${full.slice(0, CLIP).trimEnd()}…` : full}
                    {full.length > CLIP && (
                        <button className="spell-action-btn spellshape-more" onClick={onToggleText}>
                            {textOpen ? t('spells.shape.hide') : t('spells.shape.show')}
                        </button>
                    )}
                </span>
            )}
            {armed?.id === OSTENTATIOUS_ARRIVAL && (
                <label className="wizard-spellshape-reminder" data-testid="spellshape-arrival-damage">
                    {t('spells.shape.arrivalDamage')}{' '}
                    <select value={getArrivalDamageType(character)} onChange={e => onCharacterUpdate(setArrivalDamageType(character, e.target.value))}>
                        {ARRIVAL_DAMAGE_TYPES.map(d => <option key={d} value={d}>{t(`damage.${d}`) || d}</option>)}
                    </select>
                </label>
            )}
            {character.arrivalReminder && (
                <span className="wizard-spellshape-reminder" data-testid="spellshape-arrival-reminder">
                    {language === 'it' ? character.arrivalReminder.it : character.arrivalReminder.en}
                </span>
            )}
            {cast && (
                <span className="wizard-spellshape-reminder" data-testid="spellshape-chip">
                    {t('spells.shape.lastCast')}: {nameOf(cast)}
                    {cast.id === OSTENTATIOUS_ARRIVAL && character.arrivalReminder?.damageType && ` (${arrivalTypeLabel(character.arrivalReminder.damageType, language)})`}
                    <button className="spell-remove-btn" onClick={() => onCharacterUpdate(clearCastSpellshape(character))} title={t('spells.shape.end')} aria-label={t('spells.shape.end')}><Icon name="close" /></button>
                </span>
            )}
        </div>
    );
};

interface TerrainBarProps extends BarProps {
    /** Rango scelto per l'effetto di sintonia (stato nel pannello) */
    attunementRank: number;
    onAttunementRankChange: (rank: number) => void;
}

/**
 * Geomancer terrain attunement (Geomancer Dedication / Attunement Shift): the picked terrain, what it does and, for the
 * benefits on yourself that last a round (Aquatic, Mountain, Plains, Underground), a switch for the library effect at the spell rank
 */
export const TerrainAttunementBar: React.FC<TerrainBarProps> = ({ character, onCharacterUpdate, attunementRank, onAttunementRankChange }) => {
    const { t, language } = useLanguage();
    const attunement = getTerrainAttunement(character);
    if (!attunement) return null;
    const info = TERRAIN_ATTUNEMENT[attunement.terrain];
    const def = getTerrainEffectDef(attunement.terrain);
    // The effect switched on, whatever terrain is picked now: the attunement effects are exclusive
    const active = getActiveTerrainEffect(character);
    const on = active?.effect;
    const onOtherTerrain = !!active && active.terrain !== attunement.terrain;
    const trait = TERRAIN_TRAIT_LABEL[info.trait];
    const maxRank = Math.min(10, getAutoHeightenRank(character.level));
    const rank = Math.min(Math.max(1, attunementRank), maxRank);
    return (
        <div className="wizard-spellshape-bar" data-testid="geomancer-attunement-bar">
            <strong>{t('geomancer.attunement.title')}</strong>
            <span>{t(`situational.pickOption.${attunement.terrain}`)} ({t('geomancer.attunement.trait').replace('{trait}', language === 'it' ? trait.it : trait.en)})</span>
            <span className="wizard-spellshape-reminder" data-testid="geomancer-attunement-reminder">{language === 'it' ? info.it : info.en}</span>
            {on && active && (
                <span data-testid="geomancer-attunement-active">
                    <Icon name="check" /> {t('geomancer.attunement.activeFor').replace('{terrain}', t(`situational.pickOption.${active.terrain}`))}
                    {on.rank !== undefined && ` (${t('geomancer.attunement.rank')} ${on.rank})`}
                </span>
            )}
            {on && (
                <button className="spell-action-btn active" onClick={() => onCharacterUpdate(deactivateEffect(character, on.id))}>
                    <Icon name="check" /> {t('geomancer.attunement.deactivate')}
                </button>
            )}
            {def && def.rankable && (!on || onOtherTerrain) && (
                <label>
                    {t('geomancer.attunement.rank')}{' '}
                    <select value={rank} onChange={e => onAttunementRankChange(Number(e.target.value))} aria-label={t('geomancer.attunement.rank')}>
                        {Array.from({ length: maxRank }, (_, i) => i + 1).map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                </label>
            )}
            {def && (!on || onOtherTerrain) && (
                <button
                    className="spell-action-btn"
                    onClick={() => onCharacterUpdate(activateTerrainAttunementEffect(character, attunement.terrain, rank, generateId()))}
                >
                    {t('geomancer.attunement.activate')}
                </button>
            )}
        </div>
    );
};
