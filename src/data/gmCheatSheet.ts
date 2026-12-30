import { foldQuery } from '../utils/searchText';
/**
 * Cheat sheet del GM (F6 L14a): tabelle numeriche e funzioni pure, nessuna UI.
 *
 * I valori sono quelli del GM Core / Player Core remaster (le pagine sono citate
 * accanto a ogni tabella). Le distanze stanno in piedi (come nei dati); la
 * conversione in metri la fa l'interfaccia italiana. Di condizioni e azioni il
 * cheat sheet ha solo riassunti brevi nostri (L17-1/L17-2): il testo completo
 * resta nel browser dei contenuti.
 * Gli errori di ingresso (livello fuori scala, distanza negativa, ...) sono
 * `RangeError`, mai `undefined` o `NaN`.
 */

import {
  COMBAT_ACTION_GROUPS,
  COMBAT_RULE_BLOCKS,
  GM_CHEAT_COMBAT_I18N_KEYS,
  combatActionKeys,
  combatCardsByGroup,
  type CombatActionGroup,
  type CombatRuleBlock,
} from './gmCheatCombat';
import {
  COUNTERACT_LINES,
  COUNTERACT_TERMS,
  COUNTERACT_TITLE_KEY,
  GM_CHEAT_COUNTERACT_I18N_KEYS,
} from './gmCheatCounteract';
import {
  GM_CHEAT_MONSTER_I18N_KEYS,
  MONSTER_ABILITIES_TITLE_KEY,
  MONSTER_ABILITY_ENTRIES,
  MONSTER_ABILITY_TERMS,
  MONSTER_RECHARGE_LINES,
  MONSTER_RECHARGE_TERMS,
  MONSTER_RECHARGE_TITLE_KEY,
  monsterAbilityNameKey,
  monsterAbilitySearchTerms,
} from './gmCheatMonsters';

export type ProficiencyRank ='untrained' | 'trained' | 'expert' | 'master' | 'legendary';

