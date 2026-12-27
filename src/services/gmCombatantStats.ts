/* F6 L2. Hit points, AC and a one-line comment of a combatant of the GM's table. GM only: these never go in the session document that
 * every player reads (see `splitMonsterStats` in gmRollSecrets.ts and the `gmState/monsterStats` rule in firestore.rules). Pure functions,
 * no imports with weight (the session service is loaded eagerly). */

/** Hit points of a combatant. `temp` missing = 0. */
export interface CombatantHp { value: number; max: number; temp?: number }
/** F6 L17-5. Counter of one recharge ability of a monster (key = the action's name). `left` = rounds still to wait; `tickedRound` = the round whose
 *  turn already counted it (so going back and forward never counts twice); `ready` = available again; `used` = how many times it was used. */
export interface CooldownState { left: number; ready?: boolean; tickedRound?: number; used?: number }
export type Cooldowns = Record<string, CooldownState>;
/** The GM-only half of a table entry. */
export interface CombatantStats { hp?: CombatantHp; ac?: number; note?: string; cooldowns?: Cooldowns }

/** Largest amount accepted in the HP field: anything bigger is a typo (the input is then ignored). */
export const MAX_HP_AMOUNT = 99999;
export const MAX_NOTE_LENGTH = 200;

export type HpExpression = { kind: 'damage' | 'heal' | 'set'; amount: number };

const whole = (n: number) => Number.isFinite(n) ? Math.trunc(n) : 0;
const temp = (hp: CombatantHp) => Math.max(0, whole(hp.temp ?? 0));

/** Damage: temporary hit points go first, the rest comes off the current ones (never below 0). A non-positive amount changes nothing. */
export function applyDamage(hp: CombatantHp, amount: number): CombatantHp {
    const damage = whole(amount);
    if (damage <= 0) return hp;
    const absorbed = Math.min(temp(hp), damage);
    return { ...hp, value: Math.max(0, hp.value - (damage - absorbed)), temp: temp(hp) - absorbed };
}

/** Healing never goes above the maximum (and never lowers a value that is already above it). A non-positive amount changes nothing. */
export function applyHeal(hp: CombatantHp, amount: number): CombatantHp {
    const heal = whole(amount);
    if (heal <= 0) return hp;
    return { ...hp, value: Math.max(hp.value, Math.min(hp.max, hp.value + heal)) };
}

/** Exact value, kept between 0 and the maximum. */
export function setHpValue(hp: CombatantHp, value: number): CombatantHp {
    return { ...hp, value: Math.min(hp.max, Math.max(0, whole(value))) };
}

/** New maximum (at least 1); the current value follows it down when it is above. */
export function setHpMax(hp: CombatantHp, max: number): CombatantHp {
    const next = Math.max(1, whole(max));
    return { ...hp, max: next, value: Math.min(hp.value, next) };
}

/** Temporary hit points do not stack: the field replaces the old value (never negative). */
export function setHpTemp(hp: CombatantHp, amount: number): CombatantHp {
    return { ...hp, temp: Math.max(0, whole(amount)) };
}

/** A combatant with a maximum and no hit points left is down. Without hit points on the entry nothing is known: not down. */
export function isDowned(hp: CombatantHp | undefined): boolean {
    return !!hp && hp.max > 0 && hp.value <= 0;
}

/* F6 L3. The only thing about a combatant's hit points that players may see: a band (never a number). Computed on the GM's client and
 * written next to the public entry (`healthBand`); `hp` itself stays in the GM-only document. */
export type HealthBand = 'unhurt' | 'wounded' | 'badly' | 'critical' | 'downed';
export const HEALTH_BANDS: readonly HealthBand[] = ['unhurt', 'wounded', 'badly', 'critical', 'downed'];
export const isHealthBand = (value: unknown): value is HealthBand => typeof value === 'string' && (HEALTH_BANDS as readonly string[]).includes(value);

/**
 * Band from the ratio current / maximum (temporary hit points never count: they would leak a number):
 *   full (current >= max) unhurt · 50% or more wounded · above 25% badly · 25% or less critical · 0 downed.
 * Without a usable maximum (missing, 0, not a number) nothing is known: undefined, not "downed".
 */
export function healthBand(hp: CombatantHp | undefined | null): HealthBand | undefined {
    if (!hp || !Number.isFinite(hp.max) || !Number.isFinite(hp.value) || hp.max <= 0) return undefined;
    if (hp.value <= 0) return 'downed';
    if (hp.value >= hp.max) return 'unhurt';
    const ratio = hp.value / hp.max;
    if (ratio >= 0.5) return 'wounded';
    if (ratio > 0.25) return 'badly';
    return 'critical';
}

