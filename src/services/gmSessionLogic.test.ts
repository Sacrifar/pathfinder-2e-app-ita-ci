import { describe, expect, it } from 'vitest';
import { initiativeOrder, sortInitiative, visibleRolls, deduplicateRolls, isMonsterInitiativeRoll, monsterRollStatus, showMonsterRoll, keepMonsterRollSecret, applyManualOrder, moveInitiativeEntry, nextTurn, prevTurn, sessionRollPayload, sessionAfterMemberRemoval, numberCombatantNames, appendCombatant, addMonsterCopies, renameCombatant, keepTableNames, clampMonsterCopies, MAX_MONSTER_COPIES, setCombatantConditions, type SessionRoll } from './gmSessionLogic';
import { baseCombatantName } from './gmGroupInitiative';
import { splitRollSecret, mergeRollSecrets, splitMonsterSkills, mergeMonsterSkills, splitMonsterStats } from './gmRollSecrets';
import type { InitiativeEntry } from './gmSessionLogic';
import type { DiceRoll } from '../types/dice';

describe('B296: the player initiative skill stays out of the shared roll', () => {
    const identity = { uid: 'player', rollerName: 'Player', characterName: 'Rogue', perception: 5, visibility: 'public' as const };
    const base: DiceRoll = { id: 'die', formula: '1d20+12', label: 'Initiative (Stealth)', total: 29, modifier: 12, rolls: [], isCritSuccess: false, isCritFailure: false, timestamp: 100, kind: 'initiative', initiativeSkill: 'stealth' };
    it('splits a public player roll into a skill-free public roll and a GM secret, and merges them back for the GM', () => {
        const roll = sessionRollPayload({ ...base, labelParts: [{ k: 'gm.sessionInitiative' }, { s: ' (' }, { skill: 'stealth' }, { s: ')' }] }, identity);
        const { publicRoll, secret } = splitRollSecret(roll);
        expect(publicRoll).not.toHaveProperty('initiativeSkill');
        expect(JSON.stringify(publicRoll)).not.toMatch(/stealth|Stealth|Furtività/);
        expect(publicRoll.label).toBe('Initiative');
        expect(secret).toMatchObject({ id: 'die', uid: 'player', initiativeSkill: 'stealth', label: 'Initiative (Stealth)' });
        const [merged] = mergeRollSecrets([publicRoll], [secret!]);
        expect(merged).toEqual(roll);
    });
    it('also strips the Italian skill name from a label without parts', () => {
        const hidden = (initiativeSkill: string, label: string) => splitRollSecret(sessionRollPayload({ ...base, initiativeSkill, label }, identity)).publicRoll.label;
        // A Lore with a hyphen or an apostrophe, as written now and as an older build left it in the unsent queue.
        expect(hidden('hero-god-lore', 'Initiative (Hero-God Lore)')).toBe('Initiative');
        expect(hidden('hero-god-lore', 'Initiative (Hero God Lore)')).toBe('Initiative');
        expect(hidden('creations-forge-lore', 'Initiative (Creations Forge Lore)')).toBe('Initiative');
        const { publicRoll } = splitRollSecret(sessionRollPayload({ ...base, label: 'Iniziativa (Furtività) (dadi fisici)' }, identity));
        expect(publicRoll.label).toBe('Iniziativa (dadi fisici)');
    });
    it('BF5b: GM monster and group rolls are split like a player roll', () => {
        for (const extra of [{ monsterId: 'wolf' }, { groupResult: { memberIds: ['a'], order: 1 } }]) {
            const roll = sessionRollPayload({ ...base, ...extra } as DiceRoll, identity);
            const { publicRoll, secret } = splitRollSecret(roll);
            expect(publicRoll).not.toHaveProperty('initiativeSkill');
            expect(JSON.stringify(publicRoll)).not.toMatch(/stealth|Stealth/);
            expect(mergeRollSecrets([publicRoll], [secret!])[0]).toEqual(roll);
        }
    });
    it('leaves secret rolls, rolls without a skill and non-initiative rolls untouched', () => {
        const plain = sessionRollPayload({ ...base, initiativeSkill: undefined }, identity);
        expect(splitRollSecret(plain)).toEqual({ publicRoll: plain });
        const secretRoll = sessionRollPayload(base, { ...identity, visibility: 'gm' });
        expect(splitRollSecret(secretRoll)).toEqual({ publicRoll: secretRoll });
        const check = sessionRollPayload({ ...base, kind: 'roll' }, identity);
        expect(splitRollSecret(check)).toEqual({ publicRoll: check });
    });
    it('merges only a secret of the same roller and never overrides a skill already on the roll', () => {
        const { publicRoll, secret } = splitRollSecret(sessionRollPayload(base, identity));
        expect(mergeRollSecrets([publicRoll], [{ ...secret!, uid: 'someone-else' }])[0]).toBe(publicRoll);
        const legacy = sessionRollPayload({ ...base, initiativeSkill: 'deception' }, identity);
        expect(mergeRollSecrets([legacy], [secret!])[0].initiativeSkill).toBe('deception');
        expect(mergeRollSecrets([publicRoll], [])[0]).toBe(publicRoll);
    });
    it('the GM initiative order keeps the skill once merged', () => {
        const { publicRoll, secret } = splitRollSecret(sessionRollPayload(base, identity));
        const members = [{ uid: 'player', characterName: 'Rogue', dex: 4 }];
        expect(initiativeOrder(members, mergeRollSecrets([publicRoll], [secret!]), [])[0].initiativeSkill).toBe('stealth');
    });
});

