import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import {
    buildClassWeaponProficiencies,
    calculateClassDC,
    calculateClassDCWithConditions,
    getCharacterClassDCRank,
    resolveClassKeyAbility,
    normalizeKeyAbilityOptions,
} from './classProficiency';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getClassDC } from './sheetStats';

const FIGHTER = '8zn3cD6GSmoo1LW4';
const KINETICIST = 'RggQN3bX5SEcsffR';
const WIZARD = 'RwjIZzIxzPpUglnK';
const GUNSLINGER = 'Z9li154CPNmun29Q';

function makeChar(over: Partial<Character>): Character {
    return {
        classId: '',
        level: 1,
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp: {} },
        weaponProficiencies: [],
        ...over,
    } as unknown as Character;
}

describe('class DC', () => {
    it('is untrained / absent without a class', () => {
        const c = makeChar({});
        expect(getCharacterClassDCRank(c)).toBe('untrained');
        expect(calculateClassDC(c, [])).toBeUndefined();
    });

    it('Fighter: trained at 1, expert at 11, master at 19', () => {
        const base = { classId: FIGHTER, abilityScores: { str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } };
        expect(calculateClassDC(makeChar({ ...base, level: 1 }), ['dex', 'str'])).toMatchObject({ rank: 'trained', value: 10 + 4 + 1 + 2 });
        expect(calculateClassDC(makeChar({ ...base, level: 11 }), ['dex', 'str'])).toMatchObject({ rank: 'expert', value: 10 + 4 + 11 + 4 });
        expect(calculateClassDC(makeChar({ ...base, level: 19 }), ['dex', 'str'])).toMatchObject({ rank: 'master', value: 10 + 4 + 19 + 6 });
    });

    it('Kineticist: expert 7, master 15, legendary 19, key CON', () => {
        const base = { classId: KINETICIST, abilityScores: { str: 10, dex: 10, con: 16, int: 10, wis: 10, cha: 10 } };
        const rank = (level: number) => getCharacterClassDCRank(makeChar({ ...base, level }));
        expect([1, 7, 15, 19].map(rank)).toEqual(['trained', 'expert', 'master', 'legendary']);
        expect(calculateClassDC(makeChar({ ...base, level: 7 }), ['con'])!.value).toBe(10 + 3 + 7 + 4);
    });

    it('Wizard class DC stays trained at level 19', () => {
        expect(getCharacterClassDCRank(makeChar({ classId: WIZARD, level: 19 }))).toBe('trained');
    });

    it('proficiency without level variant drops the level', () => {
        const c = makeChar({ classId: FIGHTER, level: 11, variantRules: { proficiencyWithoutLevel: true } as Character['variantRules'] });
        expect(calculateClassDC(c, ['str'])!.value).toBe(10 + 0 + 4);
    });
});

describe('class DC with conditions (same value as the sheet)', () => {
    const kin = (conditions: Character['conditions']) => makeChar({
        classId: KINETICIST, level: 7, conditions, classKeyAbility: 'con',
        abilityScores: { str: 10, dex: 10, con: 16, int: 10, wis: 10, cha: 18 },
    });
    const fighter = (conditions: Character['conditions']) => makeChar({
        classId: FIGHTER, level: 1, conditions,
        abilityScores: { str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    });
    const base = 10 + 3 + 7 + 4;

    it('no conditions: same value as calculateClassDC', () => {
        const c = kin([]);
        expect(calculateClassDCWithConditions(c, ['con'])!.value).toBe(calculateClassDC(c, ['con'])!.value);
        expect(calculateClassDCWithConditions(c, ['con'])!.value).toBe(base);
    });

    it('Frightened 1 lowers the Kineticist DC by 1; the stored/base DC is unchanged', () => {
        const c = kin([{ id: 'frightened', value: 1 }] as Character['conditions']);
        expect(calculateClassDCWithConditions(c, ['con'])!.value).toBe(base - 1);
        expect(calculateClassDC(c, ['con'])!.value).toBe(base);
    });

    it('Stupefied 1 on a Charisma class DC: -1', () => {
        const c = makeChar({ classId: KINETICIST, level: 7, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 }, conditions: [{ id: 'stupefied', value: 1 }] as Character['conditions'] });
        // Thaumaturge-style key attribute: Charisma
        const dc = calculateClassDCWithConditions({ ...c, classKeyAbility: 'cha' }, ['cha'])!;
        expect(dc.value).toBe(calculateClassDC({ ...c, classKeyAbility: 'cha' }, ['cha'])!.value - 1);
    });

    it('Clumsy 1 on a Strength class DC: unchanged', () => {
        const c = fighter([{ id: 'clumsy', value: 1 }] as Character['conditions']);
        expect(calculateClassDCWithConditions(c, ['str'])!.value).toBe(calculateClassDC(c, ['str'])!.value);
    });

    it('Frightened 2 + Stupefied 1 on a Charisma DC: -2 (status penalties do not stack)', () => {
        const c = makeChar({
            classId: KINETICIST, level: 7, classKeyAbility: 'cha',
            abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 },
            conditions: [{ id: 'frightened', value: 2 }, { id: 'stupefied', value: 1 }] as Character['conditions'],
        });
        expect(calculateClassDCWithConditions(c, ['cha'])!.value).toBe(calculateClassDC(c, ['cha'])!.value - 2);
    });

    it('no class: undefined', () => {
        expect(calculateClassDCWithConditions(makeChar({}), [])).toBeUndefined();
    });

    it('matches the class DC shown on the sheet (getClassDC) for the same conditions', () => {
        for (const conditions of [
            [{ id: 'frightened', value: 1 }],
            [{ id: 'frightened', value: 2 }, { id: 'stupefied', value: 1 }],
            [{ id: 'clumsy', value: 2 }],
        ] as Character['conditions'][]) {
            const c = kin(conditions);
            const sheet = getClassDC(c, undefined, calculateConditionPenalties(getEffectiveConditions(c)))[0];
            expect(calculateClassDCWithConditions(c, ['con'])!.value).toBe(sheet.value);
        }
    });
});

