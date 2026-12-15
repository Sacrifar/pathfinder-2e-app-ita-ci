/**
 * F6 L4. Conditions on the combatants of the GM tracker. PUBLIC data: the list lives on the table entry (`session.monsters[].conditions`),
 * so every player sees the conditions of the monsters, like at a real table. Pure functions; kept free of heavy imports (the session
 * service is loaded eagerly): the valued conditions are a short table checked against the game data by `gmCombatantConditionsData.test.ts`.
 */

/**
 * One condition on a combatant. `id` is the condition slug ('frightened', 'off-guard'); `value` only for valued conditions.
 * B476: Persistent Damage also carries `formula` ('1d6') and `damageType` ('fire'): a combatant may have one per damage type
 * (burning and bleeding together), so for it the identity of the entry is the id plus the damage type (`conditionKey`).
 */
export interface CombatantCondition {
    id: string; value?: number; formula?: string; damageType?: string;
    /**
     * B475: «round:combatant» of the turn whose end lowered this value (see `END_OF_TURN_DROP`). Written together with the drop, so the same turn
     * never lowers it twice (even across a reload or another device) and going back one turn knows what to give back. Optional: old data has none.
     * Any other change of the entry (the GM sets the value by hand) writes it without the marker.
     */
    droppedAt?: string;
}

/** Conditions whose value falls by 1 at the end of the turn of whoever has them (Frightened, Player Core: checked against the condition texts of the game data). */
export const END_OF_TURN_DROP: ReadonlySet<string> = new Set(['frightened']);
const TURN_MARK = /^\d{1,5}:[^\s]{1,128}$/;
/** The marker of the turn of combatant `entryId` in round `round`. */
export function turnEndMark(round: number, entryId: string): string {
    return `${round}:${entryId}`;
}

export const PERSISTENT_DAMAGE_ID = 'persistent-damage';
/** Damage types a persistent damage can have (Player Core: bleed is the only one that is not an ordinary type; the rest of the list is the usual ones). */
export const PERSISTENT_DAMAGE_TYPES: readonly string[] = ['acid', 'bleed', 'cold', 'electricity', 'fire', 'force', 'mental', 'poison', 'sonic', 'vitality', 'void', 'spirit', 'untyped'];
const DAMAGE_TYPE = /^[a-z][a-z-]{0,23}$/;
const FORMULA = /^(?:\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?|\d{1,3})$/;

/** A damage formula the dice can roll: '1d6', '2d8+3', or a flat '4'. Spaces are ignored. */
export function normalizeDamageFormula(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const text = raw.replace(/\s+/g, '').toLowerCase();
    return FORMULA.test(text) ? text : null;
}

/** Average of a normalized damage formula ('1d6' = 3.5, '2d6' = 7, '2d8+3' = 12, flat '4' = 4); 0 when there is no (valid) formula. */
export function damageFormulaAverage(formula: string | undefined): number {
    const text = normalizeDamageFormula(formula);
    if (text === null) return 0;
    const dice = /^(\d+)d(\d+)(?:([+-]\d+))?$/.exec(text);
    if (!dice) return Number(text);
    return Number(dice[1]) * (Number(dice[2]) + 1) / 2 + Number(dice[3] ?? 0);
}

/**
 * Player Core p. 445: "if you would take persistent damage of the same type from multiple sources, only the one with the higher damage
 * applies". True when the new damage (formula, average) is strictly higher than the existing one of the same type, so it replaces it.
 */
export function persistentDamageBeats(existing: { formula?: string } | undefined, formula: string | undefined): boolean {
    return existing === undefined || damageFormulaAverage(formula) > damageFormulaAverage(existing.formula);
}

/** The persistent damage of the list that stays in place when `formula` of that type is added (same type, not lower), or `undefined` when the new one gets in. */
export function persistentDamageOutranking(conditions: readonly CombatantCondition[] | undefined, formula: string, damageType: string): CombatantCondition | undefined {
    const existing = (conditions ?? []).find(c => c.id === PERSISTENT_DAMAGE_ID && (c.damageType ?? '') === damageType);
    return existing && !persistentDamageBeats(existing, formula) ? existing : undefined;
}

