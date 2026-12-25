import { describe, expect, it } from 'vitest';
import type { DiceRoll, GroupInitiativeGroup } from '../types/dice';
import {
    applyGroupInitiative, baseCombatantName, buildGroupInitiativeRoll, expandGroupInitiativeRoll, groupDiceValues, groupInitiativeLines,
    groupMonstersByType, monsterTypeKey, selectedMonsterGroups, syncGroupInitiative,
} from './gmGroupInitiative';
import { monsterRollStatus, showMonsterRoll, sortInitiative, type InitiativeEntry, type SessionRoll } from './gmSessionLogic';
import { defaultGroupSkill, groupInitiativeModifier, groupInitiativeSkillOptions, normalizeGroupSkill } from './gmSessionMonsterRolls';

const entry = (id: string, name: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name, total: 0, isMonster: true, dex: 0, order: 1, ...extra });

describe('baseCombatantName', () => {
    it('drops a trailing letter or number suffix', () => {
        expect(baseCombatantName('Lupo A')).toBe('Lupo');
        expect(baseCombatantName('Lupo 12')).toBe('Lupo');
        expect(baseCombatantName('Lupo #3')).toBe('Lupo');
        expect(baseCombatantName('  Goblin Warrior B ')).toBe('Goblin Warrior');
    });
    it('keeps names without suffix and names that would end up empty', () => {
        expect(baseCombatantName('Lupo')).toBe('Lupo');
        expect(baseCombatantName('Lupo Alfa')).toBe('Lupo Alfa');
        expect(baseCombatantName('A')).toBe('A');
        expect(baseCombatantName('7')).toBe('7');
    });
});

describe('monsterTypeKey', () => {
    it('uses monsterId when present, whatever the name', () => {
        expect(monsterTypeKey({ monsterId: 'm1', name: 'Lupo A' })).toBe(monsterTypeKey({ monsterId: 'm1', name: 'Fido' }));
        expect(monsterTypeKey({ monsterId: 'm1', name: 'Lupo' })).not.toBe(monsterTypeKey({ monsterId: 'm2', name: 'Lupo' }));
    });
    it('falls back to the case-insensitive base name', () => {
        expect(monsterTypeKey({ name: 'Lupo A' })).toBe(monsterTypeKey({ name: 'lupo 2' }));
        expect(monsterTypeKey({ name: 'Lupo' })).not.toBe(monsterTypeKey({ monsterId: 'lupo', name: 'Lupo' }));
    });
});

describe('groupMonstersByType and the GM selection', () => {
    const rats = Array.from({ length: 3 }, (_, i) => entry(`r${i}`, 'Topo', { monsterId: 'rat' }));
    const owls = Array.from({ length: 5 }, (_, i) => entry(`o${i}`, 'Civetta', { monsterId: 'owl' }));
    const wolves = Array.from({ length: 8 }, (_, i) => entry(`w${i}`, 'Lupo', { monsterId: 'wolf' }));
    // interleaved on purpose, as a table sorted by initiative would be
    const table = [rats[0], owls[0], wolves[0], wolves[1], rats[1], owls[1], wolves[2], ...rats.slice(2), ...owls.slice(2), ...wolves.slice(3)];

    it('makes one group per type: 3 rats, 5 owls, 8 wolves = 3 groups, 16 members', () => {
        const groups = groupMonstersByType(table);
        expect(groups.map(g => g.memberIds.length)).toEqual([3, 5, 8]);
        expect(groups.map(g => g.monsterId)).toEqual(['rat', 'owl', 'wolf']);
        expect(groups.flatMap(g => g.memberIds)).toHaveLength(16);
        expect(groups[0].memberIds).toEqual(['r0', 'r1', 'r2']);
    });
    it('groups quick combatants by base name and keeps them apart from bestiary monsters', () => {
        const groups = groupMonstersByType([entry('a', 'Lupo A'), entry('b', 'Lupo B'), entry('c', 'Lupo', { monsterId: 'wolf' }), entry('d', 'Orso')]);
        expect(groups.map(g => [g.name, g.memberIds])).toEqual([['Lupo', ['a', 'b']], ['Lupo', ['c']], ['Orso', ['d']]]);
    });
    it('remembers the initiative skill chosen for the type (first member that has one)', () => {
        const groups = groupMonstersByType([entry('a', 'Lupo', { monsterId: 'wolf' }), entry('b', 'Lupo', { monsterId: 'wolf', initiativeSkill: 'Stealth' })]);
        expect(groups[0].skill).toBe('Stealth');
    });
    it('returns nothing for no combatants', () => {
        expect(groupMonstersByType([])).toEqual([]);
    });

    it('selection -> groups: only the selected monsters, in table order, one group per type', () => {
        const groups = selectedMonsterGroups(table, ['w0', 'w2', 'r1', 'o4']);
        // table order: w0 comes before r1, and o4 last (not the order of the ids in the selection): wolf, rat, owl
        expect(groups.map(g => [g.monsterId, g.memberIds])).toEqual([['wolf', ['w0', 'w2']], ['rat', ['r1']], ['owl', ['o4']]]);
    });
    it('ignores players and ids that are not in the table; an empty selection makes no group', () => {
        const withPlayer = [...table, entry('p1', 'Aria', { isMonster: false })];
        expect(selectedMonsterGroups(withPlayer, ['p1', 'ghost'])).toEqual([]);
        expect(selectedMonsterGroups(table, [])).toEqual([]);
    });
});