/** What an entry shows the players: its band when the table shows health and the GM did not hide this combatant, otherwise nothing. */
export function publishedHealthBand(entry: { hp?: CombatantHp; healthHidden?: boolean }, enabled: boolean): HealthBand | undefined {
    return enabled && !entry.healthHidden ? healthBand(entry.hp) : undefined;
}

/**
 * The table ready to be written: each entry gets the band the players may see, or loses the one it had. Same array when nothing changes.
 * `enabled` undefined = the setting is not known here: the bands already on the entries stay as they are.
 */
export function withHealthBands<T extends { hp?: CombatantHp; healthHidden?: boolean; healthBand?: HealthBand }>(monsters: readonly T[], enabled: boolean | undefined): readonly T[] {
    if (enabled === undefined) return monsters;
    let changed = false;
    const next = monsters.map(entry => {
        const band = publishedHealthBand(entry, enabled);
        if (band === entry.healthBand) return entry;
        changed = true;
        if (band) return { ...entry, healthBand: band };
        const { healthBand: _old, ...rest } = entry;
        void _old;
        return rest as T;
    });
    return changed ? next : monsters;
}

/* F6 L17-5. Recharge counters of a monster's actions. GM only (`gmState/monsterStats`); pure and immutable: every function returns the SAME
 * object when nothing changes, so callers can compare references to know whether a write is needed. */

/** Limits (accepted by the coordinator, F6 L17-5): at most 40 counters per combatant and names of up to 80 characters. A bigger map is a corrupt
 *  (or hostile) document: the extra keys are dropped. A real monster has a handful of recharge abilities, so neither limit is ever reached in play. */
export const MAX_COOLDOWN_KEYS = 40;
export const MAX_COOLDOWN_NAME_LENGTH = 80;
/** Largest wait / use count accepted (a day is 14400 rounds): anything above is a typo or garbage. */
export const MAX_COOLDOWN_ROUNDS = 99999;

const wholeCount = (value: unknown): number | null =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_COOLDOWN_ROUNDS ? value : null;
const RESERVED_COOLDOWN_NAMES = new Set(['__proto__', 'constructor', 'prototype']);
const validCooldownName = (name: string) => name.length > 0 && name.length <= MAX_COOLDOWN_NAME_LENGTH && !RESERVED_COOLDOWN_NAMES.has(name) && !/^__.*__$/.test(name);
/** The counter of `name` only when it is the map's OWN key (`toString` is not a counter). */
const ownCooldown = (cooldowns: Cooldowns, name: string): CooldownState | undefined => (Object.hasOwn(cooldowns, name) ? cooldowns[name] : undefined);

/**
 * Anything read from the document (or typed in) -> a clean map: whole numbers from 0 up, only the four known fields of each counter, at most
 * MAX_COOLDOWN_KEYS counters, names within MAX_COOLDOWN_NAME_LENGTH. A counter without a valid `left` is dropped. `ready` only when true.
 * Undefined when nothing is left.
 */
export function sanitizeCooldowns(raw: unknown): Cooldowns | undefined {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
    const out: Cooldowns = {};
    let count = 0;
    for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
        if (count >= MAX_COOLDOWN_KEYS) break;
        if (!validCooldownName(name) || !value || typeof value !== 'object' || Array.isArray(value)) continue;
        const source = value as Record<string, unknown>;
        const left = wholeCount(source.left);
        if (left === null) continue;
        const tickedRound = wholeCount(source.tickedRound), used = wholeCount(source.used);
        out[name] = { left, ...(source.ready === true ? { ready: true } : {}), ...(tickedRound !== null ? { tickedRound } : {}), ...(used !== null ? { used } : {}) };
        count++;
    }
    return count > 0 ? out : undefined;
}

const withCooldowns = <T extends CombatantStats>(entry: T, cooldowns: Cooldowns): T => {
    const { cooldowns: _old, ...rest } = entry;
    void _old;
    return (Object.keys(cooldowns).length ? { ...rest, cooldowns } : rest) as T;
};

/**
 * Turn of the monster's row in round `round`: every counter that has not been counted in this round or a later one loses 1 and remembers
 * the round; reaching 0 makes it ready. Idempotent (the same round twice, or a step back to an earlier round, counts nothing); a ready
 * counter stays at 0. Same object when nothing changes.
 */