/** Identity of a condition in the list: the slug, except for Persistent Damage where each damage type is its own entry. */
export function conditionKey(c: { id: string; damageType?: string }): string {
    return c.id === PERSISTENT_DAMAGE_ID ? `${c.id}:${c.damageType ?? ''}` : c.id;
}

/** Conditions that carry a value (Foundry `system.value.isValued`). Everything else (Prone, Blinded, ...) is on or off. */
export const VALUED_CONDITIONS: ReadonlySet<string> = new Set([
    'clumsy', 'cursebound', 'doomed', 'drained', 'dying', 'enfeebled', 'frightened', 'sickened', 'slowed', 'stunned', 'stupefied', 'wounded',
]);
export const MIN_CONDITION_VALUE = 1;
export const MAX_CONDITION_VALUE = 9;
/**
 * Own ceilings. Dying 4 is death ("if it ever reaches dying 4, you die"); Doomed lowers the dying value at which you die and "if your maximum
 * dying value is reduced to 0, you instantly die": 4 is the last value that means anything. The other valued conditions go to 9.
 */
const MAX_VALUE_BY_CONDITION: Readonly<Record<string, number>> = { dying: 4, doomed: 4 };
/** Highest value a combatant can have of that condition. */
export function maxConditionValue(id: string): number {
    return MAX_VALUE_BY_CONDITION[id] ?? MAX_CONDITION_VALUE;
}
/** Safety cap on the public document: a combatant never needs more conditions than this. */
export const MAX_CONDITIONS_PER_COMBATANT = 30;

const CONDITION_ID = /^[a-z][a-z0-9-]{0,39}$/;

export function isValuedCondition(id: string): boolean {
    return VALUED_CONDITIONS.has(id);
}

/** A typed value -> a whole number in 1..`max` (9 unless the condition has its own ceiling), or `null` when it is not one ('abc', 2.5, 0, 12, NaN). Numeric text ('3') counts. */
export function parseConditionValue(raw: unknown, max: number = MAX_CONDITION_VALUE): number | null {
    const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
    if (typeof value !== 'number' || !Number.isInteger(value)) return null;
    return value >= MIN_CONDITION_VALUE && value <= max ? value : null;
}

/**
 * Adds a condition, or updates it when the combatant already has it (one entry per condition, in its original place: re-adding
 * Frightened 3 over Frightened 2 gives Frightened 3, and a lower value lowers it). A valued condition without a value gets 1; a value
 * that is not a whole number 1..9 (1..4 for Dying and Doomed) is rejected (the same list comes back: the condition is NOT silently dropped or zeroed). A value on
 * a condition without one is ignored. The same array comes back when nothing changes.
 */
export function addCondition(conditions: readonly CombatantCondition[] | undefined, id: string, value?: unknown, damage?: { formula?: unknown; damageType?: unknown }, droppedAt?: unknown): CombatantCondition[] {
    const current = (conditions ?? []) as CombatantCondition[];
    if (!CONDITION_ID.test(id)) return current;
    let entry: CombatantCondition;
    if (id === PERSISTENT_DAMAGE_ID) {
        // B476: formula and type are optional (an old entry has none) but, when given, must be valid; a bad one rejects the whole add
        entry = { id };
        if (damage?.formula !== undefined && damage.formula !== null && damage.formula !== '') {
            const formula = normalizeDamageFormula(damage.formula);
            if (formula === null) return current;
            entry.formula = formula;
        }
        if (damage?.damageType !== undefined && damage.damageType !== null && damage.damageType !== '') {
            if (typeof damage.damageType !== 'string' || !DAMAGE_TYPE.test(damage.damageType)) return current;
            entry.damageType = damage.damageType;
        }
    } else if (isValuedCondition(id)) {
        const parsed = value === undefined || value === null ? MIN_CONDITION_VALUE : parseConditionValue(value, maxConditionValue(id));
        if (parsed === null) return current;
        entry = { id, value: parsed };
        if (END_OF_TURN_DROP.has(id) && typeof droppedAt === 'string' && TURN_MARK.test(droppedAt)) entry.droppedAt = droppedAt;
    } else {
        entry = { id };
    }
    const key = conditionKey(entry);
    const index = current.findIndex(c => conditionKey(c) === key);
    if (index >= 0) {
        if (current[index].value === entry.value && current[index].formula === entry.formula && current[index].damageType === entry.damageType && current[index].droppedAt === entry.droppedAt) return current;
        // B476: the same persistent damage type twice: only the higher one applies (a lower or equal one leaves the list as it is)
        if (id === PERSISTENT_DAMAGE_ID && !persistentDamageBeats(current[index], entry.formula)) return current;
        return current.map((c, i) => i === index ? entry : c);
    }
    return current.length >= MAX_CONDITIONS_PER_COMBATANT ? current : [...current, entry];
}