describe('groupInitiativeModifier', () => {
    const wolf = { perception: 8, skills: 'Stealth +11, Athletics +9 (+13 to Escape), Survival +7' };
    it('is Perception by default', () => {
        expect(groupInitiativeModifier(wolf)).toEqual({ skill: 'perception', bonus: 8 });
        expect(groupInitiativeModifier(wolf, 'perception')).toEqual({ skill: 'perception', bonus: 8 });
    });
    it('uses the skill chosen when the monster has it listed (Stealth too, any case)', () => {
        expect(groupInitiativeModifier(wolf, 'Stealth')).toEqual({ skill: 'stealth', bonus: 11 });
        expect(groupInitiativeModifier(wolf, 'stealth')).toEqual({ skill: 'stealth', bonus: 11 });
        expect(groupInitiativeModifier(wolf, 'Survival')).toEqual({ skill: 'Survival', bonus: 7 });
    });
    it('falls back to Perception when the skill is no longer on the monster', () => {
        expect(groupInitiativeModifier(wolf, 'Occultism')).toEqual({ skill: 'perception', bonus: 8 });
    });
    it('Stealth not listed in the stat block uses the Dexterity modifier (untrained: ability modifier, no level)', () => {
        const owl = { perception: 5, dex: 3, skills: 'Athletics +4' };
        expect(groupInitiativeModifier(owl, 'stealth')).toEqual({ skill: 'stealth', bonus: 3 });
        expect(groupInitiativeModifier({ perception: 5, dex: -1, skills: '' }, 'stealth')).toEqual({ skill: 'stealth', bonus: -1 });
        expect(groupInitiativeModifier({ perception: 5, skills: '' }, 'stealth')).toEqual({ skill: 'stealth', bonus: 0 });
    });
    it('is +0 for a quick combatant (no bestiary monster): Perception or Stealth', () => {
        expect(groupInitiativeModifier(undefined, 'Stealth')).toEqual({ skill: 'stealth', bonus: 0 });
        expect(groupInitiativeModifier(undefined)).toEqual({ skill: 'perception', bonus: 0 });
        expect(groupInitiativeModifier(undefined, 'Survival')).toEqual({ skill: 'perception', bonus: 0 });
    });
});

