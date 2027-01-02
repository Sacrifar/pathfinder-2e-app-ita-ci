import React, { useEffect, useMemo, useState } from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { DamageTypeIcon } from '../common/DamageFormula';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { useRollAtomFormatter } from '../../hooks/useRollAtomFormatter';
import { getBattleFormNameIt, type BattleFormDef, type BattleFormSelection } from '../../data/battleForms';
import { skills as skillDefinitions } from '../../data/skills';
import { activateBattleForm, getActiveBattleForm } from '../../utils/battleFormState';
import { featFormSources } from '../../utils/featBattleFormGrants';
import { canTrueShapeshift, endBattleFormAndWildShape } from '../../utils/druidWildShapeBattleForm';
import { TrueShapeshiftPicker } from './TrueShapeshiftPicker';
import { battleFormRangePenalty, computeBattleFormView, type BattleFormView, type BattleFormViewExtra, type BattleFormViewStrike } from '../../utils/battleFormView';
import { getSacredFormWeaponOptions, getSacredFormWeaponPick, setSacredFormWeapon } from '../../utils/battleFormSacredWeapon';
import { MAX_RANGE_INCREMENTS } from '../../utils/weaponRange';
import { hinderingSpeedLabel } from '../../utils/speedLabel';
import {
    canActivateBattleForm, getBattleFormChoiceOptions,getBattleFormChoices, getBattleFormChoiceTitleKey, getBattleFormDamageRollFormula, getBattleFormFamilyOptions,
    getBattleFormFrequency, getBattleFormGrantName, innateFormConditions,
    getBattleFormRankOptions, getBattleFormStrikeName, getBattleFormTargetAtomLabel, getBattleFormTypeLabel, getSwitchedOn, battleFormSwitchKey, toggleSwitch,
    type BattleFormPickSource, type BattleFormSwitchState,
} from '../../utils/battleFormTab';
import { getItemFormGrantsFor } from '../../utils/itemBattleForms';
import { spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';
import { isWildShaped } from '../../utils/druidWildShape';
import { isRaging } from '../../utils/barbarianRage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { formatDistance } from '../../utils/formatDistance';
import { localizeTrait } from '../../utils/traitLabel';
import { monsterTraitLabels, visibleCreatureTraits } from '../../utils/monsterDisplay';
import { weaponColumns } from '../../utils/criticalDeck';
import { weaponDamageLabelParts } from '../../utils/weaponDamageLabel';
import { renderRollLabel } from '../../utils/rollLabel';
import { localizeSpellDamage } from '../../utils/spellText';
import { formatTypedDiceNote } from '../../utils/situationalEffects';
import { getCompanionSupportModifiers, getSupportCompanions } from '../../utils/companionSupport';
import { isCompanionSupporting, setCompanionSupport } from '../../utils/companionSupportState';
import { PersistentStrikeButtons } from '../common/PersistentStrikeButtons';
import '../../styles/battle-form-tab.css';

interface BattleFormTabProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

const SPEED_ORDER = ['land', 'fly', 'swim', 'climb', 'burrow'];
const ROUNDS_PER_MINUTE = 10;

const signed = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);

/** "Bear" for the variant picker; a form with no variant shows its whole name */
function pickerLabel(def: BattleFormDef, language: string, legacy: string): string {
    const name = language === 'it' ? getBattleFormNameIt(def) : def.name;
    return def.legacy ? `${name} [${legacy}]` : name;
}

