import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { hasLinkFocus } from '../../utils/summonerSpells';
import { hasDruidPrimalFocus } from '../../utils/druidGaps';
import { hasOracleRevelationsFocus } from '../../utils/oracleExtras';
import { hasBloodlineFocus } from '../../utils/sorcererSimpleFeats';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { localizedCreatureName } from '../../utils/summonLocalization';
import { Character } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { withFocusPoints } from '../../utils/focusRecovery';
import { endPsycheOnRest } from '../../utils/psychicActions';
import { losePanache } from '../../utils/swashbucklerPanache';
import { stopRaging } from '../../utils/barbarianRage';
import { clearRageTempHpLock } from '../../utils/rageTempHp';
import { applyLongRestToConditions, endWoundedAtFullHP, restoreHitPoints } from '../../utils/conditionModifiers';
import { getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { calculateMaxFocusPoints } from '../../utils/focusCalculator';
import { getRefocusGain, resetEnergyPolarity } from '../../utils/psychicAmps';
import { getEffectiveInnateSpellMaxUses } from '../../utils/captivatorFeats';
import { applyLongRestHP, applyLongRestToHitPoints, expireTemporaryBuffs, restCompanions } from '../../utils/longRest';
import { resetUsesOnRest } from '../../utils/restUses';
import { resetCustomItemSpellsOnRest, countWeeklyCustomUses } from '../../utils/customItems';
import { resetItemGrantedSpellsOnRest, countSpentWeeklyItemUses } from '../../utils/itemGrantedSpellList';
import { restInnateUses, countSpentWeeklyInnateUses } from '../../utils/innateRows';
import { resetRogueOnRest } from '../../utils/rogueDailyResources';
import { resetGodlingOverchargeOnRest } from '../../utils/archetypeDomainFeats';
import { resetToughToKill } from '../../utils/guardianToughToKill';
import { resetEverReady } from '../../utils/guardianTechniques';
import { dismissSummonsOnRest, getSummons } from '../../utils/summonedCreatures';
import { endTimedEffectsOnRest } from '../../utils/compositionDuration';
import { mapMinionStates } from '../../utils/minionStates';
import { endUntilTurnStartEffects } from '../../utils/turnEffects';
import { endTimedFormsOnRest } from '../../utils/druidWildShapeBattleForm';
import { endSoulSurgesOnRest } from '../../utils/soulVesselMount';
import { endMutagensOnRest } from '../../utils/mutagenDuration';
import { resetShieldSalvation } from '../../utils/guardianTaunt';
import { resetPreparedSlots } from '../../utils/preparedSlots';
import { resetSpellstrikeOnRest } from '../../utils/magusSpellstrikeStrike';
import { resetSpellshapeUsesOnRest } from '../../utils/spellshapeBar';
import { resetTacticUsesOnRest, resetTenMinuteTactics } from '../../utils/tacticUse';
import { restoreAllSlotUses } from '../../utils/dormantSlots';
import { restoreSecondarySpellSlots } from '../../utils/secondaryClassView';
import { applyTreatWounds, getTreatWoundsCooldown, getTreatWoundsDCs, getTreatWoundsRoll } from '../../utils/treatWounds';
import type { TreatWoundsDC, TreatWoundsDegree } from '../../utils/treatWounds';
import { hasImplement, setTomeSkill } from '../../utils/thaumaturgeImplement';
import { getTomeSkillPicks, getTomeSkillRanks } from '../../utils/tomeSkillRanks';
import { hasFixedRankLore } from '../../utils/fixedRankLores';
import { savedLorePick } from '../../utils/loreSuggestions';
import { skills as skillDefs } from '../../data/skills';
import { getLoreLabel } from '../../utils/knownLore';
import { hasClassFeatureOf, viewForClass } from '../../utils/classFeatureOf';
import { getFocusAfterRefocus } from '../../utils/witchSimpleFeats';
import { hasChampionFeatSlug } from '../../utils/championFeatEffects';
import { hasInspirationalFocus } from '../../utils/bardFeatEffects';
import { hasBondedFocusActive } from '../../utils/wizardBond';
import { countRestorableCustomMaterialUses } from '../../utils/customMaterials';
import { hasDomainFocus } from '../../utils/clericDomainSystem';
import { hasWardensFocus } from '../../utils/rangerSimpleFeats';
import { hasMeditativeFocus } from '../../utils/monkSimpleFeats';
import { hasConfluxFocus, hasConfluxWellspring } from '../../utils/magusSimpleFeats';
import { hasGraveFocus } from '../../utils/necromancerSimpleFeats';
import { decreaseCurseboundValue, getOracleCurseboundValue, isOracle } from '../../utils/oracleCurse';
import '../../styles/rest-modal.css';

interface RestModalProps {
    character: Character;
    onClose: () => void;
    onCharacterUpdate: (character: Character) => void;
    /** Tab di partenza (per i test di rendering statico, che non possono cliccare); senza, il riposo breve. */
    initialTab?: 'short' | 'long';
}

/** Domain / Warden's / Meditative / Conflux / Grave Focus: whenever you Refocus, the whole pool comes back (one list for the refocus and the «spent N» boxes). */
const refillsWholePool = (c: Character): boolean =>
    [hasDomainFocus, hasWardensFocus, hasMeditativeFocus, hasConfluxFocus, hasGraveFocus].some(has => has(c));

export const RestModal: React.FC<RestModalProps> = ({
    character,
    onClose,
    onCharacterUpdate,
    initialTab = 'short',
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<'short' | 'long'>(initialTab);
    const [spentOnlyOnPsychic, setSpentOnlyOnPsychic] = useState(true);
    // Weekly uses (custom activations, innate spells, item spells) come back only when the player says a week has passed (the app has no calendar)
    const [weekPassed, setWeekPassed] = useState(false);
    const weeklyUses = countWeeklyCustomUses(character.equipment)
        + countSpentWeeklyInnateUses(character.spellcasting?.innateSpells ?? [])
        + countSpentWeeklyInnateUses(character.spellcasting?.dormantInnateSpells ?? [])
        + countSpentWeeklyItemUses(character.equipment);
    const [treatWoundsDC, setTreatWoundsDC] = useState<TreatWoundsDC>(15);
    const [selectedDegree, setSelectedDegree] = useState<TreatWoundsDegree>('success');
    const [rolledTotal, setRolledTotal] = useState('');
    // Saved skill names are English: on screen they follow the language, as on the sheet (Lore skills included)
    const skillLabel = (name: string): string => {
        const skill = skillDefs.find(s => s.name.toLowerCase() === name.toLowerCase());
        return skill ? (language === 'it' ? skill.nameIt : skill.name) : getLoreLabel(name, language);
    };
    // A Lore whose rank a feat fixes (Gossip Lore) takes nothing from the Tome: not in its menus, a saved one is only named in the note
    const tomePicks = ([0, 1] as const).map(slot => savedLorePick(character, getTomeSkillPicks(character)[slot], language));
    const tomeRanks = getTomeSkillRanks(character);
    const medicineProficiency = character.skills.find(s => s.name.toLowerCase() === 'medicine')?.proficiency ?? 'untrained';
    const allowedDCs = getTreatWoundsDCs(medicineProficiency);
    const selectedDC = allowedDCs.includes(treatWoundsDC) ? treatWoundsDC : 15;
    const treatWoundsRoll = getTreatWoundsRoll(selectedDC, selectedDegree, character);
    const validRoll = treatWoundsRoll.dice === 0 || (rolledTotal !== '' && Number.isInteger(Number(rolledTotal))
        && Number(rolledTotal) >= treatWoundsRoll.dice && Number(rolledTotal) <= treatWoundsRoll.dice * treatWoundsRoll.faces);
    const degreeLabel = (degree: TreatWoundsDegree) => {
        const roll = getTreatWoundsRoll(selectedDC, degree, character);
        return `${t(`rest.${degree}`)} (${roll.formula} ${t(degree === 'criticalFailure' ? 'rest.damage' : 'stats.hpShort')})`;
    };

    // Calculate the actual current max focus points (may have changed with new feats)
    const actualMaxFocusPoints = useMemo(() => calculateMaxFocusPoints(character), [character]);
    const currentFocusPoints = character.spellcasting?.focusPool?.current || 0;

    // Conflux Wellspring (3) and Crimson Oath Devotion (2) give N points only if N were spent since the last Refocus: the player confirms
    const [notSpent, setNotSpent] = useState<number[]>([]);
    // Not asked when another feat already refills the whole pool (e.g. Conflux Focus): the box would change nothing
    const spentThresholds = [
        hasConfluxWellspring(character) ? 3 : 0,
        hasChampionFeatSlug(character, 'crimson-oath-devotion') ? 2 : 0,
    ].filter(n => n > 0 && !refillsWholePool(character) && actualMaxFocusPoints - currentFocusPoints >= n);

    // A last treatment in the future (clock set back, sheet from another device) counts as just done: never more than the whole wait
    const sinceTreatWounds = Math.max(0, Date.now() - (character.restCooldowns?.lastTreatWoundsTime ?? 0));
    const remainingCooldownMinutes = Math.max(0, Math.ceil((getTreatWoundsCooldown(character) - sinceTreatWounds) / 60000));
    const isTreatWoundsOnCooldown = remainingCooldownMinutes > 0;

    const handleLongRest = () => {
        // The Rage ends first, as when it is stopped: its remaining temporary HP and its form (Animal Rage, Dragon Transformation) go;
        // then every other timed form (spell, item, Untamed Form) and the Unleashed Psyche. Before the conditions below: Fade Into Daydreams is one
        const ended = endPsycheOnRest(endUntilTurnStartEffects(endTimedFormsOnRest(clearRageTempHpLock(stopRaging(character)))));
        // The minions rest too: their conditions drop like the character's (their timed effects go with endTimedEffectsOnRest)
        const rested = mapMinionStates(ended, view => ({ ...view, conditions: applyLongRestToConditions(view.conditions) }));
        // Conditions first (Drained/Doomed -1, Fatigued removed) so max HP reflects the new Drained value
        const updatedConditions = applyLongRestToConditions(rested.conditions || [], getGeneralFeatStats(rested).restHealingMultiplier > 1 ? 2 : 1);

        // Recalculate to ensure max values are correct
        // Godling: the Claim Cardinal Domains overcharge ends with the daily preparations (before the recalculation, so the domain spells follow)
        // The effects the night outlasts go here too, before the recalculation: it takes their temporary HP with them
        // (mutagens first: an extended or eternal one is decided there, before the generic pass)
        const afterConditions = recalculateCharacter(resetUsesOnRest(endTimedEffectsOnRest(endMutagensOnRest(resetGodlingOverchargeOnRest({ ...rested, conditions: updatedConditions })))));
        const { updated } = restCompanions(afterConditions);

        // Remaster: regain Con mod x level HP (min 1 x level); temporary HP last for their own duration, so keep them
        const updatedHP = applyLongRestToHitPoints(updated.hitPoints, updated.abilityScores.con, updated.level, getGeneralFeatStats(updated).restHealingMultiplier, getGeneralFeatStats(updated).restHealingAddend ?? 0);
        // Back from 0 HP to 1 or more: Dying and Unconscious are lost (Wounded +1)
        // Resting is natural healing: it does not wake an Unconscious character who still has HP (Player Core p. 412)
        // Then a character the night leaves at full HP is no longer Wounded
        const restedConditions = endWoundedAtFullHP(
            restoreHitPoints(updatedConditions, character.hitPoints.current, updatedHP.current, getGeneralFeatStats(updated).dyingMax, { naturalHealing: true }),
            updatedHP,
        );

        // Reset spell slots
        let updatedSpellcasting = updated.spellcasting;
        // Every slot comes back: main block, restricted slots (Divine Font...), dedication entries (active or parked at a
        // lower level) and whatever was parked while a rank is missing
        if (updatedSpellcasting) updatedSpellcasting = restoreAllSlotUses(updatedSpellcasting);

        if (updatedSpellcasting) {
            updatedSpellcasting = resetPreparedSlots({ ...updated, spellcasting: updatedSpellcasting }).spellcasting;
        }

        // Reset focus pool to max (copy first: never mutate the character's spellcasting object)
        if (updatedSpellcasting?.focusPool) {
            updatedSpellcasting = withFocusPoints(updatedSpellcasting, updatedSpellcasting.focusPool.max);
        }

        // Reset innate spell uses to max (effective max, accounting for feats like Captivating Intensity)
        if (updatedSpellcasting) {
            const weekly = updatedSpellcasting.dormantInnateSpells?.filter(row => row.period === 'week' && !weekPassed);
            updatedSpellcasting = {
                ...updatedSpellcasting,
                innateSpells: restInnateUses(updatedSpellcasting.innateSpells ?? [], innate => getEffectiveInnateSpellMaxUses(updated, innate), weekPassed),
                dormantInnateSpells: weekly?.length ? weekly : undefined,
            };
        }

        // Resources of the Resources panel: per day or per encounter, the night fills them all
        const updatedResources = (updated.customResources || []).map(r => ({ ...r, current: r.max }));

        // Spellshapes with a frequency (spellshapeBar.ts): a long rest brings back all of them (per day, per hour and per 10 minutes: 8 hours pass)
        onCharacterUpdate(resetTacticUsesOnRest(resetSpellshapeUsesOnRest(resetItemGrantedSpellsOnRest(resetCustomItemSpellsOnRest(resetSpellstrikeOnRest({
            // Guardian: Tough to Kill and Shield Salvation come back with the daily preparations
            // Summoned creatures last 1 minute at most: a long rest ends them (familiar, companion and eidolon stay)
            // Dual Class: the second class's slots and preparations come back too (restoreSecondarySpellSlots)
            ...restoreSecondarySpellSlots(resetRogueOnRest(resetShieldSalvation(resetEverReady(resetToughToKill(dismissSummonsOnRest(endSoulSurgesOnRest(updated))))))),
            hitPoints: updatedHP,
            spellcasting: updatedSpellcasting,
            customResources: updatedResources,
            dormantResources: undefined,
            conditions: restedConditions,
            investigatorVials: updated.investigatorVials ? { used: 0 } : undefined, // Investigator: versatile vials are made again
            buffs: expireTemporaryBuffs(updated.buffs),
            ...(updated.customBuffs && { customBuffs: expireTemporaryBuffs(updated.customBuffs) }),
            // Switched off from the phone: their time passes all the same
            ...(updated.pausedBuffs ? { pausedBuffs: expireTemporaryBuffs(updated.pausedBuffs) } : {}),
            // Swashbuckler: panache is a temporary state, a long rest ends it
            ...(updated.swashbucklerPanache?.hasPanache ? losePanache(updated) : {}),
        }), Date.now(), weekPassed), weekPassed))));
        onClose();
    };

    const handleTreatWounds = () => {
        if (isTreatWoundsOnCooldown || !allowedDCs.length || !validRoll) return;
        // 10 minutes: the Commander's «once per 10 minutes» tactics are available again
        onCharacterUpdate(resetTenMinuteTactics(applyTreatWounds(character, selectedDC, selectedDegree, Number(rolledTotal))));
        onClose();
    };

    /** Focus Points one Refocus leaves in the pool of `c`: one rule for the button and for the text above it. */
    const focusAfterRefocus = (c: Character): number => {
        const pool = c.spellcasting!.focusPool!;
        // Psychic gains extra Focus Points (Amp Focus); Witch Hex Focus refills the whole pool (the larger result wins)
        return Math.max(
            Math.min(pool.current + getRefocusGain(c, spentOnlyOnPsychic), pool.max),
            getFocusAfterRefocus(viewForClass(c, 'Witch'), pool.current, pool.max),
            // Bard: Inspirational Focus refills the whole pool when you Refocus
            hasInspirationalFocus(c) ? pool.max : 0,
            // Summoner: Link Focus refills the whole pool when you Refocus
            hasLinkFocus(c) ? pool.max : 0,
            // Sorcerer: Bloodline Focus refills the whole pool when you Refocus
            hasBloodlineFocus(c) ? pool.max : 0,
            // Oracle: Revelation's Focus refills the whole pool when you Refocus
            hasOracleRevelationsFocus(viewForClass(c, 'Oracle')) ? pool.max : 0,
            // Druid: Primal Focus refills the whole pool when you Refocus
            hasDruidPrimalFocus(c) ? pool.max : 0,
            // Wizard: Bonded Focus refills the whole pool when you Refocus with your bonded item
            hasBondedFocusActive(c) ? pool.max : 0,
            // Champion: Devoted Focus refills the whole pool when you Refocus
            hasChampionFeatSlug(c, 'devoted-focus') && c.level >= 10 ? pool.max : 0,
            // Domain / Warden's / Meditative / Conflux / Grave Focus: the same, whole pool
            refillsWholePool(c) ? pool.max : 0,
            // Confirmed "spent at least N" recoveries
            ...spentThresholds.filter(n => !notSpent.includes(n)).map(n => Math.min(pool.current + n, pool.max)),
        );
    };

    /** «Regain N Focus Points…»: what a Refocus gives from an empty pool, with the boxes as they are now. */
    const refocusDescription = (): string => {
        const spellcasting = character.spellcasting!;
        const focusPool = { ...spellcasting.focusPool!, current: 0, max: actualMaxFocusPoints };
        const regained = focusAfterRefocus({ ...character, spellcasting: { ...spellcasting, focusPool } });
        if (regained <= 1) return t('rest.refocusDesc');
        return regained >= actualMaxFocusPoints ? t('rest.refocusDescAll') : t('rest.refocusDescSome').replace('{n}', String(regained));
    };

    const handleRefocus = () => {
        // First recalculate to ensure max focus points is correct. The same Refocus lowers the Oracle's cursebound value by 1
        // (first or second class), before the recalculation so the curse effects follow
        const updated = recalculateCharacter(decreaseCurseboundValue(character));

        if (!updated.spellcasting?.focusPool) return;

        onCharacterUpdate({
            // Refocus takes 10 minutes: the Commander's «once per 10 minutes» tactics are available again
            ...resetTenMinuteTactics(resetEnergyPolarity(updated)),
            spellcasting: withFocusPoints(updated.spellcasting, focusAfterRefocus(updated)),
            restCooldowns: {
                ...updated.restCooldowns,
                lastRefocusTime: Date.now(),
            },
        });
        onClose();
    };

    // Refocus only asks for a focus pool: a cursebound Oracle can use it with the pool full
    const cursebound = isOracle(character) ? getOracleCurseboundValue(character) : 0;
    const canRefocus = character.spellcasting?.focusPool
        && (currentFocusPoints < actualMaxFocusPoints || cursebound > 0);

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="rest-modal-container" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">{t('rest.title') || 'Rest & Recovery'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="rest-modal-body">
                    {/* Tab Navigation */}
                    <div className="modal-tabs">
                        <button
                            className={`modal-tab ${activeTab === 'short' ? 'active' : ''}`}
                            onClick={() => setActiveTab('short')}
                        >
                            {t('rest.shortRest') || 'Short Rest'}
                        </button>
                        <button
                            className={`modal-tab ${activeTab === 'long' ? 'active' : ''}`}
                            onClick={() => setActiveTab('long')}
                        >
                            {t('rest.longRest') || 'Long Rest'}
                        </button>
                    </div>

                    {/* Short Rest Content */}
                    {activeTab === 'short' && (
                        <div>
                            {/* Treat Wounds Section */}
                            <div className="rest-section">
                                <h3>{t('rest.treatWounds') || 'Treat Wounds'}</h3>
                                <p>{t('rest.treatWoundsDesc') || 'Use the Medicine skill to heal HP. Takes 10 minutes.'}</p>

                                {/* DC Selection */}
                                <div className="rest-form-group">
                                    <label>{t('rest.dc') || 'DC'}:</label>
                                    <select
                                        className="rest-select"
                                        value={allowedDCs.length ? selectedDC : ''}
                                        disabled={!allowedDCs.length}
                                        onChange={(e) => { setTreatWoundsDC(Number(e.target.value) as TreatWoundsDC); setRolledTotal(''); }}
                                    >
                                        {!allowedDCs.length && <option value="">—</option>}
                                        {allowedDCs.map(dc => (
                                            <option key={dc} value={dc}>{t('rest.dc')} {dc} ({t(`rest.${({ 15: 'trained', 20: 'expert', 30: 'master', 40: 'legendary' } as const)[dc]}`)})</option>
                                        ))}
                                    </select>
                                </div>
                                {!allowedDCs.length && <p className="rest-medicine-required">{t('rest.medicineRequired')}</p>}

                                {/* Degree of Success Selection */}
                                <div className="rest-form-group">
                                    <label>{t('rest.degreeOfSuccess') || 'Degree of Success'}:</label>
                                    <select
                                        className="rest-select"
                                        value={selectedDegree}
                                        onChange={(e) => { setSelectedDegree(e.target.value as TreatWoundsDegree); setRolledTotal(''); }}
                                    >
                                        <option value="criticalFailure">{degreeLabel('criticalFailure')}</option>
                                        <option value="failure">{t('rest.failure')} ({t('rest.noEffect')})</option>
                                        <option value="success">{degreeLabel('success')}</option>
                                        <option value="criticalSuccess">{degreeLabel('criticalSuccess')}</option>
                                    </select>
                                </div>

                                {/* Healing Preview */}
                                <div className="rest-info-box">
                                    {t(selectedDegree === 'criticalFailure' ? 'rest.damage' : 'rest.healing')}: <strong>{treatWoundsRoll.formula} {t('stats.hpShort')}</strong>
                                    {(selectedDegree === 'success' || selectedDegree === 'criticalSuccess') && <p>{t('rest.removesWounded')}</p>}
                                </div>
                                {treatWoundsRoll.dice > 0 && (
                                    <div className="rest-form-group">
                                        <label htmlFor="treat-wounds-roll">{t('rest.rolledDiceTotal')} ({treatWoundsRoll.dice}d{treatWoundsRoll.faces}):</label>
                                        <input id="treat-wounds-roll" className="rest-select" type="number" min={treatWoundsRoll.dice} max={treatWoundsRoll.dice * treatWoundsRoll.faces} step={1}
                                            value={rolledTotal} onChange={e => setRolledTotal(e.target.value)} />
                                    </div>
                                )}

                                {/* Cooldown Warning */}
                                {isTreatWoundsOnCooldown && (
                                    <div className="rest-cooldown-warning">
                                        {t('rest.cooldown') || 'Cooldown'}: {remainingCooldownMinutes} {t('rest.minutes') || 'minutes'}
                                    </div>
                                )}

                                <button
                                    className="rest-action-btn primary"
                                    onClick={handleTreatWounds}
                                    disabled={isTreatWoundsOnCooldown || !allowedDCs.length || !validRoll}
                                >
                                    {t('rest.applyTreatWounds') || 'Apply Treat Wounds'}
                                </button>
                            </div>

                            {/* Refocus Section */}
                            {character.spellcasting?.focusPool && actualMaxFocusPoints > 0 && (
                                <div className="rest-section">
                                    <h3>{t('rest.refocus') || 'Refocus'}</h3>
                                    <p>{refocusDescription()}</p>

                                    <div className="rest-info-box focus">
                                        {t('rest.focusPoints') || 'Focus Points'}: <strong>{currentFocusPoints} / {actualMaxFocusPoints}</strong>
                                    </div>

                                    {cursebound > 0 && <p className="rest-curse-refocus">{t('rest.refocusCurse').split('{n}').join(String(cursebound))}</p>}
                                    {hasClassFeatureOf(character, 'Psychic') && (
                                        <label className="rest-psychic-refocus">
                                            <input type="checkbox" checked={spentOnlyOnPsychic} onChange={e => setSpentOnlyOnPsychic(e.target.checked)} />
                                            {' '}{t('rest.psychicRefocusOnly')}
                                        </label>
                                    )}
                                    {spentThresholds.map(n => (
                                        <label key={n} className="rest-psychic-refocus rest-spent-refocus">
                                            <input type="checkbox" checked={!notSpent.includes(n)} onChange={e => setNotSpent(e.target.checked ? notSpent.filter(x => x !== n) : [...notSpent, n])} />
                                            {' '}{t('rest.spentFocusRefocus').split('{n}').join(String(n))}
                                        </label>
                                    ))}
                                    <button
                                        className="rest-action-btn primary"
                                        onClick={handleRefocus}
                                        disabled={!canRefocus}
                                    >
                                        {t('rest.refocus') || 'Refocus'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Long Rest Content */}
                    {activeTab === 'long' && (
                        <div>
                            <p className="rest-section">
                                {t('rest.longRestDesc') || 'After 8 hours of rest, you regain Constitution modifier x level HP (minimum 1 x level). Drained and doomed decrease by 1, temporary effects expire, and spell slots, focus points and daily resources are restored.'}
                            </p>

                            {/* Preview what will be restored */}
                            <div className="rest-restore-preview">
                                <h4>{t('rest.willRestore') || 'Will Restore'}:</h4>
                                <ul>
                                    <li>{t('rest.hitPoints') || 'Hit Points'}: {character.hitPoints.current} → {applyLongRestHP(character.hitPoints.current, character.hitPoints.max, character.abilityScores.con, character.level, getGeneralFeatStats(character).restHealingMultiplier, getGeneralFeatStats(character).restHealingAddend ?? 0)} / {character.hitPoints.max}</li>
                                    {restCompanions(character).recoveries.map(({ pet, before, after, max, typeName, typeNameIt }) => (
                                        <li key={pet.id}>
                                            {pet.name.trim() || (language === 'it' && typeNameIt) || typeName || t(pet.type === 'familiar' ? 'pets.familiar' : 'pets.animalCompanion')}
                                            {' · '}{t('rest.hitPoints')}: {before} → {after} / {max}
                                        </li>
                                    ))}
                                    {Object.values(character.spellcasting?.spellSlots ?? {}).some(slot => (slot?.max ?? 0) > 0) && (
                                        <li>{t('rest.spellSlots') || 'Spell Slots'}: {t('rest.allSlots') || 'All slots restored'}</li>
                                    )}
                                    {character.spellcasting?.focusPool && actualMaxFocusPoints > 0 && (
                                        <li>{t('rest.focusPoints') || 'Focus Points'}: {actualMaxFocusPoints} / {actualMaxFocusPoints}</li>
                                    )}
                                    {(character.customResources?.filter(r => r.frequency === 'daily').length || 0) > 0 && (
                                        <li>{t('rest.dailyResources') || 'Daily Resources'}: {t('rest.allRestored') || 'All restored'}</li>
                                    )}
                                    {countRestorableCustomMaterialUses(character.equipment) > 0 && (
                                        <li>{t('rest.customMaterialUses').replace('{count}', String(countRestorableCustomMaterialUses(character.equipment)))}</li>
                                    )}
                                    {getSummons(character).length > 0 && (
                                        <li className="rest-summons-end">{t('rest.summonsEnd').replace('{count}', String(getSummons(character).length)).replace('{names}', getSummons(character).map(s => localizedCreatureName(s.name, language)).join(', '))}</li>
                                    )}
                                </ul>
                            </div>

                            {weeklyUses > 0 && (
                                <label className="rest-week-passed">
                                    <input type="checkbox" checked={weekPassed} onChange={e => setWeekPassed(e.target.checked)} />
                                    {' '}{t('rest.weekPassed').replace('{count}', String(weeklyUses))}
                                </label>
                            )}

                            {hasImplement(viewForClass(character, 'Thaumaturge'), 'tome') && (
                                <div className="rest-section rest-tome-skills">
                                    <h3>{t('rest.tomeSkills')}</h3>
                                    <p>{t('rest.tomeSkillsDesc')}</p>
                                    {([0, 1] as const).map(slot => (
                                        <div key={slot} className="rest-form-group">
                                            <label htmlFor={`rest-tome-skill-${slot}`}>{t(slot === 0 ? 'rest.tomeSkillFirst' : 'rest.tomeSkillSecond')}</label>
                                            <select
                                                className="rest-select"
                                                id={`rest-tome-skill-${slot}`}
                                                value={tomePicks[slot].value}
                                                onChange={e => onCharacterUpdate(recalculateCharacter(setTomeSkill(character, slot, e.target.value || undefined)))}
                                            >
                                                <option value="">{t('thaumaturge.tier.none')}</option>
                                                {character.skills.filter(s => !hasFixedRankLore(character, s.name))
                                                    .map(s => <option key={s.name} value={s.name}>{skillLabel(s.name)}</option>)}
                                            </select>
                                            {tomePicks[slot].stalePick && <p>{t('featChoice.staleUnavailable').replace('{name}', tomePicks[slot].stalePick.label)}</p>}
                                        </div>
                                    ))}
                                    {tomeRanks.length > 0 && (
                                        <p>{tomeRanks.map(r => `${skillLabel(r.skill)}: ${t(`proficiency.${r.proficiency}`)}`).join(' · ')}</p>
                                    )}
                                </div>
                            )}

                            <button
                                className="rest-action-btn success"
                                onClick={handleLongRest}
                            >
                                {t('rest.takeLongRest') || 'Take Long Rest (8 hours)'}
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer with Cancel Button */}
                <div className="rest-modal-footer">
                    <button className="rest-action-btn" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RestModal;