export function tickCooldowns<T extends CombatantStats>(entry: T, round: number): T {
    const current = entry.cooldowns;
    const roundNumber = wholeCount(round);
    if (!current || roundNumber === null) return entry;
    let changed = false;
    const next: Cooldowns = {};
    for (const [name, state] of Object.entries(current)) {
        if (state.ready || state.left <= 0 || (state.tickedRound !== undefined && state.tickedRound >= roundNumber)) { next[name] = state; continue; }
        changed = true;
        const left = state.left - 1;
        next[name] = { ...state, left, tickedRound: roundNumber, ...(left === 0 ? { ready: true } : {}) };
    }
    return changed ? withCooldowns(entry, next) : entry;
}

/**
 * The monster used `action`: it must wait `rounds` rounds (counted from the next turn of its row after `round`, the round it was used in), and
 * its use count goes up. 0 rounds = available at once (a frequency counts only uses). Other actions are untouched; a new name beyond
 * MAX_COOLDOWN_KEYS, an empty/oversized name or a bad number change nothing.
 */
export function startCooldown<T extends CombatantStats>(entry: T, action: string, rounds: number, round: number): T {
    const waitRounds = wholeCount(rounds), roundNumber = wholeCount(round);
    if (waitRounds === null || roundNumber === null || !validCooldownName(action)) return entry;
    const current = entry.cooldowns ?? {};
    const previous = ownCooldown(current, action);
    if (!previous && Object.keys(current).length >= MAX_COOLDOWN_KEYS) return entry;
    const used = Math.min((previous?.used ?? 0) + 1, MAX_COOLDOWN_ROUNDS);
    return withCooldowns(entry, { ...current, [action]: { left: waitRounds, tickedRound: roundNumber, used, ...(waitRounds === 0 ? { ready: true } : {}) } });
}

/** `useCooldown` is the name the spec asks for, but a function called `use…` trips the react-hooks lint rule wherever it is called inside a plain function:
 *  code (applyStatsOp, services) calls `startCooldown`; this alias exists for readers of the spec. */
export const useCooldown = startCooldown;

/** The GM marks `action` as available again (recharged on an event, or by hand): 0 left, ready; the use count stays. Same object if already so. */
export function markReady<T extends CombatantStats>(entry: T, action: string): T {
    if (!validCooldownName(action)) return entry;
    const current = entry.cooldowns ?? {};
    const state = ownCooldown(current, action);
    if (state && state.left === 0 && state.ready) return entry;
    if (!state && Object.keys(current).length >= MAX_COOLDOWN_KEYS) return entry;
    return withCooldowns(entry, { ...current, [action]: { ...state, left: 0, ready: true } });
}

/** Forgets the counter of `action` altogether (use count too). Same object when there is none. */
export function resetCooldown<T extends CombatantStats>(entry: T, action: string): T {
    const current = entry.cooldowns;
    if (!current || !Object.hasOwn(current, action)) return entry;
    const { [action]: _gone, ...rest } = current;
    void _gone;
    return withCooldowns(entry, rest);
}

/**
 * F6 L17-6b. Use count of `action` changes by `delta` (+1 = used once more, negative = takes uses back; clamped to 0..MAX_COOLDOWN_ROUNDS) WITHOUT
 * touching the wait: it is the counter of the frequencies «3 times per day» and the «spent» mark of an ability that recharges by hand (on an event,
 * per hour or per day). A use (delta > 0) clears `ready` (it is spent again). A counter left with no wait, not ready and no uses is forgotten.
 * Same object when nothing changes (zero or bad delta, empty/oversized name, too many counters).
 */
export function countUse<T extends CombatantStats>(entry: T, action: string, delta: number): T {
    if (!Number.isFinite(delta) || !Number.isInteger(delta) || delta === 0 || !validCooldownName(action)) return entry;
    const current = entry.cooldowns ?? {};
    const state = ownCooldown(current, action);
    if (!state && (delta < 0 || Object.keys(current).length >= MAX_COOLDOWN_KEYS)) return entry;
    const used = Math.max(0, Math.min((state?.used ?? 0) + delta, MAX_COOLDOWN_ROUNDS));
    if (state && used === (state.used ?? 0)) return entry;
    const previous: CooldownState = state ?? { left: 0 };
    const { ready: wasReady, used: _oldUsed, ...rest } = previous;
    void _oldUsed;
    const keepReady = wasReady && delta < 0;
    const next: CooldownState = { ...rest, ...(keepReady ? { ready: true } : {}), ...(used > 0 ? { used } : {}) };
    if (next.left === 0 && !next.ready && used === 0) return resetCooldown(entry, action);
    return withCooldowns(entry, { ...current, [action]: next });
}

