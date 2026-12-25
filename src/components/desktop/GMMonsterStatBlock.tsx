import { Fragment, useEffect, useId, useState, type ReactNode } from 'react';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { useCreatureTexts } from '../../hooks/useCreatureTexts';
import { Icon } from '../common/Icon';
import { DamageFormula } from '../common/DamageFormula';
import { RichDescription } from '../common/RichDescription';
import { DetailModal } from './DetailModal';
import type { LoadedSpell } from '../../data/pf2e-loader';
import { localizeTrait } from '../../utils/traitLabel';
import { localizeCastTime, localizeSpellArea, localizeSpellDamage, localizeSpellDuration, localizeSpellRange, localizeSpellSave } from '../../utils/spellText';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { rollSessionMonster } from '../../services/gmSession';
import {
    attackBonuses, criticalDamage, criticalRoller, flatCheckNatural, flatCheckSucceeds, isAgileAttack, parseMonsterSkills, rollOwnerCreature, splitTextWithDice,
    type MonsterInitiativeCheck,
} from '../../services/gmSessionMonsterRolls';
import type { GMMonster } from '../../data/gmMonsters';
import type { DiceRoll } from '../../types/dice';
import { nameLabelParts, renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import {
    conditionLabelPart, conditionRollNote, monsterAttackAbility, monsterRollBonus, monsterSkillAbility,
    isConditionSwitchOn, monsterDamageAbility, readIgnoredConditionScopes, setConditionsIgnored, writeIgnoredConditionScopes,
    type ConditionRef, type IgnoredConditionScopes, type MonsterRollInput,
} from '../../utils/monsterConditionRolls';
import { readStatSections, writeStatSections, type StatSectionId } from '../../utils/gmStatSections';
import { convertFeetInItalianText } from '../../utils/formatDistance';
import {
    adjustmentFragmentIt, monsterDamageTextIt, monsterDefenseTextIt, monsterLanguagesTextIt, monsterSaveNoteIt, monsterSensesTextIt, monsterSkillNameIt, monsterSpeedsTextIt, monsterSkillsTextIt,
} from '../../utils/monsterTextIt';
import { stripTrailingAbilityName } from '../../utils/trailingAbilityName';
import { flattenParentheses, monsterAcNoteIt, monsterHpNoteIt, monsterSpellNoteIt } from '../../utils/monsterRowsIt';
import { inlineTotalText, isRollFinal, PENDING_RESULT_MARK } from '../../utils/inlineRollResult';
import { attackDamageRolls, describeSpellcasting, monsterTraitLabels, tidyStatNote, withoutEnglishAlignmentTraits } from '../../utils/monsterDisplay';
import { legacySpellNameIt } from '../../utils/monsterSpellNames';
import { creatureUsesSpellAttack, findCreatureSpell, remasterSpellNamesInEnglishText, remasterSpellcastingForDisplay } from '../../utils/creatureSpellLookup';
import {
    adjustmentRefusal, applyAdjustment, autoAdjustedName,
    type AdjustmentChange, type AdjustmentChangeKind, type AdjustmentNote, type AdjustmentRefusal, type MonsterAdjustment,
} from '../../utils/monsterAdjustments';
import { athleticsBonusFromSkills, findGlossaryEntry, maneuverOutcome, parseAttackEffects, strikeDistanceFeet, type GlossaryEntry } from '../../data/monsterAbilityGlossary';
import { en } from '../../i18n/en';
import { strikeApplyKey, type StrikeApplyTargets } from '../../utils/strikeEffectApply';
import { StrikeEffectApply } from './StrikeEffectApply';
import { adjustWaitOp, hasUsesToReset, readyNowOp, rechargeActionStates, resetUsesOps, startActionOp, type RechargeActionState } from '../../utils/monsterRechargeUi';
import { countLabel } from '../../utils/gmEnclibLabels';
import type { Cooldowns, StatsOp } from '../../services/gmCombatantStats';
import { creatureDescriptionIt } from '../../utils/creatureDescriptions';
import { showEnglishHealing } from '../../utils/pf2eAnnotationParser';
import { isArchiveCopy, shownMonsterName } from '../../utils/summonLocalization';
import { monsterColumns } from '../../utils/criticalDeck';
import { creatureDeckAttacker } from '../../utils/creatureDeckAttacker';

import { localizeMonsterRoll, writtenMonsterName } from '../../utils/sessionNames';
import '../../styles/gm-creatures.css';

/** F6 L17-6b. Link between the stat block and the recharge counters of the table row it is bound to (GM of a session with a GM only). */
export interface MonsterRechargeLink {
    /** Counters of that row (`CombatantStats.cooldowns`, GM view). */
    cooldowns?: Cooldowns;
    /** Round of the session: a «Use» is counted from it. */
    round: number;
    /** Writes one operation on the row. Rejects when it could not be saved (offline): the stat block then says so. */
    onOp: (op: StatsOp) => Promise<unknown>;
}

interface ActionRechargeRowProps {
    state: RechargeActionState;
    /** The roll of this action's recharge die is in the air (or its result is being written): «Use» waits. */
    busy: boolean;
    onUse: () => void;
    onOp: (op: StatsOp | null) => void;
}

/** «Use» / «Recharging: n rounds» / «Ready» / «Uses: n/N» under an action that recharges or has a frequency. */
function ActionRechargeRow({ state, busy, onUse, onOp }: ActionRechargeRowProps) {
    const { t } = useLanguage();
    const label = (key: string) => `${t(key)}: ${state.name}`;
    const minus = adjustWaitOp(state, -1), plus = adjustWaitOp(state, 1), readyNow = readyNowOp(state);
    return (
        <div className="gm-recharge-row" data-status={state.status}>
            {state.status === 'recharging' && <>
                <span className="gm-recharge-status">{countLabel(t, 'gm.recharge.waiting', state.left)}</span>
                <span className="gm-recharge-adjust">
                    <button type="button" className="btn btn-ghost gm-recharge-step" disabled={!minus} aria-label={label('gm.recharge.shorter')} title={t('gm.recharge.shorter')} onClick={() => onOp(minus)}>−</button>
                    <button type="button" className="btn btn-ghost gm-recharge-step" aria-label={label('gm.recharge.longer')} title={t('gm.recharge.longer')} onClick={() => onOp(plus)}>+</button>
                </span>
            </>}
            {state.status === 'ready' && <span className="gm-recharge-ready">{t('gm.recharge.ready')}</span>}
            {state.status === 'spent' && <span className="gm-recharge-status">{t('gm.recharge.spent')}</span>}
            {state.frequency && state.mode === 'count' && (
                <span className="gm-recharge-uses" title={t('gm.recharge.usesHint')}>{t('gm.recharge.uses')}: {state.used}/{state.frequency.max}</span>
            )}
            {state.status !== 'recharging' && state.status !== 'spent' && (
                <button type="button" className="btn btn-secondary gm-recharge-use" disabled={!state.canUse || busy} aria-label={label('gm.recharge.use')}
                    title={t(state.mode === 'roll' ? 'gm.recharge.useRollHint' : 'gm.recharge.useHint')}
                    onClick={onUse}>
                    {t('gm.recharge.use')}{state.mode === 'roll' && state.formula ? ` (${state.formula})` : ''}
                </button>
            )}
            {readyNow && <button type="button" className="btn btn-ghost gm-recharge-now" aria-label={label('gm.recharge.rechargeNow')} onClick={() => onOp(readyNow)}>{t('gm.recharge.rechargeNow')}</button>}
        </div>
    );
}

const signed =(value: number) => value >= 0 ? `+${value}` : String(value);

/** Dettaglio di un incantesimo di una voce di lancio (rango = quello a cui la creatura lo lancia). */
export function SpellDetail({ spell, rank, onClose }: { spell: LoadedSpell; rank: number; onClose: () => void }) {
    const { t, language } = useLanguage();
    const localizedName = useLocalizedName()(spell);
    const rawDescription = useLocalizedRawDescription()(spell);
    const isCantrip = spell.traits.includes('cantrip');
    const rankLine = t('gm.spellcasting.rankLine').replace('{n}', String(rank));
    const meta: Array<[string, string]> = [
        ['browse.castTime', spell.castTime ? localizeCastTime(spell.castTime, language) : ''],
        ['browse.range', spell.range ? localizeSpellRange(spell.range, language) : ''],
        ['browse.area', spell.area ? localizeSpellArea(spell.area, language) : ''],
        ['browse.duration', spell.duration ? localizeSpellDuration(spell.duration, language) : ''],
        ['browse.save', spell.save ? localizeSpellSave(spell.save, language) : ''],
    ];
    // Il trucchetto mostra anche il rango al quale la creatura lo lancia
    return <DetailModal isOpen onClose={onClose} title={localizedName}
        subtitle={isCantrip ? `${t('label.cantrip')} · ${rankLine}` : rankLine}>
        <div className="gm-spell-detail-tags">
            {spell.traditions.map(tradition => <span key={tradition} className="tag">{t(`traditions.${tradition}`)}</span>)}
            {spell.traits.map(trait => <span key={trait} className="trait trait-common">{localizeTrait(trait, language, t)}</span>)}
        </div>
        {meta.filter(([, value]) => value).map(([key, value]) => <p key={key} className="gm-spell-detail-meta"><strong>{t(key)}:</strong> {value}</p>)}
        <RichDescription html={rawDescription} language={language === 'it' ? 'it' : 'en'} itemRank={rank} targetRolls={Boolean(spell.save)} />
    </DetailModal>;
}

export interface GlossaryChipItem {
    entry: GlossaryEntry;
    /** Testo del chip: il nome dell'azione, oppure il nome della manovra per un effetto del Colpo («Afferrare»). */
    label: string;
    /** Testo dell'effetto come scritto sul Colpo («push 10 feet»): ne esce la distanza, se c'è. */
    token?: string;
}

/** Prova di Atletica del mostro per la manovra di un effetto del Colpo (L17-8): il tiro vive nello statblock, il riquadro lo mostra e ne legge l'esito. */
export interface ManeuverControls {
    /** Bonus di Atletica già aggiustato dalle condizioni; `null` se lo statblock non elenca Atletica (pulsante spento). */
    bonus: number | null;
    /** Spiegazione del bonus abbassato dalle condizioni. */
    bonusTitle?: string;
    /** Ultimo tiro fatto per questa manovra, se c'è. */
    rollFor: (slug: string) => DiceRoll | undefined;
    onRoll: (entry: GlossaryEntry) => void;
    /** Solo per i test (nessun DOM per scrivere nel campo): CD del bersaglio già inserita. */
    initialDc?: string;
    /** L17-9. Bersagli del tracker per «Applica a…»; assente fuori da una sessione col GM (il pulsante non compare). */
    applyTargets?: StrikeApplyTargets;
    /** Solo per i test: menu «Applica a…» già aperto. */
    initialApplyOpen?: boolean;
}

/** Atletica del mostro già aggiustata dalle condizioni, come esce da `adjust()` dello statblock. */
export interface AdjustedAthletics {
    bonus: number;
    title?: string;
    noteText: string;
    note: RollLabelPart[];
}

/**
 * Controlli della manovra di un Colpo (L17-8). La prova è Atletica contro la CD del bersaglio: formula `1d20` + bonus aggiustato dalle condizioni,
 * MAI la penalità per attacchi multipli (Monster Core p. 359: la manovra non la subisce né la aumenta). `roll` è il `roll()` dello statblock,
 * che pubblica il tiro secondo l'interruttore segreto/pubblico. Il nome della manovra nel registro è bilingue (en/it), come quello delle condizioni.
 */
export function maneuverControls({ attackIndex, attackName, attackNameParts, athletics, rolls, roll, language, athleticsLabel, applyTargets }: {
    applyTargets?: StrikeApplyTargets;
    attackIndex: number;
    attackName: string;
    /** Nome del Colpo nel registro di sessione, bilingue (en/it); senza, il solo `attackName`. */
    attackNameParts?: RollLabelPart[];
    athletics: AdjustedAthletics | null;
    rolls: Record<string, DiceRoll>;
    roll: (key: string, formula: string, label: string, labelParts: RollLabelPart[]) => void;
    language: string;
    athleticsLabel: string;
}): ManeuverControls {
    return {
        bonus: athletics?.bonus ?? null,
        bonusTitle: athletics?.title,
        applyTargets,
        rollFor: slug => rolls[`maneuver-${attackIndex}-${slug}`],
        onRoll: entry => {
            if (!athletics) return;
            const nameEn = entry.name;
            const nameIt = entry.strike?.nameIt ?? entry.name;
            roll(`maneuver-${attackIndex}-${entry.slug}`, `1d20${signed(athletics.bonus)}`,
                `${attackName} - ${athleticsLabel} (${language === 'it' ? nameIt : nameEn})${athletics.noteText}`,
                [...(attackNameParts ?? [{ s: attackName }]), { s: ' - ' }, { k: 'gm.maneuver.athletics' }, { s: ' (' }, { en: nameEn, it: nameIt }, { s: ')' }, ...athletics.note]);
        },
    };
}

export interface GlossaryChipsProps {
    items: GlossaryChipItem[];
    /** Solo per gli effetti del Colpo: pulsante «Tira Atletica», CD del bersaglio ed esito. */
    maneuver?: ManeuverControls;
    /** CD per Sfuggire alla presa (10 + Atletica del mostro); `null` se lo statblock non indica Atletica. */
    escapeDc: number | null;
    /** Accanto ai chip sulla stessa riga (es. il costo dell'azione). */
    trailing?: ReactNode;
    /** Costo già scritto accanto al chip («1 azione»): la spiegazione non lo ripete. */
    statedCostKey?: string;
    className?: string;
    /** Solo per i test (nessun DOM per il clic): spiegazione già aperta. */
    initialOpen?: string;
}

const withoutStatedCost = (note: string, cost?: string) =>
    cost && note.toLowerCase().startsWith(`${cost.toLowerCase()}. `) ? note.slice(cost.length + 2) : note;

/** Chip con la spiegazione breve di un'abilità o di un effetto del Colpo: chiusa di default, un solo riquadro aperto per volta. */
export function GlossaryChips({ items, maneuver, escapeDc, trailing, statedCostKey, className, initialOpen }: GlossaryChipsProps) {
    const { t, language } = useLanguage();
    const noteId = useId();
    const [open, setOpen] = useState<string | null>(initialOpen ?? null);
    // CD del bersaglio (Tempra o Riflessi secondo la manovra): la scrive il GM, una per effetto (Afferrare e Sgambettare hanno CD diverse), l'esito si ricalcola a ogni cambio
    const [targetDcs, setTargetDcs] = useState<Record<string, string>>(() => initialOpen && maneuver?.initialDc !== undefined ? { [initialOpen]: maneuver.initialDc } : {});
    const openItem = items.find(item => item.entry.slug === open);
    const targetDc = (openItem && targetDcs[openItem.entry.slug]) || '';
    // Il testo italiano manca: si ripiega sull'inglese invece di mostrare la chiave
    const text = (key: string) => { const value = t(key); return value === key ? (en as Record<string, string>)[key] ?? '' : value; };
    const fill = (template: string, values: Record<string, string>) =>
        Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, value), template);
    const strike = openItem?.entry.strike;

    // Esito a parole: il tiro è definitivo solo a dadi 3D fermi; senza CD si mostra solo il totale
    const maneuverRoll = openItem && strike && maneuver ? maneuver.rollFor(openItem.entry.slug) : undefined;
    const dcNumber = /^\d{1,2}$/.test(targetDc.trim()) && Number(targetDc) >= 1 ? Number(targetDc) : null;
    // Scritto ma non valido (0, decimale, 3 cifre): il campo lo dice invece di tacere l'esito
    const dcInvalid = targetDc.trim() !== '' && dcNumber === null;
    // Distanza scritta sul Colpo («Push 10 feet»): sostituisce quella standard nel successo (Monster Core p. 359)
    const distanceFeet = openItem?.token ? strikeDistanceFeet(openItem.token) : null;
    // Le distanze dei dati restano in piedi; l'italiano le mostra in metri
    const distanceText = (feet: number | null) => {
        if (feet === null) return '';
        return language === 'it' ? convertFeetInItalianText(`${feet} feet`) : `${feet} feet`;
    };
    let maneuverResult: string | null = null;
    let maneuverTone = '';
    // Condizioni dell'esito definitivo (L17-9): sono quelle che «Applica a…» propone
    let appliedConditionIds: string[] = [];
    if (maneuverRoll && strike) {
        if (!isRollFinal(maneuverRoll)) maneuverResult = PENDING_RESULT_MARK;
        else {
            const total = fill(text('gm.maneuver.total'), { total: String(maneuverRoll.total) });
            const outcome = maneuverOutcome({ effect: strike.base, total: maneuverRoll.total, natural: flatCheckNatural(maneuverRoll), dc: dcNumber, distanceFeet });
            if (!outcome) maneuverResult = total;
            else {
                appliedConditionIds = outcome.conditions;
                const effects = [
                    ...outcome.conditions.map(id => renderRollLabel([conditionLabelPart({ id })], t, language)),
                    ...(outcome.noteKey ? [fill(text(outcome.noteKey), { distance: distanceText(outcome.distanceFeet) })] : []),
                ];
                maneuverResult = `${total} · ${fill(text('gm.maneuver.outcome'), {
                    degree: text(`gmCheat.combat.degree.${outcome.degree}`),
                    result: effects.length > 0 ? effects.join(' · ') : text('gm.maneuver.noEffect'),
                })}`;
                maneuverTone = outcome.degree === 'criticalSuccess' || outcome.degree === 'success' ? ' is-success' : ' is-failure';
            }
        }
    }
    return <div className={`gm-glossary${className ? ` ${className}` : ''}`}>
        <div className="gm-glossary-row">
            {items.map(item => <button key={item.entry.slug} type="button" className="gm-glossary-chip"
                aria-expanded={item.entry.slug === open} aria-controls={item.entry.slug === open ? noteId : undefined}
                title={fill(text('gm.glossary.show'), { name: language === 'it' ? (item.entry.strike?.nameIt ?? item.label) : item.entry.name })}
                onClick={() => setOpen(item.entry.slug === open ? null : item.entry.slug)}>
                {item.label}
            </button>)}
            {trailing}
        </div>
        {openItem && <div id={noteId} className="gm-glossary-note" role="note">
            <p>{withoutStatedCost(text(openItem.entry.textKey), statedCostKey && text(statedCostKey))}</p>
            {strike && <p className="gm-glossary-meta">
                {[text(strike.improved ? 'gm.glossary.cost.free' : 'gm.glossary.cost.one'), text(`gm.glossary.check.${strike.check}`),
                    strike.check === 'none' ? '' : text('gm.glossary.noMap')].filter(Boolean).join(' · ')}
            </p>}
            {strike?.escape && <p className="gm-glossary-meta">
                {escapeDc === null ? text('gm.glossary.escapeDcMissing') : fill(text('gm.glossary.escapeDc'), { dc: String(escapeDc) })}
            </p>}
            {strike && maneuver && openItem && <div className="gm-maneuver" role="group" aria-label={text('gm.maneuver.heading')}>
                <button type="button" className="btn btn-secondary gm-maneuver-roll" disabled={maneuver.bonus === null}
                    title={maneuver.bonus === null ? text('gm.maneuver.noAthletics') : maneuver.bonusTitle}
                    onClick={() => maneuver.onRoll(openItem.entry)}>
                    <Icon name="dice-d20" /> {maneuver.bonus === null ? text('gm.maneuver.rollNoBonus') : fill(text('gm.maneuver.roll'), { bonus: signed(maneuver.bonus) })}
                </button>
                <label className="gm-maneuver-dc">
                    <span>{text('gm.maneuver.dc')}</span>
                    <input type="number" min={1} max={99} step={1} inputMode="numeric" value={targetDc}
                        aria-invalid={dcInvalid || undefined} aria-describedby={dcInvalid ? `${noteId}-dc` : undefined}
                        onChange={event => setTargetDcs(prev => ({ ...prev, [openItem.entry.slug]: event.target.value }))} />
                </label>
                {dcInvalid && <small id={`${noteId}-dc`} role="alert" className="gm-maneuver-invalid">{text('gm.maneuver.dcInvalid')}</small>}
                {maneuverResult && <span role="status" className={`gm-maneuver-result${maneuverTone}`}>{maneuverResult}</span>}
                {maneuver.applyTargets && appliedConditionIds.length > 0 && <StrikeEffectApply key={strikeApplyKey(maneuverRoll?.id, appliedConditionIds)} conditionIds={appliedConditionIds} targets={maneuver.applyTargets} initialOpen={maneuver.initialApplyOpen} />}
            </div>}
        </div>}
    </div>;
}

