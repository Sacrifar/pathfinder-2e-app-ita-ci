/**
 * Cheat sheet del GM (F6 L17-1): dati e logica del combattimento, nessuna UI.
 *
 * Funzioni pure (penalita per attacchi multipli, gradi di successo, CD di recupero dei
 * danni persistenti, tiro salvezza base), elenco curato delle schede d'azione di
 * combattimento e blocchi di regola brevi. Le CD e le penalita sono quelle del Player
 * Core remaster: le pagine sono citate accanto a ogni valore. I testi (parafrasi
 * brevi nostre, mai copie del manuale) stanno in `gmCheat.combat.*` di en.ts/it.ts;
 * qui ci sono solo i dati strutturati e le chiavi. Gli errori di ingresso sono
 * `RangeError`, mai `undefined` o `NaN`.
 */

export type DegreeOfSuccess = 'criticalSuccess' | 'success' | 'failure' | 'criticalFailure';

/** Dal migliore al peggiore. */
export const DEGREES_OF_SUCCESS: readonly DegreeOfSuccess[] = Object.freeze([
  'criticalSuccess',
  'success',
  'failure',
  'criticalFailure',
] as const);

function assertInteger(name: string, value: number, min: number, max: number): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} deve essere un intero tra ${min} e ${max} (ricevuto ${String(value)})`);
  }
}

// ---------------------------------------------------------------------------
// Penalita per attacchi multipli (Player Core pag. 402)
// ---------------------------------------------------------------------------

/**
 * Penalita della prova di attacco numero `attackNumber` del turno (1 = il primo).
 * Secondo attacco -5 (agile -4), terzo e successivi -10 (agile -8). Vale per ogni prova con il
 * tratto attacco (Colpire, attacchi con incantesimo, Lottare, Spingere, Sbilanciare, ...).
 */
export function multipleAttackPenalty(attackNumber: number, agile: boolean): number {
  assertInteger('numero dell\'attacco', attackNumber, 1, 1000);
  if (attackNumber === 1) return 0;
  if (attackNumber === 2) return agile ? -4 : -5;
  return agile ? -8 : -10;
}

// ---------------------------------------------------------------------------
// Gradi di successo (Player Core pag. 398 e 401)
// ---------------------------------------------------------------------------

function shiftDegree(degree: DegreeOfSuccess, steps: number): DegreeOfSuccess {
  const index = DEGREES_OF_SUCCESS.indexOf(degree) - steps;
  return DEGREES_OF_SUCCESS[Math.min(DEGREES_OF_SUCCESS.length - 1, Math.max(0, index))];
}

/**
 * Grado di una prova. Successo se `total` >= `dc`, successo critico se la supera di 10 o piu;
 * fallimento sotto la CD, fallimento critico se manca di 10 o piu. Un 20 naturale alza il grado
 * di uno, un 1 naturale lo abbassa di uno (sempre dopo il confronto con la CD, quindi un 20 contro
 * una CD altissima puo restare fallimento). `natural` assente = nessun aggiustamento.
 */
export function degreeOfSuccess({ total, dc, natural }: { total: number; dc: number; natural?: number }): DegreeOfSuccess {
  if (!Number.isFinite(total)) throw new RangeError(`risultato non valido: ${String(total)}`);
  if (!Number.isFinite(dc)) throw new RangeError(`CD non valida: ${String(dc)}`);
  if (natural !== undefined) assertInteger('tiro naturale', natural, 1, 20);

  let degree: DegreeOfSuccess;
  if (total >= dc + 10) degree = 'criticalSuccess';
  else if (total >= dc) degree = 'success';
  else if (total <= dc - 10) degree = 'criticalFailure';
  else degree = 'failure';

  if (natural === 20) return shiftDegree(degree, 1);
  if (natural === 1) return shiftDegree(degree, -1);
  return degree;
}

// ---------------------------------------------------------------------------
// Danni persistenti e tiro salvezza base (Player Core pag. 404, 406 e 445)
// ---------------------------------------------------------------------------

/**
 * CD della prova semplice per smettere di subire danni persistenti, fatta alla fine del proprio
 * turno dopo il danno: 15, oppure 10 con un aiuto particolarmente adatto (es. acqua sul fuoco).
 * Player Core pag. 406 e 445.
 */
export function persistentRecoveryDc({ assisted }: { assisted: boolean }): number {
  return assisted ? 10 : 15;
}

/**
 * Moltiplicatore dei danni di un tiro salvezza base: successo critico 0, successo meta, fallimento
 * pieno, fallimento critico doppio. Player Core pag. 404.
 */
export function basicSaveMultiplier(degree: DegreeOfSuccess): number {
  switch (degree) {
    case 'criticalSuccess':
      return 0;
    case 'success':
      return 0.5;
    case 'failure':
      return 1;
    case 'criticalFailure':
      return 2;
    default:
      throw new RangeError(`grado sconosciuto: ${String(degree)}`);
  }
}

// ---------------------------------------------------------------------------
// Schede d'azione di combattimento
// ---------------------------------------------------------------------------

export type CombatActionGroup = 'maneuvers' | 'deception' | 'support' | 'position' | 'stealth' | 'healing';

/** Costo come nei dati (`LoadedAction.cost`). */
export type CombatActionCost = '1' | '2' | '3' | 'free' | 'reaction';

/** Abilita (o statistica) con cui si fa la prova; `none` = nessuna prova. */
export type CombatCheckSkill =
  | 'athletics'
  | 'acrobatics'
  | 'deception'
  | 'intimidation'
  | 'stealth'
  | 'perception'
  | 'medicine'
  | 'unarmedOrSkill'
  | 'none';

/** Contro cosa si confronta la prova. `fixed` = CD indicata nella scheda; `none` = nessuna prova. */
export type CombatTargetStat =
  | 'fortitudeDc'
  | 'reflexDc'
  | 'willDc'
  | 'perceptionDc'
  | 'stealthDc'
  | 'deceptionDc'
  | 'effectDc'
  | 'ac'
  | 'fixed'
  | 'none';

export interface CombatActionCard {
  /** `_id` Foundry (uguale a `LoadedAction.id`). */
  id: string;
  /** Slug inglese: costruisce le chiavi `gmCheat.combat.action.<slug>.*`. */
  slug: string;
  /** Nome inglese come nei dati. */
  nameEn: string;
  group: CombatActionGroup;
  cost: CombatActionCost;
  skill: CombatCheckSkill;
  target: CombatTargetStat;
  /** Ha il tratto attacco: conta per la penalita per attacchi multipli. */
  attack: boolean;
  /** Ha la riga dei requisiti. */
  requirements: boolean;
  /** Ha la riga di note. */
  note: boolean;
  /** Gradi con un testo proprio (`gmCheat.combat.action.<slug>.<grado>`). */
  degrees: readonly DegreeOfSuccess[];
  /** Gradi senza effetto: la scheda mostra il testo comune `gmCheat.combat.noEffect`. */
  noEffect: readonly DegreeOfSuccess[];
}

const CS: DegreeOfSuccess = 'criticalSuccess';
const S: DegreeOfSuccess = 'success';
const F: DegreeOfSuccess = 'failure';
const CF: DegreeOfSuccess = 'criticalFailure';

function card(
  id: string,
  slug: string,
  nameEn: string,
  group: CombatActionGroup,
  cost: CombatActionCost,
  skill: CombatCheckSkill,
  target: CombatTargetStat,
  opts: {
    attack?: boolean;
    requirements?: boolean;
    note?: boolean;
    degrees?: readonly DegreeOfSuccess[];
    noEffect?: readonly DegreeOfSuccess[];
  } = {},
): CombatActionCard {
  return Object.freeze({
    id,
    slug,
    nameEn,
    group,
    cost,
    skill,
    target,
    attack: opts.attack ?? false,
    requirements: opts.requirements ?? false,
    note: opts.note ?? false,
    degrees: Object.freeze([...(opts.degrees ?? [])]),
    noEffect: Object.freeze([...(opts.noEffect ?? [])]),
  });
}

/**
 * Elenco curato: manovre di Atletica, Inganno e Intimidazione, supporto e difesa, tempo e posizione,
 * furtivita, primo soccorso. Gradi e CD vengono dai dati Foundry (stessa fonte del browser dei contenuti).
 */
export const COMBAT_ACTION_CARDS: readonly CombatActionCard[] = Object.freeze([
  // Manovre di Atletica (Player Core pag. 235-236 e 416)
  card('PMbdMWc2QroouFGD', 'grapple', 'Grapple', 'maneuvers', '1', 'athletics', 'fortitudeDc', {
    attack: true, requirements: true, note: true, degrees: [CS, S, F, CF],
  }),
  card('7blmbDrQFNfdT731', 'shove', 'Shove', 'maneuvers', '1', 'athletics', 'fortitudeDc', {
    attack: true, requirements: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('ge56Lu1xXVFYUnLP', 'trip', 'Trip', 'maneuvers', '1', 'athletics', 'reflexDc', {
    attack: true, requirements: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('Dt6B1slsBy8ipJu9', 'disarm', 'Disarm', 'maneuvers', '1', 'athletics', 'reflexDc', {
    attack: true, requirements: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('lOE4yjUnETTdaf2T', 'reposition', 'Reposition', 'maneuvers', '1', 'athletics', 'fortitudeDc', {
    attack: true, requirements: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('SkZAQRkLLkmBQNB9', 'escape', 'Escape', 'maneuvers', '1', 'unarmedOrSkill', 'effectDc', {
    attack: true, note: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  // Inganno e Intimidazione (Player Core pag. 239-240)
  card('QNAVeNKtHA0EUw4X', 'feint', 'Feint', 'deception', '1', 'deception', 'perceptionDc', {
    requirements: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('2u915NdUyQan6uKF', 'demoralize', 'Demoralize', 'deception', '1', 'intimidation', 'willDc', {
    note: true, degrees: [CS, S], noEffect: [F, CF],
  }),
  card('GkmbTGfg8KcgynOA', 'create-a-diversion', 'Create a Diversion', 'deception', '1', 'deception', 'perceptionDc', {
    note: true, degrees: [S, F],
  }),
  // Supporto e difesa (Player Core pag. 416-417)
  card('HCl3pzVefiv9ZKQW', 'aid', 'Aid', 'support', 'reaction', 'none', 'fixed', {
    requirements: true, note: true, degrees: [CS, S, CF], noEffect: [F],
  }),
  card('xjGwis0uaC2305pm', 'raise-a-shield', 'Raise a Shield', 'support', '1', 'none', 'none', { requirements: true }),
  card('ust1jJSCZQUhBZIz', 'take-cover', 'Take Cover', 'support', '1', 'none', 'none', { requirements: true, note: true }),
  card('BlAOM2X92SI6HMtJ', 'seek', 'Seek', 'support', '1', 'perception', 'stealthDc', {
    note: true, degrees: [CS, S], noEffect: [F, CF],
  }),
  card('1xRFPTFtWtGJ9ELw', 'sense-motive', 'Sense Motive', 'support', '1', 'perception', 'deceptionDc', {
    note: true, degrees: [CS, S, F, CF],
  }),
  card('sn2hIy1iIJX9Vpgj', 'point-out', 'Point Out', 'support', '1', 'none', 'none', { requirements: true }),
  // Tempo e posizione (Player Core pag. 416-418, 422)
  card('dLgAMt3TbkmLkUqE', 'ready', 'Ready', 'position', '2', 'none', 'none', { note: true }),
  card('A72nHGUtNXgY5Ey9', 'delay', 'Delay', 'position', 'free', 'none', 'none', { note: true }),
  card('HYNhdaPtF1QmQbR3', 'drop-prone', 'Drop Prone', 'position', '1', 'none', 'none'),
  card('OdIUybJ3ddfL7wzj', 'stand', 'Stand', 'position', '1', 'none', 'none'),
  card('UHpkTuCtyaPqiCAB', 'step', 'Step', 'position', '1', 'none', 'none', { requirements: true }),
  card('21WIfSu7Xd7uKqV8', 'tumble-through', 'Tumble Through', 'position', '1', 'acrobatics', 'reflexDc', {
    degrees: [S, F],
  }),
  card('3yoajuKjwHZ9ApUY', 'grab-an-edge', 'Grab an Edge', 'position', 'reaction', 'acrobatics', 'fixed', {
    requirements: true, note: true, degrees: [CS, S, F, CF],
  }),
  // Furtivita
  card('XMcnh4cSI32tljXa', 'hide', 'Hide', 'stealth', '1', 'stealth', 'perceptionDc', {
    note: true, degrees: [S], noEffect: [F, CF],
  }),
  card('VMozDqMMuK5kpoX4', 'sneak', 'Sneak', 'stealth', '1', 'stealth', 'perceptionDc', {
    note: true, degrees: [S, F, CF],
  }),
  // Cure
  card('MHLuKy4nQO2Z4Am1', 'administer-first-aid', 'Administer First Aid', 'healing', '2', 'medicine', 'fixed', {
    requirements: true, note: true, degrees: [S, CF], noEffect: [F],
  }),
]);

/** Ordine dei gruppi nella scheda. */
export const COMBAT_ACTION_GROUPS: readonly CombatActionGroup[] = Object.freeze([
  'maneuvers',
  'deception',
  'support',
  'position',
  'stealth',
  'healing',
]);

export function combatActionKeyPrefix(card: Pick<CombatActionCard, 'slug'>): string {
  return `gmCheat.combat.action.${card.slug}`;
}

/** Chiavi i18n usate da una scheda (nome, sintesi, requisiti, note, gradi con testo). */
export function combatActionKeys(card: CombatActionCard): string[] {
  const prefix = combatActionKeyPrefix(card);
  return [
    `${prefix}.name`,
    `${prefix}.summary`,
    ...(card.requirements ? [`${prefix}.requirements`] : []),
    ...(card.note ? [`${prefix}.note`] : []),
    ...card.degrees.map((degree) => `${prefix}.${degree}`),
  ];
}

/** Schede di un gruppo, nell'ordine dell'elenco. */
export function combatCardsByGroup(group: CombatActionGroup): CombatActionCard[] {
  return COMBAT_ACTION_CARDS.filter((c) => c.group === group);
}

// ---------------------------------------------------------------------------
// Blocchi di regola brevi
// ---------------------------------------------------------------------------

export interface CombatRuleBlock {
  id: 'map' | 'degrees' | 'flanking' | 'persistent' | 'basicSave' | 'reactions';
  titleKey: string;
  lineKeys: readonly string[];
}

function ruleBlock(id: CombatRuleBlock['id'], lines: readonly string[]): CombatRuleBlock {
  return Object.freeze({
    id,
    titleKey: `gmCheat.combat.rule.${id}.title`,
    lineKeys: Object.freeze(lines.map((line) => `gmCheat.combat.rule.${id}.${line}`)),
  });
}

/** Penalita per attacchi multipli, gradi di successo, fiancheggiare, danni persistenti, tiro salvezza base, reazioni. */
export const COMBAT_RULE_BLOCKS: readonly CombatRuleBlock[] = Object.freeze([
  ruleBlock('map', ['intro', 'table', 'agile', 'counts']),
  ruleBlock('degrees', ['ladder', 'natural', 'limits']),
  ruleBlock('flanking', ['rule', 'conditions', 'tiny']),
  ruleBlock('persistent', ['rule', 'recovery', 'assisted', 'stacking']),
  ruleBlock('basicSave', ['intro', 'criticalSuccess', 'success', 'failure', 'criticalFailure']),
  ruleBlock('reactions', ['count', 'reset', 'reactiveStrike']),
]);

/** Etichette comuni delle schede: gruppi, abilita, statistica bersaglio, gradi, testi fissi. */
export const COMBAT_UI_KEYS: readonly string[] = Object.freeze([
  ...COMBAT_ACTION_GROUPS.map((g) => `gmCheat.combat.group.${g}`),
  ...(['athletics', 'acrobatics', 'deception', 'intimidation', 'stealth', 'perception', 'medicine', 'unarmedOrSkill', 'none'] as const).map(
    (s) => `gmCheat.combat.skill.${s}`,
  ),
  ...(
    [
      'fortitudeDc',
      'reflexDc',
      'willDc',
      'perceptionDc',
      'stealthDc',
      'deceptionDc',
      'effectDc',
      'ac',
      'fixed',
      'none',
    ] as const
  ).map((t) => `gmCheat.combat.target.${t}`),
  ...DEGREES_OF_SUCCESS.map((d) => `gmCheat.combat.degree.${d}`),
  'gmCheat.combat.noEffect',
  'gmCheat.combat.attackTrait',
  'gmCheat.combat.requirements',
  'gmCheat.combat.checkLabel',
]);

/** Tutte le chiavi `gmCheat.combat.*`. Il test di parita EN/IT le confronta con i dizionari. */
export const GM_CHEAT_COMBAT_I18N_KEYS: readonly string[] = Object.freeze(
  Array.from(
    new Set([
      ...COMBAT_ACTION_CARDS.flatMap(combatActionKeys),
      ...COMBAT_RULE_BLOCKS.flatMap((b) => [b.titleKey, ...b.lineKeys]),
      ...COMBAT_UI_KEYS,
    ]),
  ),
);
