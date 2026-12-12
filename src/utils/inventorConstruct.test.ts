import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConstructStats, hasConstructCompanion } from './inventorConstruct';

const constructInnovation = getClassFeatureByName('Construct Innovation')!.id;
const feat = (featId: string, level: number) => ({ featId, level, source: 'class' }) as unknown as Character['feats'][number];
const inventor = (level: number, mods: Array<{ name: string; level: number }> = [], feats: Character['feats'] = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
        classSpecializationId: constructInnovation, inventorModifications: mods, feats, ...extra,
    } as Character);

describe('Inventor construct companion', () => {
    it('prototype stats: 10 + (6 + Con) HP per level, Small/Medium, 1d8 and 1d6 attacks', () => {
        const s = calculateConstructStats(inventor(3))!;
        expect(s.stage).toBe('prototype');
        expect(s.modifiers).toMatchObject({ str: 3, dex: 3, con: 2, wis: 1, int: -4 });
        expect(s.hp).toBe(10 + 8 * 3);
        expect(s.ac).toBe(10 + 3 + (3 + 2));
        expect(s.attacks[0]).toMatchObject({ damage: '1d8+3', damageType: 'bludgeoning', attackBonus: 3 + 5 });
        expect(s.attacks[1]).toMatchObject({ damage: '1d6+3', traits: ['agile', 'finesse'] });
        expect(s.speeds.land).toBe(25);
    });

    // Guns & Gears, Projectile Launcher: «The attack has the propulsive trait»; Player Core, propulsive: half the Strength modifier
    // to damage if positive, the full modifier if negative
    it('Projectile Launcher adds half Strength (propulsive), rounded down, on top of the stage damage', () => {
        const launcher = (s: ReturnType<typeof calculateConstructStats>) => s!.attacks.find(a => a.name === 'Launcher')!;
        const proto = calculateConstructStats(inventor(3, [{ name: 'Projectile Launcher', level: 1 }]))!;
        expect(proto.modifiers.str).toBe(3);
        expect(launcher(proto)).toMatchObject({ damage: '1d4+1', traits: ['propulsive'], range: 30 });
        const feats = [feat('cTR67ZKDD1EKntXw', 4), feat('58LYCoLrCzG2Ll8b', 8), feat('R5hdEbfKdIVAQs24', 14)];
        const inc = calculateConstructStats(inventor(8, [{ name: 'Projectile Launcher', level: 1 }], feats))!;
        expect(inc.modifiers.str).toBe(6);
        expect(launcher(inc).damage).toBe('2d4+5');
        const par = calculateConstructStats(inventor(14, [{ name: 'Projectile Launcher', level: 1 }], feats))!;
        expect(par.modifiers.str).toBe(7);
        expect(launcher(par).damage).toBe('3d4+7');
    });

    // Guns & Gears, Projectile Launcher: «1d4 bludgeoning or piercing damage (you choose when you pick this modification)»
    it('Projectile Launcher damage type: bludgeoning by default, piercing when chosen; nothing else changes', () => {
        const mods = [{ name: 'Projectile Launcher', level: 1 }];
        const launcher = (extra: Partial<Character> = {}) => calculateConstructStats(inventor(3, mods, [], extra))!.attacks.find(a => a.name === 'Launcher')!;
        expect(launcher().damageType).toBe('bludgeoning');
        const piercing = launcher({ inventorConstruct: { launcherDamageType: 'piercing' } });
        expect(piercing).toEqual({ ...launcher(), damageType: 'piercing' });
        expect(launcher({ inventorConstruct: { launcherDamageType: 'slashing' as never } }).damageType).toBe('bludgeoning');
        // the second attack's choice stays its own
        const both = calculateConstructStats(inventor(3, mods, [], { inventorConstruct: { launcherDamageType: 'piercing' } }))!;
        expect(both.attacks.map(a => a.damageType)).toEqual(['bludgeoning', 'slashing', 'piercing']);
    });

    it('advanced / incredible / paragon follow the companion feats and the character level', () => {
        const feats = [feat('cTR67ZKDD1EKntXw', 4), feat('58LYCoLrCzG2Ll8b', 8), feat('R5hdEbfKdIVAQs24', 14)];
        expect(calculateConstructStats(inventor(3, [], feats))!.stage).toBe('prototype');
        const adv = calculateConstructStats(inventor(4, [], feats))!;
        expect(adv.stage).toBe('advanced');
        expect(adv.modifiers.str).toBe(4);
        expect(adv.attacks[0].damage).toBe('2d8+4');
        expect(adv.saves.fortitude).toBe(3 + 4 + 4);
        const inc = calculateConstructStats(inventor(8, [], feats))!;
        expect(inc.modifiers.str).toBe(6);
        expect(inc.magical).toBe(true);
        expect(inc.attacks[0].damage).toBe('2d8+8');
        const par = calculateConstructStats(inventor(14, [], feats))!;
        expect(par.modifiers.str).toBe(7);
        expect(par.attacks[0].damage).toBe('3d8+11');
    });

    it('initial construct modifications change speed, swim, size, senses and skills', () => {
        expect(calculateConstructStats(inventor(1, [{ name: 'Accelerated Mobility', level: 1 }]))!.speeds.land).toBe(40);
        expect(calculateConstructStats(inventor(1, [{ name: 'Amphibious Construction', level: 1 }]))!.speeds.swim).toBe(25);
        expect(calculateConstructStats(inventor(1, [{ name: 'Increased Size', level: 1 }]))!.size).toBe('large');
        expect(calculateConstructStats(inventor(1, [{ name: 'Sensory Array', level: 1 }]))!.senses).toContain('darkvision');
        const wonder = calculateConstructStats(inventor(1, [{ name: 'Wonder Gears', level: 1 }]))!;
        expect(wonder.skills.find(s => s.name === 'Stealth')!.rank).toBe('trained');
        expect(calculateConstructStats(inventor(1))!.skills.find(s => s.name === 'Stealth')!.rank).toBe('untrained');
    });

    it('exists with the construct innovation or the Prototype Companion feat only', () => {
        expect(hasConstructCompanion(inventor(1))).toBe(true);
        const weapon = inventor(1, [], [], { classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id });
        expect(hasConstructCompanion(weapon)).toBe(false);
        expect(hasConstructCompanion(inventor(1, [], [feat('8zHsIubGREIrGfAA', 1)], { classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id }))).toBe(true);
    });
});

import { getConstructCondition } from './inventorConstruct';
describe('stato del costrutto (rotto / distrutto)', () => {
    it('ok sopra 0 PF, rotto a 0, distrutto dopo più di due rotture', () => {
        expect(getConstructCondition(undefined, 40)).toBe('ok');
        expect(getConstructCondition({ currentHp: 0 }, 40)).toBe('broken');
        expect(getConstructCondition({ currentHp: 0, brokenCount: 2 }, 40)).toBe('broken');
        expect(getConstructCondition({ currentHp: 10, brokenCount: 3 }, 40)).toBe('destroyed');
    });
});