const CHANGE_LABEL_KEYS: Record<AdjustmentChangeKind, string> = {
    level: 'gm.level', hp: 'gm.hp', ac: 'gm.ac', acNote: 'gm.adjust.acNote', perception: 'gm.perception',
    fortitude: 'gm.fortitude', reflex: 'gm.reflex', will: 'gm.will', skills: 'gm.skills',
    attackBonus: 'gm.adjust.attackBonus', attackDamage: 'gm.adjust.attackDamage', actionText: 'gm.adjust.actionText',
    spellDc: 'gm.adjust.spellDc', spellAttack: 'gm.adjust.spellAttack',
};
const NOTE_KEYS: Record<AdjustmentNote['key'], string> = {
    spells: 'gm.adjust.note.spells', freeSpells: 'gm.adjust.note.freeSpells', hpNote: 'gm.adjust.note.hpNote', attackNoDice: 'gm.adjust.note.attackNoDice',
    sensesNote: 'gm.adjust.note.sensesNote',
};

export interface MonsterAdjustmentBarProps {
    monster: GMMonster;
    /** Salva il risultato come NUOVO mostro del bestiario: l'originale non cambia. */
    onSave: (adjusted: GMMonster) => void;
    /** Solo per i test (nessun DOM per il clic): apre subito l'anteprima. */
    initialKind?: MonsterAdjustment;
    /** La copia di sola resa mostrata dallo statblock (stesso ordine di Colpi e capacità): i nomi dell'anteprima vengono da lì. */
    shownMonster?: GMMonster;
}