/** The list without that condition (for Persistent Damage, only the one of that damage type). The same array comes back when it was not there. */
export function removeCondition(conditions: readonly CombatantCondition[] | undefined, id: string, damageType?: string): CombatantCondition[] {
    const current = (conditions ?? []) as CombatantCondition[];
    const key = conditionKey({ id, damageType });
    return current.some(c => conditionKey(c) === key) ? current.filter(c => conditionKey(c) !== key) : current;
}

/** What a table entry may carry, read defensively (the document is public and may hold anything): valid entries only, no duplicates. */
export function sanitizeConditions(raw: unknown): CombatantCondition[] {
    if (!Array.isArray(raw)) return [];
    let list: CombatantCondition[] = [];
    for (const item of raw as unknown[]) {
        if (!item || typeof item !== 'object') continue;
        const { id, value, formula, damageType, droppedAt } = item as { id?: unknown; value?: unknown; formula?: unknown; damageType?: unknown; droppedAt?: unknown };
        if (typeof id !== 'string') continue;
        list = addCondition(list, id, value, { formula, damageType }, droppedAt);
    }
    return list;
}

/** One change of the GM to the conditions of a combatant (applied to the list read at write time). `formula`/`damageType`: Persistent Damage only. */
export type ConditionOp =
    | { type: 'add'; id: string; value?: number; formula?: string; damageType?: string }
    | { type: 'remove'; id: string; damageType?: string }
    /** B475: the end of the turn marked by `turn` (`turnEndMark`) lowers that condition by 1, once per turn (removed at 0). */
    | { type: 'turnEnd'; id: string; turn: string }
    /** B475: takes that turn end back. `restoreRemoved`: the drop had removed the condition (1 → gone), so an absent one comes back at 1. */
    | { type: 'turnEndUndo'; id: string; turn: string; restoreRemoved?: boolean };

/** The turn end of `turn` applied to the list read now: no-op without the condition or when this turn already lowered it. */
function applyTurnEnd(current: CombatantCondition[], id: string, turn: string): CombatantCondition[] {
    if (!END_OF_TURN_DROP.has(id) || !TURN_MARK.test(turn)) return current;
    const entry = current.find(c => c.id === id);
    if (!entry || typeof entry.value !== 'number' || entry.value < 1 || entry.droppedAt === turn) return current;
    if (entry.value === 1) return current.filter(c => c !== entry);
    return current.map(c => (c === entry ? { id, value: entry.value! - 1, droppedAt: turn } : c));
}

/** The undo of `applyTurnEnd`: only a condition that still carries the marker of that turn gets its point back (and loses the marker). */
function applyTurnEndUndo(current: CombatantCondition[], id: string, turn: string, restoreRemoved: boolean): CombatantCondition[] {
    if (!END_OF_TURN_DROP.has(id) || !TURN_MARK.test(turn)) return current;
    const entry = current.find(c => c.id === id);
    if (!entry) return restoreRemoved ? addCondition(current, id, 1) : current;
    if (entry.droppedAt !== turn || typeof entry.value !== 'number') return current;
    const value = Math.min(entry.value + 1, maxConditionValue(id));
    return current.map(c => (c === entry ? { id, value } : c));
}

export function applyConditionOp(conditions: unknown, op: ConditionOp): CombatantCondition[] {
    // The stored list comes from a public document: read it defensively (a string or a half-valid list must not break the add)
    const current = sanitizeConditions(conditions);
    switch (op.type) {
        case 'add': return addCondition(current, op.id, op.value, { formula: op.formula, damageType: op.damageType });
        case 'remove': return removeCondition(current, op.id, op.damageType);
        case 'turnEnd': return applyTurnEnd(current, op.id, op.turn);
        case 'turnEndUndo': return applyTurnEndUndo(current, op.id, op.turn, op.restoreRemoved === true);
    }
}