describe('group skill choice', () => {
    it('always offers Perception and Stealth, then the skills listed in the selected stat blocks (no duplicates)', () => {
        expect(groupInitiativeSkillOptions([])).toEqual(['perception', 'stealth']);
        expect(groupInitiativeSkillOptions([{ skills: 'Stealth +11, Survival +7' }, { skills: 'survival +5, Athletics +9 (+13 to Escape)' }])).toEqual(['perception', 'stealth', 'Survival', 'Athletics']);
    });
    it('an Italian stat block line works too: "Furtività" is Stealth', () => {
        expect(normalizeGroupSkill('Furtività')).toBe('stealth');
        expect(groupInitiativeModifier({ perception: 5, dex: 1, skills: 'Furtività +9, Atletica +4' }, 'stealth')).toEqual({ skill: 'stealth', bonus: 9 });
        expect(groupInitiativeSkillOptions([{ skills: 'Furtività +9, Atletica +4' }])).toEqual(['perception', 'stealth', 'Atletica']);
    });
    it('normalizes Perception and Stealth to their ids', () => {
        expect(normalizeGroupSkill(undefined)).toBe('perception');
        expect(normalizeGroupSkill('Perception')).toBe('perception');
        expect(normalizeGroupSkill(' Stealth ')).toBe('stealth');
        expect(normalizeGroupSkill('Survival')).toBe('Survival');
    });
    it('preselects the skill every selected type already has; otherwise Perception', () => {
        expect(defaultGroupSkill([{ skill: 'Stealth' }, { skill: 'stealth' }])).toBe('stealth');
        expect(defaultGroupSkill([{ skill: 'Survival' }])).toBe('Survival');
        expect(defaultGroupSkill([{ skill: 'stealth' }, { skill: 'perception' }])).toBe('perception');
        expect(defaultGroupSkill([{ skill: 'stealth' }, {}])).toBe('perception');
        expect(defaultGroupSkill([])).toBe('perception');
    });
});

describe('applyGroupInitiative', () => {
    const monsters = [
        entry('w0', 'Lupo', { monsterId: 'wolf', total: 3, order: 10 }),
        entry('o0', 'Civetta', { monsterId: 'owl', total: 25, order: 11 }),
        entry('w1', 'Lupo', { monsterId: 'wolf', total: 18, order: 12 }),
        entry('w2', 'Lupo', { monsterId: 'wolf', total: 7, order: 13 }),
        entry('o1', 'Civetta', { monsterId: 'owl', total: 2, order: 14 }),
        entry('x', 'Boss', { total: 30, order: 15 }),
    ];
    const results = [{ memberIds: ['w0', 'w1', 'w2'], total: 14 }, { memberIds: ['o0', 'o1'], total: 14 }];

    it('gives every member the group total and leaves the others alone', () => {
        const next = applyGroupInitiative(monsters, results, 1000);
        expect(next.filter(m => m.monsterId === 'wolf').map(m => m.total)).toEqual([14, 14, 14]);
        expect(next.filter(m => m.monsterId === 'owl').map(m => m.total)).toEqual([14, 14]);
        expect(next.find(m => m.id === 'x')).toBe(monsters[5]);
        expect(next).toHaveLength(6);
    });
    it('does not mutate the input', () => {
        const copy = JSON.parse(JSON.stringify(monsters));
        applyGroupInitiative(monsters, results, 1000);
        expect(monsters).toEqual(copy);
    });
    it('keeps each group contiguous in the order even on equal totals (and keeps them separate combatants)', () => {
        const next = applyGroupInitiative(monsters, results, 1000);
        const order = sortInitiative(next).map(m => m.monsterId ?? m.id);
        expect(order).toEqual(['x', 'wolf', 'wolf', 'wolf', 'owl', 'owl']);
        expect(new Set(next.map(m => m.id)).size).toBe(6);
    });
    it('keeps members in the given order inside the block', () => {
        const next = applyGroupInitiative(monsters, [{ memberIds: ['w2', 'w0', 'w1'], total: 9 }], 1000);
        expect(sortInitiative(next).filter(m => m.monsterId === 'wolf').map(m => m.id)).toEqual(['w2', 'w0', 'w1']);
    });
    it('marks the combatants with the roll that set them', () => {
        const next = applyGroupInitiative(monsters, [{ memberIds: ['w0'], total: 9, rollId: 'g1-g1' }], 1000);
        expect(next[0]).toMatchObject({ total: 9, groupRollId: 'g1-g1' });
        expect(next[1]).not.toHaveProperty('groupRollId');
    });
});