export const BattleFormTab: React.FC<BattleFormTabProps> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const formatAtoms = useRollAtomFormatter();

    const options = useMemo(() => getBattleFormFamilyOptions(character), [character]);
    const active = getActiveBattleForm(character);
    const unknownState = !!character.battleForm && !active;

    const [familyKey, setFamilyKey] = useState('');
    const [variantId, setVariantId] = useState('');
    const [sourcePick, setSourcePick] = useState<BattleFormPickSource | ''>('');
    const [rankPick, setRankPick] = useState(0);
    const [picks, setPicks] = useState<Record<string, string>>({});
    const [itemPick, setItemPick] = useState('');
    // Switches of the target-dependent extra damage dice (the sheet cannot know the target): bound to one form/rank/picks (see battleFormSwitchKey)
    const [switchState, setSwitchState] = useState<BattleFormSwitchState>({ key: '', ids: [] });

    const family = options.families.find(f => f.family === familyKey) ?? options.families[0];
    const def = family?.forms.find(f => f.id === variantId) ?? family?.forms[0];
    const usableSources = def && family ? family.sources.filter(s => getBattleFormRankOptions(character, def, s).length > 0) : [];
    const source: BattleFormPickSource | undefined = usableSources.find(s => s === sourcePick) ?? usableSources[0];
    // Cast from an item: which item decides the ranks, narrows the picks and may carry its own temporary HP or die
    const itemGrants = def && source === 'item' ? getItemFormGrantsFor(character, def) : [];
    const itemGrant = itemGrants.find(g => g.key === itemPick) ?? itemGrants[0];
    const ranks = itemGrant ? itemGrant.ranks : def && source ? getBattleFormRankOptions(character, def, source) : [];
    const rank = ranks.includes(rankPick) ? rankPick : ranks[0];
    // The picks for this source and rank (no tradition for Untamed Form, options from a rank on, Elemental Transformation's kinetic elements),
    // narrowed to what the item allows
    const choices = def && source ? getBattleFormChoices(character, def, source, rank ?? def.rank)
        .map(c => ({ ...c, options: c.options.filter(o => itemGrant?.choices?.[c.flag]?.includes(o.key) ?? true) }))
        .filter(c => c.options.length > 0)
        .map(c => ({ choice: c, key: picks[c.flag] && c.options.some(o => o.key === picks[c.flag]) ? picks[c.flag] : c.options[0].key })) : [];

    // Source 'feat': the feat or heritage that gives the form at this rank (the first one when two do), saved with the form
    const grantedBy = def && source === 'feat' && rank !== undefined ? featFormSources(character, def, rank)[0] : undefined;
    const selection: BattleFormSelection | undefined = active
        ? {
            formId: active.state.formId, rank: active.state.rank, ...(active.state.choices ? { choices: active.state.choices } : {}), source: active.state.source,
            ...(active.state.grantedBy ? { grantedBy: active.state.grantedBy } : {}),
        }
        : def && source && rank !== undefined
            ? { formId: def.id, rank, ...(choices.length > 0 ? { choices: Object.fromEntries(choices.map(c => [c.choice.flag, c.key])) } : {}), source, ...(grantedBy ? { grantedBy } : {}) }
            : undefined;
    const view = selection ? computeBattleFormView(character, selection) : undefined;
    // How often the feat or innate spell can be used: a reminder, no counter (getBattleFormFrequency)
    const frequency = view && selection ? getBattleFormFrequency(character, view.def, selection, t) : undefined;
    // Sacred Form with a deity: the sacred armament or the favored weapon, saved on the character (also while only previewing)
    const sacredOptions = view?.def.family === 'Sacred Form' ? getSacredFormWeaponOptions(character) : [];
    const sacredPickId = sacredOptions.length > 0 ? getSacredFormWeaponPick(character)?.id ?? '' : '';
    const switchKey = `${battleFormSwitchKey(selection, !!active)}${sacredPickId ? `|${sacredPickId}` : ''}`;
    const switchedOn = getSwitchedOn(switchState, switchKey);
    const toggleExtra = (id: string) => setSwitchState(prev => toggleSwitch(prev, switchKey, id));
    // The range increment the player declares for a ranged Strike (the sheet has no map): per roll, never saved, 1 by default
    const [rangeIncrements, setRangeIncrements] = useState<Record<string, number>>({});
    // Changing form, rank, pick or activating/ending clears every switch (also when coming back to the same form)
    useEffect(() => { setSwitchState({ key: '', ids: [] }); setRangeIncrements({}); }, [switchKey]);

    const nameOf = (d: BattleFormDef) => (language === 'it' ? getBattleFormNameIt(d) : d.name);
    const damageLabel = (type: string) => getBattleFormTypeLabel(type, language, t);
    const skillName = (id: string) => { const s = skillDefinitions.find(x => x.id === id); return s ? (language === 'it' ? s.nameIt : s.name) : id; };
    const senseName = (key: string) => { const v = t(`senses.${key}`); return v === `senses.${key}` ? key : v; };
    const weaponName = (w: { name: string; nameIt?: string }) => (language === 'it' ? w.nameIt ?? w.name : w.name);
    const strikeName = (s: BattleFormViewStrike) => s.weapon
        ? `${weaponName(s.weapon)}${s.weapon.thrown ? ` (${t('battleForm.armamentThrown')})` : ''}`
        : getBattleFormStrikeName(s.slug, language, s.label);
    const blockedByWildShape = !canActivateBattleForm(character);
    // A rage ability (Animal Rage, Dragon Transformation) is used only while raging
    const needsRage = !active && !!view?.flags.rageAbility && !isRaging(character);

    const handleActivate = () => {
        if (!def || !source || rank === undefined || blockedByWildShape || needsRage) return;
        let next = activateBattleForm(character, {
            formId: def.id, rank, source, ...(grantedBy ? { grantedBy } : {}),
            ...(choices.length > 0 ? { choices: Object.fromEntries(choices.map(c => [c.choice.flag, c.key])) } : {}),
            ...(itemGrant?.tempHp ? { tempHp: itemGrant.tempHp } : {}),
            startedAt: new Date().toISOString(),
        });
        if (next === character) return;
        // A scroll or consumable is used up by taking the form; the other items mark their use with the spell's own Cast
        if (itemGrant?.consumed) next = spendItemGrantedSpell(next, itemGrant.castItemKey, itemGrant.spellId);
        onCharacterUpdate(recalculateCharacter(next));
    };
    // A form taken from the Druid modal (Untamed Form) is also a Wild Shape: ending it here ends both
    const handleEnd = () => onCharacterUpdate(recalculateCharacter(endBattleFormAndWildShape(character)));

    // `deckAttack`: the rows of the critical decks. The attacks of a battle form are unarmed attacks (Player Core, «the only attacks you can use»),
    // also the ranged ones: the fumble row is «unarmed», as for an unarmed Strike of the Weapons panel
    // The favored weapon of Sacred Form is a weapon (unless it is the fist): its fumble row is melee or ranged
    const rollAttack = (name: string, bonus: number, strike: BattleFormViewStrike) => {
        if (strike.aquaticAttack && switchedOn.has(strike.aquaticAttack.id)) toggleExtra(strike.aquaticAttack.id);
        rollDice(`1d20${bonus >= 0 ? '+' : ''}${bonus}`, `${name}: ${t('dice.attackRoll')}`,
            { deckAttack: weaponColumns({ damageType: strike.damage.damageType ?? '', unarmed: !strike.weapon || !!strike.weapon.unarmed, isRanged: !!strike.range }) });
    };
    // The label names the damage type as the Strikes of the weapons do (dice window and session log); the dice of another type inside the formula are named apart
    const rollDamage = (name: string, formula: string, damageType?: string, extras: BattleFormViewExtra[] = []) => {
        const typed = extras.flatMap(e => (e.damageType && e.damageType !== damageType ? [{ damageType: e.damageType, dice: e.formula }] : []));
        const note = localizeSpellDamage(formatTypedDiceNote(typed), language);
        const labelParts = weaponDamageLabelParts({ nameParts: [{ s: name }], damageType, suffix: note ? ` (${note})` : '' });
        rollDice(formula, renderRollLabel(labelParts, t, language), { labelParts });
    };
    // The extra damage rolled on its own (persistent, only on a critical hit): the same label, with the type of the extra (else the Strike's), named once
    const rollExtra = (name: string, extra: BattleFormViewExtra, strikeType?: string) => {
        const type = extra.damageType ?? strikeType;
        const persistent = extra.kind === 'persistent' || extra.category === 'persistent';
        const labelParts = weaponDamageLabelParts({
            nameParts: [{ s: name }],
            damageType: persistent && type ? `persistent ${type}` : type,
            suffix: extra.category === 'precision' ? ` (${damageLabel('precision')})` : '',
        });
        rollDice(extra.formula, renderRollLabel(labelParts, t, language), { labelParts });
    };
    const rollSkill = (id: string, total: number) => rollDice(`1d20${total >= 0 ? '+' : ''}${total}`, skillName(id));

    const renderDuration = () => {
        const left = active?.state.roundsRemaining;
        if (left === undefined) return t('battleForm.noExpiry');
        const minutes = left >= ROUNDS_PER_MINUTE ? ` (${Math.round(left / ROUNDS_PER_MINUTE)} ${t('battleForm.minutes')})` : '';
        return `${left} ${t('battleForm.rounds')}${minutes}`;
    };

    // An item may give more temporary Hit Points than the spell (Bloodhammer Reserve): its own while picking, the raised amount once on
    const grantedTempHp = (spellTempHp: number): number => {
        if (!active) return itemGrant?.tempHp ?? spellTempHp;
        return active.state.source === 'item' ? Math.max(spellTempHp, active.state.tempHpGranted ?? 0) : spellTempHp;
    };

    const renderView = (v: BattleFormView) => {
        // Speeds the player switches on while in the form (Monolith Mantle: Activate Rotor); off again on every new activation
        const toggles = v.speedToggles;
        const hindering = hinderingSpeedLabel(v.hinderingPenalty, language);
        const allSpeeds: Record<string, number> = { ...v.speeds };
        for (const tg of toggles) {
            if (!switchedOn.has(`toggle-${tg.id}`)) continue;
            for (const [s, n] of Object.entries(tg.speeds)) allSpeeds[s] = Math.max(allSpeeds[s] ?? 0, n);
        }
        const speeds = [...SPEED_ORDER.filter(s => allSpeeds[s] !== undefined), ...Object.keys(allSpeeds).filter(s => !SPEED_ORDER.includes(s))];
        const senses = Object.entries(v.senses);
        return (
            <div className="battle-form-stats">
                <div className="battle-form-grid">
                    {v.ac && (
                        <div className="battle-form-stat" data-stat="ac">
                            <span className="battle-form-stat-label">{t('battleForm.ac')}</span>
                            <span className="battle-form-stat-value">{v.ac.total + v.ac.optional.filter(o => switchedOn.has(o.id)).reduce((n, o) => n + o.delta, 0)}</span>
                            {/* Animal Shape: the character's own AC is higher and replaces the form's (shown in brackets) */}
                            <span className="battle-form-stat-note" {...(v.ac.ownAc !== undefined ? { 'data-ac-own': 'true' } : {})}>
                                {v.ac.ownAlways
                                    ? t('battleForm.acOwnAlways')
                                    : v.ac.ownAc !== undefined
                                    ? t('battleForm.acOwn').replace('{form}', String(v.ac.base + v.ac.bonus))
                                    : `${v.ac.formula.replace(/@actor\.level/g, language === 'it' ? 'livello' : 'level')}${v.ac.bonus !== 0 ? ` ${signed(v.ac.bonus)}` : ''}`}
                            </span>
                            {/* A bonus to the AC that holds only against something: shown only while it would change the number */}
                            {v.ac.optional.filter(o => o.delta !== 0).map(o => (
                                <label key={o.id} className="battle-form-stat-note" data-ac-switch={o.id}>
                                    <input type="checkbox" checked={switchedOn.has(o.id)} onChange={() => toggleExtra(o.id)} />
                                    <span>{t('battleForm.acOptional').replace('{bonus}', signed(o.delta)).replace('{when}', formatAtoms(o.conditions, undefined, o.join))}</span>
                                </label>
                            ))}
                        </div>
                    )}
                    {v.tempHp && (
                        <div className="battle-form-stat" data-stat="temp-hp">
                            <span className="battle-form-stat-label">{t('battleForm.tempHp')}</span>
                            {/* Vera Metamorfosi: the shape gave none, so the row shows what is left instead of the shape's amount */}
                            <span className="battle-form-stat-value">{active?.state.shapeshifted ? v.tempHp.current : grantedTempHp(v.tempHp.granted)}</span>
                            <span className="battle-form-stat-note">{active?.state.shapeshifted
                                ? t('battleForm.tempHpKept')
                                : <>{t(v.tempHp.stacks ? 'battleForm.tempHpStacked' : 'battleForm.tempHpGranted')} · {t('battleForm.tempHpNow')} {v.tempHp.current}</>}</span>
                        </div>
                    )}
                    {v.size && (
                        <div className="battle-form-stat" data-stat="size">
                            <span className="battle-form-stat-label">{t('battleForm.size')}</span>
                            <span className="battle-form-stat-value">{t(`situational.size.${v.size}`)}</span>
                        </div>
                    )}
                    {speeds.length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="speeds">
                            <span className="battle-form-stat-label">{t('battleForm.speeds')}</span>
                            <span className="battle-form-stat-text">
                                {speeds.map(s => `${t(`battleForm.speed.${s}`) === `battleForm.speed.${s}` ? s : t(`battleForm.speed.${s}`)} ${formatDistance(allSpeeds[s], language)}`).join(', ')}
                            </span>
                            {hindering && <span className="battle-form-stat-note">{hindering}</span>}
                            {toggles.map(tg => (
                                <label key={tg.id} className="battle-form-stat-note" data-form-toggle={tg.id}>
                                    <input type="checkbox" checked={switchedOn.has(`toggle-${tg.id}`)} onChange={() => toggleExtra(`toggle-${tg.id}`)} />
                                    <span>{t(tg.labelKey).replace('{fly}', formatDistance(tg.speeds.fly ?? 0, language))}</span>
                                </label>
                            ))}
                        </div>
                    )}
                    {senses.length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="senses">
                            <span className="battle-form-stat-label">{t('battleForm.senses')}</span>
                            <span className="battle-form-stat-text">
                                {senses.map(([key, s]) => {
                                    const extra = [s.acuity ? t(`senses.${s.acuity}`) : '', s.range ? formatDistance(s.range, language) : ''].filter(Boolean).join(', ');
                                    return extra ? `${senseName(key)} (${extra})` : senseName(key);
                                }).join(', ')}
                            </span>
                        </div>
                    )}
                    {visibleCreatureTraits(v.traits).length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="traits">
                            <span className="battle-form-stat-label">{t('battleForm.traits')}</span>
                            <span className="battle-form-stat-text">{visibleCreatureTraits(v.traits).map(tr => localizeTrait(tr, language, t, true)).join(', ')}</span>
                        </div>
                    )}
                    {v.resistances.length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="resistances">
                            <span className="battle-form-stat-label">{t('battleForm.resistances')}</span>
                            <span className="battle-form-stat-text">
                                {v.resistances.map(r => `${damageLabel(r.type)} ${r.value}${r.exceptions?.length ? ` (${t('battleForm.except')} ${r.exceptions.map(damageLabel).join(', ')})` : ''}`).join(', ')}
                            </span>
                        </div>
                    )}
                    {v.weaknesses.length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="weaknesses">
                            <span className="battle-form-stat-label">{t('battleForm.weaknesses')}</span>
                            <span className="battle-form-stat-text">{v.weaknesses.map(w => `${damageLabel(w.type)} ${w.value}`).join(', ')}</span>
                        </div>
                    )}
                    {v.immunities.length > 0 && (
                        <div className="battle-form-stat battle-form-stat-wide" data-stat="immunities">
                            <span className="battle-form-stat-label">{t('battleForm.immunities')}</span>
                            <span className="battle-form-stat-text">{v.immunities.map(i => damageLabel(i.type)).join(', ')}</span>
                        </div>
                    )}
                </div>
                {v.ac && v.ac.ownAc === undefined && <p className="battle-form-hint">{t('battleForm.acHint')}</p>}

                {v.skills.length > 0 && (
                    <section className="battle-form-section" data-section="skills">
                        <h4>{t('battleForm.skills')}</h4>
                        <ul className="battle-form-rows">
                            {v.skills.map(s => (
                                <li key={s.id} className="battle-form-row">
                                    <span className="battle-form-row-name">{skillName(s.id)}</span>
                                    <span className="battle-form-row-bonus">{signed(s.total)}</span>
                                    <span className="battle-form-row-note">{s.usesOwn ? `${t('battleForm.skillOwn')}` : `${t('battleForm.skillForm')} ${signed(s.formMod)}${s.ownMod !== s.formMod ? ` · ${signed(s.ownMod)}` : ''}`}</span>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => rollSkill(s.id, s.total)}>{signed(s.total)}</button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {v.strikes.length > 0 && (
                    <section className="battle-form-section" data-section="strikes">
                        <h4>{t('battleForm.strikes')}</h4>
                        {/* Azione Supporto del compagno: i Colpi della forma sono Colpi del personaggio (companionSupport.ts) */}
                        {getSupportCompanions(character).map(support => {
                            const on = isCompanionSupporting(character, support.petId);
                            const lang = language === 'it' ? 'it' : 'en';
                            return (
                                <div key={support.petId} className="battle-form-strike-note">
                                    <label data-testid="companion-support-toggle" title={t('weapons.companionSupportHint')}>
                                        <input type="checkbox" checked={on} onChange={e => onCharacterUpdate(setCompanionSupport(character, support.petId, e.target.checked))} />
                                        <span>{t('weapons.companionSupport')}: {support.label[lang]}</span>
                                    </label>
                                    {on && <div data-testid="companion-support-text">{support.description[lang]}</div>}
                                </div>
                            );
                        })}
                        {sacredOptions.length > 0 && (
                            <div className="battle-form-picker">
                                <label>
                                    <span>{t('battleForm.armament')}</span>
                                    <select data-sacred-weapon="true" value={sacredPickId} onChange={e => onCharacterUpdate(setSacredFormWeapon(character, e.target.value || undefined))}>
                                        <option value="">{t('battleForm.armamentGeneric')}</option>
                                        {sacredOptions.map(o => <option key={o.id} value={o.id}>{t('battleForm.armamentFavored').replace('{weapon}', weaponName(o))}</option>)}
                                    </select>
                                </label>
                            </div>
                        )}
                        <ul className="battle-form-rows">
                            {v.strikes.map(s => {
                                const name = strikeName(s);
                                const agile = s.traits.includes('agile');
                                // Il danno extra a schermo, con i tipi di danno come icone (le etichette dei tiri le fa rollExtra)
                                const extraNode = (e: BattleFormViewExtra) => (
                                    <>
                                        {e.formula}
                                        {e.damageType ? <> <DamageTypeIcon type={e.damageType} language={language} label={damageLabel(e.damageType)} /></> : null}
                                        {e.category === 'precision' ? <> <DamageTypeIcon type="precision" language={language} label={damageLabel('precision')} /></> : null}
                                        {e.kind === 'persistent' || e.category === 'persistent' ? ` ${t('battleForm.persistent')}` : ''}
                                    </>
                                );
                                const always = s.extras.filter(e => e.kind === 'always');
                                // A Strike with no dice at all (the spider's web) does no damage: no "0" and no damage button
                                const hasDamage = (s.damage.dice ?? 0) > 0 || always.length > 0;
                                const supportMods = hasDamage ? getCompanionSupportModifiers(character, { ranged: !!s.range, weaponDice: s.damage.dice ?? 0, damageType: s.damage.damageType, traits: s.traits }) : [];
                                // The horse's charge is a bonus the player confirms (moved 10 feet, mounted); only the highest circumstance bonus applies
                                const bonusMods = supportMods.filter(m => !m.persistentRoll);
                                const supportBonus = Math.max(0, ...bonusMods.filter(m => switchedOn.has(`${m.id}:${s.slug}`)).map(m => m.bonus));
                                const rollFormula = `${getBattleFormDamageRollFormula(s, switchedOn)}${supportBonus ? `+${supportBonus}` : ''}`;
                                // Ranged Strike: the declared increment (1-6) and its penalty on the attack rolls (a Strike with only a maximum range has no increments: no penalty)
                                const increment = rangeIncrements[s.slug] ?? 1;
                                const rangePenalty = battleFormRangePenalty(s.range, increment, character) ?? 0;
                                const water = s.aquaticAttack;
                                const waterPenalty = water && switchedOn.has(water.id) ? water.delta : 0;
                                const atk = s.attack + rangePenalty + waterPenalty;
                                const rangeSuffix = s.range?.incrementFt && increment > 1 ? ` (${t('weapons.rangeIncrementShort')} ${increment})` : '';
                                const attackName = `${name}${rangeSuffix}`;
                                return (
                                    <li key={s.slug} className="battle-form-strike" data-strike={s.slug}>
                                        <div className="battle-form-strike-head">
                                            <span className="battle-form-row-name">{name}</span>
                                            <span className="battle-form-row-bonus">{signed(s.attack + waterPenalty)}</span>
                                            {hasDamage && <span className="battle-form-strike-damage">{s.damage.formula}{s.damage.damageType ? <> <DamageTypeIcon type={s.damage.damageType} language={language} label={damageLabel(s.damage.damageType)} /></> : null}{always.map(e => <span key={e.id}> + {extraNode(e)}</span>)}</span>}
                                        </div>
                                        {monsterTraitLabels(s.traits, language, t).length > 0 && <div className="battle-form-strike-traits">{monsterTraitLabels(s.traits, language, t).join(', ')}</div>}
                                        {water && (
                                            <label className="battle-form-strike-note">
                                                <input type="checkbox" checked={switchedOn.has(water.id)} onChange={() => toggleExtra(water.id)} />
                                                {signed(water.delta)} {t('battleForm.attack')} · {formatAtoms(water.conditions)}
                                            </label>
                                        )}
                                        {s.range && (
                                            <div className="battle-form-strike-note battle-form-strike-range" data-range={s.range.incrementFt ? 'increment' : 'max'}>
                                                {s.range.incrementFt ? (
                                                    <>
                                                        <span>{t('battleForm.rangeIncrement').replace('{inc}', formatDistance(s.range.incrementFt, language)).replace('{max}', formatDistance(s.range.maxFt, language))}</span>
                                                        <span aria-hidden="true"> · </span>
                                                        <label>
                                                            {t('weapons.rangeIncrementPick')}{' '}
                                                            <select value={increment} onChange={e => { const n = Number(e.target.value); setRangeIncrements(prev => ({ ...prev, [s.slug]: n })); }}>
                                                                {Array.from({ length: MAX_RANGE_INCREMENTS }, (_, i) => i + 1).map(n => {
                                                                    const p = battleFormRangePenalty(s.range, n, character) ?? 0;
                                                                    return <option key={n} value={n}>{n} (≤ {formatDistance(s.range!.incrementFt! * n, language)}) · {p === 0 ? t('weapons.rangeNoPenalty') : p}</option>;
                                                                })}
                                                            </select>
                                                        </label>
                                                    </>
                                                ) : (
                                                    <span>{t('battleForm.rangeMax').replace('{max}', formatDistance(s.range.maxFt, language))}</span>
                                                )}
                                            </div>
                                        )}
                                        {s.properties.map(p => (
                                            <div key={p} className="battle-form-strike-note" data-property={p}>{t(`battleForm.property.${p}`)}</div>
                                        ))}
                                        {s.own && <div className="battle-form-strike-note" data-own-strike="true">{t('battleForm.ownStrike')}</div>}
                                        {s.rage !== undefined && <div className="battle-form-strike-note" data-rage-damage={s.rage}>{t('battleForm.rageDamage').replace('{n}', String(s.rage))}</div>}
                                        {s.usesOwn && (
                                            <div className="battle-form-strike-note">
                                                {t('battleForm.ownBonusUsed')} ({t('battleForm.formBonus')} {signed(s.formBonus)} · {signed(s.ownBonus)})
                                                {s.untamedBonus > 0 ? ` +${s.untamedBonus} ${t('battleForm.untamedBonus')}` : ''}
                                            </div>
                                        )}
                                        {s.extras.filter(e => e.kind !== 'always').map(e => (
                                            <div key={e.id} className="battle-form-strike-note battle-form-strike-extra" data-extra={e.kind}>
                                                {e.kind === 'conditional' ? (
                                                    <label title={t('battleForm.extraSwitch')}>
                                                        <input type="checkbox" checked={switchedOn.has(e.id)} onChange={() => toggleExtra(e.id)} />
                                                        <span>+{extraNode(e)}</span>
                                                        <span className="battle-form-strike-extra-when">{e.oneShotLabel ? t(e.oneShotLabel) :
                                                            <>{t('battleForm.extraTarget')} {e.target.map(a => getBattleFormTargetAtomLabel(a, language, t)).join(' / ')}</>}</span>
                                                    </label>
                                                ) : (
                                                    <>
                                                        <span>{e.kind === 'critical' ? `${t('battleForm.criticalOnly')}: +` : '+'}{extraNode(e)}{e.kind === 'recoil' ? ` ${t('battleForm.recoil')}` : ''}{e.kind === 'persistent' || e.kind === 'recoil' ? ` (${t('battleForm.persistentCrit')})` : ''}</span>
                                                        {/* A flat amount (1 persistent bleed) has nothing to roll */}
                                                        {e.dice > 0 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => rollExtra(name, e, s.damage.damageType)}>{t('battleForm.extraRoll')} {e.formula}</button>}
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                        {bonusMods.map(m => (
                                            <div key={m.id} className="battle-form-strike-note battle-form-strike-extra" data-support-bonus={m.id}>
                                                <label title={language === 'it' ? m.reminderTextIt : m.reminderText}>
                                                    <input type="checkbox" checked={switchedOn.has(`${m.id}:${s.slug}`)} onChange={() => toggleExtra(`${m.id}:${s.slug}`)} />
                                                    <span>+{m.bonus} {language === 'it' ? m.sourceIt : m.source}</span>
                                                    <span className="battle-form-strike-extra-when">{language === 'it' ? m.reminderTextIt : m.reminderText}</span>
                                                </label>
                                            </div>
                                        ))}
                                        <PersistentStrikeButtons compact mods={supportMods} strikeName={name} />
                                        <div className="battle-form-strike-buttons">
                                            <button type="button" className="btn btn-primary btn-sm" onClick={() => rollAttack(attackName, atk, s)}>{t('battleForm.attack')} {signed(atk)}</button>
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => rollAttack(attackName, atk - (agile ? 4 : 5), s)}>{signed(atk - (agile ? 4 : 5))}</button>
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => rollAttack(attackName, atk - (agile ? 8 : 10), s)}>{signed(atk - (agile ? 8 : 10))}</button>
                                            {hasDamage && <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                                                const selected = s.extras.filter(e => e.kind === 'conditional' && switchedOn.has(e.id));
                                                rollDamage(name, rollFormula, s.damage.damageType, [...always, ...selected]);
                                                for (const e of selected) if (e.oneShotLabel) toggleExtra(e.id);
                                            }}>{t('battleForm.damage')} {rollFormula}</button>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                <ul className="battle-form-warnings">
                    {v.flags.ownStatistics && <li data-own-statistics="true">{t('battleForm.warn.ownStatistics')}</li>}
                    {/* Animal Rage: «If your animal is a frog, your tongue's reach increases to 15 feet» */}
                    {v.flags.ownStatistics && character.barbarianInstinctChoice?.animal === 'frog' && <li>{t('battleForm.warn.frogTongue').replace('{reach}', formatDistance(15, language))}</li>}
                    {v.flags.rageAbility && <li data-rage-ability="true">{t('battleForm.warn.rageAbility')}</li>}
                    {/* Dragon Transformation: «the Dragon Breath action uses your class DC»; at 18th level «+14 status bonus to your Dragon Breath damage» */}
                    {v.dragonBreath && (
                        <li data-dragon-breath="true">
                            {[v.dragonBreath.classDc !== undefined ? t('battleForm.warn.breathClassDc').replace('{dc}', String(v.dragonBreath.classDc)) : '',
                                v.dragonBreath.damageBonus ? t('battleForm.warn.breathBonus').replace('{bonus}', signed(v.dragonBreath.damageBonus)) : ''].filter(Boolean).join(' ')}
                        </li>
                    )}
                    {(v.def.noteKeys ?? []).map(k => <li key={k} data-form-note={k}>{t(k)}</li>)}
                    {/* Shape of the Cloud Dragon: the feat's breath weapon and cloud walk, in place of the spell's Dragon Breath */}
                    {v.featBreath && (
                        <li data-feat-breath="true">
                            {t('battleForm.warn.cloudDragon').replace('{distance}', formatDistance(v.featBreath.feet, language)).replace('{damage}', v.featBreath.formula)
                                .replace('{type}', getBattleFormTypeLabel(v.featBreath.damageType, language, t).toLowerCase()).replace('{dc}', String(v.featBreath.dc))}
                        </li>
                    )}
                    {def && innateFormConditions(character, def.family).map(key => <li key={key} data-innate-condition="true">{t(key)}</li>)}
                    {!v.flags.canCast && <li>{t(v.flags.canSpeak ? 'battleForm.warn.noCastCanSpeak' : v.flags.castsFormCantrip ? 'battleForm.warn.noCastFormCantrip' : 'battleForm.warn.noCast')}</li>}
                    <li>{v.flags.morph ? t('battleForm.warn.morph') : v.flags.hasHands ? t('battleForm.warn.hands') : t('battleForm.warn.noHands')}</li>
                    {v.flags.itemsAbsorbed && <li>{t('battleForm.warn.items')}</li>}
                    {v.flags.impulsesBlocked && <li>{t('battleForm.warn.impulses')}</li>}
                    {v.needsSpace && <li>{t('battleForm.warn.space')}</li>}
                    <li>{t('battleForm.extrasNote')}</li>
                </ul>
            </div>
        );
    };

    return (
        <div className="battle-form-tab">
            <h3 className="battle-form-title">{t('battleForm.title')}</h3>

            {isWildShaped(character) && !active && <p className="battle-form-warning" role="status">{t('battleForm.warn.wildShape')}</p>}

            {unknownState && (
                <div className="battle-form-warning" role="alert">
                    <p>{t('battleForm.warn.unknown')}</p>
                    <button type="button" className="btn btn-danger btn-sm" onClick={handleEnd}>{t('battleForm.end')}</button>
                </div>
            )}

            {active && view && (
                <>
                    <div className="battle-form-header">
                        <div>
                            <div className="battle-form-name">{nameOf(active.def)}</div>
                            <div className="battle-form-meta">
                                {t('battleForm.rank')} {active.state.rank} · {t('battleForm.duration')}: {renderDuration()}
                                {/* A feat or heritage form names its source (Forma Furiosa, Kitsune dei Campi Oscuri); states saved before only say «Talento» */}
                                {active.state.source !== 'spell'
                                    ? ` · ${active.state.source === 'feat' && active.state.grantedBy ? getBattleFormGrantName(active.state.grantedBy, language) : t(`battleForm.source.${active.state.source}`)}`
                                    : ''}
                            </div>
                            {frequency && <div className="battle-form-meta" data-frequency="true">{t('battleForm.frequency').replace('{what}', frequency)}</div>}
                        </div>
                        <button type="button" className="btn btn-danger btn-sm" onClick={handleEnd}>{t('battleForm.end')}</button>
                    </div>
                    {canTrueShapeshift(character) && <TrueShapeshiftPicker character={character} onCharacterUpdate={onCharacterUpdate} />}
                    {renderView(view)}
                </>
            )}

            {!active && !unknownState && (
                <>
                    <p className="battle-form-empty">{t('battleForm.none')}</p>
                    {options.fallbackAll && <p className="battle-form-hint">{t('battleForm.fallbackAll')}</p>}
                    {family && def && (
                        <div className="battle-form-picker">
                            <label>
                                <span>{t('battleForm.family')}</span>
                                <select value={family.family} onChange={e => { setFamilyKey(e.target.value); setVariantId(''); setRankPick(0); setPicks({}); setItemPick(''); }}>
                                    {options.families.map(f => (
                                        <option key={f.family} value={f.family}>{language === 'it' ? getBattleFormNameIt({ name: f.family, family: f.family }) : f.family}</option>
                                    ))}
                                </select>
                            </label>
                            {family.forms.length > 1 && (
                                <label>
                                    <span>{t('battleForm.variant')}</span>
                                    <select value={def.id} onChange={e => { setVariantId(e.target.value); setRankPick(0); setPicks({}); }}>
                                        {family.forms.map(f => <option key={f.id} value={f.id}>{pickerLabel(f, language, t('battleForm.legacy'))}</option>)}
                                    </select>
                                </label>
                            )}
                            {usableSources.length > 1 && source && (
                                <label>
                                    <span>{t('battleForm.source')}</span>
                                    <select value={source} onChange={e => { setSourcePick(e.target.value as BattleFormPickSource); setRankPick(0); }}>
                                        {usableSources.map(s => <option key={s} value={s}>{t(`battleForm.source.${s}`)}</option>)}
                                    </select>
                                </label>
                            )}
                            {itemGrant && (
                                <label>
                                    <span>{t('battleForm.itemPick')}</span>
                                    <select value={itemGrant.key} onChange={e => { setItemPick(e.target.value); setRankPick(0); setPicks({}); }} disabled={itemGrants.length === 1}>
                                        {itemGrants.map(g => <option key={g.key} value={g.key}>{language === 'it' ? g.itemNameIt ?? g.itemName : g.itemName}</option>)}
                                    </select>
                                </label>
                            )}
                            {ranks.length > 0 && (
                                <label>
                                    <span>{t('battleForm.rank')}</span>
                                    <select value={rank} onChange={e => setRankPick(Number(e.target.value))} disabled={ranks.length === 1}>
                                        {ranks.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </label>
                            )}
                            {choices.map(({ choice, key }) => (
                                <label key={choice.flag}>
                                    <span>{t(getBattleFormChoiceTitleKey(choice.flag))}</span>
                                    <select value={key} onChange={e => setPicks({ ...picks, [choice.flag]: e.target.value })}>
                                        {getBattleFormChoiceOptions(choice.options, language, t).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </label>
                            ))}
                            {(grantedBy || frequency) && (
                                <p className="battle-form-meta" data-granted-by={grantedBy} data-frequency={frequency ? 'true' : undefined}>
                                    {[grantedBy ? t('battleForm.grantedBy').replace('{name}', getBattleFormGrantName(grantedBy, language)) : '',
                                        frequency ? t('battleForm.frequency').replace('{what}', frequency) : ''].filter(Boolean).join(' · ')}
                                </p>
                            )}
                            {itemGrant?.roll && (
                                <button type="button" className="btn btn-secondary" data-testid="battle-form-item-roll"
                                    onClick={() => rollDice(itemGrant.roll!, language === 'it' ? itemGrant.itemNameIt ?? itemGrant.itemName : itemGrant.itemName)}>
                                    {t('battleForm.itemRoll').replace('{die}', itemGrant.roll)}
                                </button>
                            )}
                            <button type="button" className="btn btn-primary" onClick={handleActivate} disabled={!source || rank === undefined || blockedByWildShape || needsRage} title={blockedByWildShape ? t('battleForm.warn.wildShapeBlock') : needsRage ? t('battleForm.warn.needsRage') : undefined}>{t('battleForm.activate')}</button>
                        </div>
                    )}
                    {needsRage && <p className="battle-form-warning" role="status" data-needs-rage="true">{t('battleForm.warn.needsRage')}</p>}
                    {itemGrant && (
                        <div data-testid="battle-form-item-hints">
                            {(language === 'it' ? itemGrant.noteIt : itemGrant.note) && <p className="battle-form-hint">{language === 'it' ? itemGrant.noteIt : itemGrant.note}</p>}
                            {/* An item's own activation (Monolith Mantle) casts no spell: nothing to mark with «Cast» */}
                            {(itemGrant.consumed || itemGrant.spellId) && <p className="battle-form-hint">{t(itemGrant.consumed ? 'battleForm.itemConsumed' : 'battleForm.itemCastHint')}</p>}
                            {itemGrant.spent && <p className="battle-form-hint">{t('battleForm.itemSpent')}</p>}
                        </div>
                    )}
                    {blockedByWildShape && <p className="battle-form-warning" role="status" data-testid="battle-form-wild-shape-block">{t('battleForm.warn.wildShapeBlock')}</p>}
                    {view && (
                        <>
                            <div className="battle-form-preview-label">{t('battleForm.preview')}</div>
                            {renderView(view)}
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default BattleFormTab;
