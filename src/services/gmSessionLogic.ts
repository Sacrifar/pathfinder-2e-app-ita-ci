import type { DiceRoll } from '../types/dice';
import { applyGroupInitiative } from './gmGroupInitiative';
import { rollTimeAfterClear, type RollClock } from './gmRollTime';
import { tickCooldowns, type CombatantStats, type HealthBand } from './gmCombatantStats';
import { sameConditions, type CombatantCondition } from './gmCombatantConditions';
export { tickCooldowns, startCooldown, useCooldown, markReady, resetCooldown } from './gmCombatantStats';
/** `hp`, `ac`, `note` (F6 L2), `cooldowns` (F6 L17-5) and `initiativeSkill` (BF5b) exist only in the GM's view: they are split off before the table is written (gmRollSecrets.ts). `conditions` (F6 L4) are public: every player reads them in the table. `isNpc` (PNG) is public too: a monster-side combatant the GM marked as a non-player character, drawn in its own colour with a «PNG» tag; absent (never `false`) = ordinary monster. */
export interface InitiativeEntry extends CombatantStats { id: string; name: string; total: number; isMonster: boolean; dex: number; order: number; tiebreakFirst?: boolean; initiativeSkill?: string; monsterId?: string; groupRollId?: string; conditions?: CombatantCondition[]; healthBand?: HealthBand; healthHidden?: boolean; isNpc?: boolean }
/** The optional field as the payload carries it: present as `true` or absent, never `false`/`undefined` (Firestore refuses `undefined`, and a smaller public document is cheaper). */
export function npcField(isNpc: boolean | undefined): { isNpc?: true } {
    return isNpc === true ? { isNpc: true } : {};
}
/** D7. The roll as stored in `rolls`/`gmRolls`: ONLY the fields of `SESSION_ROLL_FIELDS` (below), so a reader that uses a field the payload does not carry fails `tsc`. */
type SessionRollDiceField = Exclude<(typeof SESSION_ROLL_FIELDS)[number], 'monsterId' | 'monsterName' | 'monsterDex' | 'monsterIsNpc'>;
export interface SessionRoll extends Pick<DiceRoll, SessionRollDiceField> {
    /** Player initiatives only. Older rolls identify the sheet by name. */
    characterId?: string;
    /** Outbox and Firestore metadata, separate from the dice payload. */
    createdAt?: RollClock['createdAt'];
    clearedBySender?: RollClock['clearedBySender'];
    /** Stored only on gmRolls. Older sessions kept an array on the shared document. */
    keptSecret?: boolean;
    id: string; uid: string; rollerName?: string; characterName: string; kind: 'roll' | 'initiative'; visibility: 'public' | 'gm'; perception: number; monsterId?: string; monsterName?: string; monsterDex?: number; monsterIsNpc?: boolean;
}
/**
 * D7. The only `DiceRoll` fields a reader of the session `rolls` documents uses (GM log in SessionPanel: who/label/total/crit pills/dice text/
 * typed extras/damage icon; initiative order and table sync: kind, total, modifier, timestamp, initiativeSkill, groupResult, monster*).
 * Everything else (weaponData, spellData, impulseData, saveRoll, degreeRoll, rollTwice…, element) stays on the roller's device.
 * Limit of the type check (`SessionRoll` is a `Pick` of these fields): it catches a direct read of a removed field (`roll.weaponData` on a `SessionRoll`),
 * but not a reader whose parameter is a structural type with optional fields (`isDamageRoll` reads `weaponData`/`spellData`/`impulseData`/`element` on purpose,
 * for old documents that still carry them) nor a function typed `DiceRoll` that is handed a `SessionRoll`: those keep compiling.
 * Adding a field here means a reader needs it: update docs/MAPPA-APP.md D7 and the test of `sessionRollPayload`.
 */