describe('one throw of N d20: die i belongs to group i', () => {
    const groups: GroupInitiativeGroup[] = [
        { name: 'Topo', memberIds: ['r0', 'r1', 'r2'], modifier: 1, skill: 'perception' },
        { name: 'Civetta', memberIds: ['o0'], modifier: 8, skill: 'stealth' },
        { name: 'Lupo', memberIds: ['w0', 'w1'], modifier: 0, skill: 'perception' },
    ];
    const rolled: DiceRoll = { id: 'throw', formula: '3d20', label: 'x', total: 40, rolls: [{ count: 3, sides: 20, results: [12, 20, 1], total: 33 }], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 5000 };
    const roll = buildGroupInitiativeRoll(rolled, groups, 'public', 'Group initiative');

    it('is a single Nd20 roll that carries the groups and is final only when the dice stop', () => {
        expect(roll).toMatchObject({ formula: '3d20', kind: 'initiative', visibility: 'public', label: 'Group initiative', groupInitiative: { groups } });
        expect(groupDiceValues(roll)).toEqual([12, 20, 1]);
    });
    it('shows which d20 is whose, with the total of each', () => {
        expect(groupInitiativeLines(roll).map(l => [l.index, l.group.name, l.die, l.total])).toEqual([[1, 'Topo', 12, 13], [2, 'Civetta', 20, 28], [3, 'Lupo', 1, 1]]);
    });
    it('expands into one log roll per type with its own physical die (3 entries for 6 combatants)', () => {
        const parts = expandGroupInitiativeRoll(roll as DiceRoll & { id: string });
        expect(parts.map(p => p.id)).toEqual(['throw-g1', 'throw-g2', 'throw-g3']);
        expect(parts.map(p => p.rolls[0].results)).toEqual([[12], [20], [1]]);
        expect(parts.map(p => p.total)).toEqual([13, 28, 1]);
        expect(parts.map(p => p.formula)).toEqual(['1d20+1', '1d20+8', '1d20+0']);
        expect(parts.map(p => [p.isCritSuccess, p.isCritFailure])).toEqual([[false, false], [true, false], [false, true]]);
        expect(parts.every(p => p.kind === 'initiative' && p.visibility === 'public' && !('groupInitiative' in p) && !('monsterId' in p))).toBe(true);
        expect(parts[0].groupResult?.memberIds).toEqual(['r0', 'r1', 'r2']);
    });
    it('labels each entry with its type and which d20 it is, as translatable parts', () => {
        const [rats, owl] = expandGroupInitiativeRoll(roll as DiceRoll & { id: string });
        expect(rats.label).toBe('Topo ×3: Group initiative (d20 #1)');
        expect(rats.labelParts).toEqual([{ s: 'Topo ×3: ' }, { k: 'gm.sessionGroupInitiative' }, { s: ' · ' }, { skill: 'perception' }, { s: ' (d20 #1)' }]);
        expect(owl.label).toBe('Civetta: Group initiative (d20 #2)');
        expect(owl.labelParts).toContainEqual({ skill: 'stealth' });
        expect(owl.initiativeSkill).toBe('stealth');
    });
    it('keeps a secret throw secret', () => {
        const secret = buildGroupInitiativeRoll(rolled, groups, 'gm', 'x');
        expect(expandGroupInitiativeRoll(secret as DiceRoll & { id: string }).every(p => p.visibility === 'gm')).toBe(true);
    });
    it('skips a group whose die did not come back and never invents one', () => {
        const short = { ...roll, rolls: [{ count: 3, sides: 20, results: [12, 20], total: 32 }] };
        expect(expandGroupInitiativeRoll(short as DiceRoll & { id: string }).map(p => p.id)).toEqual(['throw-g1', 'throw-g2']);
        expect(groupInitiativeLines(short)[2].die).toBeUndefined();
    });
    it('a late correction of the 3D dice gives the same ids with the new values', () => {
        const corrected = { ...roll, rolls: [{ count: 3, sides: 20, results: [2, 3, 4], total: 9 }] };
        const parts = expandGroupInitiativeRoll(corrected as DiceRoll & { id: string });
        expect(parts.map(p => p.id)).toEqual(['throw-g1', 'throw-g2', 'throw-g3']);
        expect(parts.map(p => p.total)).toEqual([3, 11, 4]);
    });
});