function assertInteger(name: string, value: number, min: number, max: number): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} deve essere un intero tra ${min} e ${max} (ricevuto ${String(value)})`);
  }
}

/** Cerca solo tra le chiavi proprie (niente `constructor`, `toString`, ... di Object.prototype). */
function ownValue<T>(table: Readonly<Record<string, T>>, key: unknown): T | undefined {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

// ---------------------------------------------------------------------------
// CD per livello, CD semplici, aggiustamenti (GM Core pag. 53)
// ---------------------------------------------------------------------------

/** CD per livello 0-25 (indice = livello). GM Core pag. 53, «DCs by Level». */
export const DC_BY_LEVEL: readonly number[] = Object.freeze([
  14, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32, 34, 35, 36, 38, 39, 40, 42, 44, 46, 48, 50,
]);

/** CD per rango dell'incantesimo 1-10 (indice 0 = rango 1). GM Core pag. 53. */
export const SPELL_RANK_DC: readonly number[] = Object.freeze([15, 18, 20, 23, 26, 28, 31, 34, 36, 39]);

export function dcByLevel(level: number): number {
  assertInteger('livello', level, 0, 25);
  return DC_BY_LEVEL[level];
}

export function spellRankDc(rank: number): number {
  assertInteger('grado incantesimo', rank, 1, 10);
  return SPELL_RANK_DC[rank - 1];
}

/** CD semplici per competenza. GM Core pag. 53, «Simple DCs». */
export const SIMPLE_DC: Readonly<Record<ProficiencyRank, number>> = Object.freeze({
  untrained: 10,
  trained: 15,
  expert: 20,
  master: 30,
  legendary: 40,
});

export function simpleDc(rank: ProficiencyRank): number {
  const dc = ownValue(SIMPLE_DC, rank);
  if (dc === undefined) throw new RangeError(`grado di competenza sconosciuto: ${String(rank)}`);
  return dc;
}

export type DcAdjustmentKey =
  | 'incrediblyEasy'
  | 'veryEasy'
  | 'easy'
  | 'hard'
  | 'veryHard'
  | 'incrediblyHard';

/** Aggiustamenti di CD. GM Core pag. 53, «DC Adjustments». */
export const DC_ADJUSTMENTS: Readonly<Record<DcAdjustmentKey, number>> = Object.freeze({
  incrediblyEasy: -10,
  veryEasy: -5,
  easy: -2,
  hard: 2,
  veryHard: 5,
  incrediblyHard: 10,
});

export type DcRarity = 'uncommon' | 'rare' | 'unique';

/** Rarita -> aggiustamento (stessa tabella: raro = molto difficile, ecc.). */
export const RARITY_ADJUSTMENT: Readonly<Record<DcRarity, DcAdjustmentKey>> = Object.freeze({
  uncommon: 'hard',
  rare: 'veryHard',
  unique: 'incrediblyHard',
});

export function dcAdjustment(key: DcAdjustmentKey): number {
  const value = ownValue(DC_ADJUSTMENTS, key);
  if (value === undefined) throw new RangeError(`aggiustamento di CD sconosciuto: ${String(key)}`);
  return value;
}

export function dcForRarity(baseDc: number, rarity: DcRarity): number {
  if (!Number.isFinite(baseDc)) throw new RangeError(`CD di base non valida: ${String(baseDc)}`);
  const adjustment = ownValue(RARITY_ADJUSTMENT, rarity);
  if (adjustment === undefined) throw new RangeError(`rarita sconosciuta: ${String(rarity)}`);
  return baseDc + dcAdjustment(adjustment);
}

// ---------------------------------------------------------------------------
// XP (GM Core pag. 56-57)
// ---------------------------------------------------------------------------

/** XP per traguardi (imprese). GM Core pag. 57, «XP Awards». */
export const ACCOMPLISHMENT_XP = Object.freeze({ minor: 10, moderate: 30, major: 80 });
export type AccomplishmentSize = keyof typeof ACCOMPLISHMENT_XP;

/** XP che fanno salire di livello (GM Core pag. 56). */
export const XP_PER_LEVEL = 1000;

export interface AdversaryXp {
  /** XP di una creatura (e di un pericolo complesso) con quella differenza di livello. */
  creature: number;
  complexHazard: number;
  /** Un pericolo semplice vale un quinto. */
  simpleHazard: number;
}

/** Indice = differenza (livello avversario - livello gruppo) + 4. GM Core pag. 57. */
const ADVERSARY_XP: readonly [number, number][] = Object.freeze([
  [10, 2],
  [15, 3],
  [20, 4],
  [30, 6],
  [40, 8],
  [60, 12],
  [80, 16],
  [120, 24],
  [160, 32],
] as [number, number][]);

/**
 * XP per differenza di livello rispetto al gruppo (-4..+4). Sotto -4 e banale
 * (0 XP); sopra +4 la tabella non prevede nulla (errore).
 */
export function adversaryXp(levelDelta: number): AdversaryXp {
  if (!Number.isInteger(levelDelta)) {
    throw new RangeError(`differenza di livello non valida: ${String(levelDelta)}`);
  }
  if (levelDelta < -4) return { creature: 0, complexHazard: 0, simpleHazard: 0 };
  if (levelDelta > 4) throw new RangeError('oltre livello gruppo +4 la tabella XP non prevede valori');
  const [creature, simple] = ADVERSARY_XP[levelDelta + 4];
  return { creature, complexHazard: creature, simpleHazard: simple };
}

// ---------------------------------------------------------------------------
// Caduta (Player Core pag. 421)
// ---------------------------------------------------------------------------

/** Oltre 1.500 piedi la caduta conta come 1.500 (750 danni). */
export const MAX_FALL_FEET = 1500;
/** Fino a questa distanza non c'e danno. */
export const SAFE_FALL_FEET = 5;
/** Riduzione per caduta su acqua o superficie morbida (piedi); 30 se ci si tuffa di proposito. */
export const SOFT_SURFACE_REDUCTION_FEET = 20;
export const SOFT_SURFACE_DIVE_REDUCTION_FEET = 30;

export interface FallingOptions {
  /** Atterraggio su acqua, neve o altra sostanza morbida. */
  softSurface?: boolean;
  /** Tuffo volontario (la riduzione sale a 30 piedi). */
  dive?: boolean;
  /** Profondita della sostanza: la riduzione non puo superarla. */
  depthFeet?: number;
}

/** Danni contundenti da caduta (meta della distanza effettiva). */
export function fallingDamage(distanceFeet: number, options: FallingOptions = {}): number {
  if (!Number.isFinite(distanceFeet) || distanceFeet < 0) {
    throw new RangeError(`distanza di caduta non valida: ${String(distanceFeet)}`);
  }
  if (options.depthFeet !== undefined && (!Number.isFinite(options.depthFeet) || options.depthFeet < 0)) {
    throw new RangeError(`profondita non valida: ${String(options.depthFeet)}`);
  }
  let distance = Math.min(distanceFeet, MAX_FALL_FEET);
  if (distance <= SAFE_FALL_FEET) return 0;
  if (options.softSurface) {
    let reduction = options.dive ? SOFT_SURFACE_DIVE_REDUCTION_FEET : SOFT_SURFACE_REDUCTION_FEET;
    if (options.depthFeet !== undefined) reduction = Math.min(reduction, options.depthFeet);
    distance = Math.max(0, distance - reduction);
  }
  if (distance <= SAFE_FALL_FEET) return 0;
  return Math.floor(distance / 2);
}

export type FallOnCreatureDegree = 'criticalSuccess' | 'success' | 'failure' | 'criticalFailure';

/** Danni a chi viene colpito dalla creatura che cade (Riflessi CD 15). */
export const FALL_ON_CREATURE_SAVE_DC = 15;

export function fallOnCreatureDamage(fallDamage: number, degree: FallOnCreatureDegree): number {
  if (!Number.isFinite(fallDamage) || fallDamage < 0) {
    throw new RangeError(`danno da caduta non valido: ${String(fallDamage)}`);
  }
  switch (degree) {
    case 'criticalSuccess':
      return 0;
    case 'success':
      return Math.floor(fallDamage / 4);
    case 'failure':
      return Math.floor(fallDamage / 2);
    case 'criticalFailure':
      return fallDamage;
    default:
      throw new RangeError(`grado di successo sconosciuto: ${String(degree)}`);
  }
}

// ---------------------------------------------------------------------------
// Danni ambientali e terreno pericoloso (GM Core pag. 90)
// ---------------------------------------------------------------------------

export type EnvironmentalDamageCategory = 'minor' | 'moderate' | 'major' | 'massive';

export interface DiceRange {
  /** Dadi minimi e massimi consigliati, tutti da `sides` facce. */
  minDice: number;
  maxDice: number;
  sides: number;
  /** Testo pronto, es. «4d6-6d6». */
  label: string;
}

function diceRange(minDice: number, maxDice: number, sides: number): DiceRange {
  return Object.freeze({ minDice, maxDice, sides, label: `${minDice}d${sides}-${maxDice}d${sides}` });
}

/**
 * UNICA costante dei danni ambientali: la usa anche il terreno pericoloso.
 * GM Core pag. 90, «Environmental Damage».
 */
export const ENVIRONMENTAL_DAMAGE: Readonly<Record<EnvironmentalDamageCategory, DiceRange>> = Object.freeze({
  minor: diceRange(1, 2, 6),
  moderate: diceRange(4, 6, 6),
  major: diceRange(8, 12, 6),
  massive: diceRange(18, 24, 6),
});

export function environmentalDamage(category: EnvironmentalDamageCategory): DiceRange {
  const entry = ownValue(ENVIRONMENTAL_DAMAGE, category);
  if (!entry) throw new RangeError(`categoria di danno ambientale sconosciuta: ${String(category)}`);
  return entry;
}

/** Il terreno pericoloso usa la tabella dei danni ambientali (stessa costante). */
export function hazardousTerrainDamage(category: EnvironmentalDamageCategory): DiceRange {
  return environmentalDamage(category);
}

// ---------------------------------------------------------------------------
// Porte, muri, saracinesche; forzare (GM Core pag. 93)
// ---------------------------------------------------------------------------

export type StructureKind = 'door' | 'wall' | 'portcullis';

export interface StructureStats {
  kind: StructureKind;
  /** Slug del materiale (la resa testuale e dell'interfaccia). */
  material: string;
  /** CD di Atletica per scalare. */
  climbDc: number;
  hardness: number;
  hp: number;
  /** Soglia di rottura (meta dei PF). */
  brokenThreshold: number;
}

function structure(
  kind: StructureKind,
  material: string,
  climbDc: number,
  hardness: number,
  hp: number,
): StructureStats {
  return Object.freeze({ kind, material, climbDc, hardness, hp, brokenThreshold: hp / 2 });
}

/** GM Core pag. 93, tabelle «Doors», «Walls», «Portcullises». */
export const STRUCTURES: readonly StructureStats[] = Object.freeze([
  structure('door', 'wood', 20, 10, 40),
  structure('door', 'stone', 30, 14, 56),
  structure('door', 'reinforced-wood', 15, 15, 60),
  structure('door', 'iron', 30, 18, 72),
  structure('wall', 'crumbling-masonry', 15, 10, 40),
  structure('wall', 'wooden-slats', 15, 10, 40),
  structure('wall', 'masonry', 20, 14, 56),
  structure('wall', 'hewn-stone', 30, 14, 56),
  structure('wall', 'iron', 40, 18, 72),
  structure('portcullis', 'wood', 10, 10, 40),
  structure('portcullis', 'iron', 10, 18, 72),
]);

export function structureStats(kind: StructureKind, material: string): StructureStats {
  const found = STRUCTURES.find((s) => s.kind === kind && s.material === material);
  if (!found) throw new RangeError(`struttura sconosciuta: ${String(kind)} / ${String(material)}`);
  return found;
}

/** Un oggetto riduce ogni danno subito della propria durezza. */
export function damageAfterHardness(damage: number, hardness: number): number {
  if (!Number.isFinite(damage) || damage < 0) throw new RangeError(`danno non valido: ${String(damage)}`);
  if (!Number.isFinite(hardness) || hardness < 0) throw new RangeError(`durezza non valida: ${String(hardness)}`);
  return Math.max(0, damage - hardness);
}

export type ForceOpenStructure =
  | 'stuckDoorOrWindow'
  | 'exceptionallyStuck'
  | 'liftWoodenPortcullis'
  | 'liftIronPortcullis'
  | 'bendMetalBars';

/** CD di Atletica per Forzare, senza serratura. GM Core pag. 93. */
export const FORCE_OPEN_DC: Readonly<Record<ForceOpenStructure, number>> = Object.freeze({
  stuckDoorOrWindow: 15,
  exceptionallyStuck: 20,
  liftWoodenPortcullis: 20,
  liftIronPortcullis: 30,
  bendMetalBars: 30,
});

/**
 * CD per Forzare. Con una serratura si parte dalla CD di Furto della serratura
 * resa «molto difficile» (+5); per sollevare una saracinesca vale la piu alta
 * tra quella e la tabella.
 */
export function forceOpenDc(structureKey: ForceOpenStructure, lockThieveryDc?: number): number {
  const table = ownValue(FORCE_OPEN_DC, structureKey);
  if (table === undefined) throw new RangeError(`struttura da forzare sconosciuta: ${String(structureKey)}`);
  if (lockThieveryDc === undefined) return table;
  if (!Number.isFinite(lockThieveryDc)) throw new RangeError(`CD della serratura non valida: ${String(lockThieveryDc)}`);
  const withLock = lockThieveryDc + DC_ADJUSTMENTS.veryHard;
  const isPortcullis = structureKey === 'liftWoodenPortcullis' || structureKey === 'liftIronPortcullis';
  return isPortcullis ? Math.max(table, withLock) : withLock;
}

// ---------------------------------------------------------------------------
// Guadagnare reddito (Player Core pag. 229; CD dalla tabella per livello)
// ---------------------------------------------------------------------------

export type IncomeRank = 'trained' | 'expert' | 'master' | 'legendary';

/** Importi in monete di rame (1 mo = 10 ma = 100 mr). */
const CP = 1;
const SP = 10;
const GP = 100;

interface IncomeRow {
  failure: number;
  trained: number;
  expert: number;
  master: number;
  legendary: number;
}

/** Player Core pag. 229, «Income Earned» (livello del compito 0-20), in rame al giorno. */
const INCOME_ROWS: readonly IncomeRow[] = Object.freeze([
  { failure: 1 * CP, trained: 5 * CP, expert: 5 * CP, master: 5 * CP, legendary: 5 * CP },
  { failure: 2 * CP, trained: 2 * SP, expert: 2 * SP, master: 2 * SP, legendary: 2 * SP },
  { failure: 4 * CP, trained: 3 * SP, expert: 3 * SP, master: 3 * SP, legendary: 3 * SP },
  { failure: 8 * CP, trained: 5 * SP, expert: 5 * SP, master: 5 * SP, legendary: 5 * SP },
  { failure: 1 * SP, trained: 7 * SP, expert: 8 * SP, master: 8 * SP, legendary: 8 * SP },
  { failure: 2 * SP, trained: 9 * SP, expert: 1 * GP, master: 1 * GP, legendary: 1 * GP },
  { failure: 3 * SP, trained: 1 * GP + 5 * SP, expert: 2 * GP, master: 2 * GP, legendary: 2 * GP },
  { failure: 4 * SP, trained: 2 * GP, expert: 2 * GP + 5 * SP, master: 2 * GP + 5 * SP, legendary: 2 * GP + 5 * SP },
  { failure: 5 * SP, trained: 2 * GP + 5 * SP, expert: 3 * GP, master: 3 * GP, legendary: 3 * GP },
  { failure: 6 * SP, trained: 3 * GP, expert: 4 * GP, master: 4 * GP, legendary: 4 * GP },
  { failure: 7 * SP, trained: 4 * GP, expert: 5 * GP, master: 6 * GP, legendary: 6 * GP },
  { failure: 8 * SP, trained: 5 * GP, expert: 6 * GP, master: 8 * GP, legendary: 8 * GP },
  { failure: 9 * SP, trained: 6 * GP, expert: 8 * GP, master: 10 * GP, legendary: 10 * GP },
  { failure: 1 * GP, trained: 7 * GP, expert: 10 * GP, master: 15 * GP, legendary: 15 * GP },
  { failure: 1 * GP + 5 * SP, trained: 8 * GP, expert: 15 * GP, master: 20 * GP, legendary: 20 * GP },
  { failure: 2 * GP, trained: 10 * GP, expert: 20 * GP, master: 28 * GP, legendary: 28 * GP },
  { failure: 2 * GP + 5 * SP, trained: 13 * GP, expert: 25 * GP, master: 36 * GP, legendary: 40 * GP },
  { failure: 3 * GP, trained: 15 * GP, expert: 30 * GP, master: 45 * GP, legendary: 55 * GP },
  { failure: 4 * GP, trained: 20 * GP, expert: 45 * GP, master: 70 * GP, legendary: 90 * GP },
  { failure: 6 * GP, trained: 30 * GP, expert: 60 * GP, master: 100 * GP, legendary: 130 * GP },
  { failure: 8 * GP, trained: 40 * GP, expert: 75 * GP, master: 150 * GP, legendary: 200 * GP },
]);

/** Riga «20 (critical)»: il successo critico di un compito di 20 livello (nessun importo per il fallimento). */
const INCOME_ROW_LEVEL_20_CRITICAL: Omit<IncomeRow, 'failure'> = Object.freeze({
  trained: 50 * GP,
  expert: 90 * GP,
  master: 175 * GP,
  legendary: 300 * GP,
});

export interface EarnIncomeInput {
  /** Livello del compito scelto (0-20). */
  taskLevel: number;
  rank: IncomeRank;
}

export interface EarnIncomeResult {
  /** CD della prova: quella per livello del compito. */
  dc: number;
  /** Importi al giorno, in monete di rame. */
  failure: number;
  success: number;
  /** Successo critico: importo del compito di livello +1 (a 20 la riga critica). */
  criticalSuccess: number;
  /** Fallimento critico: niente, e si perde il lavoro. */
  criticalFailure: 0;
}

export function earnIncome({ taskLevel, rank }: EarnIncomeInput): EarnIncomeResult {
  assertInteger('livello del compito', taskLevel, 0, 20);
  if (rank !== 'trained' && rank !== 'expert' && rank !== 'master' && rank !== 'legendary') {
    throw new RangeError(`grado non valido per Guadagnare reddito: ${String(rank)}`);
  }
  const row = INCOME_ROWS[taskLevel];
  const critical = taskLevel === 20 ? INCOME_ROW_LEVEL_20_CRITICAL[rank] : INCOME_ROWS[taskLevel + 1][rank];
  return {
    dc: dcByLevel(taskLevel),
    failure: row.failure,
    success: row[rank],
    criticalSuccess: critical,
    criticalFailure: 0,
  };
}

export interface Coins {
  gp: number;
  sp: number;
  cp: number;
}

/** Spezza un importo in rame in monete (1 mo = 10 ma = 100 mr). */
export function coinsFromCopper(copper: number): Coins {
  if (!Number.isInteger(copper) || copper < 0) throw new RangeError(`importo non valido: ${String(copper)}`);
  return { gp: Math.floor(copper / GP), sp: Math.floor((copper % GP) / SP), cp: copper % SP };
}

// ---------------------------------------------------------------------------
// Prove semplici e prove di recupero (Player Core, regole di gioco)
// ---------------------------------------------------------------------------

export type FlatCheckOutcome = 'success' | 'failure';

/**
 * Prova semplice: d20 senza modificatori contro la CD. CD 1 o meno riesce sempre,
 * CD 21 o piu fallisce sempre (nessun tiro).
 */
export function flatCheck({ roll, dc }: { roll: number; dc: number }): FlatCheckOutcome {
  assertInteger('tiro d20', roll, 1, 20);
  if (!Number.isFinite(dc)) throw new RangeError(`CD non valida: ${String(dc)}`);
  if (dc <= 1) return 'success';
  if (dc >= 21) return 'failure';
  return roll >= dc ? 'success' : 'failure';
}

export type FlatCheckKind = 'concealed' | 'hidden';

/** CD delle prove semplici per colpire chi e occultato o nascosto. */
export const FLAT_CHECK_DC: Readonly<Record<FlatCheckKind, number>> = Object.freeze({
  concealed: 5,
  hidden: 11,
});

export function flatCheckDc(kind: FlatCheckKind): number {
  const dc = ownValue(FLAT_CHECK_DC, kind);
  if (dc === undefined) throw new RangeError(`tipo di prova semplice sconosciuto: ${String(kind)}`);
  return dc;
}

/** Prova di recupero all'inizio del turno da morente: prova semplice CD 10 + valore di morente (1-3). */
export function recoveryCheckDc({ dying }: { dying: number }): number {
  assertInteger('valore di morente', dying, 1, 3);
  return 10 + dying;
}

// ---------------------------------------------------------------------------
// Testi brevi (chiavi i18n `gmCheat.*`, scritti da noi)
// ---------------------------------------------------------------------------

export type CheatRuleSectionId = 'cover' | 'terrain' | 'dying' | 'unconscious' | 'detecting' | 'flatCheck';

export interface CheatRuleSection {
  id: CheatRuleSectionId;
  titleKey: string;
  lineKeys: readonly string[];
}

function section(id: CheatRuleSectionId, lines: readonly string[]): CheatRuleSection {
  return Object.freeze({
    id,
    titleKey: `gmCheat.rule.${id}.title`,
    lineKeys: Object.freeze(lines.map((line) => `gmCheat.rule.${id}.${line}`)),
  });
}

/** Sezioni testuali nell'ordine di visualizzazione; le chiavi esistono in EN e IT. */
export const CHEAT_RULE_SECTIONS: readonly CheatRuleSection[] = Object.freeze([
  section('cover', ['line', 'lesser', 'standard', 'greater']),
  section('terrain', ['difficult', 'greater', 'hazardous', 'narrow', 'uneven', 'incline']),
  section('dying', ['knockedOut', 'recovery', 'wounded', 'doomed', 'massive']),
  section('unconscious', ['rule', 'wake']),
  section('detecting', ['ladder', 'concealed', 'hidden', 'undetected']),
  section('flatCheck', ['rule', 'limits', 'multiple']),
]);

// ---------------------------------------------------------------------------
// Etichette del modale (F6 L14b): sezioni, indice, ricerca e prova semplice
// ---------------------------------------------------------------------------

export type CheatTableId =
  | 'dc'
  | 'simpleDc'
  | 'xp'
  | 'falling'
  | 'environment'
  | 'structures'
  | 'forceOpen'
  | 'income';

/** Una sezione di schede d'azione per ogni gruppo di `COMBAT_ACTION_GROUPS` (id `actions-<gruppo>`). */
export type CheatActionSectionId = `actions-${CombatActionGroup}`;
/** Un blocco di regola di combattimento di `COMBAT_RULE_BLOCKS` (id `combat-<blocco>`). */
export type CheatCombatRuleSectionId = `combat-${CombatRuleBlock['id']}`;

export type CheatSectionId =
  | CheatTableId
  | CheatRuleSectionId
  | CheatActionSectionId
  | CheatCombatRuleSectionId
  | 'conditions'
  | 'counteract'
  | 'monster-abilities'
  | 'monster-recharge';

/** Blocchi dell'indice: cosa serve a meta partita, i mostri, i numeri di preparazione e viaggio. */
export type CheatGroupId = 'combat' | 'monsters' | 'numbers';

export interface CheatSectionMeta {
  id: CheatSectionId;
  /**
   * `actions` = schede d'azione, `combatRules` = blocchi di regola di combattimento, `conditions` = condizioni frequenti,
   * `monsterAbilities` = schede del glossario delle abilita dei mostri, `monsterRecharge` = regola delle ricariche.
   */
  kind: 'table' | 'rules' | 'actions' | 'combatRules' | 'conditions' | 'counteract' | 'monsterAbilities' | 'monsterRecharge';
  group: CheatGroupId;
  titleKey: string;
  /** Chiavi i18n dei testi che la ricerca guarda (titolo compreso). */
  searchKeys: readonly string[];
  /** Testi grezzi cercati in ogni lingua (nomi inglesi, parole chiave): «grapple» trova Lottare anche con l'interfaccia italiana. */
  searchTerms?: readonly string[];
}

const keys = (prefix: string, names: readonly string[]): string[] => names.map((n) => `${prefix}.${n}`);

export const CHEAT_RANK_IDS: readonly ProficiencyRank[] = Object.freeze([
  'untrained',
  'trained',
  'expert',
  'master',
  'legendary',
]);
export const CHEAT_ADJUSTMENT_IDS: readonly DcAdjustmentKey[] = Object.freeze([
  'incrediblyEasy',
  'veryEasy',
  'easy',
  'hard',
  'veryHard',
  'incrediblyHard',
]);
export const CHEAT_RARITY_IDS: readonly DcRarity[] = Object.freeze(['uncommon', 'rare', 'unique']);
export const CHEAT_ACCOMPLISHMENT_IDS: readonly AccomplishmentSize[] = Object.freeze(['minor', 'moderate', 'major']);
export const CHEAT_ENVIRONMENT_IDS: readonly EnvironmentalDamageCategory[] = Object.freeze([
  'minor',
  'moderate',
  'major',
  'massive',
]);
export const CHEAT_FORCE_OPEN_IDS: readonly ForceOpenStructure[] = Object.freeze([
  'stuckDoorOrWindow',
  'exceptionallyStuck',
  'liftWoodenPortcullis',
  'liftIronPortcullis',
  'bendMetalBars',
]);
const CHEAT_KIND_IDS: readonly StructureKind[] = ['door', 'wall', 'portcullis'];
const CHEAT_MATERIAL_IDS: readonly string[] = [
  'wood',
  'stone',
  'reinforced-wood',
  'iron',
  'crumbling-masonry',
  'wooden-slats',
  'masonry',
  'hewn-stone',
];
const CHEAT_COLUMN_IDS: readonly string[] = [
  'level',
  'dc',
  'spellRank',
  'proficiency',
  'adjustment',
  'rarity',
  'difference',
  'creatureXp',
  'simpleHazardXp',
  'accomplishment',
  'xp',
  'distance',
  'damage',
  'category',
  'structure',
  'material',
  'climbDc',
  'hardness',
  'hp',
  'broken',
  'failure',
  'trained',
  'expert',
  'master',
  'legendary',
];

function tableSection(id: CheatTableId, searchKeys: readonly string[], group: CheatGroupId = 'numbers'): CheatSectionMeta {
  const titleKey = `gmCheat.table.${id}.title`;
  return Object.freeze({
    id,
    kind: 'table' as const,
    group,
    titleKey,
    searchKeys: Object.freeze([titleKey, ...searchKeys]),
  });
}

const col = (...names: string[]): string[] => keys('gmCheat.col', names);

/** Tabelle numeriche, nell'ordine di visualizzazione (prima le tabelle, poi le regole brevi). */
const TABLE_SECTIONS: readonly CheatSectionMeta[] = [
  tableSection('dc', [...col('level', 'dc', 'spellRank'), 'gmCheat.table.dc.note']),
  tableSection('simpleDc', [
    ...col('proficiency', 'adjustment', 'rarity'),
    ...keys('gmCheat.rank', CHEAT_RANK_IDS),
    ...keys('gmCheat.adj', CHEAT_ADJUSTMENT_IDS),
    ...keys('gmCheat.rarity', CHEAT_RARITY_IDS),
    'gmCheat.table.simpleDc.note',
  ]),
  // Gli XP per avversario sono la tabella dei mostri, dopo le abilita dei mostri e le ricariche (L17-11)
  tableSection('xp', [
    ...col('difference', 'creatureXp', 'simpleHazardXp', 'accomplishment', 'xp'),
    ...keys('gmCheat.accomplishment', CHEAT_ACCOMPLISHMENT_IDS),
    'gmCheat.table.xp.note',
  ], 'monsters'),
  tableSection('falling', [
    ...col('distance', 'damage'),
    ...keys('gmCheat.table.falling', ['rule', 'soft', 'max', 'onCreature']),
  ]),
  tableSection('environment', [
    ...col('category', 'damage'),
    ...keys('gmCheat.envCategory', CHEAT_ENVIRONMENT_IDS),
    'gmCheat.table.environment.note',
  ]),
  tableSection('structures', [
    ...col('structure', 'material', 'climbDc', 'hardness', 'hp', 'broken'),
    ...keys('gmCheat.kind', CHEAT_KIND_IDS),
    ...keys('gmCheat.material', CHEAT_MATERIAL_IDS),
    'gmCheat.table.structures.note',
  ]),
  tableSection('forceOpen', [
    ...col('structure', 'dc'),
    ...keys('gmCheat.force', CHEAT_FORCE_OPEN_IDS),
    'gmCheat.table.forceOpen.note',
  ]),
  tableSection('income', [
    ...col('level', 'dc', 'failure', 'trained', 'expert', 'master', 'legendary'),
    'gmCheat.table.income.note',
  ]),
];

// ---------------------------------------------------------------------------
// Condizioni frequenti (F6 L17-2): nome e riga d'effetto sono testi nostri; il testo completo
// e quello del browser dei contenuti (stessa voce, cercata per `id` Foundry).
// ---------------------------------------------------------------------------

export interface CheatCondition {
  /** `_id` Foundry (uguale a `BrowseItem.id` della categoria condizioni). */
  id: string;
  /** Slug come in `conditionNameTranslations` (il nome italiano di `gmCheat.cond.<slug>.name` deve coincidere). */
  slug: string;
  nameEn: string;
}

const cond = (id: string, slug: string, nameEn: string): CheatCondition => Object.freeze({ id, slug, nameEn });

/** Le condizioni che il GM applica piu spesso, in ordine di scheda. */
export const CHEAT_CONDITIONS: readonly CheatCondition[] = Object.freeze([
  cond('AJh5ex99aV6VTggg', 'off-guard', 'Off-Guard'),
  cond('TBSHQspnbcqxsmjL', 'frightened', 'Frightened'),
  cond('kWc1fhmv9LBiTuei', 'grabbed', 'Grabbed'),
  cond('VcDeM8A5oI6VqhbM', 'restrained', 'Restrained'),
  cond('eIcWbB5o3pP6OIMe', 'immobilized', 'Immobilized'),
  cond('j91X7x0XSomq8d60', 'prone', 'Prone'),
  cond('XgEqL1kFApUbl5Z2', 'blinded', 'Blinded'),
  cond('TkIyaNPgTZFBCCuh', 'dazzled', 'Dazzled'),
  cond('9PR9y0bi4JPKnHPR', 'deafened', 'Deafened'),
  cond('dfCMdR4wnpbYNTix', 'stunned', 'Stunned'),
  cond('xYTAsEpcJE1Ccni3', 'slowed', 'Slowed'),
  cond('6uEgoh53GbXuHpTF', 'paralyzed', 'Paralyzed'),
  cond('fesd1n5eVhpCSS18', 'sickened', 'Sickened'),
  cond('i3OJZU2nk64Df3xm', 'clumsy', 'Clumsy'),
  cond('MIRkyAjyBeXivMa7', 'enfeebled', 'Enfeebled'),
  cond('e1XGnhKNSQIm5IXg', 'stupefied', 'Stupefied'),
  cond('sDPxOjQ9kx2RZE8D', 'fleeing', 'Fleeing'),
  cond('DmAIPqOBomZ7H95W', 'concealed', 'Concealed'),
  cond('iU0fEDdBp3rXpTMC', 'hidden', 'Hidden'),
  cond('VRSef5y1LmL2Hkjf', 'undetected', 'Undetected'),
  cond('zJxUflt9np0q4yML', 'invisible', 'Invisible'),
  cond('lDVqvLKA6eF3Df60', 'persistent-damage', 'Persistent Damage'),
]);

export const conditionNameKey = (c: Pick<CheatCondition, 'slug'>): string => `gmCheat.cond.${c.slug}.name`;
export const conditionEffectKey = (c: Pick<CheatCondition, 'slug'>): string => `gmCheat.cond.${c.slug}.effect`;

// ---------------------------------------------------------------------------
// Sezioni e gruppi dell'indice
// ---------------------------------------------------------------------------

const frozen = <T>(list: readonly T[]): readonly T[] => Object.freeze([...list]);

/** Parole inglesi per gruppo di azioni, oltre ai nomi inglesi delle singole schede. */
const ACTION_GROUP_TERMS: Readonly<Record<CombatActionGroup, readonly string[]>> = {
  maneuvers: ['athletics', 'maneuver', 'combat maneuver'],
  deception: ['deception', 'intimidation', 'bluff'],
  support: ['support', 'defense', 'defence'],
  position: ['movement', 'position', 'time'],
  stealth: ['stealth', 'sneaking'],
  healing: ['medicine', 'healing', 'first aid'],
};

/** Parole inglesi per blocco di regola di combattimento. */
const COMBAT_RULE_TERMS: Readonly<Record<CombatRuleBlock['id'], readonly string[]>> = {
  map: ['map', 'multiple attack penalty', 'agile'],
  degrees: ['degrees of success', 'critical success', 'critical failure', 'natural 20', 'natural 1'],
  flanking: ['flank', 'flanking', 'off-guard'],
  persistent: ['persistent damage', 'flat check', 'bleed'],
  basicSave: ['basic save', 'basic saving throw'],
  reactions: ['reaction', 'reactive strike', 'attack of opportunity'],
};

const slugWords = (slug: string): string => slug.replace(/-/g, ' ');

const ACTION_SECTIONS: readonly CheatSectionMeta[] = frozen(
  COMBAT_ACTION_GROUPS.map((group): CheatSectionMeta => {
    const cards = combatCardsByGroup(group);
    const titleKey = `gmCheat.combat.group.${group}`;
    return Object.freeze({
      id: `actions-${group}` as const,
      kind: 'actions' as const,
      group: 'combat' as const,
      titleKey,
      searchKeys: Object.freeze([
        titleKey,
        ...cards.flatMap((c) => [...combatActionKeys(c), ...(c.skill === 'none' ? [] : [`gmCheat.combat.skill.${c.skill}`])]),
      ]),
      searchTerms: Object.freeze([...ACTION_GROUP_TERMS[group], ...cards.flatMap((c) => [c.nameEn, slugWords(c.slug)])]),
    });
  }),
);

const COMBAT_RULE_SECTIONS: readonly CheatSectionMeta[] = frozen(
  COMBAT_RULE_BLOCKS.map(
    (b): CheatSectionMeta =>
      Object.freeze({
        id: `combat-${b.id}` as const,
        kind: 'combatRules' as const,
        group: 'combat' as const,
        titleKey: b.titleKey,
        searchKeys: Object.freeze([b.titleKey, ...b.lineKeys]),
        searchTerms: Object.freeze([...COMBAT_RULE_TERMS[b.id]]),
      }),
  ),
);

const CONDITIONS_SECTION: CheatSectionMeta = Object.freeze({
  id: 'conditions' as const,
  kind: 'conditions' as const,
  group: 'combat' as const,
  titleKey: 'gmCheat.cond.title',
  searchKeys: Object.freeze(['gmCheat.cond.title', 'gmCheat.cond.hint', ...CHEAT_CONDITIONS.flatMap((c) => [conditionNameKey(c), conditionEffectKey(c)])]),
  searchTerms: Object.freeze(CHEAT_CONDITIONS.flatMap((c) => [c.nameEn, slugWords(c.slug)])),
});

// Controbilanciare (counteract): regola breve e calcolatore (`gmCheatCounteract.ts`); la ricerca guarda titolo e righe di regola
const COUNTERACT_SECTION: CheatSectionMeta = Object.freeze({
  id: 'counteract' as const,
  kind: 'counteract' as const,
  group: 'combat' as const,
  titleKey: COUNTERACT_TITLE_KEY,
  searchKeys: Object.freeze([COUNTERACT_TITLE_KEY, ...COUNTERACT_LINES]),
  searchTerms: COUNTERACT_TERMS,
});

// Abilita dei mostri e ricariche (F6 L17-11): i testi delle schede sono quelli del glossario di L17-3;
// la ricerca guarda i nomi (italiani e inglesi) e non i testi lunghi, per non far comparire la sezione a ogni parola.
const MONSTER_ABILITIES_SECTION: CheatSectionMeta = Object.freeze({
  id: 'monster-abilities' as const,
  kind: 'monsterAbilities' as const,
  group: 'monsters' as const,
  titleKey: MONSTER_ABILITIES_TITLE_KEY,
  searchKeys: Object.freeze([MONSTER_ABILITIES_TITLE_KEY, ...MONSTER_ABILITY_ENTRIES.map((e) => monsterAbilityNameKey(e.slug))]),
  searchTerms: Object.freeze([...MONSTER_ABILITY_TERMS, ...MONSTER_ABILITY_ENTRIES.flatMap(monsterAbilitySearchTerms)]),
});

const MONSTER_RECHARGE_SECTION: CheatSectionMeta = Object.freeze({
  id: 'monster-recharge' as const,
  kind: 'monsterRecharge' as const,
  group: 'monsters' as const,
  titleKey: MONSTER_RECHARGE_TITLE_KEY,
  searchKeys: Object.freeze([MONSTER_RECHARGE_TITLE_KEY, ...MONSTER_RECHARGE_LINES]),
  searchTerms: Object.freeze([...MONSTER_RECHARGE_TERMS]),
});

const RULE_SECTIONS: readonly CheatSectionMeta[] = frozen(
  CHEAT_RULE_SECTIONS.map(
    (s): CheatSectionMeta =>
      Object.freeze({
        id: s.id,
        kind: 'rules' as const,
        // Copertura, riconoscere e prova semplice servono in combattimento; terreno e morte con i numeri di viaggio
        group: s.id === 'cover' || s.id === 'detecting' || s.id === 'flatCheck' ? ('combat' as const) : ('numbers' as const),
        titleKey: s.titleKey,
        searchKeys: Object.freeze([s.titleKey, ...s.lineKeys]),
      }),
  ),
);

const SECTION_BY_ID: ReadonlyMap<CheatSectionId, CheatSectionMeta> = new Map(
  [...TABLE_SECTIONS, ...ACTION_SECTIONS, ...COMBAT_RULE_SECTIONS, CONDITIONS_SECTION, COUNTERACT_SECTION, MONSTER_ABILITIES_SECTION, MONSTER_RECHARGE_SECTION, ...RULE_SECTIONS].map((s) => [s.id, s]),
);

const sectionsOf = (ids: readonly CheatSectionId[]): CheatSectionMeta[] =>
  ids.map((id) => {
    const found = SECTION_BY_ID.get(id);
    if (!found) throw new Error(`sezione del cheat sheet sconosciuta: ${id}`);
    return found;
  });

export interface CheatGroup {
  id: CheatGroupId;
  titleKey: string;
  sections: readonly CheatSectionMeta[];
}

const makeGroup = (id: CheatGroupId, sectionIds: readonly CheatSectionId[]): CheatGroup => {
  const sections = sectionsOf(sectionIds);
  for (const s of sections) {
    if (s.group !== id) throw new Error(`la sezione ${s.id} appartiene al gruppo ${s.group}, non a ${id}`);
  }
  return Object.freeze({ id, titleKey: `gmCheat.ui.group.${id}`, sections: Object.freeze(sections) });
};

/**
 * Gruppi dell'indice, in ordine: il combattimento per primo (e quel che serve a meta partita). Dentro il
 * gruppo l'ordine e quello delle sezioni; la ricerca vuota rispetta questo ordine.
 */
export const CHEAT_GROUPS: readonly CheatGroup[] = Object.freeze([
  makeGroup('combat', [
    'combat-map',
    'combat-degrees',
    'actions-maneuvers',
    'actions-deception',
    'actions-support',
    'actions-position',
    'actions-stealth',
    'actions-healing',
    'conditions',
    'combat-flanking',
    'combat-persistent',
    'combat-basicSave',
    'combat-reactions',
    'counteract',
    'cover',
    'detecting',
    'flatCheck',
  ]),
  makeGroup('monsters', ['monster-abilities', 'monster-recharge', 'xp']),
  makeGroup('numbers', ['dc', 'simpleDc', 'falling', 'environment', 'structures', 'forceOpen', 'income', 'terrain', 'dying', 'unconscious']),
]);

/** Tutte le sezioni del modale, nell'ordine dei gruppi dell'indice. */
export const CHEAT_SECTIONS: readonly CheatSectionMeta[] = Object.freeze(CHEAT_GROUPS.flatMap((g) => [...g.sections]));

/** Sezioni raggruppate come nell'indice; i gruppi senza sezioni (dopo una ricerca) spariscono. */
export function groupCheatSections(sections: readonly CheatSectionMeta[]): { group: CheatGroup; sections: CheatSectionMeta[] }[] {
  return CHEAT_GROUPS.map((g) => ({ group: g, sections: sections.filter((s) => s.group === g.id) })).filter((g) => g.sections.length > 0);
}

/** Chiavi dell'interfaccia del modale (non legate a una sola sezione). */
const CHEAT_UI_KEYS: readonly string[] = [
  ...keys('gmCheat.ui', ['title', 'open', 'close', 'index', 'searchLabel', 'searchPlaceholder', 'noResults', 'browseNote', 'browseLink', 'fullText', 'fullTextOf']),
  ...keys('gmCheat.ui.group', ['combat', 'monsters', 'numbers']),
  ...keys('gmCheat.flat', ['dc', 'concealed', 'hidden', 'custom', 'roll', 'outcome', 'success', 'failure', 'auto', 'rolling', 'log']),
  ...keys('gmCheat.coin', ['gp', 'sp', 'cp']),
];

/** Chiavi i18n del cheat sheet: testi brevi, tabelle e interfaccia. Il test di parita EN/IT le confronta con i dizionari. */
export const GM_CHEAT_I18N_KEYS: readonly string[] = Object.freeze(
  Array.from(
    new Set([
      ...CHEAT_RULE_SECTIONS.flatMap((s) => [s.titleKey, ...s.lineKeys]),
      ...CHEAT_SECTIONS.flatMap((s) => s.searchKeys),
      ...CHEAT_COLUMN_IDS.map((id) => `gmCheat.col.${id}`),
      ...CHEAT_UI_KEYS,
      ...GM_CHEAT_COMBAT_I18N_KEYS,
      ...GM_CHEAT_MONSTER_I18N_KEYS,
      ...GM_CHEAT_COUNTERACT_I18N_KEYS,
    ]),
  ),
);

// ---------------------------------------------------------------------------
// Ricerca nelle voci e prova semplice (logica pura del modale)
// ---------------------------------------------------------------------------

/** Minuscolo, senza accenti e senza spazi ai bordi. */
export function normalizeCheatSearch(text: string): string {
  return foldQuery(text);
}

/**
 * Sezioni che contengono TUTTE le parole cercate (nel titolo, nelle regole, nelle etichette
 * delle tabelle e nei `searchTerms` fissi: nomi inglesi e parole chiave). Ricerca vuota = tutte le
 * sezioni, nell'ordine dei gruppi; nessuna corrispondenza = elenco vuoto.
 * `resolve` traduce una chiave i18n nel testo della lingua corrente.
 */
export function filterCheatSections(
  query: string,
  sections: readonly CheatSectionMeta[],
  resolve: (key: string) => string,
): CheatSectionMeta[] {
  const words = normalizeCheatSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...sections];
  return sections.filter((section) => {
    const haystack = normalizeCheatSearch([...section.searchKeys.map(resolve), ...(section.searchTerms ?? [])].join(' '));
    return words.every((word) => haystack.includes(word));
  });
}

/** Con CD 1 o meno (successo) o 21 o piu (fallimento) la regola non chiede di tirare. */
export function flatCheckNeedsRoll(dc: number): boolean {
  if (!Number.isFinite(dc)) throw new RangeError(`CD non valida: ${String(dc)}`);
  return dc > 1 && dc < 21;
}

/** Valore naturale del d20 di un tiro del registro (primo d20; se manca, il totale). */
export function naturalD20(roll: { total: number; rolls: readonly { sides: number; results: readonly number[] }[] }): number {
  const d20 = roll.rolls.find((r) => r.sides === 20);
  return d20?.results[0] ?? roll.total;
}

/**
 * Prossimo elemento col focus in un ciclo di `count` elementi (Tab / Maiusc+Tab dentro il modale).
 * `current` = indice dell'elemento col focus, -1 se il focus e fuori dall'elenco.
 */
export function nextFocusIndex(count: number, current: number, backwards: boolean): number {
  if (count <= 0) return -1;
  if (current < 0) return backwards ? count - 1 : 0;
  return backwards ? (current - 1 + count) % count : (current + 1) % count;
}

/**
 * Elementi raggiungibili con Tab dentro il modale e la sovrapposizione «Testo completo». Include `summary`
 * (le intestazioni delle schede `<details>` si aprono da tastiera con Invio o Spazio), `select` e `textarea`.
 */
export const CHEAT_FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, a[href], [tabindex]:not([tabindex="-1"])';

export type OverlayKeyAction = { kind: 'close' } | { kind: 'focus'; index: number } | { kind: 'ignore' };

/**
 * Tasto premuto con la sovrapposizione «Testo completo» aperta: Esc la chiude (e basta), Tab e Maiusc+Tab
 * restano dentro il suo pannello (`count` elementi raggiungibili, `current` = indice del focus, -1 se fuori).
 */
export function overlayKeyAction(input: { key: string; shiftKey: boolean; count: number; current: number }): OverlayKeyAction {
  if (input.key === 'Escape') return { kind: 'close' };
  if (input.key !== 'Tab') return { kind: 'ignore' };
  const index = nextFocusIndex(input.count, input.current, input.shiftKey);
  return index < 0 ? { kind: 'ignore' } : { kind: 'focus', index };
}

/** Esc sul modale (senza sovrapposizione): prima svuota la ricerca, poi chiude. */
export function modalEscapeAction(query: string): 'clearQuery' | 'close' {
  return query ? 'clearQuery' : 'close';
}

/** Esito d20 contro CD -> chiave del testo «successo» / «fallimento». */
export function flatCheckOutcomeKey(input: { roll: number; dc: number }): string {
  return `gmCheat.flat.${flatCheck(input)}`;
}