export const SESSION_ROLL_FIELDS = ['id', 'kind', 'initiativeSkill', 'formula', 'label', 'labelParts', 'groupResult', 'total', 'rolls', 'modifier', 'isCritSuccess', 'isCritFailure', 'outcomeDegree', 'timestamp', 'initiativeClearedAt', 'rollsClearedAt', 'doubled', 'damageFactor', 'undoubledText', 'typedExtras', 'damage', 'monsterId', 'monsterName', 'monsterDex', 'monsterIsNpc'] as const;
/** Fields of each dice group a reader uses (`rollDiceText`, natural d20, monster correction). */
export const SESSION_ROLL_DICE_FIELDS = ['count', 'sides', 'results', 'total', 'discarded'] as const;
/** Same rule as `isDamageRoll` (components/common/DamageFormula.tsx, not imported: the session service loads eagerly): weapon/impulse/spell/element data without a d20 = damage. */
function isDamage(roll: DiceRoll): boolean {
    return roll.damage === true || (!!(roll.weaponData || roll.impulseData || roll.spellData || roll.element) && !/d20/i.test(roll.formula ?? ''));
}
/** JSON-safe outbox/Firestore payload, reduced to the fields readers use (`SESSION_ROLL_FIELDS`). Old documents with the whole roll still read the same. */
export function sessionRollPayload(roll: DiceRoll, identity: Pick<SessionRoll, 'uid' | 'rollerName' | 'characterName' | 'characterId' | 'perception' | 'visibility'>): SessionRoll {
    const source = roll as unknown as Record<string, unknown>;
    const picked: Record<string, unknown> = {};
    for (const key of SESSION_ROLL_FIELDS) if (source[key] !== undefined) picked[key] = source[key];
    picked.rolls = (roll.rolls ?? []).map(group => Object.fromEntries(SESSION_ROLL_DICE_FIELDS.filter(k => (group as unknown as Record<string, unknown>)[k] !== undefined).map(k => [k, (group as unknown as Record<string, unknown>)[k]])));
    if (isDamage(roll)) picked.damage = true;
    return JSON.parse(JSON.stringify({ ...picked, ...identity, id: roll.id || crypto.randomUUID(), kind: roll.kind || 'roll' })) as SessionRoll;
}
/**
 * Where a roll of the session goes: `gmRolls` (secret) is written and read by the GM only (firestore.rules `gm(code)`). Whoever is not the GM — a
 * player, or any member of a session with no GM — sends the roll to `rolls`: there is no GM to hide it from, and a `gm` write would be refused forever.
 * The GM: an explicit choice (`override`), else the roll's own, else secret.
 */
export function resolveRollVisibility(opts: { isGm: boolean; requested?: 'public' | 'gm'; override?: 'public' | 'gm' }): 'public' | 'gm' {
    if (!opts.isGm) return 'public';
    return opts.override ?? opts.requested ?? 'gm';
}
/** A roll already in the outbox, as its sender may write it: a `gm` roll of someone who is not the GM goes out as public (see `resolveRollVisibility`). */
export function sessionRollForSender(roll: SessionRoll, isGm: boolean): SessionRoll {
    const visibility = resolveRollVisibility({ isGm, requested: roll.visibility });
    return visibility === roll.visibility ? roll : { ...roll, visibility };
}
/** Ordine automatico: totale piu' alto; a parita' chi ha la priorita' nei pareggi (Elven Instincts, Ambush Awareness, Chronoskimmer: `tiebreakFirst`), poi i mostri, poi la Destrezza, poi l'ordine d'arrivo. */
function compareInitiative(a: PendingTurn, b: PendingTurn) {
    return b.total - a.total || Number(!!b.tiebreakFirst) - Number(!!a.tiebreakFirst) || Number(b.isMonster) - Number(a.isMonster) || b.dex - a.dex || a.order - b.order;
}
export function sortInitiative(entries: InitiativeEntry[]): InitiativeEntry[] {
    return [...entries].sort(compareInitiative);
}
/** Only public totals survive clearing the log. Never copy a label or an initiative skill here. */
export type RolledInitiatives = Record<string, { total: number; timestamp: number; initiativeClearedAt?: number; characterId?: string }>;
type InitiativeMember = { uid: string; characterId?: string; characterName: string; previousNames?: string[] };