/**
 * F6 L17-6b. The GM corrects the rounds still to wait of `action` by `delta` (the − / + of the «In ricarica» row). Only a counter that exists:
 * reaching 0 makes it ready, going above 0 again takes `ready` away. Use count and `tickedRound` stay. Same object when nothing changes.
 */
export function adjustWait<T extends CombatantStats>(entry: T, action: string, delta: number): T {
    if (!Number.isInteger(delta) || delta === 0 || !validCooldownName(action)) return entry;
    const state = entry.cooldowns ? ownCooldown(entry.cooldowns, action) : undefined;
    if (!state) return entry;
    const left = Math.max(0, Math.min(state.left + delta, MAX_COOLDOWN_ROUNDS));
    if (left === state.left) return entry;
    const { ready: _ready, ...rest } = state;
    void _ready;
    return withCooldowns(entry, { ...entry.cooldowns, [action]: { ...rest, left, ...(left === 0 ? { ready: true } : {}) } });
}

/** Plain arithmetic of whole numbers with + and - (left to right), nothing else: no eval. Null on anything that is not that. */
function evaluateSum(text: string): number | null {
    if (!/^\d+([+-]\d+)*$/.test(text)) return null;
    const total = text.split(/(?=[+-])/).reduce((sum, term) => sum + Number(term), 0);
    return Number.isSafeInteger(total) ? total : null;
}

/**
 * The single HP field, read explicitly:
 *   `-4` damage 4 · `+4` heal 4 · `=12` set to 12 · `12` or `30-4` (an expression) set to its result (26).
 * After `-` or `+` only one whole number is accepted (`-4+1` is ambiguous). Anything else, a negative result of an expression or an
 * amount above MAX_HP_AMOUNT = null: no change, never NaN.
 */
export function parseHpExpression(raw: string): HpExpression | null {
    const text = raw.replace(/[−–—]/g, '-').replace(/\s+/g, '');
    if (!text) return null;
    const first = text[0];
    if (first === '-' || first === '+') {
        if (!/^\d+$/.test(text.slice(1))) return null;
        const amount = Number(text.slice(1));
        return amount > 0 && amount <= MAX_HP_AMOUNT ? { kind: first === '-' ? 'damage' : 'heal', amount } : null;
    }
    const value = evaluateSum(first === '=' ? text.slice(1) : text);
    return value !== null && value >= 0 && value <= MAX_HP_AMOUNT ? { kind: 'set', amount: value } : null;
}

/**
 * Applies what was typed in the HP field. Null = no change (invalid text, or damage/heal on a combatant without hit points).
 * A combatant without hit points gets them from a "set": value = maximum = the amount.
 */
export function applyHpExpression(hp: CombatantHp | undefined, raw: string): CombatantHp | null {
    const parsed = parseHpExpression(raw);
    return parsed ? applyParsedHp(hp, parsed) : null;
}
/** The same for an expression already read: damage, healing or "set". Null = no change. */
export function applyParsedHp(hp: CombatantHp | undefined, parsed: HpExpression): CombatantHp | null {
    if (!hp) return parsed.kind === 'set' && parsed.amount > 0 ? { value: parsed.amount, max: parsed.amount, temp: 0 } : null;
    if (parsed.kind === 'damage') return applyDamage(hp, parsed.amount);
    if (parsed.kind === 'heal') return applyHeal(hp, parsed.amount);
    return setHpValue(hp, parsed.amount);
}

/** Starting values from the statblock of a bestiary monster (hit points and AC), when it has them. */
export function statblockStats(monster: { hp?: number; ac?: number } | undefined): CombatantStats {
    if (!monster) return {};
    const stats: CombatantStats = {};
    if (Number.isFinite(monster.hp) && (monster.hp as number) > 0) stats.hp = { value: whole(monster.hp as number), max: whole(monster.hp as number), temp: 0 };
    if (Number.isFinite(monster.ac) && (monster.ac as number) > 0) stats.ac = whole(monster.ac as number);
    return stats;
}

/** An entry's own values win; what it lacks comes from the statblock. Same object when nothing is added. */
export function withStatblockDefaults<T extends CombatantStats>(entry: T, monster: { hp?: number; ac?: number } | undefined): T {
    const base = statblockStats(monster);
    const hp = entry.hp ?? base.hp, ac = entry.ac ?? base.ac;
    if (hp === entry.hp && ac === entry.ac) return entry;
    return { ...entry, ...(hp ? { hp } : {}), ...(ac !== undefined ? { ac } : {}) };
}

