import { formatMessage } from '../../utils/formatMessage';
import { Icon } from '../common/Icon';
import React, { useSyncExternalStore } from 'react';
import { getArmedModifiers, subscribeArmedModifiers } from '../../utils/optionalRollStore';
import { CUSTOM_BUFF_SOURCE_PREFIX } from '../../utils/customEffects';
import { isListedBuff } from '../../utils/derivedBuffs';
import { type Buff, Character } from '../../types';
import { getEffectById, effectNameIt } from '../../data/effectLibrary';
import { AllyEffectDescription } from './AllyEffectDescription';
import { describeActiveEffect } from '../../utils/effectDescribe';
import { effectLevelOnSheet } from '../../utils/effectInstances';
import { allyEffectHidesRank, allyEffectRenewsTempHp, canRenewAllyTempHp } from '../../utils/allyEffects';
import { isLingeringCard, maxActiveEffectRounds } from '../../utils/compositionDuration';
import { spiritHitPoints } from '../../utils/spiritEffects';
import { mutagenControls, type MutagenAction } from '../../utils/mutagenActions';
import { mutagenDuration } from '../../utils/mutagenRules';
import { MutagenControls } from './MutagenControls';
import { allyDurationLabel } from '../../utils/allyDurationLabel';
import { getConditions } from '../../data/pf2e-loader';
import { useLanguage } from '../../hooks/useLanguage';
import { getConditionNameIt } from '../../data/translations';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { getSourcedConditionLines } from '../../utils/sourcedConditionLines';
import { effectiveDyingMax, findConditionData, getConditionSlug, getGrantedConditions, isDeadFromDying, withDerivedConditions } from '../../utils/conditionModifiers';
import { persistentRecoveryByType } from '../../utils/persistentRecovery';
import { localizedRuleSourceName } from '../../utils/ruleSourceName';
import { hasToughToKill } from '../../utils/guardianToughToKill';
import { formatBuffDetail } from '../../utils/customBuff';
import { appliedCustomBuffIdOfBuff } from '../../utils/customBuffLibrary';
import { getBuffDisplayName } from '../../utils/buffDisplayName';
import { formatEffectDuration } from '../../utils/effectDuration';
import { IKON_BUFF_SOURCE } from '../../utils/exemplarImmanence';
import { getGeneralFeatStats, getRecoveryCheckDC } from '../../utils/generalFeatEffects';
import { getOracleCurseConditions, getOracleCurseKey, getOracleCurseText } from '../../utils/oracleCurseEffects';
import '../../styles/situational-effects.css';

interface ActiveConditionsProps {
    character: Character;
    onRemoveCondition: (conditionId: string) => void;
    onUpdateConditionValue: (conditionId: string, value: number) => void;
    onRemoveBuff: (buffId: string) => void;
    onToggleBuff?: (buff: Buff) => void;
    /** Removes a switched-on library effect (the only way to switch it off) */
    onRemoveEffect?: (effectInstanceId: string) => void;
    onUpdateBuffDuration: (buffId: string, duration: number) => void;
    /**
     * Manual once-per-day Tough to Kill flag. The parent applies it to its own full character: the `character` prop may be a
     * trimmed copy (mobile passes `buffs: []`), so the component never saves a character built from it.
     */
    onToughToKillChange?: (used: boolean) => void;
    /** «Rinnova PF temporanei» on a received ally effect: the parent applies `renewAllyTempHp` to its full character */
    onRenewAllyTempHp?: (effectInstanceId: string) => void;
    /** Rounds left of a composition switched on from the library (Lingering Composition): the parent applies `setActiveEffectRounds` */
    onSetEffectRounds?: (effectInstanceId: string, rounds: number) => void;
    /** Hit Points left of the Spiritual Guardian card: the parent applies `setSpiritHp` */
    onSetSpiritHp?: (effectInstanceId: string, hp: number) => void;
    /** A tick or a button of a mutagen card: the parent applies `applyMutagenAction` to its full character */
    onMutagenAction?: (effectInstanceId: string, action: MutagenAction, checked?: boolean) => void;
}