describe('BF5b: the monsters\' initiative skill stays out of the session document', () => {
    const entry = (id: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id, total: 10, isMonster: true, dex: 0, order: 1, ...extra });
    it('split: the shared table has no skill and the map has it by entry id; merge restores the GM view', () => {
        const gmView = [entry('w0', { initiativeSkill: 'stealth', monsterId: 'wolf' }), entry('w1', { monsterId: 'wolf' }), entry('o0', { initiativeSkill: 'perception' })];
        const { monsters, skills } = splitMonsterSkills(gmView);
        expect(JSON.stringify(monsters)).not.toMatch(/initiativeSkill|stealth|perception/);
        expect(monsters.map(m => m.id)).toEqual(['w0', 'w1', 'o0']);
        expect(skills).toEqual({ w0: 'stealth', o0: 'perception' });
        expect(mergeMonsterSkills(monsters, skills)).toEqual(gmView);
        expect(gmView[0].initiativeSkill).toBe('stealth'); // input untouched
    });
    it('merge: an older session (skill on the entry) is read as is, and the next split migrates it', () => {
        const old = [entry('w0', { initiativeSkill: 'stealth' }), entry('o0')];
        expect(mergeMonsterSkills(old, {})).toEqual(old);
        expect(mergeMonsterSkills(old, { w0: 'deception', o0: 'perception' })).toEqual([entry('w0', { initiativeSkill: 'stealth' }), entry('o0', { initiativeSkill: 'perception' })]);
        const migrated = splitMonsterSkills(mergeMonsterSkills(old, undefined));
        expect(JSON.stringify(migrated.monsters)).not.toMatch(/initiativeSkill/);
        expect(migrated.skills).toEqual({ w0: 'stealth' });
    });
    it('merge keeps stealth detection working for the GM: the merged table is what the detector reads', () => {
        const { monsters, skills } = splitMonsterSkills([entry('w0', { initiativeSkill: 'stealth' })]);
        expect(initiativeOrder([], [], monsters)[0].initiativeSkill).toBeUndefined();
        expect(initiativeOrder([], [], mergeMonsterSkills(monsters, skills))[0].initiativeSkill).toBe('stealth');
    });
});

