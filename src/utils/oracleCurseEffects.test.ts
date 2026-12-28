import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveConditions } from './conditionModifiers';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { applyOracleCurseWeaknesses, getOracleCurseKey, getOracleCurseMechanics, getOracleCurseSuppressedTypes, getOracleCurseText, getOracleMagicalHealingPenalty } from './oracleCurseEffects';
import { ensureOracleMysteryFeat } from './oracleMysteryFeat';
import { getAllMysteries, getMysteryById } from './oracleMystery';
import { ancestries } from '../data';
import { getOracleMaxCurseboundValue } from './oracleCurse';

const oracle = (mystery: string, value: number, level = 5, max = 4): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Oracle'),
    classSpecializationId: mystery,
    level,
    oracleCurse: { curseboundValue: value, maxCurseboundValue: max },
} as Character);

describe('oracle mysteries match the class-feature data', () => {
    it('every mystery has a curse, a mystery skill and cursebound text for 1-4', () => {
        for (const m of getAllMysteries()) {
            expect(m.curse).toMatch(/^Curse of /);
            const key = getOracleCurseKey({ classId: getClassIdByName('Oracle') ?? '', classSpecializationId: m.id });
            expect(key, m.id).toBeDefined();
            for (const v of [1, 2, 3, 4]) expect(getOracleCurseText(key!, v, 'it').length).toBeGreaterThan(5);
        }
    });
    it('mystery skills follow Player Core 2', () => {
        const skill = (id: string) => getMysteryById(id)!.mysterySkill;
        expect(skill('mystery_battle')).toBe('athletics');
        expect(skill('mystery_cosmos')).toBe('nature');
        expect(skill('mystery_tempest')).toBe('nature');
        expect(skill('mystery_lore')).toBe('occultism');
    });
    it('the mystery trains its skill', () => {
        expect(getSpecializationTrainedSkills(oracle('mystery_battle', 0))).toEqual(['athletics']);
        expect(getSpecializationTrainedSkills(oracle('mystery_ancestors', 0))).toEqual(['society']);
    });
});

describe('oracle curse mechanics', () => {
    it('Torrential Knowledge: status penalty to Perception and Will equal to the value, Stupefied 1 at 4', () => {
        const m3 = getOracleCurseMechanics(oracle('mystery_lore', 3));
        expect(m3.buffs.map(b => [b.selector, b.bonus])).toEqual([['perception', -3], ['will', -3]]);
        expect(m3.conditions).toEqual([]);
        expect(getOracleCurseMechanics(oracle('mystery_lore', 4)).conditions).toEqual([{ id: 'stupefied', value: 1 }]);
    });
    it('Creeping Ashes: weakness 2 then 5 + level, ranged -2 from 2, Speed -10 at 4', () => {
        expect(getOracleCurseMechanics(oracle('mystery_ashes', 1)).weaknesses).toEqual([{ type: 'fire', value: 2 }]);
        const m2 = getOracleCurseMechanics(oracle('mystery_ashes', 2));
        expect(m2.buffs.map(b => [b.selector, b.bonus])).toEqual([['ranged-attack', -2]]);
        expect(getOracleCurseMechanics(oracle('mystery_ashes', 3, 7)).weaknesses).toEqual([{ type: 'fire', value: 12 }]);
        expect(getOracleCurseMechanics(oracle('mystery_ashes', 4)).buffs.map(b => b.selector)).toEqual(['ranged-attack', 'speed']);
    });
    it('situational penalties are conditional buffs, never always-on', () => {
        const m = getOracleCurseMechanics(oracle('mystery_time', 2));
        expect(m.buffs.every(b => !!b.condition)).toBe(true);
        expect(getOracleCurseMechanics(oracle('mystery_battle', 4)).buffs[0]).toMatchObject({ bonus: -2, condition: 'against spells' });
    });
    it('value is capped to the current maximum and ignored at 0', () => {
        expect(getOracleCurseMechanics(oracle('mystery_ancestors', 4, 5, 2)).conditions).toEqual([{ id: 'clumsy', value: 2 }]);
        expect(getOracleCurseMechanics(oracle('mystery_ancestors', 0))).toEqual({ conditions: [], buffs: [], weaknesses: [] });
    });
    it('derived conditions never lower the player\'s own', () => {
        const c = { ...oracle('mystery_ancestors', 2), conditions: [{ id: 'clumsy', value: 3 }] } as Character;
        expect(getEffectiveConditions(c)).toEqual([{ id: 'clumsy', value: 3 }]);
        expect(getEffectiveConditions(oracle('mystery_ancestors', 2))).toEqual([{ id: 'clumsy', value: 2 }]);
    });
});

