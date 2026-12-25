import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
/**
 * Necromancer Modal: Overview (fatal method, grim fascination, grave spells) / Thralls / Feats.
 */

import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName, useLocalizedFeatName } from '../../hooks/useLanguage';
import { distanceNumber, formatDistance } from '../../utils/formatDistance';
import { runeDamageTypeLabel } from '../../utils/runeLabels';
import { getActiveFeats } from '../../utils/featSlotUsage';
import type { Character } from '../../types/character';
import { getFeats, getSpellById } from '../../data/pf2e-loader';
import { FATAL_METHODS, GRIM_FASCINATIONS, getFeatGraveSpell } from '../../data/necromancerData';
import {
    getFatalMethod,
    getGrimFascination,
    getGraveSpellRank,
    getNecroticBombDice,
    getThrallChargeDice,
    getThrallsPerCreateThrall,
    getThrallEnhancement,
    getNecromancerFocusPoolMax,
    getRefocusPoints,
    getDirgeSize,
    getThralls,
    addThralls,
    removeThrall,
    clearThralls,
    getWidespreadFeatSlots,
    canConsumeThrall,
    consumeThrall,
    resetConsumeThrall,
    refocusNecromancer,
    getInevitableReturnReactionsFor,
    applyInevitableReturn,
    resetInevitableReturn,
    applyDrainingStrike,
    applyVampiricSpell,
    applyVoidSiphon,
    applyReclaimPower,
    applyInfuseVoidFocus,
    getSpellshapeNumbers,
    getVampiricSpellTempHp,
    getDirgeUsage,
    hasNecromancerFeat,
} from '../../utils/necromancerThralls';
import {
    getNecromancerFeatSummary,
    hasDrainingStrike,
    hasBodyShield,
    hasReclaimPower,
    getDrainingStrikeMaxThralls,
    getBodyShieldInfo,
    getReclaimPowerHealing,
    getMasteryAlternativeDamageType,
    getDrainingStrikeDice,
} from '../../utils/necromancerSimpleFeats';
import { THRALL_BASE, setThrallHitPoints } from '../../utils/necromancerThralls';
import { getThrallStats, getThrallChargeAverageDamage, type ThrallKind } from '../../utils/necromancerThrallModel';
import { formatSignedModifier, getKnownGraveSpellEffects, getNecromancerSpellStats, type GraveDice, type GraveSpellEffect } from '../../utils/graveSpellEffects';
import { NECROMANCER_FEAT_IDS, NECROMANCER_FEAT_IDS_EXTRA } from '../../data/necromancerData';
import '../../styles/necromancer-modal.css';

interface NecromancerModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type Tab = 'overview' | 'spells' | 'thralls' | 'feats';

const diceText = (d: GraveDice | number | undefined): string => (d === undefined ? '' : typeof d === 'number' ? String(d) : d.text);

const AREA_KEYS = { emanation: 'necromancer.area.emanation', burst: 'necromancer.area.burst', cone: 'necromancer.area.cone', line: 'necromancer.area.line' } as const;
const SAVE_KEYS = { fortitude: 'necromancer.save.fortitude', reflex: 'necromancer.save.reflex', will: 'necromancer.save.will' } as const;