export function latestInitiatives(rolls: SessionRoll[], clearedAt?: number, saved?: RolledInitiatives, server?: number | null, members?: InitiativeMember[]) {
    const roster = new Map(members?.map(m => [m.uid, m]));
    const matches = (uid: string, value: { characterId?: string; characterName?: string }) => {
        const member = roster.get(uid);
        if (!member?.characterId) return true;
        if (value.characterId) return value.characterId === member.characterId;
        return value.characterName === undefined || value.characterName === member.characterName
            || (Array.isArray(member.previousNames) && member.previousNames.includes(value.characterName));
    };
    const latest = new Map<string, RolledInitiatives[string] & { initiativeSkill?: string }>();
    for (const [uid, value] of Object.entries(saved ?? {})) {
        if (matches(uid, value) && rollTimeAfterClear(value, clearedAt, server) !== undefined) latest.set(uid, value);
    }
    for (const roll of rolls) {
        if (roll.kind !== 'initiative' || roll.visibility === 'gm' || roll.monsterId || roll.groupResult) continue;
        if (!matches(roll.uid, roll)) continue;
        const timestamp = rollTimeAfterClear(roll, clearedAt, server);
        // watchRolls orders by createdAt, with pending local writes last. Their
        // device clock can't be compared to an already confirmed server time.
        const pending = roll.createdAt === null;
        if (timestamp === undefined || (!pending && timestamp < (latest.get(roll.uid)?.timestamp ?? 0))) continue;
        latest.set(roll.uid, { total: roll.total, timestamp, initiativeClearedAt: roll.initiativeClearedAt, initiativeSkill: roll.initiativeSkill || 'perception' });
    }
    return latest;
}

/** Manual totals take precedence over both live and saved rolls. */
export function initiativeOrder(
    members: (InitiativeMember & { dex: number; tiebreakFirst?: boolean })[],
    rolls: SessionRoll[],
    monsters: InitiativeEntry[],
    manualPlayerInitiatives?: Record<string, number>,
    initiativeClearedAt?: number,
    saved?: RolledInitiatives,
    server?: number | null
): InitiativeEntry[] {
    const latest = latestInitiatives(rolls, initiativeClearedAt, saved, server, members);
    const players = members.map((m, order) => {
        const lastRoll = latest.get(m.uid);
        const manualTotal = manualPlayerInitiatives?.[m.uid];
        const total = manualTotal !== undefined ? manualTotal : (lastRoll?.total ?? 0);
        return { id: m.uid, name: m.characterName, total, isMonster: false, dex: m.dex ?? 0, order, ...(m.tiebreakFirst ? { tiebreakFirst: true } : {}), ...(manualTotal === undefined && lastRoll?.initiativeSkill ? { initiativeSkill: lastRoll.initiativeSkill } : {}) };
    });
    return sortInitiative([...players, ...monsters.map(m => ({ ...m, isMonster: true, dex: m.dex ?? 0 }))]);
}
/** A manual order, when one exists, overrides the automatic order. Listed IDs come first in that order; entries not listed yet (new arrivals) follow in automatic order; IDs that no longer exist are ignored. */
export function applyManualOrder(sorted: InitiativeEntry[], manualIds: string[]): InitiativeEntry[] {
    if (!manualIds.length) return sorted;
    const byId = new Map(sorted.map(e => [e.id, e]));
    const listed = manualIds.filter(id => byId.has(id)).map(id => byId.get(id)!);
    return [...listed, ...sorted.filter(e => !manualIds.includes(e.id))];
}
/** Moves one ID up (-1) or down (+1) in the displayed order and returns the full new ID order. Moves past either end change nothing. */
export function moveInitiativeEntry(ids: string[], id: string, delta: -1 | 1): string[] {
    const from = ids.indexOf(id), to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return ids;
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
}
export function visibleRolls(rolls: SessionRoll[], gm: boolean, show: boolean, hidden: string[], rollsClearedAt?: number, server?: number | null): SessionRoll[] {
    return rolls.filter(r => {
        if (rollTimeAfterClear(r, rollsClearedAt, server, 'rollsClearedAt') === undefined) return false;
        return r.visibility === 'gm' ? gm : r.kind === 'initiative' || (show && !hidden.includes(r.uid));
    });
}
export function deduplicateRolls<T extends { id: string }>(rolls: T[]): T[] {
    return [...new Map(rolls.map(r => [r.id, r])).values()];
}
/** A GM initiative roll is a monster roll: it is saved as a GM-only roll, so players never receive it. */
export function isMonsterInitiativeRoll(roll: SessionRoll): boolean {
    return roll.kind === 'initiative' && roll.visibility === 'gm';
}
/** The roll ID allows several creatures of one type. Legacy rolls used Dexterity;
 * stat-block rolls carry it separately from the Perception/skill check modifier. */