/** Testi dell'anteprima in italiano, SOLO a schermo (FL-A2): «DC» → «CD». */
const dcTextIt = (text: string) => text.replace(/\bDC (\d+)/g, 'CD $1');

/** Pulsanti «Élite» / «Debole» con anteprima dei valori prima di confermare (regola ufficiale, `monsterAdjustments.ts`). */
export function MonsterAdjustmentBar({ monster, onSave, initialKind, shownMonster }: MonsterAdjustmentBarProps) {
    const { t, language } = useLanguage();
    const [kind, setKind] = useState<MonsterAdjustment | null>(initialKind ?? null);
    const result = kind ? applyAdjustment(monster, kind) : null;
    const fill = (template: string, values: Record<string, string>) =>
        Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, value), template);
    const kinds: MonsterAdjustment[] = ['elite', 'weak'];
    // CD/attacco degli incantesimi: la voce di lancio si distingue per tradizione e tipo, tradotti come nello statblock
    const changeLabel = (change: AdjustmentChange) => change.castingKind
        ? [change.tradition ? t(`gm.spellcasting.tradition.${change.tradition}`) : '', t(`gm.spellcasting.kind.${change.castingKind}`)].filter(Boolean).join(' ')
        : shownChangeName(change);
    // Nomi di Colpi e capacità dalla copia di resa (un mostro a mano non ne ha: resta il nome salvato); valori tradotti solo in italiano
    function shownChangeName(change: AdjustmentChange): string {
        const label = change.label ?? '';
        if (!shownMonster || !label) return label;
        const list = change.kind === 'actionText' ? [monster.actions, shownMonster.actions] : change.kind === 'attackBonus' || change.kind === 'attackDamage' ? [monster.attacks, shownMonster.attacks] : null;
        if (!list) return label;
        const index = list[0].findIndex(entry => entry.name === label);
        const shown = index >= 0 ? list[1][index] : undefined;
        // La copia di resa tiene il nome italiano in `nameIt` (come lo legge lo statblock), il `name` resta quello salvato (QA g3 f1-5)
        return (language === 'it' && shown?.nameIt) || shown?.name || label;
    }
    const changeValue = (change: AdjustmentChange, value: string | number) => {
        if (language !== 'it' || typeof value !== 'string') return value;
        if (change.kind === 'skills') return monsterSkillsTextIt(value);
        // Gli effetti del Colpo con il nome di una capacità («stunning shock») prendono il nome italiano dalla copia di resa
        if (change.kind === 'attackDamage') return monsterDamageTextIt(value, shownMonster?.actions ?? monster.actions);
        // Danno di una capacità («1d6+4 bludgeoning damage» → «1d6+4 danni contundenti», QA n241 FL10) e CD
        if (change.kind === 'actionText') return dcTextIt(adjustmentFragmentIt(value));
        // Nota della CA («(24 while Dug In)»): stessa resa dello statblock (QA n240 FL2)
        if (change.kind === 'acNote') return monsterAcNoteIt(value, shownMonster?.actions ?? monster.actions);
        return value;
    };
    // Dettaglio delle note (nota dei PF, sensi): in italiano con la resa dello statblock, mai il testo inglese dei dati (QA n240 FL5, «segments»)
    const noteDetail = (note: AdjustmentNote) => {
        const detail = note.detail ?? '';
        if (language !== 'it' || !detail) return detail;
        const own = shownMonster?.actions ?? monster.actions;
        if (note.key === 'hpNote') return monsterHpNoteIt(detail, own);
        if (note.key === 'sensesNote') return convertFeetInItalianText(monsterSensesTextIt(detail, own));
        return detail;
    };
    const refusalText = (reason: AdjustmentRefusal) => t(reason === 'already-adjusted' ? 'gm.adjust.refused.already' : 'gm.adjust.refused.minLevel');
    const shownName = (adjusted: GMMonster) => shownMonsterName(adjusted, language);

    return <div className="gm-adjust">
        <div className="gm-adjust-bar" role="group" aria-label={t('gm.adjust.heading')}>
            <span className="gm-adjust-title">{t('gm.adjust.heading')}</span>
            {kinds.map(option => {
                const refusal = adjustmentRefusal(monster, option);
                return <button key={option} type="button" className={`btn ${kind === option ? 'btn-primary' : 'btn-secondary'}`}
                    aria-pressed={kind === option} disabled={refusal !== null}
                    title={refusal ? refusalText(refusal) : t('gm.adjust.hint')}
                    onClick={() => setKind(kind === option ? null : option)}>
                    {t(`gm.adjust.${option}`)}
                </button>;
            })}
            {kinds.every(option => adjustmentRefusal(monster, option) !== null) && <span className="gm-adjust-refused">
                {refusalText(adjustmentRefusal(monster, 'elite') ?? 'already-adjusted')}
            </span>}
        </div>
        {kind && result && !result.ok && <p className="gm-adjust-refused" role="alert">{refusalText(result.reason)}</p>}
        {kind && result?.ok && <section className="gm-adjust-preview" aria-label={t('gm.adjust.preview')}>
            <h4>{fill(t('gm.adjust.previewTitle'), { kind: t(`gm.adjust.${kind}`), name: shownName(result.monster) })}</h4>
            <p className="gm-creatures-hint">{t('gm.adjust.rule')}</p>
            <table className="gm-adjust-changes">
                <tbody>
                    {result.changes.map((change, index) => <tr key={index}>
                        <th scope="row">{fill(t(CHANGE_LABEL_KEYS[change.kind]), { label: changeLabel(change) })}</th>
                        <td><span className="gm-adjust-from">{changeValue(change, change.from)}</span> → <strong className="gm-adjust-to">{changeValue(change, change.to)}</strong></td>
                    </tr>)}
                </tbody>
            </table>
            {result.notes.length > 0 && <ul className="gm-adjust-notes">
                {result.notes.map((note, index) => <li key={index}>{fill(t(NOTE_KEYS[note.key]), { detail: noteDetail(note) })}</li>)}
            </ul>}
            <div className="gm-adjust-actions">
                <button type="button" className="btn btn-primary" onClick={() => { onSave(result.monster); setKind(null); }}>
                    {fill(t('gm.adjust.confirm'), { name: shownName(result.monster) })}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setKind(null)}>{t('gm.adjust.cancel')}</button>
            </div>
        </section>}
    </div>;
}

export interface GMMonsterStatBlockProps {
    monster: GMMonster;
    onRollInit?: (monster: GMMonster, isSecret: boolean, check: MonsterInitiativeCheck) => void;
    isInInitiative?: boolean;
    currentInit?: number;
    /** Se presente compaiono «Élite» / «Debole»: il risultato arriva qui come mostro nuovo (la pagina decide dove salvarlo). */
    onSaveAdjusted?: (adjusted: GMMonster) => void;
    /** Il mostro originale quando `monster` è una copia di sola resa (tradotta, `localizeMonsterForDisplay`): da lui partono «Élite» /
     * «Debole» e l'iniziativa, perché nulla di tradotto venga salvato o scritto nel tracciato. */
    adjustSource?: GMMonster;
    /** Il mostro i cui nomi (creatura, Colpi, capacità) vanno nelle etichette dei tiri e nel registro di sessione, quando `monster` è una
     * copia di sola resa: stessa forma e stesso ordine di Colpi e capacità. Assente = `monster` (evocati e anteprima). */
    logMonster?: GMMonster;
    /** F6 L5. Conditions of the table combatant this stat block belongs to (`session.monsters[].conditions`). With at least one, the switch «apply the conditions to the rolls» appears. */
    conditions?: readonly ConditionRef[];
    /** Id of the table row the conditions come from: the «ignore the conditions» choice is kept per monster + row. */
    combatantId?: string;
    /** Only for the tests (no DOM to click): the conditions of this monster / row start ignored. */
    initialIgnoreConditions?: boolean;
    /** Solo per i test (nessun DOM per il clic): spiegazione del glossario già aperta per questa voce (slug). */
    initialGlossaryOpen?: string;
    /** F6 L17-9. Bersagli del tracker per «Applica a…» sotto l'esito della manovra; assente fuori da una sessione col GM (nessun pulsante). */
    strikeApplyTargets?: StrikeApplyTargets;
    /** F6 L17-6b. Recharge counters of the bound table row; absent outside a session with a GM, or without a row (archive preview): no «Use» buttons. */
    recharge?: MonsterRechargeLink;
    /** The stat block of a creature owned by a player (summon on the sheet): no «secret GM roll» switch, rolls go out as the player's own (no `monsterId`, creature name as label). */
    ownerRoll?: boolean;
}

