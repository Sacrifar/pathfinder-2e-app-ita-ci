import { Icon } from '../common/Icon';
import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { applyArmedModifiers, type ExistingBonuses, getArmedModifiers, subscribeArmedModifiers, sumArmedModifiers } from '../../utils/optionalRollStore';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';
import { HPManageModal } from './HPManageModal';
import type { SaveRollDegree } from '../../utils/saveRollDegree';
import type { SaveType } from '../../utils/saveDegreeUpgrades';
import { saveModifierLabel } from '../../utils/activeFeatBonuses';

interface SurvivalHeaderProps {
    ac: number;
    /** Situational AC modifiers the player can tick (shown next to AC, not part of the base total) */
    acOptionalModifiers?: OptionalRollModifier[];
    hp: {
        current: number;
        max: number;
        temporary?: number;
    };
    fortitude: number;
    reflex: number;
    will: number;
    onRest: () => void;
    onAddCondition: () => void;
    onAddBuff: () => void;
    onHPChange?: (newHP: { current: number; temporary?: number }) => void;
    // Save modifiers from feats
    fortitudeModifiers?: { value: number; source: string; type: 'buff' | 'penalty' }[];
    reflexModifiers?: { value: number; source: string; type: 'buff' | 'penalty' }[];
    willModifiers?: { value: number; source: string; type: 'buff' | 'penalty' }[];
    /** Degree-of-success adjustment tooltip lines per save (e.g. success -> critical success) */
    saveDegreeNotes?: { fortitude?: string[]; reflex?: string[]; will?: string[] };
    /** The degree rules of a save roll (class upgrades + the ticks armed for it): the dice window shows the outcome against a typed DC */
    buildSaveRoll?: (save: SaveType, used: OptionalRollModifier[]) => SaveRollDegree;
    /** Healed by void and harmed by vitality (Revenant) */
    negativeHealing?: boolean;
    /** Character buffs already counted in the AC and save values */
    buffs?: ExistingBonuses;
    /** Penalty to the magical healing received (Oracle: Outpouring Life), offered as a checkbox in the HP modal */
    magicalHealingPenalty?: number;
}