/** Comment of one line: line breaks become spaces, trimmed, cut at MAX_NOTE_LENGTH. */
export function cleanNote(raw: string): string {
    return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NOTE_LENGTH);
}

/** Cuts at `max` UTF-16 units without leaving half of a surrogate pair at the end */
function safeSlice(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const last = cut.charCodeAt(cut.length - 1);
    return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
}

/**
 * L-E5b-2: `addition` (e.g. «Effect: Stumbling Curse») joined to the comment with « · ». Nothing changes when the comment already has that
 * line: a duplicate is a WHOLE line (the comment split on « · ») equal to the addition or to one of `alternatives` (the same effect written in
 * the other language, so applying it from an English and then from an Italian GM client does not stack two lines), ignoring case. A line that
 * only contains the text («Stumbling Curse» inside «Stumbling Curse II») is not a duplicate.
 * The comment stays whole when it fits; otherwise the addition is cut (ending with «…»), and when the comment alone leaves no room for at
 * least a few characters of it the comment is returned as it was: what the GM wrote is never cut to make room.
 */
export function appendToNote(current: string | undefined, addition: string, alternatives: readonly string[] = []): string {
    const existing = cleanNote(current ?? '');
    const line = cleanNote(addition);
    if (!line) return existing;
    const same = new Set([line, ...alternatives.map(cleanNote)].filter(Boolean).map(text => text.toLowerCase()));
    if (existing.split(' · ').some(part => same.has(part.trim().toLowerCase()))) return existing;
    if (!existing) return line;
    const separator = ' · ';
    const room = MAX_NOTE_LENGTH - existing.length - separator.length;
    if (room >= line.length) return `${existing}${separator}${line}`;
    if (room < 4) return existing;
    return `${existing}${separator}${safeSlice(line, room - 1).trimEnd()}…`;
}

/** AC from the field text: a whole number from 0 to 99, otherwise null (no change). */
export function parseAc(raw: string): number | null {
    const text = raw.trim();
    if (!/^\d{1,2}$/.test(text)) return null;
    return Number(text);
}

/**
 * What the GM did to one combatant, as an operation and not as the resulting value: it is applied to the data read when it is written,
 * so two quick operations (`-4`, `-3`) add up instead of the second overwriting the first. An AC cannot be cleared (the field reverts):
 * a monster from the bestiary would get its statblock AC back anyway.
 */
export type StatsOp =
    | { kind: 'hp'; expression: HpExpression }
    | { kind: 'temp'; value: number }
    | { kind: 'max'; value: number }
    | { kind: 'ac'; value: number }
    | { kind: 'note'; value: string }
    /* L-E5b-2: adds a line (an effect the GM applied) to the comment already stored, read at write time, see `appendToNote` */
    | { kind: 'note-append'; value: string; /** the same line in the other language(s): counts as a duplicate too */ alternatives?: string[] }
    /* F6 L17-5: recharge counters. Operations too (not values): a write of the table never overwrites stored stats (`reconcileStats`), so the
     * turn tick and the GM's buttons go through `updateSessionMonsterStats` like hit points do. */
    | { kind: 'cooldown-tick'; round: number }
    | { kind: 'cooldown-use'; action: string; rounds: number; round: number }
    | { kind: 'cooldown-ready'; action: string }
    | { kind: 'cooldown-reset'; action: string }
    /* F6 L17-6b: use count of a frequency (3/day) or the «spent» mark of a hand-recharged ability; `delta` is relative so two quick clicks add up */
    | { kind: 'cooldown-count'; action: string; delta: number }
    /* F6 L17-6b: correction of the rounds still to wait (the − / + of the «recharging» row); relative like the count */
    | { kind: 'cooldown-wait'; action: string; delta: number };

/**
 * Applies one operation to the stored values of a combatant. What it lacks (nothing stored yet) comes from `defaults` first (the statblock).
 * Null = no change (damage on a combatant without hit points, a value out of range). An empty comment removes the comment.
 */
