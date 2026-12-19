/**
 * Cheat sheet del GM: «Controbilanciare» (counteract), dati e calcolatore, nessuna UI.
 *
 * Regole dal Player Core remaster (pag. 431, «Counteracting»; Dispel Magic pag. 303 e il talento
 * Counterspell): il testo non e' copiato, le righe in `gmCheat.counteract.*` sono parafrasi nostre.
 *  - rango di controbilanciamento: se l'effetto e' un incantesimo e' il suo rango; altrimenti meta' del livello
 *    arrotondata per eccesso (minimo 0). Un effetto di livello poco chiaro che viene da una creatura usa
 *    meta' del livello della creatura (arrotondata per eccesso);
 *  - prova: modificatore + d20 contro la CD del bersaglio (CD dell'incantatore per un incantesimo, CD
 *    dell'affezione per un'affezione, oppure una CD calcolata dal livello dell'effetto). Per gli incantesimi
 *    il modificatore e' il modificatore dell'attributo da incantatore + il bonus di competenza (Player Core
 *    pag. 431), piu' solo i bonus e le penalita' che valgono per le prove di controbilanciamento;
 *  - esiti: successo critico = si controbilancia se il rango del bersaglio supera il tuo di non piu' di 3;
 *    successo = non piu' di 1; fallimento = solo se il rango del bersaglio e' inferiore al tuo;
 *    fallimento critico = mai. Il grado di successo e' quello normale (CD +/- 10, 20 e 1 naturali).
 * Gli errori di ingresso sono `RangeError`, mai `undefined` o `NaN`.
 */

import { degreeOfSuccess, type DegreeOfSuccess } from './gmCheatCombat';

/** Il rango del bersaglio puo superare il tuo di questo valore, per grado di successo (Player Core pag. 431). */
export const COUNTERACT_RANK_ALLOWANCE: Readonly<Record<DegreeOfSuccess, number | null>> = Object.freeze({
  criticalSuccess: 3,
  success: 1,
  // Fallimento: solo ranghi inferiori (differenza massima -1)
  failure: -1,
  // Fallimento critico: nessun bersaglio
  criticalFailure: null,
});

/** Rango di controbilanciamento di un effetto che non e' un incantesimo: meta' del livello, per eccesso, minimo 0. */
export function counteractRankFromLevel(level: number): number {
  if (!Number.isFinite(level) || !Number.isInteger(level)) throw new RangeError(`livello non valido: ${String(level)}`);
  return Math.max(0, Math.ceil(level / 2));
}

export type CounteractSource = 'spell' | 'level';

/** Rango di controbilanciamento di chi tenta: il rango dell'incantesimo, oppure meta' del livello. */
export function counteractRank(source: CounteractSource, value: number): number {
  if (!Number.isInteger(value)) throw new RangeError(`valore non valido: ${String(value)}`);
  if (source === 'spell') {
    if (value < 0 || value > 10) throw new RangeError(`rango incantesimo deve essere tra 0 e 10 (ricevuto ${String(value)})`);
    return value;
  }
  return counteractRankFromLevel(value);
}

export interface CounteractInput {
  /** Il tuo rango di controbilanciamento. */
  yourRank: number;
  /** Totale della prova (d20 + modificatore). */
  total: number;
  /** CD del bersaglio. */
  dc: number;
  /** Rango di controbilanciamento del bersaglio (rango dell'incantesimo, o meta' del livello). */
  targetRank: number;
  /** d20 naturale, se noto: un 20 alza il grado di successo di uno, un 1 lo abbassa di uno. */
  natural?: number;
}

export interface CounteractOutcome {
  degree: DegreeOfSuccess;
  /** Il bersaglio e' controbilanciato. */
  counteracted: boolean;
  /** Il rango piu alto che questo esito controbilancia, `null` se non controbilancia niente (fallimento critico o rango 0 sotto lo zero). */
  maxTargetRank: number | null;
}

/** Esito di una prova di controbilanciamento: grado di successo, se il bersaglio e' controbilanciato e fino a che rango si arriva. */
export function counteractOutcome({ yourRank, total, dc, targetRank, natural }: CounteractInput): CounteractOutcome {
  if (!Number.isInteger(yourRank) || yourRank < 0) throw new RangeError(`rango di controbilanciamento non valido: ${String(yourRank)}`);
  if (!Number.isInteger(targetRank) || targetRank < 0) throw new RangeError(`rango del bersaglio non valido: ${String(targetRank)}`);
  const degree = degreeOfSuccess({ total, dc, natural });
  const allowance = COUNTERACT_RANK_ALLOWANCE[degree];
  if (allowance === null) return { degree, counteracted: false, maxTargetRank: null };
  const maxTargetRank = yourRank + allowance;
  return { degree, counteracted: targetRank <= maxTargetRank, maxTargetRank: maxTargetRank < 0 ? null : maxTargetRank };
}

/** Campi d20 naturale e totale del calcolatore, come testo scritto dall'utente. */
export interface CounteractRollFields {
  naturalText: string;
  totalText: string;
}

/**
 * Il totale scritto a mano non viene piu' da quel d20: il d20 naturale va svuotato, altrimenti un 20 naturale
 * tirato prima alzerebbe di un grado anche un totale nuovo (20 naturale, poi totale 15 contro CD 20: fallimento, non successo).
 */
export function fieldsAfterTotalEdit(totalText: string): CounteractRollFields {
  return { naturalText: '', totalText };
}

// ---------------------------------------------------------------------------
// Voce del cheat sheet: chiavi e parole cercate
// ---------------------------------------------------------------------------

export const COUNTERACT_TITLE_KEY = 'gmCheat.counteract.title';

/** Righe della regola, in ordine di lettura (i testi stanno in en.ts / it.ts). */
export const COUNTERACT_LINES: readonly string[] = Object.freeze(
  ['rank', 'check', 'dc', 'critSuccess', 'success', 'failure', 'critFailure', 'result', 'counterspell', 'dispel'].map(
    (line) => `gmCheat.counteract.${line}`,
  ),
);

/** Etichette e messaggi del calcolatore. */
export const COUNTERACT_CALC_KEYS: readonly string[] = Object.freeze(
  [
    'calc.title',
    'calc.source',
    'calc.source.spell',
    'calc.source.level',
    'calc.value.spell',
    'calc.value.level',
    'calc.yourRank',
    'calc.modifier',
    'calc.natural',
    'calc.total',
    'calc.dc',
    'calc.targetSource',
    'calc.targetValue.spell',
    'calc.targetValue.level',
    'calc.targetRank',
    'calc.roll',
    'calc.log',
    'calc.rolling',
    'calc.missing',
    'calc.counteracted',
    'calc.notCounteracted',
    'calc.reach',
    'calc.reachNone',
    'calc.result',
  ].map((k) => `gmCheat.counteract.${k}`),
);

/** Parole (inglesi e italiane) cercate oltre ai testi della voce: «counterspell» e «dispel» trovano la voce anche con l'interfaccia italiana. */
export const COUNTERACT_TERMS: readonly string[] = Object.freeze([
  'counteract',
  'counteracting',
  'counteract check',
  'counteract rank',
  'counterspell',
  'dispel',
  'dispel magic',
  'contrastare',
  'controbilanciamento',
  'controincantesimo',
  'dissolvere',
  'dissolvi magia',
]);

export const GM_CHEAT_COUNTERACT_I18N_KEYS: readonly string[] = Object.freeze([
  COUNTERACT_TITLE_KEY,
  ...COUNTERACT_LINES,
  ...COUNTERACT_CALC_KEYS,
]);