export function GraveSpellCard({ effect, character, onCharacterUpdate }: { effect: GraveSpellEffect; character: Character; onCharacterUpdate: (c: Character) => void }) {
    const { t, language } = useLanguage();
    const localized = useLocalizedName();
    const sp = getSpellById(effect.spellId);
    const toggles = new Set(character.activeToggles || []);
    const flip = (atom: string) => {
        const next = new Set(toggles);
        if (next.has(atom)) next.delete(atom); else next.add(atom);
        onCharacterUpdate({ ...character, activeToggles: [...next] });
    };
    const tx = (b: { en: string; it: string }) => (language === 'it' ? b.it : b.en);
    const line = (k: string, v: React.ReactNode) => <div className="necromancer-row"><span>{t(k)}</span><span>{v}</span></div>;
    return (
        <div className="necromancer-section">
            <h3>{sp ? localized(sp) : effect.spellId} <span className="necromancer-muted">({t('necromancer.rank')} {effect.rank})</span></h3>
            {effect.rangeFeet !== undefined && line('necromancer.range', formatDistance(effect.rangeFeet, language))}
            {effect.area && line('necromancer.area', `${formatDistance(effect.area.feet, language)} ${t(AREA_KEYS[effect.area.type])}`)}
            {effect.save && line('necromancer.saveLine', `${t(SAVE_KEYS[effect.save.stat])} ${effect.save.dc}${effect.save.basic ? ` (${t('necromancer.basic')})` : ''}`)}
            {effect.damage && line('necromancer.damage', `${effect.damage.text} ${runeDamageTypeLabel(t, effect.damage.type)} (~${Math.round(effect.damage.average)})`)}
            {effect.damage && getMasteryAlternativeDamageType(effect.damage.type) && (
                <p className="necromancer-muted">{t('necromancer.masteryAlt').replace('{type}', runeDamageTypeLabel(t, getMasteryAlternativeDamageType(effect.damage.type)!).toLowerCase())}</p>
            )}
            {effect.recurring && line('necromancer.recurring', `${effect.recurring.text} ${runeDamageTypeLabel(t, effect.recurring.type)}${effect.recurring.basic ? ` (${t('necromancer.basic')})` : ''}`)}
            {effect.persistent && line('necromancer.persistent', [effect.persistent.success, effect.persistent.failure, effect.persistent.criticalFailure].filter(d => d !== undefined).map(d => diceText(d as GraveDice | number)).join(' / ') + ' ' + runeDamageTypeLabel(t, 'bleed').toLowerCase())}
            {effect.healing && line('necromancer.healing', `${effect.healing.text} (~${Math.round(effect.healing.average)}), ${t('necromancer.fastHealing')} ${effect.healing.fastHealing}`)}
            {effect.temporaryHitPoints !== undefined && line('necromancer.tempHp', effect.temporaryHitPoints)}
            {effect.thrallsCreated && line('necromancer.creates', `${effect.thrallsCreated.count} ${effect.thrallsCreated.kind === 'standard' ? t('necromancer.thralls') : t(`necromancer.kind.${effect.thrallsCreated.kind}`)} - ${t('necromancer.thrallHp')} ${effect.thrallsCreated.stats.maxHitPoints}, ${formatDistance(effect.thrallsCreated.stats.speed, language)}${effect.thrallsCreated.stats.flySpeed ? `, ${t('necromancer.move.fly')} ${formatDistance(effect.thrallsCreated.stats.flySpeed, language)}` : ''}`)}
            {effect.thrallsDestroyed > 0 && line('necromancer.destroys', effect.thrallsDestroyed)}
            {effect.duration && line('necromancer.duration', tx(effect.duration))}
            {effect.selfEffects.map(se => (
                <label key={se.toggle} className="necromancer-row">
                    <span>{t(`situational.situation.${se.toggle}`)} (+{se.value} {t('necromancer.statusBonus')})</span>
                    <input type="checkbox" checked={toggles.has(se.toggle)} onChange={() => flip(se.toggle)} />
                </label>
            ))}
            {effect.notes.map((n, i) => <p key={i} className="necromancer-muted">{tx(n)}</p>)}
        </div>
    );
}