export function applyStatsOp(stats: CombatantStats, op: StatsOp, defaults?: CombatantStats): CombatantStats | null {
    const base: CombatantStats = { ...stats };
    if (!base.hp && defaults?.hp) base.hp = { ...defaults.hp };
    if (base.ac === undefined && defaults?.ac !== undefined) base.ac = defaults.ac;
    if (base.cooldowns) {
        const clean = sanitizeCooldowns(base.cooldowns);
        if (clean) base.cooldowns = clean; else delete base.cooldowns;
    }
    switch (op.kind) {
        case 'cooldown-tick': {
            const next = tickCooldowns(base, op.round);
            return next === base ? null : next;
        }
        case 'cooldown-use': {
            const next = startCooldown(base, op.action, op.rounds, op.round);
            return next === base ? null : next;
        }
        case 'cooldown-ready': {
            const next = markReady(base, op.action);
            return next === base ? null : next;
        }
        case 'cooldown-reset': {
            const next = resetCooldown(base, op.action);
            return next === base ? null : next;
        }
        case 'cooldown-count': {
            const next = countUse(base, op.action, op.delta);
            return next === base ? null : next;
        }
        case 'cooldown-wait': {
            const next = adjustWait(base, op.action, op.delta);
            return next === base ? null : next;
        }
        case 'hp': {
            const hp = applyParsedHp(base.hp, op.expression);
            return hp ? { ...base, hp } : null;
        }
        case 'temp':
            return base.hp && Number.isInteger(op.value) && op.value >= 0 ? { ...base, hp: setHpTemp(base.hp, op.value) } : null;
        case 'max':
            if (!Number.isInteger(op.value) || op.value < 1) return null;
            return { ...base, hp: base.hp ? setHpMax(base.hp, op.value) : { value: op.value, max: op.value, temp: 0 } };
        case 'ac':
            return Number.isInteger(op.value) && op.value >= 0 && op.value <= 99 ? { ...base, ac: op.value } : null;
        case 'note': {
            const note = cleanNote(op.value);
            const { note: _old, ...rest } = base;
            void _old;
            return note ? { ...rest, note } : rest;
        }
        case 'note-append': {
            const note = appendToNote(base.note, op.value, op.alternatives);
            return note === (base.note ?? '') ? null : { ...base, note };
        }
    }
}

/**
 * The stats document after a write of the table: entries of combatants no longer in the table are dropped, and an entry that has no
 * stored values yet takes those it arrives with (a new copy from the bestiary). Stored values are never overwritten here: only an
 * operation changes them. `changed` false = nothing to write.
 */
export function reconcileStats(stored: Readonly<Record<string, CombatantStats>>, incoming: Readonly<Record<string, CombatantStats>>, ids: readonly string[]): { stats: Record<string, CombatantStats>; changed: boolean } {
    const inTable = new Set(ids);
    const stats: Record<string, CombatantStats> = {};
    let changed = false;
    for (const [id, value] of Object.entries(stored)) {
        if (inTable.has(id)) stats[id] = value; else changed = true;
    }
    for (const [id, value] of Object.entries(incoming)) {
        if (inTable.has(id) && !(id in stats)) { stats[id] = value; changed = true; }
    }
    return { stats, changed };
}

/* What each field of the editor sends. Null = no operation: invalid text, or nothing changed. The editor then puts the shown value back
 * (an AC field emptied by mistake returns to the AC on screen). Kept here, away from the component, so they can be tested without a DOM. */

/** Damage/heal field: `-7` -> damage 7. Null when the text is not understood or does nothing to what is on screen (damage on a combatant without hit points). */
export function hpFieldOperation(stats: CombatantStats, text: string): StatsOp | null {
    const expression = parseHpExpression(text);
    const op: StatsOp | null = expression ? { kind: 'hp', expression } : null;
    return op && applyStatsOp(stats, op) ? op : null;
}
const wholeText = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null);
export function tempFieldOperation(stats: CombatantStats, text: string): StatsOp | null {
    const value = wholeText(text);
    return stats.hp && value !== null && value !== (stats.hp.temp ?? 0) ? { kind: 'temp', value } : null;
}
export function maxFieldOperation(stats: CombatantStats, text: string): StatsOp | null {
    const value = wholeText(text);
    return value !== null && value >= 1 && value !== stats.hp?.max ? { kind: 'max', value } : null;
}
/** An empty AC field is not "clear the AC": it reverts. */
export function acFieldOperation(stats: CombatantStats, text: string): StatsOp | null {
    const value = parseAc(text);
    return value !== null && value !== stats.ac ? { kind: 'ac', value } : null;
}
export function noteFieldOperation(stats: CombatantStats, text: string): StatsOp | null {
    const note = cleanNote(text);
    return note !== (stats.note ?? '') ? { kind: 'note', value: note } : null;
}