describe('syncGroupInitiative (public group roll -> table)', () => {
    const monsters = [entry('w0', 'Lupo', { total: 1 }), entry('w1', 'Lupo', { total: 2 }), entry('x', 'Boss', { total: 30 })];
    const roll = { id: 'g-g1', kind: 'initiative' as const, visibility: 'public' as const, total: 19, timestamp: 2000, groupResult: { memberIds: ['w0', 'w1'], order: 2001 } };

    it('sets the members to the group total and stamps the roll', () => {
        const next = syncGroupInitiative(monsters, roll);
        expect(next.map(m => m.total)).toEqual([19, 19, 30]);
        expect(next[0].groupRollId).toBe('g-g1');
    });
    it('stamps the skill the group rolled with on its members (the GM stealth detection reads it)', () => {
        const next = syncGroupInitiative(monsters, { ...roll, initiativeSkill: 'stealth' });
        expect(next.map(m => m.initiativeSkill)).toEqual(['stealth', 'stealth', undefined]);
    });
    it('is idempotent: a retry of the same roll gives the same table', () => {
        const once = syncGroupInitiative(monsters, roll);
        expect(syncGroupInitiative(once, roll)).toEqual(once);
    });
    it('does nothing for a secret roll, a plain roll, a cleared initiative or members that are gone', () => {
        expect(syncGroupInitiative(monsters, { ...roll, visibility: 'gm' })).toBe(monsters);
        expect(syncGroupInitiative(monsters, { ...roll, groupResult: undefined })).toBe(monsters);
        expect(syncGroupInitiative(monsters, roll, 2000)).toBe(monsters);
        expect(syncGroupInitiative([entry('x', 'Boss')], roll)).toEqual([entry('x', 'Boss')]);
    });
});

describe('secret group roll: same choice as a single secret monster roll', () => {
    const monsters = [entry('w0', 'Lupo', { total: 1 }), entry('w1', 'Lupo', { total: 2 }), entry('x', 'Boss', { total: 30 })];
    const secret = { id: 'g-g1', uid: 'gm', rollerName: 'GM', characterName: 'Lupo', kind: 'initiative', visibility: 'gm', perception: 0, formula: '1d20+5', label: 'x', total: 19, rolls: [], modifier: 5, isCritSuccess: false, isCritFailure: false, timestamp: 2000, groupResult: { memberIds: ['w0', 'w1'], order: 2001 } } as SessionRoll;

    it('is pending until the GM adds it, secret when kept, and in the table once added', () => {
        expect(monsterRollStatus(secret, monsters, [])).toBe('pending');
        expect(monsterRollStatus(secret, monsters, ['g-g1'])).toBe('secret');
        const shown = showMonsterRoll({ monsters, secretRollIds: ['g-g1'] }, secret);
        expect(shown.secretRollIds).toEqual([]);
        expect(shown.monsters.map(m => m.total)).toEqual([19, 19, 30]);
        expect(shown.monsters).toHaveLength(3);
        expect(monsterRollStatus(secret, shown.monsters, [])).toBe('table');
    });
    it('adding it twice changes nothing more', () => {
        const once = showMonsterRoll({ monsters, secretRollIds: [] }, secret);
        expect(showMonsterRoll({ monsters: once.monsters, secretRollIds: [] }, secret).monsters).toEqual(once.monsters);
    });
    it('does not ask for a choice when every member is gone', () => {
        expect(monsterRollStatus(secret, [entry('x', 'Boss')], [])).toBe('table');
    });
});