/** A single projection of the editable model; never caches a second stat-block copy. */
export function GMMonsterStatBlock({ monster, onRollInit, isInInitiative, currentInit, onSaveAdjusted, adjustSource, logMonster, conditions, combatantId, initialIgnoreConditions, initialGlossaryOpen, strikeApplyTargets, recharge, ownerRoll }: GMMonsterStatBlockProps) {
    const { t, language } = useLanguage();
    useCreatureTexts(); // the description is looked up in the Italian tables at render: draw again when they load
    const dice = useDiceRoller();
    // F6 L5. The conditions of the combatant apply at once; the switch only ignores them. The choice is kept per monster + combatant
    // (and for the browser session), so changing turn or monster does not lose it
    const [ignoredConditions, setIgnoredConditions] = useState<IgnoredConditionScopes>(() =>
        initialIgnoreConditions ? setConditionsIgnored({}, monster.id, combatantId, true) : readIgnoredConditionScopes());
    const [savedRolls, setRolls] = useState<Record<string, Record<string, DiceRoll>>>({});
    const [rollSecret, setRollSecret] = useState(true);
    const [initiativeSkill, setInitiativeSkill] = useState('perception');
    const [openSpell, setOpenSpell] = useState<{ spell: LoadedSpell; rank: number } | null>(null);
    // DC of the last flat check of the creature on screen (the roll itself lives in savedRolls) and the free-DC field
    const [flatDcs, setFlatDcs] = useState<Record<string, number>>({});
    const [freeDc, setFreeDc] = useState('10');
    // F6 L16-8. Open accordions (tools, skills and languages, description); closed by default, remembered between visits
    const [openSections, setOpenSections] = useState(() => readStatSections());
    const toggleSection = (id: StatSectionId) => setOpenSections(prev => {
        const next = { ...prev, [id]: !prev[id] };
        writeStatSections(next);
        return next;
    });

    // F6 L17-6b. «Use» on a recharge die: the wait is written once the 3D dice have stopped (their total is provisional before that)
    const [pendingUse, setPendingUse] = useState<{ roll: DiceRoll; state: RechargeActionState; round: number; onOp: (op: StatsOp) => Promise<unknown>; scope: string } | null>(null);
    const [rechargeError, setRechargeError] = useState(false);
    const rechargeScope = `${monster.id}|${combatantId ?? ''}`;

    // The global result is authoritative after a 3D correction. Keep results per creature.
    const rolls = Object.fromEntries(Object.entries(savedRolls[monster.id] || {}).map(([key, roll]) =>
        // A roll the registry no longer holds (cleared) will not get its 3D result here: its saved value is the final one (never «…» for ever)
        [key, dice.rolls.find(current => current.id === roll.id) || { ...roll, landed: true }]));
    // F6 QF3. The total of a roll with 3D dice is provisional until they stop: «…» in place of the number, the crit marks and the outcome
    const totalOf = (r: DiceRoll) => inlineTotalText(r);
    const finalOf = (r: DiceRoll) => isRollFinal(r);
    const skills = parseMonsterSkills(monster.skills);
    const name = (language === 'it' ? monster.nameIt || monster.name : monster.name || monster.nameIt) || t('gm.unnamed');
    // «2d8 healing Hit Points» è la resa dei testi dell'archivio: un mostro scritto a mano si legge com'è
    const healingShown = (text: string) => (isArchiveCopy(monster) ? showEnglishHealing(text) : text);
    // La descrizione tradotta si cerca solo qui, alla resa: non sta mai sul mostro salvato. Quella scritta dal GM vince
    const description = language === 'it'
        ? monster.descriptionIt || creatureDescriptionIt(monster.description) || healingShown(monster.description ?? '')
        : healingShown(monster.description ?? '') || monster.descriptionIt;
    // Nomi che finiscono nelle etichette dei tiri (e quindi nel registro di sessione): quelli di `logMonster`, se c'è
    const log = logMonster ?? monster;
    const logName = writtenMonsterName(log, language) || t('gm.unnamed');
    // The «X (Élite)» that the app composes itself is not a name the GM wrote: the session gets the English name
    const logNameIt = autoAdjustedName(log) ? '' : log.nameIt;
    // Data stay in feet; the Italian stat block shows metres (5 ft = 1,5 m)
    const distances = (text: string) => (language === 'it' ? convertFeetInItalianText(text) : text);
    // Testi composti dei dati (danno con effetti, sensi, difese, linguaggi, abilita'): in italiano si traducono SOLO a schermo; i dati restano in
    // inglese perche' glossario, tiri e abilita' li leggono cosi'. Termine ignoto = invariato.
    const shown = (translate: (text: string) => string, text: string) => (language === 'it' ? translate(text) : text);

    // The label is also published as parts ("Name: label"): the session log renders the fixed words in the language of whoever reads it
    const roll = (key: string, formula: string, label: string, labelParts: RollLabelPart[], options?: { critical?: boolean; factor?: 2 | 3; undoubledDice?: number; undoubledText?: string; damage?: boolean; deckAttack?: DiceRoll['deckAttack']; deckAttacker?: DiceRoll['deckAttacker'] }) => {
        const fullLabel = `${logName}: ${label}`;
        const nameParts = nameLabelParts(log.name, logNameIt, logName);
        // A critical hit rolls the damage as usual and doubles the total (the roll keeps the original formula)
        const base = options?.critical ? criticalRoller(dice, options.undoubledDice ?? 0, options.factor ?? 2, options.undoubledText ?? '') : dice;
        // Damage rolls are marked explicitly (`damage: true`): the roll window and the session chat show the damage type of the label as an icon. Never recharge, checks or initiative.
        // `deckAttack` (attack rolls of the Strikes only): the rows of the critical decks; it stays in the dice window, never in the session log.
        const parts: RollLabelPart[] = [...nameParts, { s: ': ' }, ...labelParts];
        // La finestra dei dadi di questo dispositivo scrive nome e Colpo nella lingua del GM (come il registro per chi legge, `localizeMonsterRoll`);
        // alla sessione va sempre il nome salvato. Un mostro creato a mano non si traduce. `displayLabel` solo se la resa cambia qualcosa.
        const pending = { label: fullLabel, labelParts: parts, monsterId: log.id, monsterName: logName };
        const localized = localizeMonsterRoll(pending, language, isArchiveCopy(log) ? undefined : new Set([log.id]));
        const displayLabel = localized === pending ? '' : renderRollLabel(localized.labelParts, t, language);
        const marks = { ...(options?.damage ? { damage: true as const } : {}), ...(options?.deckAttack ? { deckAttack: options.deckAttack } : {}), ...(options?.deckAttacker ? { deckAttacker: options.deckAttacker } : {}), ...(displayLabel && displayLabel !== fullLabel ? { displayLabel } : {}) };
        const roller = Object.keys(marks).length > 0 ? { ...base, rollDiceWithResults: (f: string, l?: string) => ({ ...base.rollDiceWithResults(f, l), ...marks }) } : base;
        // ownerRoll: the player's own creature (summon): a player's roll, never a secret GM roll, without `monsterId` (the session drops those for non-GMs)
        const result = ownerRoll
            ? rollOwnerCreature(roller, formula, fullLabel, parts)
            : rollSessionMonster(roller, log, logName, formula, fullLabel, rollSecret, undefined, parts);
        setRolls(prev => ({ ...prev, [monster.id]: { ...prev[monster.id], [key]: result } }));
        return result;
    };
    // F6 L17-6b. Recharge rows: only with a bound table row of a session with a GM (`recharge`). A failed write (offline) is shown, never swallowed.
    const rechargeStates = recharge && combatantId ? rechargeActionStates(monster.actions, recharge.cooldowns) : [];
    const [writingRecharge, setWritingRecharge] = useState(false);
    const runRechargeOps = (ops: readonly (StatsOp | null)[], write: ((op: StatsOp) => Promise<unknown>) | undefined = recharge?.onOp) => {
        const list = ops.filter((op): op is StatsOp => op !== null);
        if (!write || list.length === 0) return;
        setRechargeError(false);
        setWritingRecharge(true);
        void list.reduce<Promise<unknown>>((chain, op) => chain.then(() => write(op)), Promise.resolve())
            .catch(() => setRechargeError(true))
            .finally(() => setWritingRecharge(false));
    };
    const startRechargeAction = (state: RechargeActionState) => {
        if (!recharge || !state.canUse) return;
        if (state.mode === 'roll' && state.formula) {
            const result = roll(`recharge-${state.name}`, state.formula, `${state.name} - ${t('gm.recharge.rollLabel')}`, [{ s: `${state.name} - ` }, { k: 'gm.recharge.rollLabel' }]);
            // Everything the write needs is captured NOW: if the stat block moves to another combatant while the dice roll, the use still goes to this one
            setPendingUse({ roll: result, state, round: recharge.round, onOp: recharge.onOp, scope: rechargeScope });
            return;
        }
        runRechargeOps([startActionOp(state, recharge.round)]);
    };
    const pendingHere = pendingUse && pendingUse.scope === rechargeScope ? pendingUse : null;
    // The roll is looked up by id in the registry (not in this creature's saved rolls): it lands even after the stat block changed creature
    const pendingLive = pendingUse ? dice.rolls.find(current => current.id === pendingUse.roll.id) || { ...pendingUse.roll, landed: true } : undefined;
    const pendingFinal = isRollFinal(pendingLive);
    const pendingTotal = pendingLive?.total;
    useEffect(() => {
        if (!pendingUse || !pendingFinal) return;
        const { state, round, onOp } = pendingUse;
        const op = pendingTotal !== undefined ? startActionOp(state, round, pendingTotal) : null;
        setPendingUse(null);
        // A total that gives no wait is a failure to save, never silence
        if (op) runRechargeOps([op], onOp); else setRechargeError(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the pending roll lands; the helpers are re-created every render
    }, [pendingUse, pendingFinal, pendingTotal]);

    // Every occurrence of a placeholder is replaced (a template may repeat one)
    const fill = (template: string, values: Record<string, string | number>) =>
        Object.entries(values).reduce((text, [key, value]) => text.split(`{${key}}`).join(String(value)), template);

    // Flat check: plain d20 against a DC; the outcome is computed from the live total, so a correction by the 3D dice updates it
    const rollFlatCheck = (dc: number) => {
        roll('flat', '1d20', `${t('gm.flatCheckLabel')}${dc}`, [{ k: 'gm.flatCheckLabel' }, { s: String(dc) }]);
        setFlatDcs(prev => ({ ...prev, [monster.id]: dc }));
    };
    const flatRoll = rolls['flat'];
    const flatDc = flatDcs[monster.id];
    const freeDcValid = /^\d{1,2}$/.test(freeDc.trim()) && Number(freeDc) >= 1;
    // No outcome while the 3D dice are still in the air: the natural d20 of the register is provisional until then
    const flatNatural = flatRoll && flatDc !== undefined && isRollFinal(flatRoll) ? flatCheckNatural(flatRoll) : null;

    // F6 L5. The printed number stays in the title; with the switch on, the button shows the lowered one and the log line says why
    const hasConditions = (conditions?.length ?? 0) > 0;
    const applyConditions = isConditionSwitchOn(ignoredConditions, monster.id, combatantId);
    const conditionsOn = hasConditions && applyConditions;
    const adjust = (input: MonsterRollInput, printed?: string) => {
        const result = monsterRollBonus(input, conditions, conditionsOn);
        const note = conditionRollNote(result, conditions);
        const lowered = result.applied.length > 0;
        const names = result.applied.map(id => renderRollLabel([conditionLabelPart((conditions ?? []).find(c => c.id === id) ?? { id })], t, language)).join(', ');
        return {
            ...result, note, noteText: renderRollLabel(note, t, language),
            title: lowered ? fill(t('gm.conditionsApplyTitle'), { printed: printed ?? (input.kind === 'ac' || input.kind === 'spellDc' ? String(input.bonus) : signed(input.bonus)), names, penalty: result.penalty }) : undefined,
        };
    };
    const perceptionRoll = adjust({ bonus: monster.perception, kind: 'perception' });
    const acRoll = adjust({ bonus: monster.ac, kind: 'ac' });
    // Initiative rolled from the stat block uses the lowered bonus (Perception or the chosen skill) and says why in the log
    const initiativeChecks = [
        { skill: 'perception', label: t('gm.perception'), adjusted: perceptionRoll },
        ...skills.flatMap(({ check }) => check ? [{ skill: check.name, label: check.name, adjusted: adjust({ bonus: check.bonus, kind: 'skill' as const, ability: monsterSkillAbility(check.name) }) }] : []),
    ].map(({ skill, label, adjusted }) => ({ skill, label, bonus: adjusted.bonus, note: adjusted.note }));
    const initiativeCheck = initiativeChecks.find(check => check.skill === initiativeSkill) || initiativeChecks[0];
    const conditionNames = (conditions ?? []).map(condition => renderRollLabel([conditionLabelPart(condition)], t, language)).join(', ');

    // F6 L16-8. Order of the stat block: sticky strip (name, level, AC, HP, saves), Strikes and Actions right under it, then senses and defenses,
    // then three accordions (tools, skills and languages, description). Each block below is built once and placed in the return at the bottom.
    const rollModeButton = (
        <button
            type="button"
            className={`btn ${rollSecret ? 'btn-secondary' : 'btn-primary'} gm-roll-mode`}
            onClick={() => setRollSecret(!rollSecret)}
            title={t('gm.rollModeDesc')}
        >
            {rollSecret ? <><Icon name="lock" /> {t('gm.rollSecret')}</> : <><Icon name="megaphone" /> {t('gm.rollPublic')}</>}
        </button>
    );
    const traitsAndSource = (
        <div className="gm-stat-meta">
            <div className="gm-stat-traits">
                {monster.rarity && <span className="gm-trait-badge rarity">{t(`gm.${monster.rarity}`)}</span>}
                {monster.size && <span className="gm-trait-badge size">{t(`gm.${monster.size}`)}</span>}
                {monsterTraitLabels(monster.traits, language, t).map((label, idx) => (
                    <span key={idx} className="gm-trait-badge">{label}</span>
                ))}
            </div>
            {monster.source && <p className="gm-stat-source">{t('gm.archive.source')}: {monster.source}</p>}
        </div>
    );

    const conditionSwitchBlock = (<>
        {hasConditions && <div className="gm-condition-apply">
            <label>
                <input type="checkbox" checked={applyConditions} onChange={event => {
                    const next = setConditionsIgnored(ignoredConditions, monster.id, combatantId, !event.target.checked);
                    setIgnoredConditions(next);
                    writeIgnoredConditionScopes(next);
                }} />
                <span>{t('gm.conditionsApply')}</span>
            </label>
            <span className="gm-condition-apply-list">{conditionNames}</span>
            <small className="gm-condition-apply-hint">{t('gm.conditionsApplyHint')}</small>
        </div>}
    </>);

    const adjustBlock = onSaveAdjusted && <MonsterAdjustmentBar key={monster.id} monster={adjustSource ?? monster} shownMonster={adjustSource ? monster : undefined} onSave={onSaveAdjusted} />;

    // Quick initiative buttons
    const initiativeBlock = (<>
        {onRollInit && (
            <div style={{ display: 'flex', gap: '8px', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', marginBottom: '14px', alignItems: 'center', flexWrap: 'wrap', border: '1px solid rgba(255,255,255,0.04)' }}>
                <label className="gm-init-label">
                    {t('gm.sessionInitiative')}:
                    <select aria-label={t('gm.monsterInitiativeCheck')} value={initiativeCheck.skill} onChange={event => setInitiativeSkill(event.target.value)}>
                        {initiativeChecks.map(check => <option key={check.skill} value={check.skill}>{language === 'it' ? monsterSkillNameIt(check.label) : check.label} {signed(check.bonus)}</option>)}
                    </select>
                </label>
                <button
                    type="button"
                    className="btn btn-secondary gm-init-btn"
                    onClick={() => onRollInit(adjustSource ?? monster, false, initiativeCheck)}
                >
                    <Icon name="dice-d20" /> {t('gm.sessionRollPublic')}
                </button>
                <button
                    type="button"
                    className="btn btn-secondary gm-init-btn"
                    onClick={() => onRollInit(adjustSource ?? monster, true, initiativeCheck)}
                >
                    <Icon name="lock" /> {t('gm.sessionSecret')}
                </button>
                {isInInitiative && (
                    <span className="gm-init-in-table">
                        <Icon name="check" /> {t('gm.sessionInTable')}: <strong style={{ color: '#f6c968' }}>{currentInit}</strong>
                    </span>
                )}
            </div>
        )}
    </>);

    // Perception & senses
    const perceptionBlock = (
        <div className="gm-stat-perception">
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#d1d5db' }}>{t('gm.perception')}:</span>
            <button
                type="button"
                className="btn btn-secondary gm-perception-btn"
                title={perceptionRoll.title}
                onClick={() => roll('perception', `1d20${signed(perceptionRoll.bonus)}`, `${t('gm.perception')}${perceptionRoll.noteText}`, [{ k: 'gm.perception' }, ...perceptionRoll.note])}
            >
                <Icon name="dice-d20" /> {signed(perceptionRoll.bonus)}
            </button>
            {rolls['perception'] && (
                <span style={{ fontSize: '0.82rem', color: '#10b981', fontWeight: 700 }}>
                    = {totalOf(rolls['perception'])}
                    {finalOf(rolls['perception']) && rolls['perception'].isCritSuccess && <span style={{ color: '#34d399', marginLeft: '4px' }}>· {t('gm.rollCritMark')}</span>}
                    {finalOf(rolls['perception']) && rolls['perception'].isCritFailure && <span style={{ color: '#f87171', marginLeft: '4px' }}>· {t('gm.rollFumbleMark')}</span>}
                </span>
            )}
            {monster.senses && <span style={{ fontSize: '0.82rem', color: '#9ca3af' }}>{flattenParentheses(`(${distances(shown(text => monsterSensesTextIt(text, monster.actions), monster.senses))})`)}</span>}
        </div>
    );

    const languagesBlock = monster.languages && (
        <p style={{ margin: '4px 0 8px 0', fontSize: '0.82rem', color: '#9ca3af' }}>
            <strong style={{ color: '#d1d5db' }}>{t('gm.languages')}:</strong> {distances(shown(text => monsterLanguagesTextIt(text, monster.actions), monster.languages))}
        </p>
    );

    const skillsBlock = (<>
        {monster.skills && (
            <div style={{ margin: '4px 0 10px 0', fontSize: '0.82rem', color: '#9ca3af' }}>
                <strong style={{ color: '#d1d5db' }}>{t('gm.skills')}:</strong> {shown(monsterSkillsTextIt, monster.skills)}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {skills.map(({ check }, index) => {
                        if (!check) return null;
                        const skillRoll = adjust({ bonus: check.bonus, kind: 'skill', ability: monsterSkillAbility(check.name) });
                        return <span key={index} className="gm-skill-roll">
                            <button type="button" className="btn btn-secondary gm-skill-btn" title={skillRoll.title ?? shown(monsterSkillsTextIt, check.text)}
                                onClick={() => roll(`skill-${index}`, `1d20${signed(skillRoll.bonus)}`, `${shown(monsterSkillNameIt, check.name)}${skillRoll.noteText}`, [{ en: check.name, it: monsterSkillNameIt(check.name) }, ...skillRoll.note])}>
                                {shown(monsterSkillNameIt, check.name)} {signed(skillRoll.bonus)}
                            </button>
                            {rolls[`skill-${index}`] && <> = {totalOf(rolls[`skill-${index}`])}</>}
                        </span>;
                    })}
                </div>
                <small className="gm-skills-hint">{t('gm.monsterSkillsHint')}</small>
            </div>
        )}
    </>);

    // Flat check: plain d20 against a DC (5 concealed target, 11 hidden target, or a free DC)
    const flatCheckBlock = (
        <div className="gm-flat-check" role="group" aria-label={t('gm.flatCheckHeading')}>
            <span className="gm-flat-check-title">{t('gm.flatCheckHeading')}</span>
            {[5, 11].map(dc => <button key={dc} type="button" className="btn btn-secondary" onClick={() => rollFlatCheck(dc)}>
                <Icon name="dice-d20" /> {fill(t('gm.flatCheckDc'), { dc })}
            </button>)}
            <label className="gm-flat-check-free">
                <span>{t('gm.flatCheckFreeDc')}</span>
                <input type="number" min={1} max={99} step={1} value={freeDc} onChange={event => setFreeDc(event.target.value)} />
            </label>
            <button type="button" className="btn btn-secondary" disabled={!freeDcValid} onClick={() => rollFlatCheck(Number(freeDc))}>
                <Icon name="dice-d20" /> {t('gm.flatCheckRoll')}
            </button>
            {flatRoll && flatDc !== undefined && flatNatural === null && <span role="status" className="gm-flat-check-result">{PENDING_RESULT_MARK}</span>}
            {flatRoll && flatDc !== undefined && flatNatural !== null && <span role="status"
                className={`gm-flat-check-result ${flatCheckSucceeds(flatNatural, flatDc) ? 'is-success' : 'is-failure'}`}>
                {fill(t('gm.flatCheckResult'), {
                    natural: flatNatural, dc: flatDc,
                    outcome: t(flatCheckSucceeds(flatNatural, flatDc) ? 'gm.flatCheckSuccess' : 'gm.flatCheckFailure'),
                })}
            </span>}
            <small className="gm-flat-check-hint">{t('gm.flatCheckHint')}</small>
        </div>
    );

    // Ability scores grid
    const abilityScoresBlock = (
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
            gap: '4px',
            background: 'rgba(0,0,0,0.25)',
            padding: '8px',
            borderRadius: '6px',
            marginBottom: '14px',
            textAlign: 'center'
        }}>
            {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(key => (
                <div key={key}>
                    <div className="gm-ability-label">{t(`gm.${key}`)}</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f3f4f6' }}>{signed(monster[key])}</div>
                </div>
            ))}
        </div>
    );

    // AC and HP for the sticky strip: the notes (shed scales, thresholds...) are long, they go to the senses and defenses block
    const acHpTiles = (<>
        <div className="gm-stat-tile">
            <span className="label">{t('gm.ac')}</span>
            <span className="val" style={{ color: '#93c5fd' }} title={acRoll.title}>{acRoll.bonus}</span>
        </div>
        <div className="gm-stat-tile">
            <span className="label">{t('gm.hp')}</span>
            <span className="val" style={{ color: '#34d399' }}>{monster.hp}</span>
        </div>
    </>);

    // Speed, hardness and the AC / HP notes
    const speedBlock = (<>
        {(monster.acNote || monster.hpNote) && <div className="gm-stat-defense-notes">
            {monster.acNote && <span className="gm-stat-note"><strong>{t('gm.ac')}:</strong> {shown(text => monsterAcNoteIt(text, monster.actions), monster.acNote)}</span>}
            {monster.hpNote && <span className="gm-stat-note"><strong>{t('gm.hp')}:</strong> {shown(text => monsterHpNoteIt(text, monster.actions), tidyStatNote(monster.hpNote, monster.hp))}</span>}
        </div>}
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))',
            gap: '8px',
            marginBottom: '14px'
        }}>
            {monster.hardness ? (
                <div className="gm-stat-tile">
                    <span className="label">{t('gm.hardness')}</span>
                    <span className="val">{monster.hardness}</span>
                </div>
            ) : null}
            <div className="gm-stat-tile">
                <span className="label">{t('gm.speedLine')}</span>
                <span className="val gm-stat-speeds">{distances(shown(text => monsterSpeedsTextIt(text, monster.actions), monster.speeds || '25 ft'))}</span>
            </div>
        </div>
    </>);

    // Saving throws with quick roll (in the sticky strip)
    const savesBlock = (<>
        {(['fortitude', 'reflex', 'will'] as const).map(key => {
            const res = rolls[key];
            const saveRoll = adjust({ bonus: monster[key], kind: key });
            return (
                <button
                    key={key}
                    type="button"
                    className={`gm-save-button${res ? ' is-rolled' : ''}`}
                    title={saveRoll.title}
                    onClick={() => roll(key, `1d20${signed(saveRoll.bonus)}`, `${t(`gm.${key}`)}${saveRoll.noteText}`, [{ k: `gm.${key}` }, ...saveRoll.note])}
                >
                    <div className="gm-save-label">
                        {t(`gm.${key}`)}
                    </div>
                    <div className="gm-save-bonus">
                        {signed(saveRoll.bonus)}
                    </div>
                    {res && (
                        <div className={`gm-save-total ${finalOf(res) && res.isCritSuccess ? 'is-crit' : finalOf(res) && res.isCritFailure ? 'is-fumble' : ''}`}>
                            = {totalOf(res)}
                        </div>
                    )}
                </button>
            );
        })}
    </>);

    // Save note, immunities, weaknesses, resistances
    const saveNoteBlock = (<>
        {monster.saveNote && <p className="gm-stat-note gm-stat-save-note">{shown(text => monsterSaveNoteIt(text, monster.actions), monster.saveNote)}</p>}

        {/* Immunities, Weaknesses, Resistances */}
        {(['immunities', 'weaknesses', 'resistances'] as const).some(k => Boolean(monster[k])) && (
            <div style={{ fontSize: '0.82rem', background: 'rgba(0,0,0,0.2)', padding: '8px 10px', borderRadius: '6px', marginBottom: '14px' }}>
                {monster.immunities && <p style={{ margin: '2px 0' }}><strong style={{ color: '#d1d5db' }}>{t('gm.immunities')}:</strong> {shown(text => monsterDefenseTextIt(text, monster.actions), monster.immunities)}</p>}
                {monster.weaknesses && <p style={{ margin: '2px 0' }}><strong style={{ color: '#f87171' }}>{t('gm.weaknesses')}:</strong> {shown(text => monsterDefenseTextIt(text, monster.actions), monster.weaknesses)}</p>}
                {monster.resistances && <p style={{ margin: '2px 0' }}><strong style={{ color: '#60a5fa' }}>{t('gm.resistances')}:</strong> {shown(text => monsterDefenseTextIt(text, monster.actions), monster.resistances)}</p>}
            </div>
        )}
    </>);

    // CD per Sfuggire alle prese del mostro = la sua CD di Atletica
    // La CD cala con le condizioni come ogni prova di Atletica (spaventato 2: +9 diventa +7, CD 17); interruttore spento = CD stampata
    const printedAthletics = athleticsBonusFromSkills(monster.skills);
    const athletics = printedAthletics === null ? null : adjust({ bonus: printedAthletics, kind: 'skill', ability: monsterSkillAbility('athletics') });
    const escapeDc = athletics === null ? null : 10 + athletics.bonus;
    // L17-8. La manovra dopo il Colpo (Afferrare, Sgambettare...) è una prova di Atletica a sé: niente penalità per attacchi multipli, solo le condizioni
    const maneuverFor = (attackIndex: number, attackName: string, attackNameParts: RollLabelPart[]): ManeuverControls => maneuverControls({
        attackIndex, attackName, attackNameParts, athletics, rolls, roll, language, athleticsLabel: t('gm.maneuver.athletics'), applyTargets: strikeApplyTargets,
    });
    // In italiano solo il nome della manovra, senza l'inglese tra parentesi («Afferrare», non «Afferrare (Grab)»; QA n240 FL12)
    const effectLabel = (entry: GlossaryEntry) => language === 'it' && entry.strike ? entry.strike.nameIt : entry.name;

    // Strikes
    const attacksBlock = (<>
        {monster.attacks.length > 0 && (
            <div style={{ marginBottom: '14px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#f6c968', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <Icon name="swords" /> {t('gm.attacks')}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {monster.attacks.map((attack, index) => {
                        // The Italian name is only shown: the English one stays the key for the glossary and the session log (en/it pair)
                        const shownAttackName = (language === 'it' && attack.nameIt) || attack.name || t('gm.attackName');
                        // In the roll labels (and so in the session log) the Strike keeps the name of `logMonster`
                        const logAttack = log.attacks[index] ?? attack;
                        const attackName = (language === 'it' && logAttack.nameIt) || logAttack.name || t('gm.attackName');
                        const attackNameParts = nameLabelParts(logAttack.name, logAttack.nameIt, attackName);
                        const shownDamage = shown(text => monsterDamageTextIt(text, monster.actions), attack.damage);
                        const strikeEffects = parseAttackEffects(attack.damage);
                        // The first hit never adds persistent or splash damage: those have their own roll
                        const damageRolls = attackDamageRolls(attack.damage);
                        // Type of the first hit (the stat block writes it in English): appended to the label of the damage roll in parentheses, so the roll window and the chat show it as an icon
                        const typeSlug = attack.damage.toLowerCase().match(/\b(bludgeoning|piercing|slashing|fire|cold|electricity|acid|sonic|force|vitality|void|spirit|mental|poison|bleed)\b/)?.[1];
                        const typeSuffix = (lang: string) => (typeSlug ? ` (${localizeSpellDamage(typeSlug, lang)})` : '');
                        const typeParts: RollLabelPart[] = typeSlug ? [{ s: ' (' }, { en: typeSlug, it: localizeSpellDamage(typeSlug, 'it') }, { s: ')' }] : [];
                        // Enfeebled lowers Strength-based damage rolls (melee and thrown Strikes, not a bow): the penalty is a flat term of the first hit, doubled by a critical hit
                        const damageAdjust = adjust({ bonus: 0, kind: 'damage', ability: monsterDamageAbility(attack.traits) }, damageRolls.initial);
                        const damageFormula = damageRolls.initial && damageAdjust.penalty !== 0 ? `${damageRolls.initial}${damageAdjust.penalty}` : damageRolls.initial;
                        const extraRolls = [
                            { key: 'persistent', formula: damageRolls.persistent, labelKey: 'gm.rollPersistent' },
                            { key: 'splash', formula: damageRolls.splash, labelKey: 'gm.rollSplash' },
                        ].filter(extra => extra.formula);
                        // The condition penalty lowers the attack bonus first; the multiple attack penalty then comes on top of it
                        const attackRoll = adjust({ bonus: attack.bonus, kind: 'attack', ability: monsterAttackAbility(attack.traits) });
                        const attackBonusList = attackBonuses(attackRoll.bonus, { agile: isAgileAttack(attack.traits) });
                        const damageRoll = rolls[`damage-${index}`];
                        const damageCritRoll = rolls[`damage-${index}-crit`];
                        const damageTripleRoll = rolls[`damage-${index}-triple`];
                        // Deadly / fatal: the critical hit adds one die of that size after the doubling (fatal also resizes the Strike's dice)
                        const critical = criticalDamage(damageFormula, attack.traits);
                        const critTraitKey = critical.trait ? `gm.critTrait.${critical.trait.kind}` : '';
                        const critTraitLabel = critTraitKey ? t(critTraitKey) : '';
                        const critTraitText = critical.trait ? ` · ${critTraitLabel} ${critical.trait.dice}` : '';
                        // Same sentence in the title (hover) and inline (touch has no hover)
                        const critTraitHint = critical.trait
                            ? [fill(t('gm.rollCriticalTraitHint'), { trait: critTraitLabel, dice: critical.trait.dice, extra: critical.extra }),
                                critical.trait.kind === 'fatal' ? fill(t('gm.rollCriticalFatalNote'), { die: critical.trait.die }) : ''].filter(Boolean).join(' ')
                            : '';
                        const tripleTraitHint = critical.trait
                            ? [fill(t('gm.rollTripleTraitHint'), { trait: critTraitLabel, dice: critical.trait.dice, extra: critical.extra }),
                                critical.trait.kind === 'fatal' ? fill(t('gm.rollCriticalFatalNote'), { die: critical.trait.die }) : ''].filter(Boolean).join(' ')
                            : '';

                        return (
                            <div key={index} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '6px', padding: '8px 10px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f3f4f6' }}>
                                        {shownAttackName} <span style={{ color: '#93c5fd' }} title={attackRoll.title}>{signed(attackRoll.bonus)}</span>
                                        {monsterTraitLabels(attack.traits, language, t).length > 0 && <span className="gm-attack-traits"> ({monsterTraitLabels(attack.traits, language, t).join(', ')})</span>}
                                    </div>
                                    <div className="gm-attack-damage">
                                        <span title={shownDamage || undefined}><DamageFormula text={shownDamage || '—'} language={language} /></span>
                                        {damageAdjust.penalty !== 0 && <span title={damageAdjust.title}> {damageAdjust.penalty}</span>}
                                    </div>
                                </div>
                                {strikeEffects.length > 0 && <GlossaryChips className="gm-glossary-strike" escapeDc={escapeDc} initialOpen={initialGlossaryOpen} maneuver={maneuverFor(index, attackName, attackNameParts)}
                                    items={strikeEffects.map(effect => ({ entry: effect.entry, label: effectLabel(effect.entry), token: effect.token }))} />}

                                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <span className="gm-attack-roll" role="group" aria-label={t('gm.rollAttack')} title={t('gm.attackPenaltyHint')}>
                                        <Icon name="target" /> <span className="gm-attack-roll-label">{t('gm.rollAttack')}</span>
                                        {attackBonusList.map((bonus, nth) => {
                                            const nthLabel = t(`gm.attackNth${nth + 1}`);
                                            const result = rolls[`attack-${index}-${nth}`];
                                            return <span key={nth} className="gm-attack-roll-step">
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary"
                                                    title={[fill(t('gm.attackNthTitle'), { n: nthLabel, bonus: signed(bonus) }), attackRoll.title].filter(Boolean).join(' · ')}
                                                    aria-label={`${t('gm.rollAttack')}: ${nthLabel} ${signed(bonus)}`}
                                                    onClick={() => roll(`attack-${index}-${nth}`, `1d20${signed(bonus)}`, `${attackName} - ${t('gm.rollAttack')} (${nthLabel})${attackRoll.noteText}`,
                                                        [...attackNameParts, { s: ' - ' }, { k: 'gm.rollAttack' }, { s: ' (' }, { k: `gm.attackNth${nth + 1}` }, { s: ')' }, ...attackRoll.note],
                                                        { deckAttack: monsterColumns(typeSlug ?? '', attack.traits), deckAttacker: creatureDeckAttacker(monster.level) })}
                                                >
                                                    {signed(bonus)}
                                                </button>
                                                {result && <span className={`gm-attack-roll-total ${finalOf(result) && result.isCritSuccess ? 'is-crit' : finalOf(result) && result.isCritFailure ? 'is-fumble' : ''}`}> = {totalOf(result)}</span>}
                                            </span>;
                                        })}
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-secondary gm-damage-button"
                                        disabled={!/^\d+d\d+/.test(damageFormula)}
                                        onClick={() => roll(`damage-${index}`, damageFormula, `${attackName} - ${t('gm.rollDamage')}${typeSuffix(language)}${damageAdjust.noteText}`, [...attackNameParts, { s: ' - ' }, { k: 'gm.rollDamage' }, ...typeParts, ...damageAdjust.note], { damage: true })}
                                    >
                                        <Icon name="explosion" /> {t('gm.rollDamage')}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-secondary gm-crit-button"
                                        disabled={!/^\d+d\d+/.test(damageFormula)}
                                        title={critical.trait ? [t('gm.rollCriticalHint'), critTraitHint].filter(Boolean).join(' ') : t('gm.rollCriticalHint')}
                                        onClick={() => roll(`damage-${index}-crit`, critical.formula, `${attackName} - ${t('gm.rollCriticalDamage')}${typeSuffix(language)}${critTraitText}${damageAdjust.noteText}`,
                                            [...attackNameParts, { s: ' - ' }, { k: 'gm.rollCriticalDamage' }, ...typeParts, ...(critical.trait ? [{ s: ' · ' }, { k: critTraitKey }, { s: ` ${critical.trait.dice}` }] : []), ...damageAdjust.note],
                                            { critical: true, undoubledDice: critical.extra ? 1 : 0, undoubledText: critical.extra ? `+${critical.extra}` : '', damage: true })}
                                    >
                                        <Icon name="explosion" /> {t('gm.rollCritical')}
                                    </button>
                                    {critical.trait && <span className="gm-crit-note">{critTraitHint}</span>}
                                    <button
                                        type="button"
                                        className="btn btn-secondary gm-crit-button gm-triple-button"
                                        disabled={!/^\d+d\d+/.test(damageFormula)}
                                        title={critical.trait ? [t('gm.rollTripleHint'), tripleTraitHint].filter(Boolean).join(' ') : t('gm.rollTripleHint')}
                                        onClick={() => roll(`damage-${index}-triple`, critical.formula, `${attackName} - ${t('gm.rollTripleDamage')}${typeSuffix(language)}${critTraitText}${damageAdjust.noteText}`,
                                            [...attackNameParts, { s: ' - ' }, { k: 'gm.rollTripleDamage' }, ...typeParts, ...(critical.trait ? [{ s: ' · ' }, { k: critTraitKey }, { s: ` ${critical.trait.dice}` }] : []), ...damageAdjust.note],
                                            { critical: true, factor: 3, undoubledDice: critical.extra ? 1 : 0, undoubledText: critical.extra ? `+${critical.extra}` : '', damage: true })}
                                    >
                                        <Icon name="explosion" /> {t('gm.rollTriple')}
                                    </button>
                                    {critical.trait && <span className="gm-crit-note gm-triple-note">{tripleTraitHint}</span>}
                                    {extraRolls.map(extra => (
                                        <span key={extra.key}>
                                            <button
                                                type="button"
                                                className="btn btn-secondary gm-damage-button"
                                                title={extra.key === 'splash' ? t('gm.splashNotDoubled') : undefined}
                                                onClick={() => roll(`damage-${index}-${extra.key}`, extra.formula, `${attackName} - ${t(extra.labelKey)}`, [...attackNameParts, { s: ' - ' }, { k: extra.labelKey }], { damage: true })}
                                            >
                                                <Icon name="explosion" /> {t(extra.labelKey)}
                                            </button>
                                            {extra.key === 'persistent' && <button
                                                type="button"
                                                className="btn btn-secondary gm-crit-button gm-crit-button-inline"
                                                title={t('gm.rollCriticalHint')}
                                                onClick={() => roll(`damage-${index}-persistent-crit`, extra.formula, `${attackName} - ${t('gm.rollCriticalPersistent')}`, [...attackNameParts, { s: ' - ' }, { k: 'gm.rollCriticalPersistent' }], { critical: true, damage: true })}
                                            >
                                                {t('gm.rollCritical')}
                                            </button>}
                                            {extra.key === 'persistent' && <button
                                                type="button"
                                                className="btn btn-secondary gm-crit-button gm-crit-button-inline gm-triple-button"
                                                title={t('gm.rollTripleHint')}
                                                onClick={() => roll(`damage-${index}-persistent-triple`, extra.formula, `${attackName} - ${t('gm.rollTriplePersistent')}`, [...attackNameParts, { s: ' - ' }, { k: 'gm.rollTriplePersistent' }], { critical: true, factor: 3, damage: true })}
                                            >
                                                {t('gm.rollTriple')}
                                            </button>}
                                            {rolls[`damage-${index}-${extra.key}`] && <> = {totalOf(rolls[`damage-${index}-${extra.key}`])}</>}
                                            {extra.key === 'persistent' && rolls[`damage-${index}-persistent-crit`] && <> · {fill(t('gm.criticalResult'), { total: totalOf(rolls[`damage-${index}-persistent-crit`]) })}</>}
                                            {extra.key === 'persistent' && rolls[`damage-${index}-persistent-triple`] && <> · {fill(t('gm.tripleResult'), { total: totalOf(rolls[`damage-${index}-persistent-triple`]) })}</>}
                                        </span>
                                    ))}

                                    {damageRoll && (
                                        <span className="gm-damage-total">
                                            {t('gm.rollDamageResult')}: {totalOf(damageRoll)}
                                        </span>
                                    )}
                                    {damageCritRoll && (
                                        <span className="gm-crit-total">
                                            {fill(t('gm.criticalResult'), { total: totalOf(damageCritRoll) })}
                                        </span>
                                    )}
                                    {damageTripleRoll && (
                                        <span className="gm-crit-total">
                                            {fill(t('gm.tripleResult'), { total: totalOf(damageTripleRoll) })}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        )}
    </>);

    // Spellstrike and similar abilities tie the spell to the creature's attack roll: no attack → save Remaster swaps there (list and text)
    const usesSpellAttack = creatureUsesSpellAttack(monster.actions);

    // Actions & abilities
    const actionsBlock = (<>
        {monster.actions.length > 0 && (
            <div style={{ marginBottom: '14px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#f6c968', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <Icon name="lightning" /> {t('gm.actions')}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {monster.actions.map((action, index) => {
                        const glossaryEntry = findGlossaryEntry(action.name);
                        // Recognition (glossary, recharge) keeps using the English name; only the shown text is Italian
                        const shownActionName = (language === 'it' && action.nameIt) || action.name || t('gm.actionName');
                        const logAction = log.actions[index] ?? action;
                        const logActionName = (language === 'it' && logAction.nameIt) || logAction.name || t('gm.actionName');
                        const actionNameParts = nameLabelParts(logAction.name, logAction.nameIt, logActionName);
                        const costLabel = <span className="gm-action-cost">· {t(`gm.${action.cost}`)}</span>;
                        const shownText = action.text && stripTrailingAbilityName((language === 'it' && action.textIt) || healingShown(withoutEnglishAlignmentTraits(remasterSpellNamesInEnglishText(action.text, { usesSpellAttack, spellcasting: monster.spellcasting }))), [action.nameIt, action.name]);
                        return (
                        <div key={index} style={{ background: 'rgba(255,255,255,0.02)', padding: '6px 8px', borderRadius: '4px', borderLeft: '2px solid rgba(212,154,55,0.4)' }}>
                            {glossaryEntry
                                ? <GlossaryChips className="gm-glossary-action" escapeDc={escapeDc} initialOpen={initialGlossaryOpen} items={[{ entry: glossaryEntry, label: shownActionName }]} trailing={costLabel} statedCostKey={`gm.${action.cost}`} />
                                : <div className="gm-action-name">
                                    {shownActionName} {costLabel}
                                </div>}
                            {shownText && <p className="gm-action-text">
                                {splitTextWithDice(shownText).map((segment, segmentIndex) => {
                                    if ('text' in segment) return <Fragment key={segmentIndex}>{segment.text}</Fragment>;
                                    const actionName = logActionName;
                                    const key = `action-${index}-${segmentIndex}`;
                                    return <Fragment key={segmentIndex}>
                                        <button type="button" className="gm-dice-link" title={fill(t('gm.diceInTextHint'), { dice: segment.dice })}
                                            onClick={() => roll(key, segment.dice, `${actionName} - ${segment.dice}`, [...actionNameParts, { s: ` - ${segment.dice}` }])}>
                                            {segment.dice}
                                        </button>
                                        {rolls[key] && <span className="gm-dice-link-total"> ({totalOf(rolls[key])})</span>}
                                    </Fragment>;
                                })}
                            </p>}
                            {(() => {
                                const rechargeState = rechargeStates.find(candidate => candidate.name === action.name);
                                return rechargeState && monster.actions.findIndex(other => other.name === action.name) === index
                                    ? <ActionRechargeRow state={rechargeState} busy={writingRecharge || pendingHere?.state.name === action.name} onUse={() => startRechargeAction(rechargeState)} onOp={op => runRechargeOps([op])} />
                                    : null;
                            })()}
                        </div>
                        );
                    })}
                </div>
                {rechargeStates.length > 0 && (hasUsesToReset(rechargeStates) || rechargeError) && (
                    <div className="gm-recharge-footer">
                        {hasUsesToReset(rechargeStates) && (
                            <button type="button" className="btn btn-ghost gm-recharge-reset" disabled={writingRecharge} onClick={() => runRechargeOps(resetUsesOps(rechargeStates))}>
                                {t('gm.recharge.resetUses')}
                            </button>
                        )}
                        {rechargeError && <p className="gm-recharge-error" role="alert">{t('gm.recharge.saveFailed')}</p>}
                    </div>
                )}
            </div>
        )}
    </>);

    // Spellcasting entries (creatures copied from the archive): list per rank, names open the spell detail when we have it
    const spellcastingBlock = (<>
        {monster.spellcasting && monster.spellcasting.length > 0 && (
            <div className="gm-spellcasting">
                <h4 className="gm-spellcasting-heading"><Icon name="sparkles" /> {t('gm.spellcasting.heading')}</h4>
                {monster.spellcasting.map((casting, castingIndex) => {
                    // The spell DC and spell attack take the conditions' penalty like every other number (Stupefied, Frightened, Sickened...)
                    const spellDc = casting.dc !== undefined ? adjust({ bonus: casting.dc, kind: 'spellDc' }) : undefined;
                    const spellAttack = casting.attack !== undefined ? adjust({ bonus: casting.attack, kind: 'spellAttack' }) : undefined;
                    // Legacy spells shown as their Remaster version (creatureSpellLookup.ts); rank, DC, attack and uses stay the creature's
                    const spellOptions = { hasDc: casting.dc !== undefined, usesSpellAttack };
                    const remastered = remasterSpellcastingForDisplay(casting, spellOptions);
                    const view = describeSpellcasting({ ...remastered, dc: spellDc?.bonus, attack: spellAttack?.bonus }, language, t, note => shown(text => monsterSpellNoteIt(text, monster.actions), note));
                    const statsTitle = [spellDc?.title, spellAttack?.title].filter(Boolean).join(' · ') || undefined;
                    return <div key={castingIndex} className="gm-spellcasting-entry">
                        <p className="gm-spellcasting-title">{view.title}{view.stats && <span className="gm-spellcasting-stats" title={statsTitle}> {view.stats}</span>}</p>
                        <ul className="gm-spell-groups">
                            {view.groups.map(group => <li key={group.key} className="gm-spell-group">
                                <span className="gm-spell-group-label">{group.label}</span>
                                {group.spells.map((spell, spellIndex) => {
                                    const known = findCreatureSpell(spell.name, spellOptions);
                                    // Un incantesimo che i dati non hanno più (rituali dei patti…): il nome italiano dalla tabella, se c'è
                                    const spellName = language === 'it' ? (known?.nameIt || legacySpellNameIt(spell.name) || spell.name) : (known?.name ?? spell.name);
                                    return <Fragment key={spellIndex}>
                                        {spellIndex > 0 && ', '}
                                        {known
                                            ? <button type="button" className="gm-spell-link" title={t('gm.spellcasting.openDetail').replace('{name}', spellName)}
                                                onClick={() => setOpenSpell({ spell: known, rank: group.rank })}>{spellName}</button>
                                            : spellName}
                                        {spell.suffix && <span className="gm-spell-suffix">{spell.suffix}</span>}
                                    </Fragment>;
                                })}
                            </li>)}
                        </ul>
                    </div>;
                })}
            </div>
        )}
        {openSpell && <SpellDetail spell={openSpell.spell} rank={openSpell.rank} onClose={() => setOpenSpell(null)} />}

        {/* Spells */}
        {monster.spells && (
            <div style={{ marginBottom: '14px' }}>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <Icon name="sparkles" /> {t('gm.spells')}
                </h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#d1d5db', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>{monster.spells}</p>
            </div>
        )}
    </>);

    const section = (id: StatSectionId, title: string, children: ReactNode) =>
        <StatSection id={id} title={title} open={openSections[id]} onToggle={() => toggleSection(id)}>{children}</StatSection>;

    return <section className="gm-panel gm-stat-block" aria-labelledby="gm-stat-title">
        {/* Sticky strip: name, level, AC, HP and saves stay in view while the column scrolls */}
        <div className="gm-stat-strip">
            <div className="gm-stat-strip-head">
                <h2 id="gm-stat-title" className="gm-stat-title">{name}</h2>
                <span className="gm-level-pill">{t('gm.level')} {monster.level}</span>
                {!ownerRoll && rollModeButton}
            </div>
            <div className="gm-stat-strip-stats">
                {acHpTiles}
                {savesBlock}
            </div>
        </div>
        {traitsAndSource}
        {conditionSwitchBlock}

        {attacksBlock}
        {actionsBlock}
        {spellcastingBlock}

        <div className="gm-stat-defenses" role="group" aria-label={t('gm.stat.defenses')}>
            {perceptionBlock}
            {speedBlock}
            {saveNoteBlock}
        </div>

        {section('tools', t('gm.stat.section.tools'), <>
            {adjustBlock}
            {initiativeBlock}
            {flatCheckBlock}
        </>)}
        {section('skills', t('gm.stat.section.skills'), <>
            {abilityScoresBlock}
            {skillsBlock}
            {languagesBlock}
        </>)}
        {description && section('description', t('gm.stat.section.description'), <p className="gm-stat-description">{description}</p>)}
    </section>;
}

/** Accordion of the stat block: the content stays in the page (hidden) so nothing is lost; the button says whether it is open. */
function StatSection({ id, title, open, onToggle, children }: { id: StatSectionId; title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
    const bodyId = useId();
    return <div className="gm-stat-section" data-section={id}>
        <h4 className="gm-stat-section-title">
            <button type="button" className="gm-stat-section-toggle" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
                <Icon name={open ? 'chevron-up' : 'chevron-down'} /> {title}
            </button>
        </h4>
        <div id={bodyId} className="gm-stat-section-body" hidden={!open}>{children}</div>
    </div>;
}