export const NecromancerModal: React.FC<NecromancerModalProps> = ({ isOpen, onClose, character, onCharacterUpdate }) => {
    useBackToClose(isOpen, onClose);
    const { t, language } = useLanguage();
    const localized = useLocalizedName();
    const featNameIt = useLocalizedFeatName();
    const [tab, setTab] = useState<Tab>('overview');
    const [vampiricDamage, setVampiricDamage] = useState(0);
    const has = (id: string) => hasNecromancerFeat(character, id);
    const shapes = getSpellshapeNumbers(character.level || 1, getGraveSpellRank(character.level || 1));

    const level = character.level || 1;
    const method = getFatalMethod(character);
    const fascination = getGrimFascination(character);
    const rank = getGraveSpellRank(level);
    const thralls = getThralls(character);
    const enhancement = getThrallEnhancement(character);
    const dirge = getDirgeSize(level);

    const necroFeats = useMemo(() => {
        const all = getFeats();
        const lvl = character.level || 1;
        return getActiveFeats(character)
            .filter(f => (f.level ?? 1) <= lvl)
            .map(f => ({ f, data: all.find(a => a.rawId === f.featId || a.id === f.featId) }))
            .filter(x => x.data && (x.data.traits || []).includes('necromancer'))
            .map(x => ({ id: x.f.featId, name: x.data!.name, level: x.f.level, grave: !!getFeatGraveSpell(x.f.featId) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getActiveFeats legge solo feats e variantRules
    }, [character.feats, character.variantRules, character.level]);

    const widespreadSlots = getWidespreadFeatSlots(character).filter(s => s.level <= level);
    const graveEffects = useMemo(() => getKnownGraveSpellEffects(character), [character]);
    const spellStats = getNecromancerSpellStats(character);
    const thrallStats = getThrallStats(character, 'standard');

    if (!isOpen) return null;

    const spellName = (id: string): string => { const sp = getSpellById(id); return sp ? localized(sp) : id; };
    const label = (o: { name: string; nameIt: string }) => (language === 'it' ? o.nameIt : o.name);

    return (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="detail-modal necromancer-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">{t('necromancer.title')}</h2>
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>
                <div className="modal-content">
                    <div className="necromancer-tabs">
                        {(['overview', 'spells', 'thralls', 'feats'] as Tab[]).map(k => (
                            <button key={k} className={`necromancer-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
                                {t(`necromancer.tab.${k}`)}
                            </button>
                        ))}
                    </div>

                    {tab === 'overview' && (
                        <>
                            <p className="necromancer-muted">{t('builder.choicesInPlan')}</p>
                            <section className="necromancer-section">
                                <h3>{t('necromancer.fatalMethod')}</h3>
                                <div className="necromancer-choices">
                                    {FATAL_METHODS.map(m => (
                                        <span key={m.key} className={`necromancer-choice ${method === m.key ? 'selected' : ''}`} >
                                            {label(m)}
                                        </span>
                                    ))}
                                </div>
                                <p className="necromancer-muted">
                                    {method === 'puppeteer' ? t('necromancer.puppeteerDesc') : method === 'reaper' ? t('necromancer.reaperDesc') : t('necromancer.chooseMethod')}
                                </p>
                            </section>
                            <section className="necromancer-section">
                                <h3>{t('necromancer.grimFascination')}</h3>
                                <div className="necromancer-choices">
                                    {GRIM_FASCINATIONS.map(f => (
                                        <span key={f.key} className={`necromancer-choice ${fascination === f.key ? 'selected' : ''}`} >
                                            {label(f)}
                                        </span>
                                    ))}
                                </div>
                                {enhancement ? <p className="necromancer-muted">{language === 'it' ? enhancement.it : enhancement.en}</p>
                                    : !fascination && <p className="necromancer-muted">{t('necromancer.chooseFascination')}</p>}
                            </section>
                            {widespreadSlots.map((slot, n) => (
                                <section className="necromancer-section" key={slot.index}>
                                    <h3>{t('necromancer.widespread')} {widespreadSlots.length > 1 ? n + 1 : ''}</h3>
                                    <div className="necromancer-choices">
                                        {GRIM_FASCINATIONS.filter(f => f.key !== fascination).map(f => {
                                            const usedElsewhere = widespreadSlots.some(o => o.index !== slot.index && o.fascination === f.key);
                                            return (
                                                <span key={f.key} aria-disabled={usedElsewhere}
                                                    className={`necromancer-choice ${slot.fascination === f.key ? 'selected' : ''}`}
                                                    >
                                                    {label(f)}
                                                </span>
                                            );
                                        })}
                                    </div>
                                    {!slot.fascination && <p className="necromancer-muted">{t('necromancer.widespreadPick')}</p>}
                                </section>
                            ))}
                            <section className="necromancer-section">
                                <h3>{t('necromancer.graveSpells')}</h3>
                                <div className="necromancer-row"><span>{t('necromancer.focusPool')}</span><span>{getNecromancerFocusPoolMax(character)}</span></div>
                                <div className="necromancer-row"><span>{t('necromancer.spellRank')}</span><span>{rank}</span></div>
                                <div className="necromancer-row"><span>{t('necromancer.necroticBomb')}</span><span>{getNecroticBombDice(rank)}d12 {t('necromancer.void')}</span></div>
                                <div className="necromancer-row"><span>{t('necromancer.thrallCharge')}</span><span>+{getThrallChargeDice(rank)}d6</span></div>
                                <div className="necromancer-row"><span>{t('necromancer.refocus')}</span><span>{getRefocusPoints(character, false)} / {getRefocusPoints(character, true)}</span></div>
                            </section>
                            <section className="necromancer-section">
                                <h3>{t('necromancer.dirge')}</h3>
                                <div className="necromancer-row"><span>{t('necromancer.dirgeCantrips')}</span><span>{getDirgeUsage(character).cantrips} / {dirge.cantrips}</span></div>
                                <div className="necromancer-row"><span>{t('necromancer.dirgeSpells')}</span><span>{getDirgeUsage(character).spells} / {dirge.spells}</span></div>
                                {getDirgeUsage(character).over && <p className="necromancer-muted">{t('necromancer.dirgeOver')}</p>}
                            </section>
                        </>
                    )}

                    {tab === 'spells' && (
                        <section className="necromancer-section">
                            <h3>{t('necromancer.graveSpells')}</h3>
                            <div className="necromancer-row"><span>{t('necromancer.spellDc')}</span><span>{spellStats.spellDC}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.spellAttack')}</span><span>{formatSignedModifier(spellStats.spellAttack)}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.spellRank')}</span><span>{rank}</span></div>
                            {graveEffects.map(e => <GraveSpellCard key={e.spellId} effect={e} character={character} onCharacterUpdate={onCharacterUpdate} />)}
                        </section>
                    )}

                    {tab === 'thralls' && (
                        <section className="necromancer-section">
                            <h3>{t('necromancer.thralls')} ({thralls.length})</h3>
                            <p className="necromancer-muted">{t('necromancer.thrallsDesc')}</p>
                            <div className="necromancer-choices">
                                <button className="necromancer-choice" onClick={() => onCharacterUpdate(addThralls(character, getThrallsPerCreateThrall(character)))}>
                                    {t('necromancer.createThrall')} (+{getThrallsPerCreateThrall(character)})
                                </button>
                                <button className="necromancer-choice" onClick={() => onCharacterUpdate(addThralls(character, 1))}>+1</button>
                                <button className="necromancer-choice" onClick={() => onCharacterUpdate(clearThralls(character))} disabled={thralls.length === 0}>
                                    {t('necromancer.clearThralls')}
                                </button>
                            </div>
                            <div className="necromancer-choices">
                                {graveEffects.filter(e => e.thrallsCreated && e.thrallsCreated.kind !== 'standard').map(e => (
                                    <button key={e.spellId} className="necromancer-choice"
                                        onClick={() => onCharacterUpdate(addThralls(character, e.thrallsCreated!.count, e.thrallsCreated!.stats.size, e.thrallsCreated!.kind))}>
                                        {spellName(e.spellId)} (+{e.thrallsCreated!.count})
                                    </button>
                                ))}
                            </div>
                            <div className="necromancer-thrall-list">
                                {thralls.map((th, i) => {
                                    const st = getThrallStats(character, (th.kind ?? 'standard') as ThrallKind, { size: th.size, hitPoints: th.hitPoints });
                                    return (
                                        <div key={th.id} className="necromancer-thrall">
                                            <span>{t('necromancer.thrall')} {i + 1}{th.kind && th.kind !== 'standard' ? ` (${t(`necromancer.kind.${th.kind}`)})` : ''}</span>
                                            {st.maxHitPoints > 1 && (
                                                <span>
                                                    {t('necromancer.thrallHp')} {st.hitPoints}/{st.maxHitPoints}
                                                    <button className="necromancer-choice" onClick={() => onCharacterUpdate(setThrallHitPoints(character, th.id, st.hitPoints - 10))}>-10</button>
                                                </span>
                                            )}
                                            <button className="necromancer-choice" onClick={() => onCharacterUpdate(removeThrall(character, th.id))}>
                                                {t('necromancer.destroy')}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                            <h3>{t('necromancer.actions')}</h3>
                            <div className="necromancer-row"><span>{t('necromancer.focusNow')}</span><span>{character.spellcasting?.focusPool?.current ?? 0} / {character.spellcasting?.focusPool?.max ?? getNecromancerFocusPoolMax(character)}</span></div>
                            <div className="necromancer-choices">
                                <button className="necromancer-choice" onClick={() => onCharacterUpdate(refocusNecromancer(character))}>{t('necromancer.refocusNoThrall')}</button>
                                {thralls.length > 0 && (
                                    <button className="necromancer-choice" onClick={() => onCharacterUpdate(refocusNecromancer(character, thralls[0].id))}>{t('necromancer.refocusThrall')}</button>
                                )}
                                {thralls.length > 0 && (
                                    <button className="necromancer-choice" disabled={!canConsumeThrall(character)} title={t('necromancer.consumeThrallDesc')}
                                        onClick={() => onCharacterUpdate(consumeThrall(character, thralls[0].id))}>{t('necromancer.consumeThrall')}</button>
                                )}
                                {character.necromancerData?.consumeThrallUsed && (
                                    <button className="necromancer-choice" onClick={() => onCharacterUpdate(resetConsumeThrall(character))}>{t('necromancer.resetConsume')}</button>
                                )}
                            </div>
                            {getInevitableReturnReactionsFor(character) > 0 && (
                                <div className="necromancer-choices">
                                    <button className="necromancer-choice" disabled={(character.necromancerData?.inevitableReturnUsed ?? 0) >= getInevitableReturnReactionsFor(character)}
                                        onClick={() => onCharacterUpdate(applyInevitableReturn(character))}>
                                        {t('necromancer.inevitableReturn')} ({getInevitableReturnReactionsFor(character) - (character.necromancerData?.inevitableReturnUsed ?? 0)}/{getInevitableReturnReactionsFor(character)})
                                    </button>
                                    <button className="necromancer-choice" onClick={() => onCharacterUpdate(resetInevitableReturn(character))}>{t('necromancer.newTurn')}</button>
                                </div>
                            )}
                            {hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.VAMPIRIC_SPELL) && (
                                <div className="necromancer-row">
                                    <span>{t('necromancer.vampiricSpell')}</span>
                                    <span>
                                        <input type="number" min={0} aria-label={t('necromancer.vampiricDamage')} value={vampiricDamage}
                                            onChange={e => setVampiricDamage(Math.max(0, Number(e.target.value) || 0))} style={{ width: 70 }} />
                                        {' \u2192 '}{getVampiricSpellTempHp(vampiricDamage)} {t('necromancer.vampiricTempHp')}
                                        <button className="necromancer-choice" disabled={getVampiricSpellTempHp(vampiricDamage) <= 0} onClick={() => onCharacterUpdate(applyVampiricSpell(character, vampiricDamage))}>{t('necromancer.apply')}</button>
                                    </span>
                                </div>
                            )}
                            {enhancement && <p className="necromancer-muted">{language === 'it' ? enhancement.it : enhancement.en}</p>}
                            <h3>{t('necromancer.thrallStats')}</h3>
                            <div className="necromancer-row"><span>{t('necromancer.thrallLevel')}</span><span>{THRALL_BASE.level}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.thrallHp')}</span><span>{thrallStats.maxHitPoints}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.thrallSpeed')}</span><span>{formatDistance(thrallStats.speed, language)}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.thrallStrike')}</span><span>{formatSignedModifier(thrallStats.attackModifier)} /{thrallStats.strikeDice}d6{thrallStats.spiritBonusDamage ? ` + ${thrallStats.spiritBonusDamage} ${t('necromancer.spirit')}` : ''}</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.thrallChargeDamage')}</span><span>{thrallStats.strikeDice}d6 + {thrallStats.chargeExtraDice}d6 (~{Math.round(getThrallChargeAverageDamage(thrallStats, false))})</span></div>
                            <div className="necromancer-row"><span>{t('necromancer.thrallChargeDestroyed')}</span><span>+{thrallStats.chargeDestroyBonus} (~{Math.round(getThrallChargeAverageDamage(thrallStats, true))})</span></div>
                            {thrallStats.mobileSpeedOptions.length > 0 && (
                                <div className="necromancer-row"><span>{t('necromancer.mobileThralls')}</span><span>{thrallStats.mobileSpeedOptions.map(o => t(`necromancer.move.${o}`)).join(' / ')}</span></div>
                            )}
                            {(hasDrainingStrike(character) || hasBodyShield(character) || hasReclaimPower(character) || Object.values(NECROMANCER_FEAT_IDS_EXTRA).some(id => has(id))) && (
                                <>
                                    <h3>{t('necromancer.combatFeats')}</h3>
                                    {hasDrainingStrike(character) && (
                                        <>
                                            <p className="necromancer-muted">{t('necromancer.drainingStrike')}</p>
                                            <p className="necromancer-muted">{t('necromancer.drainingStrikeNums').replace(/\{n\}/g, String(getDrainingStrikeMaxThralls(level)))}</p>
                                            <div className="necromancer-choices">
                                                {Array.from({ length: Math.min(getDrainingStrikeMaxThralls(level), thralls.length) }, (_, i) => i + 1).map(n => (
                                                    <button key={n} className="necromancer-choice" onClick={() => onCharacterUpdate(applyDrainingStrike(character, n))}>
                                                        {t('necromancer.drainingDestroy').replace('{n}', String(n)).replace('{dice}', String(getDrainingStrikeDice(level, n)))}
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.VOID_SIPHON) && (
                                        <div className="necromancer-choices">
                                            <button className="necromancer-choice" onClick={() => onCharacterUpdate(applyVoidSiphon(character))}>{t('necromancer.voidSiphon').replace(/\{n\}/g, String(level))}</button>
                                        </div>
                                    )}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.INFUSE_VOID) && (
                                        <div className="necromancer-choices">
                                            <p className="necromancer-muted">{t('necromancer.infuseVoid').replace('{n}', String(shapes.infuseVoidDamage))}</p>
                                            <button className="necromancer-choice" onClick={() => onCharacterUpdate(applyInfuseVoidFocus(character))}>{t('necromancer.infuseVoidFocus')}</button>
                                        </div>
                                    )}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.OVERBURDENING) && <p className="necromancer-muted">{t('necromancer.overburdening').replace('{a}', distanceNumber(shapes.overburdeningSpeedPenalty, language)).replace('{b}', distanceNumber(shapes.overburdeningSpecialPenalty, language))}</p>}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.SKELETAL_EXTENSION) && <p className="necromancer-muted">{t('necromancer.skeletalExtension').replace('{a}', distanceNumber(shapes.skeletalExtensionReach, language)).replace('{b}', distanceNumber(shapes.skeletalExtensionStep, language))}</p>}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.OVERWHELMING_HARM) && <p className="necromancer-muted">{t('necromancer.overwhelmingHarm').replace('{n}', distanceNumber(shapes.overwhelmingHarmArea, language))}</p>}
                                    {has(NECROMANCER_FEAT_IDS_EXTRA.BECOME_AS_SPIRIT) && <p className="necromancer-muted">{t('necromancer.becomeAsSpirit').replace('{n}', String(shapes.becomeAsSpiritResistance))}</p>}
                                    {hasBodyShield(character) && (
                                        <p className="necromancer-muted">{t('necromancer.bodyShield').replace('{ac}', String(getBodyShieldInfo(level).acBonus)).replace('{res}', String(getBodyShieldInfo(level).resistance))}</p>
                                    )}
                                    {hasReclaimPower(character) && (
                                        <div className="necromancer-choices">
                                            {[1, 2, 3].filter(n => n <= thralls.length).map(n => (
                                                <button key={n} className="necromancer-choice" onClick={() => onCharacterUpdate(applyReclaimPower(character, n))}>
                                                    {t('necromancer.reclaimApply').replace('{n}', String(n)).replace('{hp}', String(getReclaimPowerHealing(character, n)))}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {hasReclaimPower(character) && (
                                        <p className="necromancer-muted">{t('necromancer.reclaimPower').replace('{hp}', String(getReclaimPowerHealing(character, 1))).replace('{max}', String(getReclaimPowerHealing(character, 3)))}</p>
                                    )}
                                </>
                            )}
                        </section>
                    )}

                    {tab === 'feats' && (
                        <section className="necromancer-section">
                            <h3>{t('necromancer.feats')}</h3>
                            {getNecromancerFeatSummary(character).length === 0 && necroFeats.length === 0 && (
                                <p className="necromancer-muted">{t('necromancer.noFeats')}</p>
                            )}
                            {necroFeats.map(f => (
                                <div key={f.id} className="necromancer-row">
                                    <span>{featNameIt(f.name)}</span>
                                    <span>{f.grave ? t('necromancer.graveSpell') : ''}</span>
                                </div>
                            ))}
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NecromancerModal;