export function monsterInitiativeEntry(roll: SessionRoll): InitiativeEntry {
    return { id: roll.id, name: roll.monsterName || roll.label, total: roll.total, isMonster: true, dex: roll.monsterDex ?? roll.modifier, order: roll.timestamp, ...(roll.initiativeSkill ? { initiativeSkill: roll.initiativeSkill } : {}), ...(roll.monsterId ? { monsterId: roll.monsterId } : {}), ...npcField(roll.monsterIsNpc) };
}
export type MonsterRollStatus = 'pending' | 'secret' | 'table';
/** A roll is in the table once its entry exists; it is secret once the GM chose to keep it hidden; otherwise the GM has not decided yet. */
export function monsterRollStatus(roll: SessionRoll, monsters: InitiativeEntry[], secretRollIds: string[]): MonsterRollStatus {
    const kept = roll.keptSecret || secretRollIds.includes(roll.id);
    // A group roll sets existing combatants (it adds none): it is in the table once one of them carries it (they all do, unless removed since)
    if (roll.groupResult) {
        const members = monsters.filter(m => roll.groupResult!.memberIds.includes(m.id));
        if (members.length === 0 || members.some(m => m.groupRollId === roll.id)) return 'table';
        return kept ? 'secret' : 'pending';
    }
    if (monsters.some(m => m.id === roll.id)) return 'table';
    return kept ? 'secret' : 'pending';
}
// Same suffixes as `baseCombatantName` (" 2", " #3", " A"): a numbered name carries its number, a lettered one ("Lupo A") is
// a namesake of "Lupo" that numbering never renames.
const NUMBERED_NAME = /^(.*\S)\s+#?(\d+)$/;
const LETTERED_NAME = /^(.*\S)\s+[A-Z]$/;
const splitNumberedName = (name: string): { base: string; n?: number; lettered?: boolean } => {
    const trimmed = name.trim();
    const numbered = NUMBERED_NAME.exec(trimmed);
    if (numbered) return { base: numbered[1], n: Number(numbered[2]) };
    const lettered = LETTERED_NAME.exec(trimmed);
    return lettered ? { base: lettered[1], lettered: true } : { base: trimmed };
};
/**
 * F6 L1: adds `name` after `existing` and returns the whole list of names. A name that already exists (ignoring case) is numbered:
 * the new one takes max + 1 (a dead goblin's number is not reused), an unnumbered earlier namesake takes the lowest free number,
 * and namesakes that are already numbered keep theirs. A name without namesakes stays as it is.
 */
