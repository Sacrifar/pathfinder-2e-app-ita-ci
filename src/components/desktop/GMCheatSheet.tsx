import { formatMessage } from '../../utils/formatMessage';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { Icon } from '../common/Icon';
import { BrowseItemDetailBody, BrowseItemHeading } from '../browse/BrowseItemDetailModal';
import { getDataset, type BrowseItem, type ContentCategory } from '../browse/browseData';
import { ACTION_COST_LABEL_KEY } from '../../utils/actionCostLabels';
import { getActionIconName } from '../../utils/actionIcons';
import { formatDistance } from '../../utils/formatDistance';
import {
  ACCOMPLISHMENT_XP,
  CHEAT_ACCOMPLISHMENT_IDS,
  CHEAT_ADJUSTMENT_IDS,
  CHEAT_CONDITIONS,
  CHEAT_ENVIRONMENT_IDS,
  CHEAT_FOCUSABLE,
  CHEAT_FORCE_OPEN_IDS,
  CHEAT_RARITY_IDS,
  CHEAT_RANK_IDS,
  CHEAT_RULE_SECTIONS,
  CHEAT_SECTIONS,
  DC_ADJUSTMENTS,
  DC_BY_LEVEL,
  ENVIRONMENTAL_DAMAGE,
  FORCE_OPEN_DC,
  RARITY_ADJUSTMENT,
  SIMPLE_DC,
  SPELL_RANK_DC,
  STRUCTURES,
  adversaryXp,
  coinsFromCopper,
  conditionEffectKey,
  conditionNameKey,
  earnIncome,
  fallingDamage,
  filterCheatSections,
  flatCheckDc,
  flatCheckNeedsRoll,
  flatCheckOutcomeKey,
  groupCheatSections,
  modalEscapeAction,
  naturalD20,
  nextFocusIndex,
  overlayKeyAction,
  type CheatSectionId,
  type IncomeRank,
} from '../../data/gmCheatSheet';
import {
  COMBAT_ACTION_GROUPS,
  COMBAT_RULE_BLOCKS,
  DEGREES_OF_SUCCESS,
  combatActionKeyPrefix,
  combatCardsByGroup,
  type CombatActionCard,
} from '../../data/gmCheatCombat';
import { COUNTERACT_LINES, counteractOutcome, counteractRank, fieldsAfterTotalEdit } from '../../data/gmCheatCounteract';
import {
  MONSTER_ABILITIES_HINT_KEY,
  MONSTER_ABILITIES_STRIKE_KEY,
  MONSTER_ABILITY_ENTRIES,
  MONSTER_RECHARGE_LINES,
  monsterAbilityNameKey,
  monsterAbilityTextKey,
} from '../../data/gmCheatMonsters';
import type { GlossaryEntry } from '../../data/monsterAbilityGlossary';
import { flatNaturalFor, settledNatural } from '../../utils/inlineRollResult';
import type { DiceRoll } from '../../types/dice';
import '../../styles/gm-cheat-sheet.css';

type Translate = (key: string) => string;

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

function copperText(copper: number, t: Translate): string {
  const { gp, sp, cp } = coinsFromCopper(copper);
  const parts = [
    gp ? `${gp} ${t('gmCheat.coin.gp')}` : '',
    sp ? `${sp} ${t('gmCheat.coin.sp')}` : '',
    cp ? `${cp} ${t('gmCheat.coin.cp')}` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' ') : `0 ${t('gmCheat.coin.cp')}`;
}