/**
 * F6 L17-10. Informative conditions on the player characters of the tracker. PUBLIC data written only by the GM: `session.playerConditions`,
 * a map `member uid -> conditions` in the public session document (never in `gmState`, never in the player's sheet). A gmless session has no
 * such field (nobody to manage it), and a stored map is ignored there.
 */
export type PlayerConditions = Record<string, CombatantCondition[]>;
/** Safety cap on the public document: a table never has more players than this. */
export const MAX_PLAYER_CONDITION_ENTRIES = 40;
// The names that would reach Object.prototype are refused outright (real uids are Firebase ids)
const PLAYER_UID = /^(?!(?:__proto__|constructor|prototype)$)[^\s/.]{1,128}$/;
const hasOwn = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);

/**
 * The map as it may be read from the public document (it can hold anything): only members' lists that are valid, no empty lists.
 * `memberUids` limits it to the players still at the table (a player who left no longer shows its chips); without it every well-formed uid stays.
 */
export function sanitizePlayerConditions(raw: unknown, memberUids?: Iterable<string>): PlayerConditions {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const allowed = memberUids ? new Set(memberUids) : null;
    const result: PlayerConditions = {};
    for (const [uid, list] of Object.entries(raw as Record<string, unknown>)) {
        if (!PLAYER_UID.test(uid) || (allowed && !allowed.has(uid))) continue;
        if (Object.keys(result).length >= MAX_PLAYER_CONDITION_ENTRIES) break;
        const conditions = sanitizeConditions(list);
        if (conditions.length > 0) result[uid] = conditions;
    }
    return result;
}

/** What the views must show: nothing in a gmless session, otherwise the sanitized map restricted to the current members. */
export function readPlayerConditions(session: { gmless?: boolean; playerConditions?: unknown } | null | undefined, memberUids: Iterable<string>): PlayerConditions {
    if (!session || session.gmless === true) return {};
    return sanitizePlayerConditions(session.playerConditions, memberUids);
}

/** The stored map with one change on one player (same validation as the monsters'). Same object back when nothing changes; an emptied list removes the key. */
export function applyPlayerConditionOp(stored: unknown, uid: string, op: ConditionOp): PlayerConditions {
    const current = sanitizePlayerConditions(stored);
    if (!PLAYER_UID.test(uid)) return current;
    const before = hasOwn(current, uid) ? current[uid] : [];
    const after = applyConditionOp(before, op);
    if (sameConditions(after, before)) return current;
    if (after.length > 0 && !hasOwn(current, uid) && Object.keys(current).length >= MAX_PLAYER_CONDITION_ENTRIES) return current;
    const { [uid]: dropped, ...others } = current;
    void dropped;
    return after.length > 0 ? { ...others, [uid]: after } : others;
}

/** True when the document's `stored` map holds exactly `map` (a missing field equals an empty map). */
export function samePlayerConditions(map: PlayerConditions, stored: unknown): boolean {
    if (stored === undefined) return Object.keys(map).length === 0;
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return false;
    const keys = Object.keys(stored as object);
    return keys.length === Object.keys(map).length && keys.every(uid => hasOwn(map, uid) && sameConditions(map[uid], (stored as Record<string, unknown>)[uid]));
}

/** Conditions that last "until the end of the next turn" of whoever caused them (D13): the tracker adds a reminder text, nothing expires by itself. */
export const NEXT_TURN_CONDITIONS: ReadonlySet<string> = new Set(['grabbed', 'restrained']);

/** True when `stored` (as read from the document) is exactly this list. A missing field equals an empty list; anything that is not a list never does. */
export function sameConditions(list: readonly CombatantCondition[], stored: unknown): boolean {
    if (stored === undefined) return list.length === 0;
    return Array.isArray(stored) && stored.length === list.length
        && list.every((c, i) => {
            const s = stored[i] as CombatantCondition | null;
            return s?.id === c.id && s.value === c.value && s.formula === c.formula && s.damageType === c.damageType && s.droppedAt === c.droppedAt;
        });
}
