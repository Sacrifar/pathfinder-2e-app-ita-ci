/**
 * F6 L17-4. Riconoscimento delle capacita' a ricarica e delle frequenze nel testo di un'azione di un mostro.
 * Logica pura, nessun import: il testo e' quello gia' pulito dell'azione (`MonsterAction.text`, inglese per le creature
 * dell'archivio; italiano o inglese per i mostri creati a mano).
 *
 * Quattro forme (`RechargeSpec`):
 * - `dice`:  «can't use Breath Weapon again for 1d4 rounds» (il dado si tira all'uso);
 * - `fixed`: «can't Rage again for 1 minute», «can't use X again for 2 rounds» (sempre con «again»: senza, «can't speak for 1 minute» e' un effetto);
 *   anche la forma `dice` accetta l'omissione di «again» («can't use Castigating Breath for 1d4 rounds»);
 * - `conditional`: «recharges its Breath Weapon whenever it scores a critical hit» (si ricarica su un evento: solo manuale);
 * - `frequency`: «Frequency once per day», «three times per day», «once every 10 minutes».
 *
 * Una durata di EFFETTO («stunned for 1d4 rounds», «Slowed 1 for 1d4 rounds»), una condizione non numerica («again until it has
 * used …») e un divieto che colpisce il bersaglio («the target can't …», «on a critical hit, they also can't Fly again for 1 minute»)
 * NON sono ricariche: restituiscono `null`. Una ricarica puo' coesistere con una frequenza (`parseRechargeAll`).
 *
 * Deviazione dalla specifica (analisi-cheatsheet-ricariche.md §5 L17-4): la frequenza e' `{ max, per, every }` («once every 10 minutes» =
 * max 1, per 'minute', every 10) e non `per: '10minutes'`: copre anche «ogni 5 minuti» senza un'unita' per ogni multiplo.
 */

export type RechargeUnit = 'round' | 'minute' | 'hour' | 'day';
export type FrequencyUnit = 'turn' | 'round' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year' | 'century';

export type RechargeSpec =
  | { kind: 'dice'; formula: string; unit: RechargeUnit }
  | { kind: 'fixed'; amount: number; unit: RechargeUnit }
  | { kind: 'conditional' }
  /** `max` usi ogni `every` unita' di `per` (`once every 10 minutes` = max 1, per 'minute', every 10). */
  | { kind: 'frequency'; max: number; per: FrequencyUnit; every: number };

/** Un round dura 6 secondi: 1 minuto = 10 round. */
export const ROUNDS_PER_MINUTE = 10;

const DICE = String.raw`\d*\s*d\s*\d+(?:\s*[+-]\s*\d+)?`;
const AMOUNT = String.raw`(${DICE}|\d+)`;
const EN_UNIT = String.raw`(rounds?|minutes?|hours?|days?)`;
const IT_UNIT = String.raw`(round|turni?|minut[oi]|or[ae]|giorn[oi])`;

/** Verbi con cui un testo parla di cio' che accade al BERSAGLIO («can't be affected … again for 1 minute»): non e' una ricarica del mostro. */
const NOT_A_COOLDOWN_SPAN = /^(?:be|become|benefit|gain|get|attempt|affect|take|fall)\b/i;

/**
 * «can't use X again for 1d4 rounds» (con «again»: dado o durata fissa) oppure «can't use X for 1d4 rounds» (senza «again»:
 * solo con un dado; con un numero fisso «can't speak for 1 minute» e' quasi sempre la durata di un effetto sul bersaglio).
 */
const EN_COOLDOWN = new RegExp(String.raw`\bcan(?:'|’|no)t\s+([^.;:]{0,70}?)\s*(\bagain\s+)?\bfor\s+${AMOUNT}\s+${EN_UNIT}\b`, 'gi');
const IT_COOLDOWN = new RegExp(
  String.raw`\bnon\s+(?:pu[oò]|riesce\s+a)\s+([^.;:]{0,70}?)\s*\b(?:di\s+nuovo|nuovamente|ancora)\s+per\s+${AMOUNT}\s+${IT_UNIT}\b`,
  'gi',
);
/**
 * Soggetto che NON e' la creatura stessa: «the target / the creature can't …», «on a critical hit, they also can't Fly again for 1 minute»
 * (Kuworsys · Pinion). Si guarda solo la clausola che precede «can't» (dopo l'ultima virgola o punto e virgola, piu' la parola-guida
 * «on a (critical) hit/success/failure,» subito prima): «they/it» da soli restano la creatura («They can't use Poison Breath again…»).
 */