describe('initiative skill payload compatibility', () => {
    const identity = { uid: 'player', rollerName: 'Player', characterName: 'Rogue', perception: 5, visibility: 'public' as const };
    const roll = (extra: Partial<DiceRoll> = {}): DiceRoll => ({ id: 'die', formula: '1d20+12', label: 'Initiative', total: 29, modifier: 12, rolls: [{ count: 1, sides: 20, results: [17], total: 17 }], isCritSuccess: false, isCritFailure: false, timestamp: 100, kind: 'initiative', ...extra });
    const members = [{ uid: 'player', characterName: 'Rogue', dex: 4 }];
    it('QA28 D: il tiro segue l’id anche fra omonimi e dopo una rinomina', () => {
        const pg = [{ ...members[0], characterId: 'pg1' }];
        const first = { uid: 'player', kind: 'initiative', characterId: 'pg1', characterName: 'Old name', total: 14, timestamp: 100 } as SessionRoll;
        const other = { ...first, characterId: 'pg2', characterName: 'Rogue', total: 22, timestamp: 200 };
        expect(initiativeOrder(pg, [first, other], [])[0].total).toBe(14);
        expect(initiativeOrder(pg, [], [], undefined, 0, { player: other })[0].total).toBe(0);
    });
    it('keeps alternative skills through serialization, corrected totals and manual ordering', () => {
        const payload = sessionRollPayload(roll({ initiativeSkill: 'stealth' }), identity);
        const saved = JSON.parse(JSON.stringify(payload)) as SessionRoll;
        const entries = initiativeOrder(members, [saved], []);
        expect(entries[0]).toMatchObject({ total: 29, initiativeSkill: 'stealth' });
        expect(applyManualOrder(entries, ['player'])[0].initiativeSkill).toBe('stealth');
        expect(sessionRollPayload({ ...saved, total: 30 }, identity)).toMatchObject({ id: 'die', total: 30, initiativeSkill: 'stealth' });
    });
    it('accepts old payloads without adding undefined Firestore values', () => {
        const payload = sessionRollPayload(roll({ initiativeSkill: undefined }), identity);
        expect(payload).not.toHaveProperty('initiativeSkill');
        expect(initiativeOrder(members, [payload], [])[0]).toMatchObject({ total: 29, initiativeSkill: 'perception' });
    });
    it('uses the latest roll skill and clears stale skill labels for a manual GM override or a reset', () => {
        const old = sessionRollPayload(roll({ initiativeSkill: 'stealth' }), identity);
        const recent = sessionRollPayload(roll({ initiativeSkill: 'deception', timestamp: 200 }), identity);
        expect(initiativeOrder(members, [old, recent], [])[0].initiativeSkill).toBe('deception');
        expect(initiativeOrder(members, [old], [], { player: 31 })[0].initiativeSkill).toBeUndefined();
        expect(initiativeOrder(members, [old], [], undefined, 150)[0].initiativeSkill).toBeUndefined();
    });
    it('preserves physical dice results, visibility and the selected skill without using member Perception', () => {
        const payload = sessionRollPayload(roll({ initiativeSkill: 'warfare-lore' }), identity);
        expect(payload).toMatchObject({ initiativeSkill: 'warfare-lore', total: 29, modifier: 12, perception: 5, visibility: 'public' });
        expect(payload.rolls[0].results).toEqual([17]);
    });
});
describe('session logic', () => {
    const entry = (id: string, total: number, isMonster: boolean, dex: number, order: number) => ({ id, name: id, total, isMonster, dex, order });
    it('sorts totals first without changing the input', () => {
        const rows = [entry('low', 10, true, 10, 0), entry('high', 20, false, -1, 1)];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['high', 'low']);
        expect(rows[0].id).toBe('low');
    });
    it('puts monsters before players on a total tie regardless of Dexterity', () => {
        const rows = [entry('player', 15, false, 6, 0), entry('monster', 15, true, -2, 1)];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['monster', 'player']);
    });
    it('uses higher Dexterity to break ties among players and among monsters', () => {
        const rows = [entry('pLow', 15, false, 1, 0), entry('pHigh', 15, false, 4, 1), entry('mLow', 15, true, -1, 2), entry('mHigh', 15, true, 2, 3)];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['mHigh', 'mLow', 'pHigh', 'pLow']);
    });
    it('keeps insertion order when total, creature type and Dexterity tie', () => {
        const rows = [entry('second', 15, false, 3, 2), entry('first', 15, false, 3, 1)];
        expect(sortInitiative(rows).map(r => r.id)).toEqual(['first', 'second']);
    });
    it('never hides initiative and never exposes GM rolls to players', () => {
        const rolls = [{ id: '1', uid: 'p', kind: 'initiative', visibility: 'public' }, { id: '2', uid: 'p', kind: 'roll', visibility: 'public' }, { id: '3', uid: 'gm', kind: 'initiative', visibility: 'gm' }] as SessionRoll[];
        expect(visibleRolls(rolls, false, false, ['p']).map(r => r.id)).toEqual(['1']);
        expect(visibleRolls(rolls, true, true, []).length).toBe(3);
        expect(visibleRolls(rolls, false, true, ['p']).map(r => r.id)).toEqual(['1']);
    });
    it('retries and corrected 3D results retain one roll ID', () => {
        expect(deduplicateRolls([{ id: 'a', total: 1 }, { id: 'b', total: 2 }, { id: 'a', total: 20 }])).toEqual([{ id: 'a', total: 20 }, { id: 'b', total: 2 }]);
    });
    it('builds the initiative order from the latest player roll, monsters and non-initiative rolls ignored', () => {
        const member = (uid: string, characterName: string, dex: number) => ({ uid, characterName, dex });
        const roll = (id: string, uid: string, total: number, timestamp: number, kind: 'roll' | 'initiative' = 'initiative') => ({ id, uid, total, timestamp, kind }) as SessionRoll;
        const rolls = [roll('old', 'ann', 4, 1), roll('new', 'ann', 18, 2), roll('skill', 'bob', 30, 3, 'roll'), roll('bobInit', 'bob', 12, 4)];
        const monsters = [{ id: 'goblin', name: 'Goblin', total: 12, isMonster: false, dex: 2, order: 0 }];
        const order = initiativeOrder([member('ann', 'Ann', 1), member('bob', 'Bob', 3), member('cy', 'Cy', 0)], rolls, monsters);
        expect(order.map(e => [e.id, e.total, e.isMonster])).toEqual([['ann', 18, false], ['goblin', 12, true], ['bob', 12, false], ['cy', 0, false]]);
    });
    it('applies manual player initiative overrides when provided', () => {
        const member = (uid: string, characterName: string, dex: number) => ({ uid, characterName, dex });
        const roll = (id: string, uid: string, total: number, timestamp: number) => ({ id, uid, total, timestamp, kind: 'initiative' }) as SessionRoll;
        const rolls = [roll('r1', 'ann', 10, 1), roll('r2', 'bob', 15, 2)];
        const monsters = [{ id: 'goblin', name: 'Goblin', total: 12, isMonster: false, dex: 2, order: 0 }];
        const order = initiativeOrder(
            [member('ann', 'Ann', 1), member('bob', 'Bob', 3)],
            rolls,
            monsters,
            { ann: 22 } // Ann manually entered 22 (physical die)
        );
        expect(order.map(e => [e.id, e.total])).toEqual([['ann', 22], ['bob', 15], ['goblin', 12]]);
    });
    it('ignores player initiative rolls made prior to initiativeClearedAt', () => {
        const member = (uid: string, characterName: string, dex: number) => ({ uid, characterName, dex });
        const roll = (id: string, uid: string, total: number, timestamp: number) => ({ id, uid, total, timestamp, kind: 'initiative' }) as SessionRoll;
        const rolls = [roll('r1', 'ann', 18, 1000), roll('r2', 'bob', 15, 2500)];
        const order = initiativeOrder(
            [member('ann', 'Ann', 1), member('bob', 'Bob', 3)],
            rolls,
            [],
            undefined,
            2000 // cleared at timestamp 2000: r1 (1000) is ignored, r2 (2500) is kept
        );
        expect(order.map(e => [e.id, e.total])).toEqual([['bob', 15], ['ann', 0]]);
    });
    it('filters out rolls made prior to rollsClearedAt', () => {
        const rolls = [
            { id: 'old', uid: 'p', kind: 'roll', visibility: 'public', timestamp: 1000 },
            { id: 'new', uid: 'p', kind: 'roll', visibility: 'public', timestamp: 2000 }
        ] as SessionRoll[];
        expect(visibleRolls(rolls, true, true, [], 1500).map(r => r.id)).toEqual(['new']);
    });
    describe('manual initiative order', () => {
        const sorted = [entry('a', 20, false, 0, 0), entry('b', 15, false, 0, 1), entry('c', 10, true, 0, 2)];
        const ids = (rows: { id: string }[]) => rows.map(r => r.id);
        it('keeps the automatic order when no manual order exists', () => {
            expect(applyManualOrder(sorted, [])).toBe(sorted);
        });
        it('puts the manual order first and keeps new arrivals after it in automatic order', () => {
            const withNew = [...sorted, entry('d', 5, true, 0, 3)];
            expect(ids(applyManualOrder(withNew, ['c', 'a']))).toEqual(['c', 'a', 'b', 'd']);
        });
        it('ignores IDs that no longer exist', () => {
            expect(ids(applyManualOrder(sorted, ['gone', 'b']))).toEqual(['b', 'a', 'c']);
        });
        it('moves one entry up or down and leaves the input untouched', () => {
            const before = ['a', 'b', 'c'];
            expect(moveInitiativeEntry(before, 'b', -1)).toEqual(['b', 'a', 'c']);
            expect(moveInitiativeEntry(before, 'b', 1)).toEqual(['a', 'c', 'b']);
            expect(before).toEqual(['a', 'b', 'c']);
        });
        it('does nothing when moving past either end or for an unknown ID', () => {
            expect(moveInitiativeEntry(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
            expect(moveInitiativeEntry(['a', 'b'], 'b', 1)).toEqual(['a', 'b']);
            expect(moveInitiativeEntry(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
        });
        it('a manual delay order survives a later initiative total change only until it is reset', () => {
            const manual = applyManualOrder(sorted, ['c', 'a', 'b']);
            expect(ids(manual)).toEqual(['c', 'a', 'b']);
            expect(ids(applyManualOrder(sorted, []))).toEqual(['a', 'b', 'c']);
        });
    });
    describe('secret monster initiative', () => {
        const monsterRoll = (id: string, total: number, modifier: number, timestamp: number) => ({ id, uid: 'gm', label: 'Goblin', total, modifier, timestamp, kind: 'initiative', visibility: 'gm', characterName: 'GM' }) as unknown as SessionRoll;
        const playerRoll = { id: 'p1', uid: 'ann', label: 'Initiative', total: 15, modifier: 1, timestamp: 1, kind: 'initiative', visibility: 'public', characterName: 'Ann' } as unknown as SessionRoll;
        const member = [{ uid: 'ann', characterName: 'Ann', dex: 1 }];
        it('recognises monster rolls only among GM initiative rolls', () => {
            expect(isMonsterInitiativeRoll(monsterRoll('m', 12, 2, 1))).toBe(true);
            expect(isMonsterInitiativeRoll(playerRoll)).toBe(false);
        });
        it('keeps a secret monster roll out of players view and out of the order', () => {
            const secret = monsterRoll('m1', 18, 2, 1);
            expect(visibleRolls([secret], false, true, []).length).toBe(0);
            const order = initiativeOrder(member, [playerRoll, secret], []);
            expect(order.map(e => e.id)).toEqual(['ann']);
        });
        it('is in the table only after it is shown or added, and sorts with the table rules', () => {
            const secret = monsterRoll('m1', 15, 2, 5);
            const state = { monsters: [], secretRollIds: [] as string[] };
            const kept = { ...state, secretRollIds: keepMonsterRollSecret(state.secretRollIds, secret) };
            expect(monsterRollStatus(secret, kept.monsters, kept.secretRollIds)).toBe('secret');
            const added = showMonsterRoll(kept, secret);
            expect(monsterRollStatus(secret, added.monsters, added.secretRollIds)).toBe('table');
            expect(added.secretRollIds).toEqual([]);
            const order = initiativeOrder(member, [playerRoll], added.monsters);
            expect(order.map(e => [e.id, e.isMonster])).toEqual([['m1', true], ['ann', false]]);
        });
        it('shows a roll once even when chosen twice, and keeping it secret is idempotent', () => {
            const roll = monsterRoll('m2', 9, 0, 3);
            const once = showMonsterRoll({ monsters: [], secretRollIds: [] }, roll);
            expect(showMonsterRoll(once, roll).monsters).toHaveLength(1);
            expect(keepMonsterRollSecret(['m2'], roll)).toEqual(['m2']);
            expect(monsterRollStatus(roll, [], ['m2'])).toBe('secret');
            expect(monsterRollStatus(roll, [], [])).toBe('pending');
        });
    });

    describe('turn progression and round counter', () => {
        const combatants = [
            entry('fighter', 20, false, 2, 0),
            entry('goblin', 15, true, 3, 1),
            entry('wizard', 10, false, 1, 2)
        ];

        it('advances to the next combatant within the same round', () => {
            const step1 = nextTurn(combatants, 'fighter', 1);
            expect(step1).toEqual({ nextTurnId: 'goblin', round: 1 });

            const step2 = nextTurn(combatants, 'goblin', 1);
            expect(step2).toEqual({ nextTurnId: 'wizard', round: 1 });
        });

        it('wraps around to the first combatant and increments round', () => {
            const wrap = nextTurn(combatants, 'wizard', 1);
            expect(wrap).toEqual({ nextTurnId: 'fighter', round: 2 });
        });

        it('starts at the first combatant if currentTurn is empty or not in order', () => {
            const start = nextTurn(combatants, '', 1);
            expect(start).toEqual({ nextTurnId: 'fighter', round: 1 });
        });

        it('goes backwards with prevTurn and decrements round on wrap', () => {
            const prev1 = prevTurn(combatants, 'wizard', 1);
            expect(prev1).toEqual({ prevTurnId: 'goblin', round: 1 });

            const prevWrap = prevTurn(combatants, 'fighter', 2);
            expect(prevWrap).toEqual({ prevTurnId: 'wizard', round: 1 });
        });
    });
});

describe('F6 L1: numbered namesakes, copies, rename, previous turn', () => {
    const row = (id: string, name: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name, total: 10, isMonster: true, dex: 0, order: 1, ...extra });

    it('numberCombatantNames numbers namesakes and leaves single names alone', () => {
        expect(numberCombatantNames(['Goblin', 'Goblin', 'Orco'])).toEqual(['Goblin 1', 'Goblin 2', 'Orco']);
        expect(numberCombatantNames(['Goblin', 'goblin'])).toEqual(['Goblin 1', 'goblin 2']);
        expect(numberCombatantNames(['Goblin 1', 'Goblin 3'])).toEqual(['Goblin 1', 'Goblin 3']);
    });

    it('a new namesake gets the next number and the numbered ones keep theirs', () => {
        const next = appendCombatant([row('a', 'Goblin 1'), row('b', 'Goblin 2')], row('c', 'Goblin'));
        expect(next.map(e => e.name)).toEqual(['Goblin 1', 'Goblin 2', 'Goblin 3']);
        // a gap left by a dead goblin is not reused
        expect(appendCombatant([row('a', 'Goblin 1'), row('c', 'Goblin 3')], row('d', 'Goblin')).map(e => e.name)).toEqual(['Goblin 1', 'Goblin 3', 'Goblin 4']);
    });

    it('the first namesake still has no number; the second numbers both', () => {
        const one = appendCombatant([], row('a', 'Goblin'));
        expect(one.map(e => e.name)).toEqual(['Goblin']);
        const two = appendCombatant(one, row('b', 'Goblin'));
        expect(two.map(e => e.name)).toEqual(['Goblin 1', 'Goblin 2']);
        expect(two.map(e => e.id)).toEqual(['a', 'b']);
        // untouched entries keep their identity
        const other = row('o', 'Orco');
        expect(appendCombatant([other], row('b', 'Goblin'))[0]).toBe(other);
    });

    it('letter and # suffixes count as namesakes like baseCombatantName: a new "Lupo" takes a number, lettered ones are not renamed', () => {
        expect(appendCombatant([row('a', 'Lupo A'), row('b', 'Lupo B')], row('c', 'Lupo')).map(e => e.name)).toEqual(['Lupo A', 'Lupo B', 'Lupo 1']);
        expect(appendCombatant([row('a', 'Lupo #3')], row('c', 'Lupo')).map(e => e.name)).toEqual(['Lupo #3', 'Lupo 4']);
        // typed with a letter on purpose: kept as typed
        expect(appendCombatant([row('a', 'Lupo')], row('c', 'Lupo B')).map(e => e.name)).toEqual(['Lupo', 'Lupo B']);
    });

    it('baseCombatantName still groups numbered names', () => {
        expect(baseCombatantName('Goblin 3')).toBe('Goblin');
        expect(baseCombatantName('Goblin Warrior 12')).toBe('Goblin Warrior');
    });

    it('addMonsterCopies adds N numbered copies of a bestiary monster', () => {
        let n = 0;
        const out = addMonsterCopies([row('o', 'Orco')], { name: 'Goblin', monsterId: 'gob', dex: 3 }, 3, () => `id${++n}`, 1000);
        expect(out.map(e => e.name)).toEqual(['Orco', 'Goblin 1', 'Goblin 2', 'Goblin 3']);
        expect(out.slice(1)).toEqual(expect.arrayContaining([expect.objectContaining({ monsterId: 'gob', dex: 3, isMonster: true, total: 0 })]));
        expect(new Set(out.map(e => e.id)).size).toBe(4);
        // adding again continues the numbering
        expect(addMonsterCopies(out, { name: 'Goblin', monsterId: 'gob', dex: 3 }, 2, () => `id${++n}`, 2000).map(e => e.name).slice(-2)).toEqual(['Goblin 4', 'Goblin 5']);
        // a single copy of a new type has no number; the count is clamped to 1..MAX
        expect(addMonsterCopies([], { name: 'Drago', dex: 0 }, 1, () => 'x', 1).map(e => e.name)).toEqual(['Drago']);
        expect(addMonsterCopies([], { name: 'Drago', dex: 0 }, 0, () => 'x', 1)).toHaveLength(1);
        expect(addMonsterCopies([], { name: 'Drago', dex: 0 }, 999, (() => { let i = 0; return () => `y${++i}`; })(), 1)).toHaveLength(MAX_MONSTER_COPIES);
    });

    it('clampMonsterCopies turns the typed text into a whole number in range', () => {
        expect([clampMonsterCopies('5'), clampMonsterCopies(''), clampMonsterCopies('abc'), clampMonsterCopies('0'), clampMonsterCopies('99'), clampMonsterCopies('3.7'), clampMonsterCopies(NaN)]).toEqual([5, 1, 1, 1, MAX_MONSTER_COPIES, 3, 1]);
    });

    it('renameCombatant renames one entry, trims, and refuses an empty name', () => {
        const rows = [row('a', 'Goblin 1'), row('b', 'Goblin 2')];
        const renamed = renameCombatant(rows, 'b', '  Capo Goblin ');
        expect(renamed.map(e => e.name)).toEqual(['Goblin 1', 'Capo Goblin']);
        expect(renamed[0]).toBe(rows[0]);
        expect(renameCombatant(rows, 'b', '  ')).toBe(rows);
        expect(renameCombatant(rows, 'missing', 'X')).toBe(rows);
        expect(renameCombatant(rows, 'b', 'Goblin 2')).toBe(rows);
    });

    it('prevTurn from the first combatant goes to the last one and back one round; round 1 stays 1', () => {
        const rows = [row('a', 'A'), row('b', 'B'), row('c', 'C')];
        expect(prevTurn(rows, 'a', 3)).toEqual({ prevTurnId: 'c', round: 2 });
        expect(prevTurn(rows, 'a', 1)).toEqual({ prevTurnId: 'c', round: 1 });
        expect(prevTurn(rows, 'c', 2)).toEqual({ prevTurnId: 'b', round: 2 });
    });

    it('keepTableNames numbers a synced new entry and keeps the shown name on a correction', () => {
        const before = [row('r1', 'Goblin')];
        const synced = [...before, row('r2', 'Goblin')];
        expect(keepTableNames(before, synced, 'r2').map(e => e.name)).toEqual(['Goblin 1', 'Goblin 2']);
        const table = [row('r1', 'Goblin 1'), row('r2', 'Capo')];
        const corrected = table.map(e => e.id === 'r2' ? { ...e, name: 'Goblin', total: 30 } : e);
        expect(keepTableNames(table, corrected, 'r2')[1]).toMatchObject({ name: 'Capo', total: 30 });
        expect(keepTableNames(table, table, 'r2')).toBe(table);
    });

    it('a monster roll shown in the table is numbered like any other namesake', () => {
        const base: SessionRoll = { id: 'r1', formula: '1d20', label: 'x', total: 12, modifier: 0, rolls: [], timestamp: 10, isCritSuccess: false, isCritFailure: false, uid: 'gm', rollerName: 'GM', characterName: 'Goblin', kind: 'initiative', visibility: 'gm', perception: 0, monsterId: 'gob', monsterName: 'Goblin' };
        const first = showMonsterRoll({ monsters: [], secretRollIds: [] }, base);
        const second = showMonsterRoll(first, { ...base, id: 'r2', timestamp: 11 });
        expect(second.monsters.map(m => m.name)).toEqual(['Goblin 1', 'Goblin 2']);
    });
});

describe('condizioni del combattente (F6 L4)', () => {
    const base = (id: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id, total: 5, isMonster: true, dex: 0, order: 1, ...extra });
    it('setCombatantConditions scrive la lista solo sulla voce giusta, senza toccare le altre', () => {
        const table = [base('a'), base('b')];
        const next = setCombatantConditions(table, 'b', [{ id: 'frightened', value: 2 }]);
        expect(next[1].conditions).toEqual([{ id: 'frightened', value: 2 }]);
        expect(next[0]).toBe(table[0]);
        expect(table[1].conditions).toBeUndefined();
    });
    it('una lista vuota toglie il campo; voce ignota o lista invariata = stessa tabella', () => {
        const table = [base('a', { conditions: [{ id: 'prone' }] }), base('b')];
        expect('conditions' in setCombatantConditions(table, 'a', [])[0]).toBe(false);
        expect(setCombatantConditions(table, 'zzz', [{ id: 'prone' }])).toBe(table);
        expect(setCombatantConditions(table, 'a', table[0].conditions!)).toBe(table);
        expect(setCombatantConditions(table, 'b', [])).toBe(table);
    });
    it('le condizioni restano pubbliche: splitMonsterStats non le porta via', () => {
        const { monsters, stats } = splitMonsterStats([base('a', { hp: { value: 5, max: 12, temp: 0 }, ac: 16, note: 'x', conditions: [{ id: 'frightened', value: 2 }] })]);
        expect(monsters[0].conditions).toEqual([{ id: 'frightened', value: 2 }]);
        expect(monsters[0]).not.toHaveProperty('hp');
        expect(stats.a).toEqual({ hp: { value: 5, max: 12, temp: 0 }, ac: 16, note: 'x' });
        expect(JSON.stringify(stats)).not.toContain('frightened');
    });
});