describe('oracle curse in the recalculation', () => {
    it('adds weakness and Speed penalty, and drops them when the value goes down', () => {
        const base = { ...oracle('mystery_tempest', 4, 17), ancestryId: ancestries[0].id } as Character;
        const high = recalculateCharacter(base);
        expect(high.oracleCurse?.maxCurseboundValue).toBe(4);
        expect(high.weaknesses?.find(w => w.type === 'electricity')?.value).toBe(22);
        expect(high.buffs.some(b => b.selector === 'speed' && b.bonus === -10)).toBe(true);
        const low = recalculateCharacter({ ...high, oracleCurse: { ...high.oracleCurse!, curseboundValue: 0 } });
        expect(low.weaknesses?.some(w => w.id.startsWith('oracleCurse:'))).toBe(false);
        expect(low.buffs.some(b => b.source?.startsWith('oracleCurse:'))).toBe(false);
        expect(low.speed.land).toBeGreaterThan(high.speed.land);
    });
    it('maximum cursebound value follows Major (11) and Extreme (17) Curse', () => {
        expect([1, 10, 11, 16, 17].map(level => getOracleMaxCurseboundValue({ ...oracle('mystery_lore', 0), level }))).toEqual([2, 2, 3, 3, 4]);
    });
    it('initialises the curse state of an Oracle', () => {
        const c = recalculateCharacter({ ...oracle('mystery_flames', 0), oracleCurse: undefined } as Character);
        expect(c.oracleCurse?.curseboundValue).toBe(0);
        expect(getOracleMaxCurseboundValue(c)).toBe(2);
    });
});

