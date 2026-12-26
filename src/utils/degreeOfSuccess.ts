/**
 * Gradi di successo e regole `AdjustDegreeOfSuccess` (Foundry).
 *
 * Regola di gioco (Player Core, «Checks», passo 3 e 4): il risultato è un successo critico se supera la CD di 10 o più,
 * un fallimento critico se è inferiore di 10 o più. Un 20 naturale migliora il grado di uno, un 1 naturale lo peggiora
 * («Certain abilities can change the degree of success on a roll. When resolving such an ability, apply the adjustment
 * from a natural 20 or natural 1 before anything else»). Quindi: prima il grado dai numeri, poi ±1 per il d20 naturale,
 * poi la regola di aggiustamento.
 *
 * Più regole sullo stesso tiro: i manuali non dicono nulla, quindi si segue Foundry (`degree-of-success.ts`): le regole
 * si fondono in un solo record per esito (la successiva sovrascrive la precedente con lo stesso esito) e SI APPLICA UN
 * SOLO aggiustamento, il primo che combacia, nell'ordine `all`, fallimento critico, fallimento, successo, successo
 * critico. Un «un grado migliore» non si sceglie su un successo critico (né «un grado peggiore» su un fallimento
 * critico): lì quell'aggiustamento non conta e può valerne un altro.
 */

import type { RollTwiceKeep } from './rollTwice';

export type DegreeIndex = 0 | 1 | 2 | 3;
export type DegreeKey = 'criticalFailure' | 'failure' | 'success' | 'criticalSuccess';
export const DEGREE_KEYS: readonly DegreeKey[] = ['criticalFailure', 'failure', 'success', 'criticalSuccess'];

export type DegreeAmount =
    | 'two-degrees-better' | 'one-degree-better' | 'one-degree-worse' | 'two-degrees-worse'
    | 'to-critical-failure' | 'to-failure' | 'to-success' | 'to-critical-success';

/** `all` vale per ogni grado di partenza; le altre chiavi per un grado preciso. */
export type DegreeAdjustmentRecord = Partial<Record<'all' | DegreeKey, DegreeAmount>>;

/**
 * Condizioni sul tiro stesso, valutate dal tiro (non confermate dal giocatore); tutte quelle presenti devono valere:
 * - `natural`: il d20 naturale è quel valore (Savage Critical: 19; Ageless Patience: 1);
 * - `deltaGte` / `deltaLte`: totale − CD è almeno / al massimo quel valore (Ageless Patience: ≥ −9);
 * - `outcome`: il grado dai numeri e dal d20 naturale, prima delle regole (`check:outcome:X` di Foundry).
 */
export interface DegreeWhen {
    natural?: number;
    deltaGte?: number;
    deltaLte?: number;
    outcome?: DegreeKey;
}

export interface DegreeAdjustmentRule {
    /** Nome di chi concede l'aggiustamento (privilegio, talento…), per «Successo critico (Emotionless)» */
    label: string;
    adjustments: DegreeAdjustmentRecord;
    /** Condizione sul tiro stesso (d20 naturale, distanza dalla CD, grado), valutata dal tiro: vedi `DegreeWhen` */
    when?: DegreeWhen;
    /**
     * Fortuna / sfortuna che il tiro porta da solo (un effetto acceso che vale per ogni tiro del suo selettore: Outcast's Curse): non cambia il grado, la regola
     * ha `adjustments` vuoto e `buildCheckRollDegree` / `buildSaveRollDegree` la leggono come «tira due volte» (rollTwice.ts), mai come regola di grado
     */
    rollTwice?: RollTwiceKeep;
}

export interface DegreeResult {
    /** Grado dopo le regole */
    degree: DegreeIndex;
    /** Grado prima delle regole (CD e d20 naturale già applicati se noti) */
    unadjusted: DegreeIndex;
    /** La regola che ha cambiato il grado, se ce n'è una */
    applied: { label: string; amount: DegreeAmount } | null;
}

const clamp = (n: number): DegreeIndex => Math.max(0, Math.min(3, n)) as DegreeIndex;

const STEP: Partial<Record<DegreeAmount, number>> = {
    'two-degrees-worse': -2, 'one-degree-worse': -1, 'one-degree-better': 1, 'two-degrees-better': 2,
};
const ABSOLUTE: Partial<Record<DegreeAmount, DegreeIndex>> = {
    'to-critical-failure': 0, 'to-failure': 1, 'to-success': 2, 'to-critical-success': 3,
};