function appendName(existing: string[], name: string): string[] {
    const incoming = splitNumberedName(name);
    if (incoming.lettered) return [...existing, name.trim()]; // typed with a letter on purpose
    const key = incoming.base.toLocaleLowerCase();
    const siblings = existing.map((e, index) => ({ index, ...splitNumberedName(e) })).filter(s => s.base.toLocaleLowerCase() === key);
    if (siblings.length === 0) return [...existing, name.trim()];
    const used = new Set(siblings.flatMap(s => s.n === undefined ? [] : [s.n]));
    const next = [...existing];
    let counter = 0;
    siblings.forEach(s => {
        if (s.n !== undefined || s.lettered) return;
        do counter++; while (used.has(counter));
        used.add(counter);
        next[s.index] = `${s.base} ${counter}`;
    });
    const number = incoming.n !== undefined && !used.has(incoming.n) ? incoming.n : Math.max(0, ...used) + 1;
    return [...next, `${incoming.base} ${number}`];
}
/** Names of namesakes numbered in order: ['Goblin','Goblin','Orco'] -> ['Goblin 1','Goblin 2','Orco']. */
export function numberCombatantNames(names: string[]): string[] {
    return names.reduce<string[]>((list, name) => appendName(list, name), []);
}
/** Appends a combatant to the table, numbering it (and renaming an unnumbered namesake) as `numberCombatantNames` does. Other entries keep their identity. */
export function appendCombatant(monsters: InitiativeEntry[], entry: InitiativeEntry): InitiativeEntry[] {
    const names = appendName(monsters.map(m => m.name), entry.name);
    return [...monsters.map((m, i) => names[i] === m.name ? m : { ...m, name: names[i] }), { ...entry, name: names[names.length - 1] }];
}
export const MAX_MONSTER_COPIES = 20;
/** Text typed in the copies field -> a whole number in 1..MAX_MONSTER_COPIES (empty or invalid text = 1). */
export function clampMonsterCopies(raw: string | number): number {
    const value = typeof raw === 'number' ? Math.floor(raw) : parseInt(raw, 10);
    return Number.isFinite(value) ? Math.min(MAX_MONSTER_COPIES, Math.max(1, value)) : 1;
}
/** "Add N copies" on a bestiary row: N numbered combatants of that monster (initiative 0 until rolled); N is clamped to 1..MAX_MONSTER_COPIES. */
export function addMonsterCopies(
    monsters: InitiativeEntry[],
    template: { name: string; monsterId?: string; dex: number; stats?: CombatantStats; isNpc?: boolean },
    count: number,
    makeId: () => string,
    baseOrder: number,
): InitiativeEntry[] {
    const copies = clampMonsterCopies(count);
    let next = monsters;
    for (let i = 0; i < copies; i++) {
        next = appendCombatant(next, {
            id: makeId(), name: template.name, total: 0, isMonster: true, dex: template.dex, order: baseOrder + i / 1000,
            ...(template.monsterId ? { monsterId: template.monsterId } : {}),
            ...(template.stats?.hp ? { hp: { ...template.stats.hp } } : {}),
            ...(template.stats?.ac !== undefined ? { ac: template.stats.ac } : {}),
            ...(template.stats?.note ? { note: template.stats.note } : {}),
            ...npcField(template.isNpc),
        });
    }
    return next;
}
/** GM switch «PNG» on one table entry: `true` sets the flag, `false` removes the key (the public document never carries `isNpc: false`). Same array back when the entry is unknown or already as asked. */
export function setCombatantNpc(monsters: InitiativeEntry[], id: string, isNpc: boolean): InitiativeEntry[] {
    const target = monsters.find(m => m.id === id);
    if (!target || (target.isNpc === true) === isNpc) return monsters;
    return monsters.map(m => {
        if (m.id !== id) return m;
        const { isNpc: previous, ...rest } = m;
        void previous;
        return isNpc ? { ...rest, isNpc: true } : rest;
    });
}
/**
 * A monster roll was synced into the table (`after`, from `before`): a new entry is numbered like any namesake, and a late
 * correction of the dice keeps the name the table already shows (numbered, or renamed by the GM). Same array when nothing changed.
 */
export function keepTableNames(before: InitiativeEntry[], after: InitiativeEntry[], rollId: string): InitiativeEntry[] {
    if (after === before) return before;
    const existing = before.find(m => m.id === rollId);
    if (existing) return after.map(m => m.id === rollId && m.name !== existing.name ? { ...m, name: existing.name } : m);
    const added = after.find(m => m.id === rollId);
    return added ? appendCombatant(before, added) : after;
}
/** GM rename of one table entry. An empty name, an unknown id or the same name change nothing (same array back). */
export function renameCombatant(monsters: InitiativeEntry[], id: string, name: string): InitiativeEntry[] {
    const trimmed = name.trim();
    const target = monsters.find(m => m.id === id);
    if (!trimmed || !target || target.name === trimmed) return monsters;
    return monsters.map(m => m.id === id ? { ...m, name: trimmed } : m);
}
/** F6 L4: the table with `conditions` on one entry (an empty list removes the field, so the public document stays small). Same array back when the entry is unknown or its list is the same. */
export function setCombatantConditions(monsters: InitiativeEntry[], id: string, conditions: CombatantCondition[]): InitiativeEntry[] {
    const target = monsters.find(m => m.id === id);
    if (!target || sameConditions(conditions, target.conditions)) return monsters;
    return monsters.map(m => {
        if (m.id !== id) return m;
        const { conditions: previous, ...rest } = m;
        void previous;
        return conditions.length ? { ...rest, conditions } : rest;
    });
}
/** Puts a monster roll in the shared table (idempotent) and removes it from the secret list. */
export function showMonsterRoll(state: { monsters: InitiativeEntry[]; secretRollIds: string[] }, roll: SessionRoll): { monsters: InitiativeEntry[]; secretRollIds: string[] } {
    if (roll.groupResult) {
        const monsters = applyGroupInitiative(state.monsters, [{ memberIds: roll.groupResult.memberIds, total: roll.total, order: roll.groupResult.order, rollId: roll.id, skill: roll.initiativeSkill }]);
        return { monsters, secretRollIds: state.secretRollIds.filter(id => id !== roll.id) };
    }
    const monsters = state.monsters.some(m => m.id === roll.id) ? state.monsters : appendCombatant(state.monsters, monsterInitiativeEntry(roll));
    return { monsters, secretRollIds: state.secretRollIds.filter(id => id !== roll.id) };
}
/** Marks a monster roll as secret. It stays out of the table and out of players' view. */
export function keepMonsterRollSecret(secretRollIds: string[], roll: SessionRoll): string[] {
    return secretRollIds.includes(roll.id) ? secretRollIds : [...secretRollIds, roll.id];
}