const NOT_SELF_SUBJECT =
  /(?:\b(?:the|a|an|that|any|each|every)\s+(?:target|creature|enemy|foe|victim)s?|\b(?:targets|creatures|enemies|foes))\s*(?:also\s+)?$|\bon\s+an?\s+(?:critical\s+)?(?:hit|success|failure)\s*,\s*(?:(?:they|it|he|she)\s+)?(?:also\s+)?$/i;
/** «can use this ability once every 1d4 rounds»: solo con un dado (con un numero e' una Frequenza). */
const EN_ONCE_EVERY_DICE = new RegExp(String.raw`\bonce\s+every\s+(${DICE})\s+${EN_UNIT}\b`, 'i');
const EN_CONDITIONAL = /\brecharg(?:es|ed)\b[^.]{0,80}\b(?:when|whenever|if|after|each time|every time)\b|\brecharging\b[^.]{0,60}\b(?:if|when|whenever)\b/i;
const IT_CONDITIONAL = /\bsi\s+ricarica\b[^.]{0,80}\b(?:quando|ogni\s+volta|se|dopo)\b|\bricarica\b[^.]{0,40}\b(?:ogni\s+volta\s+che|quando)\b/i;

const UNIT_TO_RECHARGE: Readonly<Record<string, RechargeUnit>> = {
  round: 'round', rounds: 'round', turno: 'round', turni: 'round',
  minute: 'minute', minutes: 'minute', minuto: 'minute', minuti: 'minute',
  hour: 'hour', hours: 'hour', ora: 'hour', ore: 'hour',
  day: 'day', days: 'day', giorno: 'day', giorni: 'day',
};

function normalizeDice(raw: string): string {
  const compact = raw.replace(/\s+/g, '').toLowerCase();
  return compact.startsWith('d') ? `1${compact}` : compact;
}

function cooldownFrom(amountRaw: string, unitRaw: string): RechargeSpec | null {
  const unit = UNIT_TO_RECHARGE[unitRaw.toLowerCase()];
  if (!unit) return null;
  if (/d/i.test(amountRaw)) return { kind: 'dice', formula: normalizeDice(amountRaw), unit };
  const amount = Number(amountRaw);
  return Number.isInteger(amount) && amount > 0 ? { kind: 'fixed', amount, unit } : null;
}

/** Prima occorrenza valida (le precedenti, scartate, non nascondono quelle dopo). `again`: senza «again» vale solo il dado. */
function firstCooldown(text: string, pattern: RegExp, withAgainGroup: boolean): RechargeSpec | null {
  for (const match of text.matchAll(pattern)) {
    const span = match[1].trim();
    const amount = match[withAgainGroup ? 3 : 2];
    const unit = match[withAgainGroup ? 4 : 3];
    const hasAgain = !withAgainGroup || Boolean(match[2]);
    if (!hasAgain && !/d/i.test(amount)) continue;
    // «the ability can't be used (again) for 1d6 rounds» e' una ricarica; «can't be affected …» / «can't petrify X, but … slowed 1 for 1d4 rounds» no.
    if (NOT_A_COOLDOWN_SPAN.test(span) && !/^be used$/i.test(span)) continue;
    if (!hasAgain && /\bbut\b/i.test(span)) continue;
    const before = text.slice(0, match.index).replace(/\s+$/, ' ');
    if (NOT_SELF_SUBJECT.test(before)) continue;
    const spec = cooldownFrom(amount, unit);
    if (spec) return spec;
  }
  return null;
}

/** Ricarica (dado, durata fissa o su evento) di un'azione, senza la frequenza. */
function parseCooldown(text: string): RechargeSpec | null {
  const found =
    firstCooldown(text, EN_COOLDOWN, true) ??
    firstCooldown(text, IT_COOLDOWN, false) ??
    ((): RechargeSpec | null => {
      const once = EN_ONCE_EVERY_DICE.exec(text);
      return once ? cooldownFrom(once[1], once[2]) : null;
    })();
  if (found) return found;
  return EN_CONDITIONAL.test(text) || IT_CONDITIONAL.test(text) ? { kind: 'conditional' } : null;
}

// ---------------------------------------------------------------------------
// Frequenza
// ---------------------------------------------------------------------------

const COUNT_WORDS: Readonly<Record<string, number>> = {
  once: 1, one: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  una: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5,
};