export const SurvivalHeader: React.FC<SurvivalHeaderProps> = React.memo(({
    ac,
    acOptionalModifiers = [],
    hp,
    fortitude,
    reflex,
    will,
    onRest,
    onAddCondition,
    onAddBuff,
    onHPChange,
    fortitudeModifiers = [],
    reflexModifiers = [],
    willModifiers = [],
    saveDegreeNotes = {},
    buildSaveRoll,
    negativeHealing = false,
    buffs = [],
    magicalHealingPenalty = 0,
}) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    const acBonus = acOptionalModifiers.length > 0 ? sumArmedModifiers('ac', buffs) : 0;
    const [showHPControls, setShowHPControls] = useState(false);
    const temporaryHP = hp.temporary ?? 0;
    const effectiveMax = hp.max + temporaryHP;
    const currentHp = hp.current;
    const hpPercentage = useMemo(() => effectiveMax > 0
        ? Math.max(0, Math.min(100, (currentHp / effectiveMax) * 100)) : 0, [currentHp, effectiveMax]);
    const rollSave = (save: SaveType, modifier: number) => {
        const armed = applyArmedModifiers(save, modifier, buffs);
        const formula = `1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`;
        rollDice(formula, `${t('dice.saveRoll') || 'Save Roll'}: ${t(`stats.${save}`)}${armed.labelSuffix}`, {
            labelParts: [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: `stats.${save}` }, { s: armed.labelSuffix }],
            ...(buildSaveRoll ? { saveRoll: buildSaveRoll(save, armed.used) } : {}),
        });
    };
    const tempPercentage = effectiveMax > 0 ? Math.min(100 - hpPercentage, (temporaryHP / effectiveMax) * 100) : 0;
    const hpColor = useMemo(() =>
        hpPercentage > 50 ? 'var(--color-success, #10b981)' : hpPercentage > 25 ? 'var(--color-warning, #f59e0b)' : 'var(--color-danger, #ef4444)',
        [hpPercentage]
    );


    return (
        <div className="survival-header">
            {/* AC Display */}
            <div className="survival-ac">
                <div className="ac-value">{ac + acBonus}</div>
                <div className="ac-label">{t('stats.acShort')}</div>
                <OptionalModifierTicks mods={acOptionalModifiers} compact />
            </div>

            {/* HP Display */}
            <div className="survival-hp">
                <div
                    className="hp-bar-container"
                    onClick={() => onHPChange && setShowHPControls(true)}
                    style={onHPChange ? { cursor: 'pointer' } : undefined}
                    title={onHPChange ? (t('hp.clickToManage') || 'Click to manage HP') : undefined}
                    // Da tastiera come il clic: il focus lo restituisce alla barra useEscapeToClose (e' il controllo che aveva il focus)
                    role={onHPChange ? 'button' : undefined}
                    tabIndex={onHPChange ? 0 : undefined}
                    aria-haspopup={onHPChange ? 'dialog' : undefined}
                    aria-label={onHPChange ? `${t('hp.manageTitle')}: ${hp.current}/${hp.max}` : undefined}
                    onKeyDown={onHPChange ? e => {
                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowHPControls(true); }
                    } : undefined}
                >
                    <div
                        className="hp-bar-fill"
                        style={{
                            width: `${hpPercentage}%`,
                            backgroundColor: hpColor,
                        }}
                    />
                    {temporaryHP > 0 && (
                        <div
                            className="hp-bar-fill hp-temp-fill"
                            style={{
                                width: `${tempPercentage}%`,
                                left: `${hpPercentage}%`,
                            }}
                        />
                    )}
                </div>
                <div className="hp-text">
                    <span className="hp-current">{hp.current}</span>
                    {temporaryHP > 0 && (
                        <span className="hp-temporary">(+{temporaryHP})</span>
                    )}
                    <span className="hp-separator">/</span>
                    <span className="hp-max">{hp.max}</span>
                    <span className="hp-label">{t('stats.hpShort')}</span>
                    {negativeHealing && (
                        <span className="hp-void-healing" title={t('hp.negativeHealingTip')}>{t('hp.negativeHealing')}</span>
                    )}
                </div>

                {showHPControls && onHPChange && (
                    <HPManageModal
                        hp={hp}
                        temporaryHP={temporaryHP}
                        magicalHealingPenalty={magicalHealingPenalty}
                        onHPChange={onHPChange}
                        onClose={() => setShowHPControls(false)}
                    />
                )}
            </div>

            {/* Saving Throws */}
            <div className="survival-saves">
                <div
                    className="save-item rollable"
                    onClick={() => rollSave('fortitude', fortitude)}
                    title={`${t('dice.roll') || 'Roll'} ${t('stats.fortitude') || 'Fortitude'}`}
                >
                    <span className="save-label">{t('ui.fortShort')}</span>
                    {saveDegreeNotes.fortitude && saveDegreeNotes.fortitude.length > 0 && (
                        <span className="save-degree-badge" title={saveDegreeNotes.fortitude.join(' / ')} style={{ marginLeft: 3, fontSize: '0.7em', color: 'var(--accent, #c9a227)', cursor: 'help' }}><Icon name="chevron-up" label={saveDegreeNotes.fortitude.join(' / ')} /></span>
                    )}
                    <span className={`save-value ${fortitude >= 0 ? 'positive' : 'negative'}`}>
                        {fortitude >= 0 ? `+${fortitude}` : fortitude}
                    </span>
                    {fortitudeModifiers.length > 0 && (
                        <div className="save-modifier-badges">
                            {fortitudeModifiers.map((mod, i) => (
                                <span key={i} className="save-modifier-badge" title={saveModifierLabel(mod.source, language, t)}>
                                    {mod.value > 0 ? '+' : ''}{mod.value}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div
                    className="save-item rollable"
                    onClick={() => rollSave('reflex', reflex)}
                    title={`${t('dice.roll') || 'Roll'} ${t('stats.reflex') || 'Reflex'}`}
                >
                    <span className="save-label">{t('ui.refShort')}</span>
                    {saveDegreeNotes.reflex && saveDegreeNotes.reflex.length > 0 && (
                        <span className="save-degree-badge" title={saveDegreeNotes.reflex.join(' / ')} style={{ marginLeft: 3, fontSize: '0.7em', color: 'var(--accent, #c9a227)', cursor: 'help' }}><Icon name="chevron-up" label={saveDegreeNotes.reflex.join(' / ')} /></span>
                    )}
                    <span className={`save-value ${reflex >= 0 ? 'positive' : 'negative'}`}>
                        {reflex >= 0 ? `+${reflex}` : reflex}
                    </span>
                    {reflexModifiers.length > 0 && (
                        <div className="save-modifier-badges">
                            {reflexModifiers.map((mod, i) => (
                                <span key={i} className="save-modifier-badge" title={saveModifierLabel(mod.source, language, t)}>
                                    {mod.value > 0 ? '+' : ''}{mod.value}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div
                    className="save-item rollable"
                    onClick={() => rollSave('will', will)}
                    title={`${t('dice.roll') || 'Roll'} ${t('stats.will') || 'Will'}`}
                >
                    <span className="save-label">{t('ui.willShort')}</span>
                    {saveDegreeNotes.will && saveDegreeNotes.will.length > 0 && (
                        <span className="save-degree-badge" title={saveDegreeNotes.will.join(' / ')} style={{ marginLeft: 3, fontSize: '0.7em', color: 'var(--accent, #c9a227)', cursor: 'help' }}><Icon name="chevron-up" label={saveDegreeNotes.will.join(' / ')} /></span>
                    )}
                    <span className={`save-value ${will >= 0 ? 'positive' : 'negative'}`}>
                        {will >= 0 ? `+${will}` : will}
                    </span>
                    {willModifiers.length > 0 && (
                        <div className="save-modifier-badges">
                            {willModifiers.map((mod, i) => (
                                <span key={i} className="save-modifier-badge" title={saveModifierLabel(mod.source, language, t)}>
                                    {mod.value > 0 ? '+' : ''}{mod.value}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Utility Buttons */}
            <div className="survival-actions">
                <button className="survival-action-btn" onClick={onRest}>
                    {t('actions.rest')}
                </button>
                <button className="survival-action-btn" onClick={onAddCondition}>
                    {t('survival.addCondition')}
                </button>
                <button className="survival-action-btn" onClick={onAddBuff}>
                    {t('survival.addBuff')}
                </button>
            </div>
        </div>
    );
});

SurvivalHeader.displayName = 'SurvivalHeader';