describe('sessionAfterMemberRemoval', () => {
    it('removes the player from hidden list, manual initiative and current turn; null when untouched', () => {
        expect(sessionAfterMemberRemoval({ hiddenPlayers: ['a', 'b'], manualPlayerInitiatives: { a: 3, b: 4 }, currentTurn: 'a' }, 'a'))
            .toEqual({ hiddenPlayers: ['b'], manualPlayerInitiatives: { b: 4 }, currentTurn: '' });
        expect(sessionAfterMemberRemoval({ hiddenPlayers: ['b'], currentTurn: 'b' }, 'a')).toBeNull();
    });
    it('F6 L17-10: toglie le condizioni informative del giocatore rimosso e lascia quelle degli altri', () => {
        const playerConditions = { a: [{ id: 'grabbed' }], b: [{ id: 'prone' }] };
        expect(sessionAfterMemberRemoval({ playerConditions }, 'a')).toEqual({ playerConditions: { b: [{ id: 'prone' }] } });
        expect(sessionAfterMemberRemoval({ playerConditions: { a: [{ id: 'grabbed' }] } }, 'a')).toEqual({ playerConditions: {} });
        expect(sessionAfterMemberRemoval({ playerConditions }, 'zzz')).toBeNull();
        expect(sessionAfterMemberRemoval({ playerConditions }, 'toString')).toBeNull();
    });
});