/** Il grado che una regola produce a partire da `degree`. */
export function applyAmount(degree: DegreeIndex, amount: DegreeAmount): DegreeIndex {
    const absolute = ABSOLUTE[amount];
    return absolute !== undefined ? absolute : clamp(degree + (STEP[amount] ?? 0));
}

/** Grado dal solo confronto numerico con la CD, poi ±1 per il d20 naturale (20 migliora, 1 peggiora). */
export function degreeFromRoll(total: number, dc: number, natural?: number): DegreeIndex {
    let degree: DegreeIndex = total - dc >= 10 ? 3 : dc - total >= 10 ? 0 : total >= dc ? 2 : 1;
    if (natural === 20) degree = clamp(degree + 1);
    else if (natural === 1) degree = clamp(degree - 1);
    return degree;
}

/** Fonde le regole in un solo record: per ogni esito vince l'ultima regola che lo cita. */
function mergeRules(rules: DegreeAdjustmentRule[]): Array<[('all' | DegreeKey), { label: string; amount: DegreeAmount }]> {
    const merged = new Map<'all' | DegreeKey, { label: string; amount: DegreeAmount }>();
    for (const rule of rules) {
        for (const key of ['all', ...DEGREE_KEYS] as const) {
            const amount = rule.adjustments[key];
            if (amount) merged.set(key, { label: rule.label, amount });
        }
    }
    return (['all', ...DEGREE_KEYS] as const).flatMap(key => (merged.has(key) ? [[key, merged.get(key)!] as [typeof key, { label: string; amount: DegreeAmount }]] : []));
}

/**
 * Applica le regole a un grado già calcolato (d20 naturale incluso). Un solo aggiustamento, il primo che combacia
 * nell'ordine `all`, fallimento critico, fallimento, successo, successo critico.
 */
export function adjustDegree(base: DegreeIndex, rules: DegreeAdjustmentRule[]): DegreeResult {
    for (const [key, { label, amount }] of mergeRules(rules)) {
        if (key !== 'all' && DEGREE_KEYS.indexOf(key) !== base) continue;
        if (base === 3 && amount === 'one-degree-better') continue;
        if (base === 0 && amount === 'one-degree-worse') continue;
        return { degree: applyAmount(base, amount), unadjusted: base, applied: { label, amount } };
    }
    return { degree: base, unadjusted: base, applied: null };
}

/** Dal tiro (totale, d20 naturale) e dalla CD al grado finale, con le regole. */
export function resolveDegree(roll: { total: number; natural?: number; dc: number }, rules: DegreeAdjustmentRule[]): DegreeResult {
    const base = degreeFromRoll(roll.total, roll.dc, roll.natural);
    // Una regola con condizione sul tiro vale solo se tutte le sue condizioni sono vere (il d20 naturale ignoto non combacia mai)
    const live = rules.filter(r => whenHolds(r.when, roll, base));
    return adjustDegree(base, live);
}

/** La condizione sul tiro di una regola vale per questo tiro (`base` = grado prima delle regole)? Nessuna condizione = sempre. */
export function whenHolds(when: DegreeWhen | undefined, roll: { total: number; natural?: number; dc: number }, base: DegreeIndex): boolean {
    if (!when) return true;
    const delta = roll.total - roll.dc;
    if (when.natural !== undefined && when.natural !== roll.natural) return false;
    if (when.deltaGte !== undefined && !(delta >= when.deltaGte)) return false;
    if (when.deltaLte !== undefined && !(delta <= when.deltaLte)) return false;
    if (when.outcome !== undefined && DEGREE_KEYS[base] !== when.outcome) return false;
    return true;
}

/**
 * Una regola che non cambia il grado (es. «un grado migliore» su un grado già al massimo, o `to-success` su un
 * successo) non va mostrata come applicata: restituisce `applied: null` in quel caso.
 */
export function effectiveApplied(result: DegreeResult): DegreeResult['applied'] {
    return result.degree === result.unadjusted ? null : result.applied;
}

