import type { DiceRoll, GroupInitiativeGroup } from '../types/dice';
import type { InitiativeEntry } from './gmSessionLogic';
import { rollTimeAfterClear, type RollClock } from './gmRollTime';

/**
 * Iniziativa di gruppo per TIPOLOGIA: i mostri restano combattenti separati (PF, righe, turni propri), ma tutti quelli della
 * stessa tipologia condividono UN solo tiro d20 (3 topi + 5 civette + 8 lupi = 3 tiri, non 16).
 * Tipologia = `monsterId` del bestiario (il nome non e' affidabile: si puo' rinominare un mostro). I combattenti rapidi,
 * che non hanno monsterId, si raggruppano per nome base ignorando un suffisso " A", " B", " 1", " #2".
 * Il GM sceglie i combattenti (selezione); UN solo lancio 3D di N d20 (N = tipologie selezionate): il d20 i-esimo e' del gruppo
 * i-esimo (ordine = comparsa nella tabella). Alla sessione arrivano solo i valori fisici, una voce di registro per tipologia.
 */

/** "Lupo A" / "Lupo 2" / "Lupo #3" -> "Lupo". Without a suffix (or when it would leave nothing) the name stays as it is. */
export function baseCombatantName(name: string): string {
    const trimmed = name.trim();
    return trimmed.replace(/\s+(?:#?\d+|[A-Z])$/, '').trim() || trimmed;
}

export function monsterTypeKey(entry: Pick<InitiativeEntry, 'monsterId' | 'name'>): string {
    return entry.monsterId ? `id:${entry.monsterId}` : `name:${baseCombatantName(entry.name).toLocaleLowerCase()}`;
}

export interface MonsterTypeGroup {
    key: string;
    monsterId?: string;
    /** Display name of the type: base name of its first member (callers prefer the bestiary name when they have it). */
    name: string;
    /** Combatant ids, in the order they appear in the input. */
    memberIds: string[];
    /** Initiative skill id of the first member that has one (chosen in the stat block when it rolled alone). */
    skill?: string;
}

/** Groups combatants by type: groups in order of first appearance, members in input order. */
export function groupMonstersByType(entries: readonly Pick<InitiativeEntry, 'id' | 'name' | 'monsterId' | 'initiativeSkill'>[]): MonsterTypeGroup[] {
    const groups = new Map<string, MonsterTypeGroup>();
    for (const entry of entries) {
        const key = monsterTypeKey(entry);
        const group = groups.get(key);
        if (group) {
            group.memberIds.push(entry.id);
            if (!group.skill && entry.initiativeSkill) group.skill = entry.initiativeSkill;
        } else {
            groups.set(key, {
                key,
                ...(entry.monsterId ? { monsterId: entry.monsterId } : {}),
                name: entry.monsterId ? entry.name : baseCombatantName(entry.name),
                memberIds: [entry.id],
                ...(entry.initiativeSkill ? { skill: entry.initiativeSkill } : {}),
            });
        }
    }
    return [...groups.values()];
}

/** The groups the GM's selection makes: only selected MONSTER combatants, grouped by type, in the order of `entries` (the table order). */
export function selectedMonsterGroups(entries: readonly InitiativeEntry[], selectedIds: readonly string[]): MonsterTypeGroup[] {
    const selected = new Set(selectedIds);
    return groupMonstersByType(entries.filter(entry => entry.isMonster && selected.has(entry.id)));
}

export interface GroupInitiativeResult {
    memberIds: string[];
    total: number;
    /** `order` of the group's block (see applyGroupInitiative); default: `baseOrder` + the group's position */
    order?: number;
    /** Log roll that set the total (marks a secret group roll as already in the table) */
    rollId?: string;
    /** Skill the group rolled with: kept on the combatants (the GM's Stealth detection reads it) */
    skill?: string;
}

/**
 * Gives every member of each group the group's total. Members of one group get consecutive `order` values (a block per group), so
 * with equal total and Dexterity they stay contiguous and never interleave with another group's. Combatants outside the groups
 * are untouched. Returns a new array.
 */
export function applyGroupInitiative(monsters: readonly InitiativeEntry[], results: readonly GroupInitiativeResult[], baseOrder: number = Date.now()): InitiativeEntry[] {
    const assigned = new Map<string, { total: number; order: number; rollId?: string; skill?: string }>();
    results.forEach((result, groupIndex) => {
        const order = result.order ?? baseOrder + groupIndex;
        result.memberIds.forEach((id, memberIndex) => assigned.set(id, { total: result.total, order: order + memberIndex / 1000, ...(result.rollId ? { rollId: result.rollId } : {}), ...(result.skill ? { skill: result.skill } : {}) }));
    });
    return monsters.map(entry => {
        const next = assigned.get(entry.id);
        return next ? { ...entry, total: next.total, order: next.order, ...(next.rollId ? { groupRollId: next.rollId } : {}), ...(next.skill ? { initiativeSkill: next.skill } : {}) } : entry;
    });
}

/**
 * The single 3D throw of the GM: N d20 (formula "Nd20", one die per group, N >= 1), pre-rolled by `rolled`. It is NOT published as is:
 * the roll tracker holds it until the dice stop, then `expandGroupInitiativeRoll` splits it (see gmSession.shareSessionRoll).
 */
export function buildGroupInitiativeRoll(rolled: DiceRoll, groups: GroupInitiativeGroup[], visibility: 'public' | 'gm', label: string): DiceRoll & { visibility: 'public' | 'gm' } {
    return { ...rolled, kind: 'initiative', visibility, label, labelParts: [{ k: 'gm.sessionGroupInitiative' }], groupInitiative: { groups } };
}

/** The d20 values of the throw, in the order the dice are reported (die i = group i). */
export function groupDiceValues(roll: Pick<DiceRoll, 'rolls'>): number[] {
    return roll.rolls.filter(r => r.sides === 20).flatMap(r => r.results);
}

export interface GroupInitiativeLine { index: number; group: GroupInitiativeGroup; die: number | undefined; total: number | undefined }

/** Which d20 is whose: one line per group, with its die and total (undefined while the die is missing). */
export function groupInitiativeLines(roll: Pick<DiceRoll, 'rolls' | 'groupInitiative'>): GroupInitiativeLine[] {
    const dice = groupDiceValues(roll);
    return (roll.groupInitiative?.groups ?? []).map((group, i) => ({ index: i + 1, group, die: dice[i], total: dice[i] === undefined ? undefined : dice[i] + group.modifier }));
}

/**
 * One log roll per group, with the physical value of its die. Deterministic ids (`<roll>-g<n>`): a retry or a late correction of the 3D
 * result replaces the same documents. A group whose die is missing is skipped. They carry `groupResult`, so they set the combatants
 * (public: at once; secret: when the GM adds them to the table) instead of adding a new one.
 */
export function expandGroupInitiativeRoll(roll: DiceRoll & { id: string; visibility?: 'public' | 'gm' }): Array<DiceRoll & { id: string; visibility?: 'public' | 'gm'; monsterName: string }> {
    return groupInitiativeLines(roll).flatMap(({ index, group, die }) => {
        if (die === undefined) return [];
        const count = group.memberIds.length;
        const prefix = `${group.name}${count > 1 ? ` ×${count}` : ''}: `;
        const suffix = ` (d20 #${index})`;
        // The skill really used travels only as a translatable part ("Lupo ×3: Group initiative · Stealth (d20 #1)"), which the GM's log renders and
        // the players' log drops. The stored fallback text never names it: it is readable by every client of the session.
        return [{
            id: `${roll.id}-g${index}`,
            formula: `1d20${group.modifier >= 0 ? '+' : ''}${group.modifier}`,
            label: `${prefix}${roll.label}${suffix}`,
            labelParts: [{ s: prefix }, { k: 'gm.sessionGroupInitiative' }, { s: ' · ' }, { skill: group.skill }, { s: suffix }],
            total: die + group.modifier,
            rolls: [{ count: 1, sides: 20, results: [die], total: die }],
            modifier: group.modifier,
            isCritSuccess: die === 20,
            isCritFailure: die === 1,
            timestamp: roll.timestamp,
            initiativeClearedAt: roll.initiativeClearedAt,
            rollsClearedAt: roll.rollsClearedAt,
            kind: 'initiative' as const,
            initiativeSkill: group.skill,
            ...(roll.visibility ? { visibility: roll.visibility } : {}),
            monsterName: group.name,
            groupResult: { memberIds: group.memberIds, order: roll.timestamp + index },
        }];
    });
}

/** Public group roll: sets its members in the table, once and only if the initiative was not cleared since. Same array when nothing changes. */
export function syncGroupInitiative(
    monsters: InitiativeEntry[],
    roll: Pick<DiceRoll, 'groupResult' | 'kind' | 'total' | 'initiativeSkill'> & RollClock & { id: string; visibility: 'public' | 'gm' },
    initiativeClearedAt?: number,
    server?: number | null,
): InitiativeEntry[] {
    if (!roll.groupResult || roll.kind !== 'initiative' || roll.visibility !== 'public') return monsters;
    if (rollTimeAfterClear(roll, initiativeClearedAt, server) === undefined) return monsters;
    const members = new Set(roll.groupResult.memberIds);
    if (!monsters.some(entry => members.has(entry.id))) return monsters;
    return applyGroupInitiative(monsters, [{ memberIds: roll.groupResult.memberIds, total: roll.total, order: roll.groupResult.order, rollId: roll.id, skill: roll.initiativeSkill }]);
}