/** Removing a row must not start anyone else's turn until the next click. */
export type PendingTurn = Pick<InitiativeEntry, 'id' | 'total' | 'isMonster' | 'dex' | 'order' | 'tiebreakFirst'> & {
    /** Rows above the vacancy at removal. Absent on older tables. */
    actedIds?: string[];
    /** Only for a saved manual position: rows still due below it. */
    waitingIds?: string[];
};

export function turnAfterRemoval(order: InitiativeEntry[], current: string | PendingTurn, removed: string, manual = false) {
    if (current && typeof current === 'object') {
        if (order.length === 1 && order[0].id === removed) return { currentTurn: '' };
        if (!current.actedIds?.includes(removed) && !current.waitingIds?.includes(removed)) return {};
        return { currentTurn: {
            ...current,
            ...(current.actedIds && { actedIds: current.actedIds.filter(id => id !== removed) }),
            ...(current.waitingIds && { waitingIds: current.waitingIds.filter(id => id !== removed) }),
        } };
    }
    if (current !== removed) return {};
    const index = order.findIndex(e => e.id === removed);
    const entry = order[index];
    if (!entry || order.length < 2) return { currentTurn: '' };
    // Never copy the GM's private fields into the public turn.
    const { id, total, isMonster, dex = 0, order: position = 0, tiebreakFirst } = entry;
    const actedIds = order.slice(0, index).map(e => e.id);
    const waiting = manual ? { waitingIds: order.slice(index + 1).map(e => e.id) } : {};
    return { currentTurn: { id, total, isMonster, dex, order: position, actedIds, ...waiting, ...(tiebreakFirst ? { tiebreakFirst } : {}) } };
}

function vacantIndex(entries: InitiativeEntry[], pending: PendingTurn, manualIds: string[]) {
    // Older turns may have only the bare id in the manual order.
    const oldIndex = pending.actedIds ? -1 : manualIds.indexOf(pending.id);
    const acted = new Set(pending.actedIds ?? manualIds.slice(0, Math.max(0, oldIndex)));
    const waiting = pending.waitingIds ?? (oldIndex < 0 ? undefined : manualIds.slice(oldIndex + 1));
    let start = 0;
    if (manualIds.length) {
        // A swap across the vacancy leaves both rows above it.
        for (let i = 0; i < entries.length; i++) if (acted.has(entries[i].id)) start = i + 1;
        if (waiting) {
            // A returning row can occupy the old manual position, above the rows still due.
            const due = new Set(waiting);
            const first = entries.findIndex((e, i) => i >= start && due.has(e.id));
            if (first >= 0) return first;
            if (start) return start;
        }
    }
    // A later arrow elsewhere must not displace reinforcements around an automatic vacancy.
    const next = entries.findIndex((e, i) => i >= start && compareInitiative(e, pending) >= 0);
    return next < 0 ? entries.length : next;
}