type ListedEffect = {
    id: string;
    type: 'condition' | 'buff';
    name: string;
    description?: string;
    value?: number;
    isValued: boolean;
    duration?: number;
    source?: string;
    bonus?: number;
    bonusType?: string;
    toggle?: Buff;
    /** false: rebuilt by recalculation from its source, so the X would do nothing (hidden) */
    removable?: boolean;
    /** A buff lasting until the next daily preparations (no round counter) */
    daily?: boolean;
};

export const ActiveConditions: React.FC<ActiveConditionsProps> = ({
    character,
    onRemoveCondition,
    onUpdateConditionValue,
    onRemoveBuff,
    onToggleBuff,
    onRemoveEffect,
    onUpdateBuffDuration,
    onToughToKillChange,
    onRenewAllyTempHp,
    onSetEffectRounds,
    onSetSpiritHp,
    onMutagenAction,
}) => {
    const { t, language } = useLanguage();
    const allConditions = getConditions();
    // Flat check DC of the persistent damage kinds a source lowers (only worked out while the sheet has the condition)
    const persistentRecovery = character.conditions.some(c => getConditionSlug(c.id) === 'persistent-damage') ? persistentRecoveryByType(character) : [];
    const armed = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);

    // Combine conditions and buffs into a single display list
    // Filter out feat-derived buffs (they are automatic and shouldn't be shown in UI)
    const activeEffects: ListedEffect[] = [
        ...character.conditions.filter(c => c.id !== 'rage').map(c => { // legacy rage condition: shown via the rage toggle
            const data = findConditionData(c.id);
            return {
                id: c.id,
                type: 'condition' as const,
                name: (language === 'it' && getConditionNameIt(getConditionSlug(c.id))) || data?.name || 'Unknown',
                description: data?.description,
                value: c.value,
                isValued: data?.isValued || false,
                duration: c.duration,
            };
        }),
        ...character.buffs
            .filter(isListedBuff) // Hide feat-, equipment- and library-effect-derived buffs (the effect itself is listed below)
            // A conditional buff ("+1 status, only against magical creatures") is an optional roll modifier: listed as active only while ticked
            .filter(b => !b.condition || armed.some(a => a.id === `buff:${b.id}`))
            .concat(onToggleBuff ? (character.pausedBuffs ?? []).filter(b => appliedCustomBuffIdOfBuff(character, b)) : [])
            .map(b => {
                // Custom-pack buffs are rebuilt by every recalculation from their source (feat, item, material...): the card names it, the X can't remove it
                const derivedFromPack = !!b.source?.startsWith(CUSTOM_BUFF_SOURCE_PREFIX);
                // Class-feature buffs carry `classFeature:<Name>` as source: show the (localized) feature name, not the raw key
                const featureName = b.source?.startsWith('classFeature:') ? b.source.slice('classFeature:'.length) : undefined;
                const localizedFeature = featureName ? (language === 'it' ? getClassFeatureNameIt(featureName) ?? featureName : featureName) : undefined;
                // Resistance buff: say which damage type, the bare "+5" would be ambiguous
                // Exemplar ikon immanence buffs carry the technical key `exemplar-ikon-immanence`: show a readable label instead
                const sourceText = localizedFeature ? `${t('effects.classFeatureSource')}: ${localizedFeature}` : b.source === IKON_BUFF_SOURCE ? t('exemplar.immanenceSource') : derivedFromPack ? undefined : b.source;
                const appliedId = derivedFromPack && appliedCustomBuffIdOfBuff(character, b);
                const model = appliedId ? character.customBuffs?.find(m => m.id === appliedId) : undefined;
                const modelSource = language === 'it' && model?.descriptionIt || model?.description;
                const resistanceSource = formatBuffDetail(b, t, sourceText ?? modelSource);
                return {
                id: b.id,
                type: 'buff' as const,
                name: language === 'it' && featureName && b.name === featureName ? localizedFeature! : getBuffDisplayName(b, language === 'it' ? 'it' : 'en'),
                description: resistanceSource,
                bonus: b.bonus,
                bonusType: b.type,
                toggle: model ? b : undefined,
                duration: b.duration,
                daily: b.expiry === 'daily',
                source: resistanceSource,
                isValued: false,
                // Applied custom buffs (`customPack:buff:<instance>:<i>`) are removed by the X (DesktopCharacterLayout drops the instance)
                removable: !derivedFromPack || b.id.startsWith('customPack:buff:'),
                };
            })
    ];

    // Effects switched on from the effect library: name, rank and what they do on this sheet, removable only with the X
    const libraryEffects = (character.activeEffects ?? []).flatMap(effect => {
        const def = getEffectById(effect.effectId);
        if (!def) return [];
        const onSheet = effectLevelOnSheet(def, effect, character);
        return [{
            id: effect.id,
            effectId: effect.effectId,
            name: language === 'it' ? effectNameIt(def) ?? def.name : def.name,
            rank: def.rankable && !allyEffectHidesRank(effect) ? onSheet.level : undefined,
            // Below the lowest level at which the effect works it applies nothing: say so instead of a plain "level N" badge
            inactiveMinLevel: !onSheet.active ? onSheet.minLevel : undefined,
            rankIsLevel: !!def.rankIsLevel,
            lines: describeActiveEffect(character, effect, t, language),
            // B534: the effect's own duration (Ascend: 5 rounds) next to the numbers it applies; a Persistent Mutagen lasts until the preparations
            duration: effect.eternal ? t('effects.duration.indefinite') : effect.persistent ? t('effects.duration.dailyPreparations') : formatEffectDuration(mutagenDuration(character, effect, def.duration), t),
            mutagen: mutagenControls(character, effect.id),
            // A timed effect switched on by hand: the rounds left, and up to how many they can be set (the «until the end of a turn»
            // ones keep the written duration: there is no number to correct)
            roundsLeft: effect.fromAlly || effect.expiry ? undefined : effect.roundsRemaining,
            maxRounds: maxActiveEffectRounds(character, effect),
            lingering: isLingeringCard(effect),
            fromAlly: effect.fromAlly,
            spiritHp: spiritHitPoints(def, effect),
        }];
    });

    // Conditions derived from the Oracle's curse: read-only chips (no remove button), shown when the player's own
    // condition is not already at least as high. Persistent Damage is only tracked (the text says how much).
    const curseKey = getOracleCurseKey(character);
    const curseChips = curseKey ? getOracleCurseConditions(character)
        .filter(d => {
            if (d.id === 'persistent-damage') return true;
            const own = character.conditions.find(c => getConditionSlug(c.id) === d.id);
            return !own || (own.value ?? 1) < d.value;
        })
        .map(d => {
            const data = findConditionData(d.id);
            return {
                id: d.id,
                name: (language === 'it' && getConditionNameIt(d.id)) || data?.name || d.id,
                value: data?.isValued ? d.value : undefined,
                detail: getOracleCurseText(curseKey!, character.oracleCurse?.curseboundValue ?? d.value, language === 'it' ? 'it' : 'en'),
            };
        }) : [];

    // Conditions granted by a stored or derived one (Unconscious → Blinded, Off-Guard, Prone): derived, read-only, no remove button
    const conditionLabel = (slug: string) => (language === 'it' && getConditionNameIt(slug)) || allConditions.find(c => getConditionSlug(c.id) === slug)?.name || slug;
    const grantedChips = getGrantedConditions(withDerivedConditions(character, character.conditions.filter(c => c.id !== 'rage'))).map(g => ({
        id: g.slug,
        name: conditionLabel(g.slug),
        grantedBy: conditionLabel(g.grantedBy),
    }));

    // Conditions an item, a feat or a form imposes on the character (Clumsy 1 from Giant Catch Pole, Drained 2 from Chalice of Justice, lotto F3): derived, read-only,
    // with the source, and they change the numbers of the sheet like the player's own
    const sourceChips = getSourcedConditionLines(character, t, language);

    if (activeEffects.length === 0 && curseChips.length === 0 && libraryEffects.length === 0 && grantedChips.length === 0 && sourceChips.length === 0) {
        return null;
    }

    // Death signal (derived, nothing is deleted): Dying at the value you die at, or Doomed at or above it
    const isDead = isDeadFromDying(character.conditions, getGeneralFeatStats(character).dyingMax);

    return (
        <div className="active-effects-list">
            {isDead && (
                <div className="active-effect-card condition death-signal" role="alert">
                    <div className="effect-header">
                        <div className="effect-info">
                            <span className="effect-name">{t('condition.dead')}</span>
                        </div>
                    </div>
                    <div className="effect-source">{t('condition.deadHint')}</div>
                </div>
            )}
            {curseChips.map(chip => (
                <div key={`oracle-curse-${chip.id}`} className="active-effect-card condition oracle-curse-condition">
                    <div className="effect-header">
                        <div className="effect-info">
                            <span className="effect-name">{chip.name}</span>
                            {chip.value !== undefined && <span className="effect-value negative">{chip.value}</span>}
                        </div>
                    </div>
                    <div className="effect-source">{t('oracle.oracularCurse')}: {chip.detail}</div>
                </div>
            ))}
            {sourceChips.map(chip => (
                <div key={`source-${chip.id}`} className="active-effect-card condition granted-condition">
                    <div className="effect-header">
                        <div className="effect-info">
                            <span className="effect-name">{chip.text}</span>
                        </div>
                    </div>
                </div>
            ))}
            {grantedChips.map(chip => (
                <div key={`granted-${chip.id}`} className="active-effect-card condition granted-condition">
                    <div className="effect-header">
                        <div className="effect-info">
                            <span className="effect-name">{formatMessage(t('condition.grantedBy'), { name: chip.name, source: chip.grantedBy })}</span>
                        </div>
                    </div>
                </div>
            ))}
            {libraryEffects.map(effect => (
                <div key={`library-effect-${effect.id}`} className={`active-effect-card buff library-effect-card${effect.fromAlly ? ' ally-effect' : ''}`} aria-label={`${t('effects.active')}: ${effect.name}`}>
                    <div className="effect-header">
                        <div className="effect-info">
                            <span className="effect-icon buff-icon">+</span>
                            <span className="effect-name">{effect.name}</span>
                            {effect.rank !== undefined && effect.inactiveMinLevel === undefined && <span className="effect-type-badge">{t(effect.rankIsLevel ? 'effects.activeLevel' : 'effects.activeRank').replace('{rank}', String(effect.rank))}</span>}
                            {effect.inactiveMinLevel !== undefined && <span className="effect-type-badge">{t('effects.activeInactive').replace('{min}', String(effect.inactiveMinLevel))}</span>}
                            {effect.fromAlly && <span className="effect-ally-from">{formatMessage(t('effects.fromAlly'), { name: effect.fromAlly.name || t('character.unnamed') })}</span>}
                            {effect.fromAlly?.unconfirmed && <span className="effect-ally-unconfirmed" title={t('effects.allyUnconfirmedHint')}>{t('effects.allyUnconfirmed')}</span>}
                        </div>
                        <button
                            className="remove-effect-btn"
                            onClick={() => onRemoveEffect?.(effect.id)}
                            disabled={!onRemoveEffect}
                            title={formatMessage(t('effects.removeNamed'), { name: effect.name })}
                            aria-label={formatMessage(t('effects.removeNamed'), { name: effect.name })}
                        >
                            <Icon name="close" />
                        </button>
                    </div>
                    {effect.lines.length > 0
                        ? <ul className="effect-lines">{effect.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
                        : <div className="effect-source">{t('effects.previewNothing')}</div>}
                    <AllyEffectDescription effectId={effect.effectId} />
                    {effect.duration && effect.roundsLeft === undefined && <div className="effect-source effect-duration">{t('effects.duration')}: {effect.duration}</div>}
                    {effect.roundsLeft !== undefined && (
                        <div className="duration-control">
                            {(effect.maxRounds ?? 1) > 1 && (
                                <button type="button" aria-label={formatMessage(t('effects.roundsLess'), { name: effect.name })} onClick={() => onSetEffectRounds?.(effect.id, effect.roundsLeft! - 1)} disabled={!onSetEffectRounds || effect.roundsLeft <= 1}>-</button>
                            )}
                            <span>{allyDurationLabel(t, 'situational.offerRoundsLeft', effect.roundsLeft, language)}</span>
                            {(effect.maxRounds ?? 1) > 1 && (
                                <button type="button" aria-label={formatMessage(t('effects.roundsMore'), { name: effect.name })} onClick={() => onSetEffectRounds?.(effect.id, effect.roundsLeft! + 1)} disabled={!onSetEffectRounds || effect.roundsLeft >= effect.maxRounds!}>+</button>
                            )}
                        </div>
                    )}
                    {effect.roundsLeft !== undefined && effect.lingering && (effect.maxRounds ?? 1) > 1 && <div className="effect-source">{t('effects.lingeringHint')}</div>}
                    {effect.spiritHp && (
                        <div className="duration-control spirit-hp-control">
                            {[-10, -1].map(step => (
                                <button key={step} type="button" aria-label={formatMessage(t('effects.spiritHpDamage'), { amount: -step, name: effect.name })} onClick={() => onSetSpiritHp?.(effect.id, effect.spiritHp!.current + step)} disabled={!onSetSpiritHp || effect.spiritHp!.current <= 0}>{step}</button>
                            ))}
                            <span>{t('effects.spiritHp')}: {effect.spiritHp.current}/{effect.spiritHp.max}</span>
                            <button type="button" aria-label={formatMessage(t('effects.spiritHpRestore'), { amount: '1', name: effect.name })} onClick={() => onSetSpiritHp?.(effect.id, effect.spiritHp!.current + 1)} disabled={!onSetSpiritHp || effect.spiritHp.current >= effect.spiritHp.max}>+1</button>
                        </div>
                    )}
                    <MutagenControls controls={effect.mutagen} onAction={onMutagenAction && ((action, checked) => onMutagenAction(effect.id, action, checked))} />
                    {allyEffectRenewsTempHp(effect) && (() => {
                        const canRenew = canRenewAllyTempHp(character, effect.id);
                        return (
                            <button
                                type="button"
                                className="effect-ally-renew-btn"
                                onClick={() => onRenewAllyTempHp?.(effect.id)}
                                disabled={!onRenewAllyTempHp || !canRenew}
                                title={canRenew ? t('effects.allyTempHpRenewHint') : t('effects.allyTempHpRenewUpToDate')}
                                aria-label={formatMessage(t('effects.allyTempHpRenewNamed'), { name: effect.name, ally: effect.fromAlly?.name || t('character.unnamed') })}
                            >
                                {t('effects.allyTempHpRenewButton')}
                            </button>
                        );
                    })()}
                </div>
            ))}
            {activeEffects.map(effect => (
                <div
                    key={effect.id}
                    className={`active-effect-card ${effect.type === 'buff' ? 'buff' : 'condition'}`}
                >
                    <div className="effect-header">
                        <div className="effect-info">
                            {effect.toggle && onToggleBuff && <input type="checkbox"
                                aria-label={`${effect.name} ${effect.bonus}`}
                                checked={character.buffs.includes(effect.toggle)}
                                onChange={() => onToggleBuff(effect.toggle!)} />}
                            {effect.type === 'buff' && (
                                <span className="effect-icon buff-icon">+</span>
                            )}
                            <span className="effect-name">{effect.name}</span>
                            {effect.bonus !== undefined && effect.bonus !== 0 && (
                                <span className={`effect-value ${effect.bonus > 0 ? 'positive' : 'negative'}`}>
                                    {effect.bonus > 0 ? '+' : ''}{effect.bonus}
                                </span>
                            )}
                            {effect.duration !== undefined && (
                                <span className="effect-duration">{effect.duration}r</span>
                            )}
                            {effect.bonusType && (
                                <span className="effect-type-badge">{(() => { const k = `buff.type.${effect.bonusType}`; const v = t(k); return v === k ? effect.bonusType : v; })()}</span>
                            )}
                        </div>
                        {effect.removable !== false && <button
                            className="remove-effect-btn"
                            onClick={() => {
                                if (effect.type === 'condition') {
                                    onRemoveCondition(effect.id);
                                } else {
                                    onRemoveBuff(effect.id);
                                }
                            }}
                            title={t('actions.removeEffect') || 'Remove effect'}
                            aria-label={t('actions.removeEffect') || 'Remove effect'}
                        >
                            <Icon name="close" />
                        </button>}
                    </div>

                    {/* Condition value controls (e.g., Frightened 2) */}
                    {effect.isValued && effect.type === 'condition' && (
                        <div className="condition-value-control">
                            <button
                                onClick={() => onUpdateConditionValue(effect.id, (effect.value || 1) - 1)}
                                disabled={(effect.value || 1) <= 1}
                            >
                                -
                            </button>
                            <span>{effect.value}</span>
                            <button
                                onClick={() => onUpdateConditionValue(effect.id, (effect.value || 1) + 1)}
                                disabled={(() => {
                                    const slug = getConditionSlug(effect.id);
                                    const baseMax = getGeneralFeatStats(character).dyingMax;
                                    // Dying stops at the value you die at (minus Doomed); Wounded one below the BASE value (Doomed doesn't lower it)
                                    return (slug === 'dying' && (effect.value || 1) >= effectiveDyingMax(character.conditions, baseMax)) || (slug === 'wounded' && (effect.value || 1) >= baseMax - 1);
                                })()}
                            >
                                +
                            </button>
                        </div>
                    )}

                    {/* Dying: recovery check DC (Toughness -1) and the value you die at (Diehard 5) */}
                    {effect.type === 'condition' && getConditionSlug(effect.id) === 'dying' && (
                        <div className="effect-source dying-info">
                            {(t('condition.dyingInfo') || 'Recovery check DC {dc} - you die at dying {max}')
                                .replace('{dc}', String(getRecoveryCheckDC(character, effect.value || 1)))
                                .replace('{max}', String(effectiveDyingMax(character.conditions, getGeneralFeatStats(character).dyingMax)))}
                        </div>
                    )}
                    {/* Persistent damage: the flat check DC of the kinds a feat, heritage or item lowers (ItemAlteration pd-recovery-dc, persistentRecovery.ts) */}
                    {effect.type === 'condition' && getConditionSlug(effect.id) === 'persistent-damage' && persistentRecovery.length > 0 && (
                        <div className="effect-source dying-info">
                            {t('condition.persistentRecovery').replace('{list}', persistentRecovery
                                .map(r => t(r.dc === 0 ? 'condition.persistentRecoveryAuto' : 'condition.persistentRecoveryItem')
                                    .replace('{type}', t(`gm.damageType.${r.damageType}`))
                                    .replace('{dc}', String(r.dc))
                                    .replace('{assisted}', String(r.assistedDc))
                                    + (r.sourceRefs.length > 0 ? ` [${r.sourceRefs.map(s => localizedRuleSourceName(s, language, character)).join(', ')}]` : ''))
                                .join('; '))}
                        </div>
                    )}
                    {/* Tough to Kill: first time each day dying 3+ becomes dying 2 (manual flag, reset by a long rest) */}
                    {effect.type === 'condition' && getConditionSlug(effect.id) === 'dying' && hasToughToKill(character) && (
                        <label className="effect-source dying-info">
                            <input
                                type="checkbox"
                                checked={!!character.toughToKillUsed}
                                disabled={!onToughToKillChange}
                                onChange={e => onToughToKillChange?.(e.target.checked)}
                            />{' '}
                            {t(character.toughToKillUsed ? 'condition.toughToKillUsed' : 'condition.toughToKillAvailable')}
                        </label>
                    )}

                    {effect.daily && <div className="effect-source effect-duration">{t('effects.duration')}: {t('effects.duration.dailyPreparations')}</div>}

                    {/* Duration controls for timed effects */}
                    {effect.duration !== undefined && effect.type === 'buff' && (
                        <div className="duration-control">
                            <button
                                onClick={() => onUpdateBuffDuration(effect.id, effect.duration! - 1)}
                                disabled={effect.duration <= 0}
                            >
                                -
                            </button>
                            <span>{effect.duration} {t('effects.roundsUnit')}</span>
                            <button
                                onClick={() => onUpdateBuffDuration(effect.id, effect.duration! + 1)}
                            >
                                +
                            </button>
                        </div>
                    )}

                    {effect.source && (
                        <div className="effect-source">{effect.source}</div>
                    )}
                </div>
            ))}
        </div>
    );
};