describe('class key attribute', () => {
    const scores = { str: 14, dex: 18, con: 10, int: 10, wis: 10, cha: 10 };
    it('uses the key boost the player chose when it is one of the options', () => {
        const c = makeChar({ classId: FIGHTER, abilityScores: scores, abilityBoosts: { class: 'str' } as Character['abilityBoosts'] });
        expect(resolveClassKeyAbility(c, ['dex', 'str'])).toBe('str');
        expect(calculateClassDC(c, ['dex', 'str'])!.keyAbility).toBe('str');
    });
    it('falls back to the best modifier when the choice is not an option', () => {
        const c = makeChar({ classId: FIGHTER, abilityScores: scores, abilityBoosts: { class: 'cha' } as Character['abilityBoosts'] });
        expect(resolveClassKeyAbility(c, ['str', 'dex'])).toBe('dex');
    });
    it('single option is used as-is; no options (Psychic) uses the spellcasting key', () => {
        const c = makeChar({ abilityBoosts: { class: 'int' } as Character['abilityBoosts'], spellcasting: { keyAbility: 'cha' } as Character['spellcasting'] });
        expect(resolveClassKeyAbility(c, ['con'])).toBe('con');
        expect(resolveClassKeyAbility(c, [])).toBe('cha');
    });
    it('normalizes LoadedClass.keyAbility (string or array, any case)', () => {
        expect(normalizeKeyAbilityOptions('DEX')).toEqual(['dex']);
        expect(normalizeKeyAbilityOptions(['str', 'dex', 'bogus'])).toEqual(['str', 'dex']);
        expect(normalizeKeyAbilityOptions(undefined)).toEqual([]);
    });
});

describe('class weapon proficiencies are rebuilt from scratch', () => {
    const rank = (c: Character, cat: string) => buildClassWeaponProficiencies(c).find(e => e.category === cat)?.proficiency;

    it('lowering the level lowers the ranks again (Fighter)', () => {
        expect(rank(makeChar({ classId: FIGHTER, level: 19 }), 'martial')).toBe('legendary');
        expect(rank(makeChar({ classId: FIGHTER, level: 13 }), 'martial')).toBe('master');
        expect(rank(makeChar({ classId: FIGHTER, level: 1 }), 'martial')).toBe('expert');
        expect(rank(makeChar({ classId: FIGHTER, level: 1 }), 'advanced')).toBe('trained');
    });

    it('no class: no weapon proficiencies', () => {
        expect(buildClassWeaponProficiencies(makeChar({}))).toEqual([]);
    });

    it('Fighter Weapon Mastery applies master to the chosen group only, from level 5', () => {
        const c = (level: number) => makeChar({ classId: FIGHTER, level, fighterWeaponGroup: 'sword' });
        expect(rank(c(4), 'group:sword')).toBeUndefined();
        expect(rank(c(5), 'group:sword')).toBe('master');
        expect(rank(c(5), 'group:sword:advanced')).toBe('expert');
        expect(rank(c(5), 'group:axe')).toBeUndefined();
        expect(rank(c(13), 'group:sword')).toBe('legendary'); // Weapon Legend
    });

    it('Gunslinger: firearms/crossbows expert at 1, master at 5, legendary at 13', () => {
        const c = (level: number) => makeChar({ classId: GUNSLINGER, level });
        expect(rank(c(1), 'group:firearm')).toBe('expert');
        expect(rank(c(5), 'group:crossbow')).toBe('master');
        expect(rank(c(13), 'group:firearm')).toBe('legendary');
        expect(rank(c(1), 'martial')).toBe('trained');
    });
});