/** Only real rows belong to the manual order, even during a pending turn. */
export function moveVisibleEntry(entries: InitiativeEntry[], id: string, delta: -1 | 1) {
    return moveInitiativeEntry(entries.map(e => e.id), id, delta);
}

/** Given the ordered list of entries, current turn ID and current round number, calculates the next turn ID and updated round number. */
export function nextTurn(entries: InitiativeEntry[], currentTurnId: string, currentRound: number = 1, pending?: PendingTurn, manualIds: string[] = []): { nextTurnId: string; round: number } {
    if (!entries.length) return { nextTurnId: '', round: currentRound || 1 };
    if (!currentTurnId && pending?.id) {
        const next = entries[vacantIndex(entries, pending, manualIds)];
        return { nextTurnId: (next ?? entries[0]).id, round: (currentRound || 1) + (next ? 0 : 1) };
    }
    const currentIndex = entries.findIndex(e => e.id === currentTurnId);
    if (currentIndex === -1 || currentIndex >= entries.length - 1) {
        return { nextTurnId: entries[0].id, round: (currentRound || 1) + (currentIndex >= 0 ? 1 : 0) };
    }
    return { nextTurnId: entries[currentIndex + 1].id, round: currentRound || 1 };
}

/** Given the ordered list of entries, current turn ID and current round number, calculates the previous turn ID and updated round number. */
export function prevTurn(entries: InitiativeEntry[], currentTurnId: string, currentRound: number = 1): { prevTurnId: string; round: number } {
    if (!entries.length) return { prevTurnId: '', round: currentRound || 1 };
    const currentIndex = entries.findIndex(e => e.id === currentTurnId);
    if (currentIndex <= 0) {
        return { prevTurnId: entries[entries.length - 1].id, round: Math.max(1, (currentRound || 1) - (currentIndex === 0 ? 1 : 0)) };
    }
    return { prevTurnId: entries[currentIndex - 1].id, round: currentRound || 1 };
}

/**
 * F6 L17-5. The turn passed to `turnId` in round `round`: when that row is a monster, the id to send to `updateSessionMonsterStats` with the
 * operation `{ kind: 'cooldown-tick', round }`. Null for a player's row, an unknown id, or a monster with no counter that is still waiting
 * (so the caller makes no write). The tick is idempotent, so calling it again for the same turn is harmless.
 */
export function cooldownTickTarget(monsters: readonly InitiativeEntry[], turnId: string, round: number): string | null {
    const target = monsters.find(m => m.id === turnId && m.isMonster !== false);
    return target && tickCooldowns(target, round) !== target ? target.id : null;
}

/** Session fields to clean when the GM removes a player: its manual initiative, its hidden flag, its turn, its informative conditions (F6 L17-10). Null when nothing refers to it. */
export function sessionAfterMemberRemoval(
    session: { hiddenPlayers?: string[]; manualPlayerInitiatives?: Record<string, number>; currentTurn?: string; playerConditions?: Record<string, CombatantCondition[]> },
    uid: string,
): { hiddenPlayers?: string[]; manualPlayerInitiatives?: Record<string, number>; currentTurn?: string; playerConditions?: Record<string, CombatantCondition[]> } | null {
    const patch: { hiddenPlayers?: string[]; manualPlayerInitiatives?: Record<string, number>; currentTurn?: string; playerConditions?: Record<string, CombatantCondition[]> } = {};
    // A player who comes back with the same uid must not find the old chips on its row
    const conditions = session.playerConditions;
    if (conditions && typeof conditions === 'object' && Object.prototype.hasOwnProperty.call(conditions, uid)) {
        patch.playerConditions = Object.fromEntries(Object.entries(conditions).filter(([id]) => id !== uid));
    }
    if (session.hiddenPlayers?.includes(uid)) patch.hiddenPlayers = session.hiddenPlayers.filter(id => id !== uid);
    if (session.manualPlayerInitiatives && uid in session.manualPlayerInitiatives) {
        patch.manualPlayerInitiatives = Object.fromEntries(Object.entries(session.manualPlayerInitiatives).filter(([id]) => id !== uid));
    }
    if (session.currentTurn === uid) patch.currentTurn = '';
    return Object.keys(patch).length > 0 ? patch : null;
}
