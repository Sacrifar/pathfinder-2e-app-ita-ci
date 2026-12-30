import { describe, expect, it } from 'vitest';
import {
    getArmorProficiencyAtLevel,
    getClassDCAtLevel,
    getClassProgression,
    getPerceptionAtLevel,
    getSavingThrowAtLevel,
    getSpellcastingProficiencyAtLevel,
    getWeaponProficiencyAtLevel,
    getMonkPathToPerfectionRank,
} from './classProgressions';

const FIGHTER = '8zn3cD6GSmoo1LW4';
const ROGUE = 'LO9STvskJemPkiAI';
const WIZARD = 'RwjIZzIxzPpUglnK';
const KINETICIST = 'RggQN3bX5SEcsffR';
const CLERIC = 'EizrWvUPMS67Pahd';
const MAGUS = 'HQBA9Yx2s8ycvz3C';

const LEVELS = [1, 3, 5, 7, 9, 13, 19];
const at = (fn: (level: number) => number) => LEVELS.map(fn);

describe('Fighter (Player Core 2 Remaster)', () => {
    it('weapons: expert at 1, master at 13, legendary at 19; advanced trained -> expert -> master', () => {
        expect(at(l => getWeaponProficiencyAtLevel(FIGHTER, 'martial', l))).toEqual([2, 2, 2, 2, 2, 3, 4]);
        expect(at(l => getWeaponProficiencyAtLevel(FIGHTER, 'simple', l))).toEqual([2, 2, 2, 2, 2, 3, 4]);
        expect(at(l => getWeaponProficiencyAtLevel(FIGHTER, 'unarmed', l))).toEqual([2, 2, 2, 2, 2, 3, 4]);
        expect(at(l => getWeaponProficiencyAtLevel(FIGHTER, 'advanced', l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
    });
    it('saves and perception', () => {
        expect(at(l => getSavingThrowAtLevel(FIGHTER, 'will', l))).toEqual([1, 2, 2, 2, 2, 2, 2]); // Bravery 3
        expect(at(l => getSavingThrowAtLevel(FIGHTER, 'fortitude', l))).toEqual([2, 2, 2, 2, 3, 3, 3]); // Battle Hardened 9
        expect(at(l => getSavingThrowAtLevel(FIGHTER, 'reflex', l))).toEqual([2, 2, 2, 2, 2, 2, 3]); // Tempered Reflexes 15
        expect(at(l => getPerceptionAtLevel(FIGHTER, l))).toEqual([2, 2, 2, 3, 3, 3, 3]); // Battlefield Surveyor 7
    });
    it('armor: trained, expert 11, master 17', () => {
        expect(at(l => getArmorProficiencyAtLevel(FIGHTER, 'heavy', l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
        expect(getArmorProficiencyAtLevel(FIGHTER, 'unarmored', 11)).toBe(2);
        expect(getArmorProficiencyAtLevel(FIGHTER, 'light', 17)).toBe(3);
    });
    it('class DC: trained, expert 11, master 19', () => {
        expect(at(l => getClassDCAtLevel(FIGHTER, l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
    });
});

describe('Rogue', () => {
    it('Weapon Tricks: simple/martial/unarmed expert at 5, master at 13', () => {
        for (const cat of ['simple', 'martial', 'unarmed'] as const) {
            expect(at(l => getWeaponProficiencyAtLevel(ROGUE, cat, l))).toEqual([1, 1, 2, 2, 2, 3, 3]);
        }
    });
    it('saves / perception / class DC', () => {
        expect(at(l => getSavingThrowAtLevel(ROGUE, 'reflex', l))).toEqual([2, 2, 2, 3, 3, 4, 4]);
        expect(at(l => getSavingThrowAtLevel(ROGUE, 'fortitude', l))).toEqual([1, 1, 1, 1, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(ROGUE, 'will', l))).toEqual([2, 2, 2, 2, 2, 2, 3]); // Agile Mind 17
        expect(at(l => getPerceptionAtLevel(ROGUE, l))).toEqual([2, 2, 2, 3, 3, 4, 4]);
        expect(at(l => getClassDCAtLevel(ROGUE, l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
    });
    it('light armor and unarmored: expert 13, master 19', () => {
        expect(at(l => getArmorProficiencyAtLevel(ROGUE, 'light', l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
        expect(at(l => getArmorProficiencyAtLevel(ROGUE, 'unarmored', l))).toEqual([1, 1, 1, 1, 1, 2, 3]);
    });
});

describe('Wizard', () => {
    it('saves, perception, weapons, unarmored', () => {
        expect(at(l => getSavingThrowAtLevel(WIZARD, 'will', l))).toEqual([2, 2, 2, 2, 2, 2, 3]);
        expect(at(l => getSavingThrowAtLevel(WIZARD, 'reflex', l))).toEqual([1, 1, 2, 2, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(WIZARD, 'fortitude', l))).toEqual([1, 1, 1, 1, 2, 2, 2]);
        expect(at(l => getPerceptionAtLevel(WIZARD, l))).toEqual([1, 1, 1, 1, 1, 2, 2]);
        expect(at(l => getWeaponProficiencyAtLevel(WIZARD, 'simple', l))).toEqual([1, 1, 1, 1, 1, 2, 2]);
        expect(getWeaponProficiencyAtLevel(WIZARD, 'martial', 19)).toBe(0);
        expect(at(l => getArmorProficiencyAtLevel(WIZARD, 'unarmored', l))).toEqual([1, 1, 1, 1, 1, 2, 2]);
        expect(getArmorProficiencyAtLevel(WIZARD, 'light', 19)).toBe(0);
    });
    it('spellcasting: expert 7, master 15, legendary 19; class DC stays trained', () => {
        expect(at(l => getSpellcastingProficiencyAtLevel(WIZARD, l)!)).toEqual([1, 1, 1, 2, 2, 2, 4]);
        expect(at(l => getClassDCAtLevel(WIZARD, l))).toEqual([1, 1, 1, 1, 1, 1, 1]);
    });
});

describe('Kineticist', () => {
    it('class DC: expert 7, master 15, legendary 19', () => {
        expect(at(l => getClassDCAtLevel(KINETICIST, l))).toEqual([1, 1, 1, 2, 2, 2, 4]);
        expect(getClassDCAtLevel(KINETICIST, 15)).toBe(3);
    });
    it('saves, perception, weapons', () => {
        expect(at(l => getSavingThrowAtLevel(KINETICIST, 'will', l))).toEqual([1, 2, 2, 2, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(KINETICIST, 'fortitude', l))).toEqual([2, 2, 2, 3, 3, 3, 4]);
        expect(at(l => getSavingThrowAtLevel(KINETICIST, 'reflex', l))).toEqual([2, 2, 2, 2, 2, 3, 3]);
        expect(at(l => getPerceptionAtLevel(KINETICIST, l))).toEqual([1, 1, 1, 1, 2, 2, 2]);
        // martial stays untrained; simple/unarmed expert at 11
        expect(at(l => getWeaponProficiencyAtLevel(KINETICIST, 'martial', l))).toEqual([0, 0, 0, 0, 0, 0, 0]);
        expect(at(l => getWeaponProficiencyAtLevel(KINETICIST, 'simple', l))).toEqual([1, 1, 1, 1, 1, 2, 2]);
    });
});

describe('Cleric doctrines', () => {
    it('cloistered (default): spellcasting expert at 7', () => {
        expect(at(l => getSpellcastingProficiencyAtLevel(CLERIC, l)!)).toEqual([1, 1, 1, 2, 2, 2, 4]);
        expect(getArmorProficiencyAtLevel(CLERIC, 'light', 1)).toBe(0);
    });
    it('warpriest: light/medium armor, Fort expert at 1, spellcasting expert at 11', () => {
        expect(getArmorProficiencyAtLevel(CLERIC, 'medium', 1, 'doctrine_warpriest')).toBe(1);
        expect(getSavingThrowAtLevel(CLERIC, 'fortitude', 1, 'doctrine_warpriest')).toBe(2);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 7, 'doctrine_warpriest')).toBe(1);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 11, 'doctrine_warpriest')).toBe(2);
        expect(getWeaponProficiencyAtLevel(CLERIC, 'martial', 3, 'doctrine_warpriest')).toBe(1);
        // Fifth Doctrine (15th): Fortitude master
        expect(getSavingThrowAtLevel(CLERIC, 'fortitude', 14, 'doctrine_warpriest')).toBe(2);
        expect(getSavingThrowAtLevel(CLERIC, 'fortitude', 15, 'doctrine_warpriest')).toBe(3);
        // Spellcasting: expert at 11, master only at 19 (Player Core)
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 15, 'doctrine_warpriest')).toBe(2);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 19, 'doctrine_warpriest')).toBe(3);
    });
});

describe('Magus', () => {
    it('Magus caster: expert 9, master 17, no legendary', () => {
        expect(at(l => getSpellcastingProficiencyAtLevel(MAGUS, l)!)).toEqual([1, 1, 1, 1, 2, 2, 3]);
    });
});

describe('Monk Path to Perfection', () => {
    it('chosen saves go master at 7/11 and one becomes legendary at 15', () => {
        const choices: Array<'fortitude' | 'reflex' | 'will'> = ['will', 'fortitude', 'will'];
        expect(getMonkPathToPerfectionRank(6, 'will', choices)).toBe(2);
        expect(getMonkPathToPerfectionRank(7, 'will', choices)).toBe(3);
        expect(getMonkPathToPerfectionRank(7, 'fortitude', choices)).toBe(2);
        expect(getMonkPathToPerfectionRank(11, 'fortitude', choices)).toBe(3);
        expect(getMonkPathToPerfectionRank(15, 'will', choices)).toBe(4);
        expect(getMonkPathToPerfectionRank(19, 'reflex', choices)).toBe(2);
    });
});

describe('Lookups', () => {
    it('unknown class falls back to a default progression', () => {
        expect(getClassProgression('nope').armorProficiencies.unarmored[0]).toBe(1);
    });
    it('every class has 20 levels for every proficiency array', () => {
        for (const id of [FIGHTER, ROGUE, WIZARD, KINETICIST, CLERIC, MAGUS]) {
            const p = getClassProgression(id);
            for (const arr of [p.savingThrows!.fortitude, p.perception!, p.armorProficiencies.light, p.weaponProficiencies.simple]) {
                expect(arr).toHaveLength(20);
            }
        }
    });
});

describe('Psychic and Thaumaturge (Dark Archive Remastered)', () => {
    const PSYCHIC = 'Inq4gH3P5PYjSQbD';
    const THAUMATURGE = 'Y5GsHqzCzJlKka6x';
    it('Psychic: Reflex expert 5, Fortitude Expertise 9, Will master 11 / legendary 17, Perception + simple/unarmed expert 11', () => {
        expect(at(l => getSavingThrowAtLevel(PSYCHIC, 'reflex', l))).toEqual([1, 1, 2, 2, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(PSYCHIC, 'fortitude', l))).toEqual([1, 1, 1, 1, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(PSYCHIC, 'will', l))).toEqual([2, 2, 2, 2, 2, 3, 4]);
        expect(getSavingThrowAtLevel(PSYCHIC, 'will', 17)).toBe(4);
        expect(getPerceptionAtLevel(PSYCHIC, 11)).toBe(2);
        expect(getWeaponProficiencyAtLevel(PSYCHIC, 'simple', 11)).toBe(2);
        expect(getWeaponProficiencyAtLevel(PSYCHIC, 'martial', 20)).toBe(0);
    });
    it('Thaumaturge: Reflex expert 3, weapons expert 5 / master 13, Will master 7 / legendary 13, Fort master 15, class DC 9/17', () => {
        expect(at(l => getSavingThrowAtLevel(THAUMATURGE, 'reflex', l))).toEqual([1, 2, 2, 2, 2, 2, 2]);
        expect(at(l => getWeaponProficiencyAtLevel(THAUMATURGE, 'martial', l))).toEqual([1, 1, 2, 2, 2, 3, 3]);
        expect(at(l => getSavingThrowAtLevel(THAUMATURGE, 'will', l))).toEqual([2, 2, 2, 3, 3, 4, 4]);
        expect(getSavingThrowAtLevel(THAUMATURGE, 'fortitude', 15)).toBe(3);
        expect(getClassDCAtLevel(THAUMATURGE, 9)).toBe(2);
        expect(getClassDCAtLevel(THAUMATURGE, 17)).toBe(3);
        expect(getPerceptionAtLevel(THAUMATURGE, 9)).toBe(3);
        expect(getArmorProficiencyAtLevel(THAUMATURGE, 'medium', 19)).toBe(3);
    });
});

describe('Gunslinger firearm/crossbow groups (Guns & Gears Remaster)', () => {
    it('non-advanced expert/master/legendary, advanced trained/expert/master', () => {
        const prog = getClassProgression('Z9li154CPNmun29Q');
        for (const g of prog.weaponGroupProficiencies!) {
            expect(at(l => g.nonAdvanced[l - 1])).toEqual([2, 2, 3, 3, 3, 4, 4]);
            expect(at(l => g.advanced[l - 1])).toEqual([1, 1, 2, 2, 2, 3, 3]);
        }
    });
});

describe('Warpriest spellcasting progression', () => {
    it('esperto a 11, maestro solo a 19', async () => {
        const { classSpecializationOverrides } = await import('./classProgressions');
        const sp = classSpecializationOverrides['EizrWvUPMS67Pahd'].doctrine_warpriest.spellcasting!;
        expect(sp[10]).toBe(2);
        expect(sp[14]).toBe(2);
        expect(sp[18]).toBe(3);
    });
});