/** Converte la mappa Foundry `adjustment` (anche con `{ upgrade }`) in un record valido, scartando valori sconosciuti. */
export function parseDegreeAdjustmentRecord(raw: unknown): DegreeAdjustmentRecord {
    const out: DegreeAdjustmentRecord = {};
    if (!raw || typeof raw !== 'object') return out;
    const valid = new Set<string>([...Object.keys(STEP), ...Object.keys(ABSOLUTE)]);
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        if (key !== 'all' && !DEGREE_KEYS.includes(key as DegreeKey)) continue;
        const amount = typeof value === 'string' ? value : (value as { upgrade?: unknown } | null)?.upgrade;
        if (typeof amount === 'string' && valid.has(amount)) out[key as 'all' | DegreeKey] = amount as DegreeAmount;
    }
    return out;
}

const DEGREE_NAMES: Record<'all' | DegreeKey, { en: string; it: string }> = {
    all: { en: 'any result', it: 'qualsiasi esito' },
    criticalFailure: { en: 'critical failure', it: 'fallimento critico' },
    failure: { en: 'failure', it: 'fallimento' },
    success: { en: 'success', it: 'successo' },
    criticalSuccess: { en: 'critical success', it: 'successo critico' },
};
const AMOUNT_NAMES: Record<DegreeAmount, { en: string; it: string }> = {
    'one-degree-better': { en: 'one degree better', it: 'un grado migliore' },
    'two-degrees-better': { en: 'two degrees better', it: 'due gradi migliori' },
    'one-degree-worse': { en: 'one degree worse', it: 'un grado peggiore' },
    'two-degrees-worse': { en: 'two degrees worse', it: 'due gradi peggiori' },
    'to-critical-failure': { en: 'critical failure', it: 'fallimento critico' },
    'to-failure': { en: 'failure', it: 'fallimento' },
    'to-success': { en: 'success', it: 'successo' },
    'to-critical-success': { en: 'critical success', it: 'successo critico' },
};

/** Testo breve di un aggiustamento: «success → one degree better; critical failure → failure». */
export function describeDegreeAdjustments(record: DegreeAdjustmentRecord, language: 'en' | 'it'): string {
    return (['all', ...DEGREE_KEYS] as const)
        .flatMap(key => (record[key] ? [`${DEGREE_NAMES[key][language]} → ${AMOUNT_NAMES[record[key]!][language]}`] : []))
        .join('; ');
}

/** «CD−9», «CD», «CD+2»: la distanza dalla CD come si legge al tavolo. */
function dcOffset(n: number, language: 'en' | 'it'): string {
    const dc = language === 'it' ? 'CD' : 'DC';
    return n === 0 ? dc : `${dc}${n < 0 ? '−' : '+'}${Math.abs(n)}`;
}

/**
 * Testo breve della condizione sul tiro di una regola, senza atomi grezzi: «solo con 1 naturale e totale ≥ CD−9».
 * Stringa vuota se non c'è nessuna condizione.
 */
export function describeDegreeWhen(when: DegreeWhen | undefined, language: 'en' | 'it'): string {
    if (!when) return '';
    const it = language === 'it';
    const parts: string[] = [];
    if (when.natural !== undefined) parts.push(it ? `${when.natural} naturale` : `natural ${when.natural}`);
    if (when.deltaGte !== undefined) parts.push(`${it ? 'totale' : 'total'} ≥ ${dcOffset(when.deltaGte, language)}`);
    if (when.deltaLte !== undefined) parts.push(`${it ? 'totale' : 'total'} ≤ ${dcOffset(when.deltaLte, language)}`);
    if (when.outcome !== undefined) parts.push(it ? `esito: ${DEGREE_NAMES[when.outcome].it}` : `outcome: ${DEGREE_NAMES[when.outcome].en}`);
    // Italian: «ed» before a word that starts with «e» («… ed esito: …»)
    const joined = parts.reduce((acc, part, i) => i === 0 ? part : `${acc} ${it ? (/^e/i.test(part) ? 'ed' : 'e') : 'and'} ${part}`, '');
    return parts.length === 0 ? '' : `${it ? 'solo con' : 'only with'} ${joined}`;
}

/** Nome del grado (0..3) nella lingua scelta, in minuscolo: «successo critico». */
export function degreeName(degree: DegreeIndex, language: 'en' | 'it'): string {
    return DEGREE_NAMES[DEGREE_KEYS[degree]][language];
}