const FREQUENCY_UNIT: Readonly<Record<string, FrequencyUnit>> = {
  turn: 'turn', round: 'round', minute: 'minute', hour: 'hour', day: 'day', week: 'week', month: 'month', year: 'year', century: 'century',
  turno: 'turn', minuto: 'minute', minuti: 'minute', ora: 'hour', ore: 'hour', giorno: 'day', giorni: 'day',
  settimana: 'week', mese: 'month', anno: 'year', secolo: 'century',
};

/** La clausola della frequenza finisce alla prossima intestazione del testo dell'azione, a un punto o a un punto e virgola. */
const FREQUENCY_CLAUSE =
  /\b(?:Frequency|Frequenza)\s*:?\s+(.{1,90}?)(?=\s+(?:Trigger|Innesco|Requirements?|Requisiti?|Prerequisites?|Effect|Effetto|Critical|Success|Failure|Duration|Range|Area|Saving\s+Throw|Cost)\b|[.;]|$)/i;

const EN_COUNT = String.raw`(once|one|twice|two|three|four|five|six|seven|eight|nine|ten|\d+)(?:\s+times?)?`;
const EN_FREQUENCY = new RegExp(String.raw`^${EN_COUNT}\s+(?:per|every|each|a)\s+(?:(\d+)\s+)?(turn|round|minute|hour|day|week|month|year|century)s?\b`, 'i');
const IT_FREQUENCY = new RegExp(
  String.raw`^(una|uno|due|tre|quattro|cinque|\d+)\s+volt[ae]\s+(?:(?:al|alla|all'|ogni|per|a)\s*)(?:(\d+)\s+)?(turno|round|minut[oi]|ora|ore|giorn[oi]|settimana|mese|anno|secolo)\b`,
  'i',
);

function frequencyFromClause(clause: string): RechargeSpec | null {
  const match = EN_FREQUENCY.exec(clause) ?? IT_FREQUENCY.exec(clause);
  if (!match) return null;
  const countRaw = match[1].toLowerCase();
  const max = /^\d+$/.test(countRaw) ? Number(countRaw) : COUNT_WORDS[countRaw];
  const every = match[2] ? Number(match[2]) : 1;
  const per = FREQUENCY_UNIT[match[3].toLowerCase().replace(/s$/, '')] ?? FREQUENCY_UNIT[match[3].toLowerCase()];
  if (!max || max < 1 || !per || every < 1) return null;
  return { kind: 'frequency', max, per, every };
}

/** Frequenza dichiarata («Frequency once per day»), `null` se manca o non e' numerica («Frequency until recharged»). */
export function parseFrequency(text: string): RechargeSpec | null {
  const clause = FREQUENCY_CLAUSE.exec(text);
  return clause ? frequencyFromClause(clause[1].trim()) : null;
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

/** Ricarica e frequenza di un'azione, nell'ordine ricarica → frequenza (zero, una o due voci). */
export function parseRechargeAll(text: string): RechargeSpec[] {
  if (typeof text !== 'string' || !text) return [];
  const list: RechargeSpec[] = [];
  const cooldown = parseCooldown(text);
  if (cooldown) list.push(cooldown);
  const frequency = parseFrequency(text);
  if (frequency) list.push(frequency);
  return list;
}

/** Caso comune: la prima voce di `parseRechargeAll` (la ricarica, se c'e', altrimenti la frequenza). */
export function parseRecharge(text: string): RechargeSpec | null {
  return parseRechargeAll(text)[0] ?? null;
}

/**
 * Round da aspettare dopo un uso, dato il totale del dado (o ignorato se la durata e' fissa).
 * Minuti → 10 round ciascuno; ore, giorni, ricariche su evento e frequenze → `null` (si segnano a mano).
 */
export function rechargeRoundsFromRoll(spec: RechargeSpec, total?: number): number | null {
  if (spec.kind === 'dice') {
    if (total === undefined || !Number.isInteger(total) || total < 1) {
      throw new RangeError(`totale del dado non valido per la ricarica: ${String(total)}`);
    }
    return roundsOf(total, spec.unit);
  }
  if (spec.kind === 'fixed') return roundsOf(spec.amount, spec.unit);
  return null;
}

function roundsOf(amount: number, unit: RechargeUnit): number | null {
  if (unit === 'round') return amount;
  if (unit === 'minute') return amount * ROUNDS_PER_MINUTE;
  return null;
}