/** Tabella con scorrimento interno: a 390 px scorre la tabella, non la pagina. */
function CheatTable({ label, head, children }: { label: string; head: ReactNode; children: ReactNode }) {
  return (
    <div className="gm-cheat-table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className="gm-cheat-table">
        <thead><tr>{head}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function DcTable({ t }: { t: Translate }) {
  // Il rango r di un incantesimo usa la CD del livello 2r-1 (stessa riga della tabella del manuale)
  const rankAtLevel = (level: number) => (level % 2 === 1 && (level + 1) / 2 <= SPELL_RANK_DC.length ? String((level + 1) / 2) : '');
  return (
    <CheatTable
      label={t('gmCheat.table.dc.title')}
      head={<><th scope="col">{t('gmCheat.col.level')}</th><th scope="col">{t('gmCheat.col.dc')}</th><th scope="col">{t('gmCheat.col.spellRank')}</th></>}
    >
      {DC_BY_LEVEL.map((dc, level) => (
        <tr key={level}><th scope="row">{level}</th><td>{dc}</td><td>{rankAtLevel(level)}</td></tr>
      ))}
    </CheatTable>
  );
}

function SimpleDcTables({ t }: { t: Translate }) {
  return (
    <>
      <CheatTable
        label={t('gmCheat.col.proficiency')}
        head={<><th scope="col">{t('gmCheat.col.proficiency')}</th><th scope="col">{t('gmCheat.col.dc')}</th></>}
      >
        {CHEAT_RANK_IDS.map((rank) => (
          <tr key={rank}><th scope="row">{t(`gmCheat.rank.${rank}`)}</th><td>{SIMPLE_DC[rank]}</td></tr>
        ))}
      </CheatTable>
      <CheatTable
        label={t('gmCheat.col.adjustment')}
        head={<><th scope="col">{t('gmCheat.col.adjustment')}</th><th scope="col">{t('gmCheat.col.dc')}</th></>}
      >
        {CHEAT_ADJUSTMENT_IDS.map((key) => (
          <tr key={key}><th scope="row">{t(`gmCheat.adj.${key}`)}</th><td>{signed(DC_ADJUSTMENTS[key])}</td></tr>
        ))}
      </CheatTable>
      <CheatTable
        label={t('gmCheat.col.rarity')}
        head={<><th scope="col">{t('gmCheat.col.rarity')}</th><th scope="col">{t('gmCheat.col.dc')}</th></>}
      >
        {CHEAT_RARITY_IDS.map((rarity) => (
          <tr key={rarity}><th scope="row">{t(`gmCheat.rarity.${rarity}`)}</th><td>{signed(DC_ADJUSTMENTS[RARITY_ADJUSTMENT[rarity]])}</td></tr>
        ))}
      </CheatTable>
    </>
  );
}

function XpTables({ t }: { t: Translate }) {
  const deltas = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  return (
    <>
      <CheatTable
        label={t('gmCheat.col.difference')}
        head={<><th scope="col">{t('gmCheat.col.difference')}</th><th scope="col">{t('gmCheat.col.creatureXp')}</th><th scope="col">{t('gmCheat.col.simpleHazardXp')}</th></>}
      >
        {deltas.map((delta) => {
          const xp = adversaryXp(delta);
          return <tr key={delta}><th scope="row">{signed(delta)}</th><td>{xp.creature}</td><td>{xp.simpleHazard}</td></tr>;
        })}
      </CheatTable>
      <CheatTable
        label={t('gmCheat.col.accomplishment')}
        head={<><th scope="col">{t('gmCheat.col.accomplishment')}</th><th scope="col">{t('gmCheat.col.xp')}</th></>}
      >
        {CHEAT_ACCOMPLISHMENT_IDS.map((size) => (
          <tr key={size}><th scope="row">{t(`gmCheat.accomplishment.${size}`)}</th><td>{ACCOMPLISHMENT_XP[size]}</td></tr>
        ))}
      </CheatTable>
    </>
  );
}

const FALL_EXAMPLES_FEET = [10, 20, 30, 50, 100, 500, 1500];

function FallingTable({ t, language }: { t: Translate; language: string }) {
  return (
    <CheatTable
      label={t('gmCheat.table.falling.title')}
      head={<><th scope="col">{t('gmCheat.col.distance')}</th><th scope="col">{t('gmCheat.col.damage')}</th></>}
    >
      {FALL_EXAMPLES_FEET.map((feet) => (
        <tr key={feet}><th scope="row">{formatDistance(feet, language)}</th><td>{fallingDamage(feet)}</td></tr>
      ))}
    </CheatTable>
  );
}

function EnvironmentTable({ t }: { t: Translate }) {
  return (
    <CheatTable
      label={t('gmCheat.table.environment.title')}
      head={<><th scope="col">{t('gmCheat.col.category')}</th><th scope="col">{t('gmCheat.col.damage')}</th></>}
    >
      {CHEAT_ENVIRONMENT_IDS.map((category) => (
        <tr key={category}><th scope="row">{t(`gmCheat.envCategory.${category}`)}</th><td>{ENVIRONMENTAL_DAMAGE[category].label}</td></tr>
      ))}
    </CheatTable>
  );
}

function StructuresTable({ t }: { t: Translate }) {
  return (
    <CheatTable
      label={t('gmCheat.table.structures.title')}
      head={
        <>
          <th scope="col">{t('gmCheat.col.structure')}</th>
          <th scope="col">{t('gmCheat.col.material')}</th>
          <th scope="col">{t('gmCheat.col.climbDc')}</th>
          <th scope="col">{t('gmCheat.col.hardness')}</th>
          <th scope="col">{t('gmCheat.col.hp')}</th>
          <th scope="col">{t('gmCheat.col.broken')}</th>
        </>
      }
    >
      {STRUCTURES.map((s) => (
        <tr key={`${s.kind}-${s.material}`}>
          <th scope="row">{t(`gmCheat.kind.${s.kind}`)}</th>
          <td>{t(`gmCheat.material.${s.material}`)}</td>
          <td>{s.climbDc}</td>
          <td>{s.hardness}</td>
          <td>{s.hp}</td>
          <td>{s.brokenThreshold}</td>
        </tr>
      ))}
    </CheatTable>
  );
}

function ForceOpenTable({ t }: { t: Translate }) {
  return (
    <CheatTable
      label={t('gmCheat.table.forceOpen.title')}
      head={<><th scope="col">{t('gmCheat.col.structure')}</th><th scope="col">{t('gmCheat.col.dc')}</th></>}
    >
      {CHEAT_FORCE_OPEN_IDS.map((key) => (
        <tr key={key}><th scope="row">{t(`gmCheat.force.${key}`)}</th><td>{FORCE_OPEN_DC[key]}</td></tr>
      ))}
    </CheatTable>
  );
}

const INCOME_RANKS: readonly IncomeRank[] = ['trained', 'expert', 'master', 'legendary'];

function IncomeTable({ t }: { t: Translate }) {
  const levels = Array.from({ length: 21 }, (_, i) => i);
  return (
    <CheatTable
      label={t('gmCheat.table.income.title')}
      head={
        <>
          <th scope="col">{t('gmCheat.col.level')}</th>
          <th scope="col">{t('gmCheat.col.dc')}</th>
          <th scope="col">{t('gmCheat.col.failure')}</th>
          {INCOME_RANKS.map((rank) => <th key={rank} scope="col">{t(`gmCheat.col.${rank}`)}</th>)}
        </>
      }
    >
      {levels.map((taskLevel) => {
        const byRank = INCOME_RANKS.map((rank) => earnIncome({ taskLevel, rank }));
        return (
          <tr key={taskLevel}>
            <th scope="row">{taskLevel}</th>
            <td>{byRank[0].dc}</td>
            <td>{copperText(byRank[0].failure, t)}</td>
            {byRank.map((r, i) => <td key={INCOME_RANKS[i]}>{copperText(r.success, t)}</td>)}
          </tr>
        );
      })}
    </CheatTable>
  );
}

type FlatKind = 'concealed' | 'hidden' | 'custom';
/** `provisional`: il tiro com'era al lancio, per l'esito se il registro dei tiri si svuota prima che i dadi 3D si fermino. */
type FlatResult = { dc: number; rollId?: string; natural?: number; provisional?: DiceRoll };

/** Prova semplice cliccabile: tira un d20 con i dadi 3D e dice a parole se la CD e raggiunta. */
export function FlatCheckRoller() {
  const { t } = useLanguage();
  const dice = useDiceRoller();
  const [kind, setKind] = useState<FlatKind>('concealed');
  const [customText, setCustomText] = useState('10');
  const [result, setResult] = useState<FlatResult | null>(null);
  const inputId = useId();

  const customDc = /^\d{1,2}$/.test(customText.trim()) ? Number(customText.trim()) : undefined;
  const dc = kind === 'custom' ? customDc : flatCheckDc(kind);

  const roll = () => {
    if (dc === undefined) return;
    if (!flatCheckNeedsRoll(dc)) {
      setResult({ dc });
      return;
    }
    const rolled = dice.rollDiceWithResults('1d20', `${t('gmCheat.flat.log')} ${dc}`);
    // Segreta del GM (come rollSessionMonster con isSecret): mai pubblica e mai col nome di un personaggio
    const entry = { ...rolled, visibility: 'gm' as const, labelParts: [{ k: 'gmCheat.flat.log' }, { s: ` ${dc}` }] };
    dice.addRoll(entry);
    setResult({ dc, rollId: entry.id, provisional: entry });
  };

  // Il risultato dei dadi 3D e quello autorevole: si rilegge dal registro dei tiri anche dopo una correzione,
  // e l'ultimo valore visto resta nello stato locale se il registro viene svuotato (clearRolls)
  const rolled = result?.rollId ? dice.rolls.find((r) => r.id === result.rollId) : undefined;
  // Finché i dadi 3D non si sono fermati il d20 del registro è provvisorio: nessun esito (resta «…»), poi quello vero.
  // Registro svuotato prima che i dadi si fermino («Cancella tutto», altro lanciatore): vale l'ultimo valore visto, o il pre-tirato
  const natural = result?.rollId ? flatNaturalFor(rolled, result.natural, result.provisional, naturalD20) : undefined;
  const rolledNatural = settledNatural(rolled, naturalD20);
  useEffect(() => {
    if (rolledNatural !== undefined) setResult((r) => (r && r.rollId && r.natural !== rolledNatural ? { ...r, natural: rolledNatural } : r));
  }, [rolledNatural]);
  let verdict: ReactNode = null;
  if (result) {
    if (!result.rollId) {
      const outcome = t(flatCheckOutcomeKey({ roll: result.dc <= 1 ? 20 : 1, dc: result.dc }));
      verdict = <>{t('gmCheat.flat.auto').replace('{dc}', String(result.dc))} <strong>{outcome}</strong></>;
    } else if (natural !== undefined) {
      const outcome = t(flatCheckOutcomeKey({ roll: natural, dc: result.dc }));
      verdict = <>{t('gmCheat.flat.outcome').replace('{roll}', String(natural)).replace('{dc}', String(result.dc))} <strong>{outcome}</strong></>;
    } else {
      verdict = t('gmCheat.flat.rolling');
    }
  }

  const kinds: { id: FlatKind; label: string }[] = [
    { id: 'concealed', label: t('gmCheat.flat.concealed') },
    { id: 'hidden', label: t('gmCheat.flat.hidden') },
    { id: 'custom', label: t('gmCheat.flat.custom') },
  ];

  return (
    <div className="gm-cheat-flat">
      <div className="gm-cheat-flat-kinds" role="group" aria-label={t('gmCheat.flat.dc')}>
        {kinds.map((k) => (
          <button key={k.id} type="button" className={`gm-cheat-chip${kind === k.id ? ' active' : ''}`} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
            {k.label}
          </button>
        ))}
        {kind === 'custom' && (
          <label className="gm-cheat-flat-dc" htmlFor={inputId}>
            <span>{t('gmCheat.flat.dc')}</span>
            <input id={inputId} type="number" inputMode="numeric" min={0} max={99} value={customText} onChange={(e) => setCustomText(e.target.value)} />
          </label>
        )}
      </div>
      <button type="button" className="gm-cheat-roll" onClick={roll} disabled={dc === undefined}>
        <Icon name="dice-d20" /> {t('gmCheat.flat.roll')}
      </button>
      <p className="gm-cheat-flat-result" role="status" aria-live="polite">{verdict}</p>
    </div>
  );
}

type RankSource = 'spell' | 'level';

/** Numero intero scritto in un campo (anche negativo); vuoto o non valido = `undefined`. */
const parseIntField = (text: string): number | undefined => (/^-?\d{1,3}$/.test(text.trim()) ? Number(text.trim()) : undefined);

/** Grado di contrasto da un campo: `undefined` se il campo non e' valido per la sorgente scelta. */
function rankFromField(source: RankSource, text: string): number | undefined {
  const value = parseIntField(text);
  if (value === undefined) return undefined;
  if (source === 'spell' ? value < 0 || value > 10 : value < -1 || value > 30) return undefined;
  return counteractRank(source, value);
}

function RankField({ label, valueKey, source, onSource, value, onValue, summary, t }: {
  label: string;
  /** `value` (il tuo grado) o `targetValue` (il bersaglio): prefisso della chiave dell'etichetta del campo. */
  valueKey: 'value' | 'targetValue';
  source: RankSource;
  onSource: (s: RankSource) => void;
  value: string;
  onValue: (v: string) => void;
  summary: string;
  t: Translate;
}) {
  const inputId = useId();
  const valueLabel = t(`gmCheat.counteract.calc.${valueKey}.${source}`);
  return (
    <div className="gm-cheat-counteract-group">
      <div className="gm-cheat-flat-kinds" role="group" aria-label={label}>
        <span className="gm-cheat-counteract-label">{label}</span>
        {(['spell', 'level'] as const).map((s) => (
          <button key={s} type="button" className={`gm-cheat-chip${source === s ? ' active' : ''}`} aria-pressed={source === s} onClick={() => onSource(s)}>
            {t(`gmCheat.counteract.calc.source.${s}`)}
          </button>
        ))}
      </div>
      <div className="gm-cheat-counteract-fields">
        <label className="gm-cheat-flat-dc" htmlFor={inputId}>
          <span>{valueLabel}</span>
          <input id={inputId} type="number" inputMode="numeric" min={source === 'spell' ? 0 : -1} max={source === 'spell' ? 10 : 30} value={value} onChange={(e) => onValue(e.target.value)} />
        </label>
        <span className="gm-cheat-counteract-rank">{summary}</span>
      </div>
    </div>
  );
}

/** Calcolatore di contrasto: grado, prova e CD in ingresso, esito e se il bersaglio e' contrastato in uscita. */
export function CounteractCalculator() {
  const { t } = useLanguage();
  const dice = useDiceRoller();
  const [yourSource, setYourSource] = useState<RankSource>('spell');
  const [yourValue, setYourValue] = useState('3');
  const [targetSource, setTargetSource] = useState<RankSource>('spell');
  const [targetValue, setTargetValue] = useState('3');
  const [modifier, setModifier] = useState('');
  const [naturalText, setNaturalText] = useState('');
  const [totalText, setTotalText] = useState('');
  const [dcText, setDcText] = useState('');
  const [rolled, setRolled] = useState<{ rollId: string; modifier: number } | null>(null);
  const ids = { modifier: useId(), natural: useId(), total: useId(), dc: useId() };

  const yourRank = rankFromField(yourSource, yourValue);
  const targetRank = rankFromField(targetSource, targetValue);
  const dc = parseIntField(dcText);
  const natural = /^\d{1,2}$/.test(naturalText.trim()) && Number(naturalText) >= 1 && Number(naturalText) <= 20 ? Number(naturalText) : undefined;
  const total = parseIntField(totalText);

  // Il d20 va letto dal registro solo quando i dadi 3D si sono fermati: allora riempie d20 e totale
  const rollEntry = rolled ? dice.rolls.find((r) => r.id === rolled.rollId) : undefined;
  const settled = settledNatural(rollEntry, naturalD20);
  useEffect(() => {
    if (!rolled || settled === undefined) return;
    setNaturalText(String(settled));
    setTotalText(String(settled + rolled.modifier));
    setRolled(null);
  }, [rolled, settled]);

  const setModifierAndTotal = (text: string) => {
    setModifier(text);
    const mod = parseIntField(text);
    if (mod !== undefined && natural !== undefined) setTotalText(String(natural + mod));
  };
  const setNaturalAndTotal = (text: string) => {
    setNaturalText(text);
    const nat = /^\d{1,2}$/.test(text.trim()) ? Number(text) : undefined;
    const mod = parseIntField(modifier);
    if (nat !== undefined && nat >= 1 && nat <= 20 && mod !== undefined) setTotalText(String(nat + mod));
  };

  const roll = () => {
    const mod = parseIntField(modifier) ?? 0;
    const entry = { ...dice.rollDiceWithResults('1d20', t('gmCheat.counteract.calc.log')), visibility: 'gm' as const, labelParts: [{ k: 'gmCheat.counteract.calc.log' }] };
    dice.addRoll(entry);
    if (entry.id) setRolled({ rollId: entry.id, modifier: mod });
  };

  const outcome =
    yourRank !== undefined && targetRank !== undefined && dc !== undefined && total !== undefined
      ? counteractOutcome({ yourRank, targetRank, dc, total, natural })
      : null;

  return (
    <div className="gm-cheat-flat gm-cheat-counteract" role="group" aria-label={t('gmCheat.counteract.calc.title')}>
      <h4 className="gm-cheat-counteract-title">{t('gmCheat.counteract.calc.title')}</h4>
      <RankField
        label={t('gmCheat.counteract.calc.source')}
        valueKey="value"
        source={yourSource}
        onSource={setYourSource}
        value={yourValue}
        onValue={setYourValue}
        summary={yourRank === undefined ? '' : t('gmCheat.counteract.calc.yourRank').replace('{rank}', String(yourRank))}
        t={t}
      />
      <div className="gm-cheat-counteract-fields">
        <label className="gm-cheat-flat-dc" htmlFor={ids.modifier}>
          <span>{t('gmCheat.counteract.calc.modifier')}</span>
          <input id={ids.modifier} type="number" inputMode="numeric" value={modifier} onChange={(e) => setModifierAndTotal(e.target.value)} />
        </label>
        <button type="button" className="gm-cheat-roll" onClick={roll} disabled={rolled !== null}>
          <Icon name="dice-d20" /> {t('gmCheat.counteract.calc.roll')}
        </button>
        <label className="gm-cheat-flat-dc" htmlFor={ids.natural}>
          <span>{t('gmCheat.counteract.calc.natural')}</span>
          <input id={ids.natural} type="number" inputMode="numeric" min={1} max={20} value={naturalText} onChange={(e) => setNaturalAndTotal(e.target.value)} />
        </label>
        <label className="gm-cheat-flat-dc" htmlFor={ids.total}>
          <span>{t('gmCheat.counteract.calc.total')}</span>
          <input id={ids.total} type="number" inputMode="numeric" value={totalText} onChange={(e) => { const f = fieldsAfterTotalEdit(e.target.value); setNaturalText(f.naturalText); setTotalText(f.totalText); }} />
        </label>
        <label className="gm-cheat-flat-dc" htmlFor={ids.dc}>
          <span>{t('gmCheat.counteract.calc.dc')}</span>
          <input id={ids.dc} type="number" inputMode="numeric" min={0} value={dcText} onChange={(e) => setDcText(e.target.value)} />
        </label>
      </div>
      <RankField
        label={t('gmCheat.counteract.calc.targetSource')}
        valueKey="targetValue"
        source={targetSource}
        onSource={setTargetSource}
        value={targetValue}
        onValue={setTargetValue}
        summary={targetRank === undefined ? '' : t('gmCheat.counteract.calc.targetRank').replace('{rank}', String(targetRank))}
        t={t}
      />
      <p className="gm-cheat-flat-result gm-cheat-counteract-result" role="status" aria-live="polite">
        {rolled
          ? t('gmCheat.counteract.calc.rolling')
          : outcome
            ? (
              <>
                {t('gmCheat.counteract.calc.result')} <strong>{t(`gmCheat.combat.degree.${outcome.degree}`)}</strong>.{' '}
                <strong className={outcome.counteracted ? 'gm-cheat-counteract-yes' : 'gm-cheat-counteract-no'}>
                  {t(outcome.counteracted ? 'gmCheat.counteract.calc.counteracted' : 'gmCheat.counteract.calc.notCounteracted')}
                </strong>{' '}
                {outcome.maxTargetRank === null
                  ? t('gmCheat.counteract.calc.reachNone')
                  : t('gmCheat.counteract.calc.reach').replace('{rank}', String(outcome.maxTargetRank))}
              </>
            )
            : t('gmCheat.counteract.calc.missing')}
      </p>
    </div>
  );
}

function tableBody(id: CheatSectionId, t: Translate, language: string): ReactNode {
  switch (id) {
    case 'dc':
      return <><DcTable t={t} /><p className="gm-cheat-note">{t('gmCheat.table.dc.note')}</p></>;
    case 'simpleDc':
      return <><SimpleDcTables t={t} /><p className="gm-cheat-note">{t('gmCheat.table.simpleDc.note')}</p></>;
    case 'xp':
      return <><XpTables t={t} /><p className="gm-cheat-note">{t('gmCheat.table.xp.note')}</p></>;
    case 'falling':
      return (
        <>
          <ul className="gm-cheat-lines">
            {['rule', 'soft', 'max', 'onCreature'].map((k) => <li key={k}>{t(`gmCheat.table.falling.${k}`)}</li>)}
          </ul>
          <FallingTable t={t} language={language} />
        </>
      );
    case 'environment':
      return <><EnvironmentTable t={t} /><p className="gm-cheat-note">{t('gmCheat.table.environment.note')}</p></>;
    case 'structures':
      return <><StructuresTable t={t} /><p className="gm-cheat-note">{t('gmCheat.table.structures.note')}</p></>;
    case 'forceOpen':
      return <><ForceOpenTable t={t} /><p className="gm-cheat-note">{t('gmCheat.table.forceOpen.note')}</p></>;
    case 'income':
      return <><IncomeTable t={t} /><p className="gm-cheat-note">{t('gmCheat.table.income.note')}</p></>;
    default:
      return null;
  }
}

function sectionBody(id: CheatSectionId, kind: string, t: Translate, language: string, onFullText: OpenFullText): ReactNode {
  switch (kind) {
    case 'actions': {
      const group = COMBAT_ACTION_GROUPS.find((g) => `actions-${g}` === id);
      return group ? (
        <div className="gm-cheat-cards">
          {combatCardsByGroup(group).map((card) => <CombatCard key={card.id} card={card} t={t} onFullText={onFullText} />)}
        </div>
      ) : null;
    }
    case 'combatRules': {
      const block = COMBAT_RULE_BLOCKS.find((b) => `combat-${b.id}` === id);
      return block ? <ul className="gm-cheat-lines">{block.lineKeys.map((k) => <li key={k}>{t(k)}</li>)}</ul> : null;
    }
    case 'conditions':
      return <ConditionList t={t} onFullText={onFullText} />;
    case 'counteract':
      return (
        <>
          <ul className="gm-cheat-lines">{COUNTERACT_LINES.map((k) => <li key={k}>{t(k)}</li>)}</ul>
          <CounteractCalculator />
        </>
      );
    case 'monsterAbilities':
      return <MonsterAbilityList t={t} language={language} />;
    case 'monsterRecharge':
      return <ul className="gm-cheat-lines">{MONSTER_RECHARGE_LINES.map((k) => <li key={k}>{t(k)}</li>)}</ul>;
    case 'rules': {
      const rule = CHEAT_RULE_SECTIONS.find((r) => r.id === id);
      return rule ? (
        <>
          <ul className="gm-cheat-lines">
            {rule.lineKeys.map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
          {rule.id === 'flatCheck' && <FlatCheckRoller />}
        </>
      ) : null;
    }
    default:
      return tableBody(id, t, language);
  }
}

/** Voce di /browse con il testo completo di una scheda o di una condizione, aperta in sovrapposizione. */
interface FullTextTarget {
  item: BrowseItem;
  category: Extract<ContentCategory, 'actions' | 'conditions'>;
}

/** Cerca la voce dei contenuti per `_id` Foundry; assente = nessun pulsante «Testo completo». */
function findBrowseItem(category: FullTextTarget['category'], id: string): BrowseItem | undefined {
  return getDataset(category).items.find((i) => i.id === id);
}

type OpenFullText = (target: FullTextTarget, opener: HTMLElement) => void;

function CombatCard({ card, t, onFullText }: { card: CombatActionCard; t: Translate; onFullText: OpenFullText }) {
  const prefix = combatActionKeyPrefix(card);
  const name = t(`${prefix}.name`);
  const skill = card.skill === 'none' ? '' : t(`gmCheat.combat.skill.${card.skill}`);
  const target = card.target === 'none' ? '' : t(`gmCheat.combat.target.${card.target}`);
  const check = [skill, target].filter(Boolean).join(' · ');
  // Nell'intestazione solo la prova breve: le abilita lunghe («attacco senz'armi, Acrobazia o Atletica») stanno nel corpo
  const shortCheck = card.skill === 'unarmedOrSkill' ? target : check;
  const item = findBrowseItem('actions', card.id);
  return (
    <details className="gm-cheat-card">
      <summary className="gm-cheat-card-summary">
        <span className="gm-cheat-card-name">{name}</span>
        <Icon name={getActionIconName(card.cost)} size="1.15em" label={t(ACTION_COST_LABEL_KEY[card.cost])} className="action-icon" />
        {shortCheck && <span className="gm-cheat-card-check">{shortCheck}</span>}
      </summary>
      <div className="gm-cheat-card-body">
        <p className="gm-cheat-card-text">{t(`${prefix}.summary`)}</p>
        {card.requirements && (
          <p className="gm-cheat-card-text"><strong>{t('gmCheat.combat.requirements')}:</strong> {t(`${prefix}.requirements`)}</p>
        )}
        {check && <p className="gm-cheat-card-text"><strong>{t('gmCheat.combat.checkLabel')}:</strong> {check}</p>}
        <dl className="gm-cheat-degrees">
          {DEGREES_OF_SUCCESS.map((degree) => {
            const text = card.degrees.includes(degree)
              ? t(`${prefix}.${degree}`)
              : card.noEffect.includes(degree)
                ? t('gmCheat.combat.noEffect')
                : '';
            return text ? (
              <div key={degree} className={`gm-cheat-degree gm-cheat-degree-${degree}`}>
                <dt>{t(`gmCheat.combat.degree.${degree}`)}</dt>
                <dd>{text}</dd>
              </div>
            ) : null;
          })}
        </dl>
        {card.attack && <p className="gm-cheat-note">{t('gmCheat.combat.attackTrait')}</p>}
        {card.note && <p className="gm-cheat-note">{t(`${prefix}.note`)}</p>}
        {item && (
          <button type="button" className="gm-cheat-fulltext" aria-label={t('gmCheat.ui.fullTextOf').replace('{name}', name)} onClick={(e) => onFullText({ item, category: 'actions' }, e.currentTarget)}>
            {t('gmCheat.ui.fullText')}
          </button>
        )}
      </div>
    </details>
  );
}

const upperFirst = (text: string): string => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

/** Scheda di un'abilita del glossario dei mostri: il testo e quello di L17-3, le righe di prova riusano le sue chiavi. */
function MonsterAbilityCard({ entry, t, language }: { entry: GlossaryEntry; t: Translate; language: string }) {
  const itName = t(monsterAbilityNameKey(entry.slug));
  // In italiano il nome inglese resta tra parentesi (e quello che compare nelle schede delle creature)
  const heading = language === 'it' && itName !== entry.name ? `${itName} (${entry.name})` : itName;
  const strike = entry.strike;
  const cost = strike ? (strike.improved ? 'free' : '1') : null;
  return (
    <details className="gm-cheat-card">
      <summary className="gm-cheat-card-summary">
        <span className="gm-cheat-card-name">{heading}</span>
        {cost && <Icon name={getActionIconName(cost)} size="1.15em" label={t(ACTION_COST_LABEL_KEY[cost])} className="action-icon" />}
        {strike && <span className="gm-cheat-card-check">{t(MONSTER_ABILITIES_STRIKE_KEY)}</span>}
      </summary>
      <div className="gm-cheat-card-body">
        <p className="gm-cheat-card-text">{t(monsterAbilityTextKey(entry))}</p>
        {strike && (
          <p className="gm-cheat-card-text">
            <strong>{t('gmCheat.combat.checkLabel')}:</strong> {t(`gm.glossary.check.${strike.check}`)}
            {' · '}
            {t(strike.improved ? 'gm.glossary.cost.free' : 'gm.glossary.cost.one')}
          </p>
        )}
        {strike && <p className="gm-cheat-note">{upperFirst(t('gm.glossary.noMap'))}.</p>}
      </div>
    </details>
  );
}

function MonsterAbilityList({ t, language }: { t: Translate; language: string }) {
  // Ordine alfabetico del nome mostrato (italiano o inglese): si cerca per nome
  const entries = useMemo(
    () => [...MONSTER_ABILITY_ENTRIES].sort((a, b) => t(monsterAbilityNameKey(a.slug)).localeCompare(t(monsterAbilityNameKey(b.slug)), language)),
    [t, language],
  );
  return (
    <>
      <p className="gm-cheat-note">{t(MONSTER_ABILITIES_HINT_KEY)}</p>
      <div className="gm-cheat-cards">
        {entries.map((entry) => <MonsterAbilityCard key={entry.slug} entry={entry} t={t} language={language} />)}
      </div>
    </>
  );
}

function ConditionList({ t, onFullText }: { t: Translate; onFullText: OpenFullText }) {
  return (
    <>
      <p className="gm-cheat-note">{t('gmCheat.cond.hint')}</p>
      <ul className="gm-cheat-conds">
        {CHEAT_CONDITIONS.map((c) => {
          const name = t(conditionNameKey(c));
          const item = findBrowseItem('conditions', c.id);
          return (
            <li key={c.slug} className="gm-cheat-cond">
              {item ? (
                <button type="button" className="gm-cheat-cond-pill" aria-label={t('gmCheat.ui.fullTextOf').replace('{name}', name)} onClick={(e) => onFullText({ item, category: 'conditions' }, e.currentTarget)}>
                  {name}
                </button>
              ) : (
                <span className="gm-cheat-cond-pill">{name}</span>
              )}
              <span className="gm-cheat-cond-effect">{t(conditionEffectKey(c))}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * Testo completo di un'azione o di una condizione, sopra il cheat sheet (stesso componente del browser dei contenuti).
 * Esc chiude solo questa sovrapposizione: l'ascolto in cattura sul documento ferma l'evento prima che arrivi al modale
 * (e alla ricerca rapida), e Tab resta dentro la sovrapposizione.
 */
function FullTextOverlay({ target, onClose }: { target: FullTextTarget; onClose: () => void }) {
  const { t } = useLanguage();
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      const root = rootRef.current;
      const focusable = root ? Array.from(root.querySelectorAll<HTMLElement>(CHEAT_FOCUSABLE)).filter((el) => el.offsetParent !== null) : [];
      const active = document.activeElement as HTMLElement | null;
      const action = overlayKeyAction({ key: e.key, shiftKey: e.shiftKey, count: focusable.length, current: active ? focusable.indexOf(active) : -1 });
      if (action.kind === 'ignore') return;
      e.preventDefault();
      e.stopPropagation();
      if (action.kind === 'close') onCloseRef.current();
      else focusable[action.index].focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div className="gm-cheat-fulltext-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="gm-cheat-fulltext-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={rootRef}>
        <header className="gm-cheat-fulltext-head">
          <div id={titleId} className="gm-cheat-fulltext-title">
            <BrowseItemHeading item={target.item} category={target.category} />
          </div>
          <button type="button" className="gm-cheat-close" ref={closeRef} onClick={onClose} aria-label={t('gmCheat.ui.close')} title={t('gmCheat.ui.close')}>×</button>
        </header>
        <div className="gm-cheat-fulltext-body">
          <BrowseItemDetailBody item={target.item} category={target.category} />
        </div>
      </div>
    </div>
  );
}

/** Indice laterale (desktop) o pillole (sotto 993 px), corpo scorrevole con le sezioni filtrate dalla ricerca. */
export function GMCheatSheetContent({ query, onQueryChange }: { query: string; onQueryChange: (value: string) => void }) {
  const { t, language } = useLanguage();
  const bodyRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Partial<Record<CheatSectionId, HTMLElement | null>>>({});
  const navLocked = useRef(false);
  const unlockTimer = useRef<number | undefined>(undefined);
  const [current, setCurrent] = useState<CheatSectionId>(CHEAT_SECTIONS[0].id);
  const [fullText, setFullText] = useState<FullTextTarget | null>(null);
  const fullTextOpener = useRef<HTMLElement | null>(null);

  const sections = useMemo(() => filterCheatSections(query, CHEAT_SECTIONS, t), [query, t]);
  const grouped = useMemo(() => groupCheatSections(sections), [sections]);

  const openFullText: OpenFullText = (target, opener) => {
    fullTextOpener.current = opener;
    setFullText(target);
  };
  const closeFullText = () => {
    setFullText(null);
    const opener = fullTextOpener.current;
    fullTextOpener.current = null;
    if (opener?.isConnected) opener.focus();
  };

  // La ricerca cambia l'elenco: si riparte dall'alto con la prima sezione evidenziata
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    setCurrent(sections[0]?.id ?? CHEAT_SECTIONS[0].id);
  }, [sections]);

  const syncCurrent = () => {
    const body = bodyRef.current;
    if (!body) return;
    // Dopo un clic sull'indice lo scorrimento animato non deve cambiare la voce scelta: si ignora finche non si ferma
    if (navLocked.current) {
      window.clearTimeout(unlockTimer.current);
      unlockTimer.current = window.setTimeout(() => { navLocked.current = false; }, 150);
      return;
    }
    const last = sections[sections.length - 1]?.id;
    if (last && body.scrollTop + body.clientHeight >= body.scrollHeight - 2) {
      setCurrent(last);
      return;
    }
    const top = body.getBoundingClientRect().top + 24;
    let found = sections[0]?.id;
    for (const s of sections) {
      const el = sectionRefs.current[s.id];
      if (el && el.getBoundingClientRect().top <= top) found = s.id;
    }
    if (found) setCurrent(found);
  };

  const goTo = (id: CheatSectionId) => {
    setCurrent(id);
    navLocked.current = true;
    window.clearTimeout(unlockTimer.current);
    // Se il corpo non scorre (sezione gia in vista) non arrivano eventi di scroll: lo sblocco e comunque garantito
    unlockTimer.current = window.setTimeout(() => { navLocked.current = false; }, 1000);
    sectionRefs.current[id]?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };

  useEffect(() => () => window.clearTimeout(unlockTimer.current), []);

  return (
    <>
      <div className="gm-cheat-search">
        <input
          type="search"
          aria-label={t('gmCheat.ui.searchLabel')}
          placeholder={t('gmCheat.ui.searchPlaceholder')}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          data-cheat-search
        />
      </div>
      <div className="gm-cheat-layout">
        <nav className="gm-cheat-index" aria-label={t('gmCheat.ui.index')}>
          <ul className="gm-cheat-index-groups">
            {grouped.map(({ group, sections: list }) => (
              <li key={group.id} className="gm-cheat-index-group">
                <span className="gm-cheat-index-group-title">{t(group.titleKey)}</span>
                <ul>
                  {list.map((s) => (
                    <li key={s.id}>
                      <button type="button" className={`gm-cheat-index-item${current === s.id ? ' active' : ''}`} aria-current={current === s.id ? 'true' : undefined} onClick={() => goTo(s.id)}>
                        {t(s.titleKey)}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
        <div className="gm-cheat-body" ref={bodyRef} onScroll={syncCurrent}>
          {sections.length === 0 && (
            <p className="gm-cheat-none" role="status">{formatMessage(t('gmCheat.ui.noResults'), { query: query.trim() })}</p>
          )}
          {sections.map((s) => (
            <section key={s.id} className="gm-cheat-section" ref={(el) => { sectionRefs.current[s.id] = el; }} aria-labelledby={`gm-cheat-h-${s.id}`}>
              <h3 id={`gm-cheat-h-${s.id}`}>{t(s.titleKey)}</h3>
              {sectionBody(s.id, s.kind, t, language, openFullText)}
            </section>
          ))}
          {sections.length > 0 && (
            <p className="gm-cheat-note gm-cheat-browse">
              {t('gmCheat.ui.browseNote')} <Link to="/browse">{t('gmCheat.ui.browseLink')}</Link>
            </p>
          )}
        </div>
      </div>
      {fullText && <FullTextOverlay target={fullText} onClose={closeFullText} />}
    </>
  );
}

/** Bottone «Cheat sheet» + modale: si apre dal pannello GM senza lasciarlo. */
export function GMCheatSheet() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const openerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const close = () => {
    setOpen(false);
    openerRef.current?.focus();
  };

  useEffect(() => {
    if (open) dialogRef.current?.querySelector<HTMLInputElement>('[data-cheat-search]')?.focus();
  }, [open]);

  // Con il modale aperto Esc e Tab vanno gestiti sul documento: cliccando su testo non focalizzabile il focus
  // finisce su body e un onKeyDown del dialog non li vedrebbe. Il listener sparisce alla chiusura.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (modalEscapeAction(query) === 'clearQuery') setQuery('');
        else {
          setOpen(false);
          openerRef.current?.focus();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const active = document.activeElement;
      // Un focus altrove (es. il pannello dei dadi 3D, sopra il modale) non si tocca
      if (active && active !== document.body && !dialog.contains(active)) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(CHEAT_FOCUSABLE)).filter((el) => el.offsetParent !== null);
      const next = nextFocusIndex(focusable.length, active ? focusable.indexOf(active as HTMLElement) : -1, e.shiftKey);
      if (next < 0) return;
      e.preventDefault();
      focusable[next].focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, query]);

  return (
    <>
      <button ref={openerRef} type="button" className="gm-cheat-open" onClick={() => setOpen(true)}>
        <Icon name="clipboard" /> {t('gmCheat.ui.open')}
      </button>
      {open && (
        <div className="modal-overlay gm-cheat-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="gm-cheat-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef}>
            <header className="gm-cheat-header">
              <h2 id={titleId}>{t('gmCheat.ui.title')}</h2>
              <button type="button" className="gm-cheat-close" onClick={close} aria-label={t('gmCheat.ui.close')} title={t('gmCheat.ui.close')}>×</button>
            </header>
            <GMCheatSheetContent query={query} onQueryChange={setQuery} />
          </div>
        </div>
      )}
    </>
  );
}