describe('oracle curse: flames, suppression, life, mystery feat, Lighter than Air', () => {
    const withAncestry = (c: Character): Character => ({ ...c, ancestryId: ancestries[0].id } as Character);

    it('Engulfing Flames is a tracked Persistent Damage condition that never replaces the player own', () => {
        expect(getOracleCurseMechanics(oracle('mystery_flames', 3)).conditions).toEqual([{ id: 'persistent-damage', value: 3 }]);
        expect(getEffectiveConditions(oracle('mystery_flames', 2))).toEqual([{ id: 'persistent-damage', value: 2 }]);
        const own = { ...oracle('mystery_flames', 2), conditions: [{ id: 'persistent-damage' }] } as Character;
        expect(getEffectiveConditions(own)).toEqual([{ id: 'persistent-damage' }]);
    });
    it('suppresses derived resistances/immunities of the cursed type, keeps manual ones and other types', () => {
        const c = {
            ...oracle('mystery_flames', 1),
            resistances: [
                { id: 'a', type: 'fire', value: 5, origin: 'derived' },
                { id: 'b', type: 'Fire', value: 5, origin: 'manual' },
                { id: 'c', type: 'cold', value: 5, origin: 'derived' },
            ],
            immunities: [{ id: 'd', type: 'fire', origin: 'derived' }, { id: 'e', type: 'poison', origin: 'derived' }],
        } as Character;
        const out = applyOracleCurseWeaknesses(c);
        expect(out.resistances?.map(r => r.id)).toEqual(['b', 'c']);
        expect(out.immunities?.map(i => i.id)).toEqual(['e']);
        expect(getOracleCurseSuppressedTypes(oracle('mystery_bones', 1))).toEqual(['vitality', 'void']);
        expect(getOracleCurseSuppressedTypes(oracle('mystery_flames', 0))).toEqual([]);
        expect(getOracleCurseSuppressedTypes(oracle('mystery_lore', 2))).toEqual([]);
    });
    it('Outpouring Life: healing penalty = level (min 1) x cursebound', () => {
        expect(getOracleMagicalHealingPenalty(oracle('mystery_life', 3, 5))).toBe(15);
        expect(getOracleMagicalHealingPenalty(oracle('mystery_life', 2, 0))).toBe(2);
        expect(getOracleMagicalHealingPenalty(oracle('mystery_life', 0, 5))).toBe(0);
        expect(getOracleMagicalHealingPenalty(oracle('mystery_lore', 3, 5))).toBe(0);
    });
    it('grants the free mystery feat once, swaps it with the mystery, never duplicates a manual copy', () => {
        const a = ensureOracleMysteryFeat(oracle('mystery_ancestors', 0));
        expect(a.feats.filter(f => f.featId === 'whispers-of-weakness')).toHaveLength(1);
        expect(ensureOracleMysteryFeat(a)).toBe(a);
        const t = ensureOracleMysteryFeat({ ...a, classSpecializationId: 'mystery_tempest' } as Character);
        expect(t.feats.map(f => f.featId)).toEqual(['foretell-harm']);
        const manual = { ...oracle('mystery_ancestors', 0), feats: [{ featId: 'whispers-of-weakness', level: 1, source: 'class' }] } as Character;
        expect(ensureOracleMysteryFeat(manual)).toBe(manual);
        expect(recalculateCharacter(withAncestry(oracle('mystery_time', 0))).feats.map(f => f.featId)).toContain('trance-of-celerity');
    });
    it('a copy that is inactive (archetype slot, Free Archetype off) does not count as owned: the mystery feat is still granted', () => {
        const inactive = { featId: 'whispers-of-weakness', level: 1, source: 'class' as const, slotType: 'archetype' as const };
        const off = { ...oracle('mystery_ancestors', 0), feats: [inactive] } as Character;
        const grantedOff = ensureOracleMysteryFeat(off);
        expect(grantedOff.feats.filter(f => f.grantedBy?.startsWith('oracle-mystery:'))).toHaveLength(1);
        expect(ensureOracleMysteryFeat(grantedOff)).toBe(grantedOff);
        // with Free Archetype on the copy is active, so nothing is added
        const on = { ...off, variantRules: { freeArchetype: true } } as Character;
        expect(ensureOracleMysteryFeat(on)).toBe(on);
        // Free Archetype turned on from the sheet that already holds the granted entry: the copy turns active, the granted entry goes away
        const grantedOn = ensureOracleMysteryFeat({ ...grantedOff, variantRules: { freeArchetype: true } } as Character);
        expect(grantedOn.feats.some(f => f.grantedBy?.startsWith('oracle-mystery:'))).toBe(false);
        expect(grantedOn.feats.filter(f => f.featId === 'whispers-of-weakness')).toHaveLength(1);
    });
    it('Lighter than Air: fly Speed from cursebound 1, +10 status from 3', () => {
        const feat = { featId: 'lighter-than-air', level: 14, source: 'class' as const };
        const at = (v: number) => recalculateCharacter(withAncestry({ ...oracle('mystery_lore', v, 14), feats: [feat] } as Character));
        expect(at(0).speed.fly).toBeUndefined();
        const one = at(1).speed;
        expect(one.fly).toBe(Math.max(20, one.land));
        expect(at(3).speed.fly).toBe(Math.max(20, at(3).speed.land) + 10);
    });
    it('curse Speed penalty (-10) applies to the fly Speed too', () => {
        const feat = { featId: 'lighter-than-air', level: 14, source: 'class' as const };
        const at = (v: number) => recalculateCharacter(withAncestry({ ...oracle('mystery_ashes', v, 17), feats: [feat] } as Character)).speed;
        const three = at(3), four = at(4);
        expect(four.land).toBe(three.land - 10);
        // fly = max(20, land 15) = 20, +10 status bonus (cursebound >= 3) and -10 status penalty: 20 (without the fix it was 30)
        expect(four.fly).toBe(20);
    });
});
