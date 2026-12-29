import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConstructStats, hasConstructCompanion } from './inventorConstruct';
import { CONSTRUCT_MODIFICATION_LIST } from '../data/inventorConstructMods';

/** La modifica nello slot del suo rango: in uno più basso non varrebbe */
const ranked = (name: string) => ({ name, level: CONSTRUCT_MODIFICATION_LIST.find(m => m.name === name)!.level });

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

    // Guns & Gears, Turret Configuration (breakthrough, level 7): «While it's a turret, your innovation is immobilized, but the damage die from
    // its projectile launcher increases to 1d6 and the range increment increases to 60 feet. You must have the projectile launcher modification»
    describe('Turret Configuration', () => {
        const launcherMod = { name: 'Projectile Launcher', level: 1 };
        const turretMod = { name: 'Turret Configuration', level: 7 };
        const stats = (level: number, mods = [launcherMod, turretMod], turretMode?: boolean, feats: Character['feats'] = []) =>
            calculateConstructStats(inventor(level, mods, feats, turretMode === undefined ? {} : { inventorConstruct: { turretMode } }))!;
        const launcher = (s: ReturnType<typeof stats>) => s.attacks.find(a => a.name === 'Launcher')!;

        it('spenta di partenza: 1d4 e 30 piedi, il costrutto si muove; la forma a torretta è offerta con il d6', () => {
            const s = stats(7);
            expect(launcher(s)).toMatchObject({ damage: '1d4+1', range: 30 });
            expect(s.immobilized).toBe(false);
            expect(s.turret).toEqual({ active: false, damage: '1d6+1', range: 60 });
        });

        it('accesa: d6, 60 piedi, immobilizzato; gli altri Colpi non cambiano', () => {
            const s = stats(7, undefined, true);
            expect(launcher(s)).toMatchObject({ damage: '1d6+1', range: 60, traits: ['propulsive'] });
            expect(s.immobilized).toBe(true);
            expect(s.turret).toMatchObject({ active: true });
            expect(s.attacks.filter(a => a.name !== 'Launcher')).toEqual(stats(7).attacks.filter(a => a.name !== 'Launcher'));
            expect(s.speeds).toEqual({ land: 0 });
        });

        // Player Core, Immobilized: «You are incapable of movement. You can't use any actions that have the move trait»
        it('accesa: ogni Velocità che il costrutto ha vale 0; spegnendo la spunta tornano', () => {
            const mods = [launcherMod, turretMod, ...['Accelerated Mobility', 'Amphibious Construction', 'Climbing Limbs', 'Flight Chassis'].map(ranked)];
            // Flight Chassis è di 15°
            expect(stats(15, mods, true).speeds).toEqual({ land: 0, swim: 0, climb: 0, fly: 0 });
            expect(stats(15, mods, false).speeds).toEqual({ land: 40, swim: 25, climb: 20, fly: 25 });
            // sotto il 7° la forma non c'è: le Velocità restano
            expect(stats(6, mods, true).speeds).toMatchObject({ land: 40, swim: 25 });
        });

        it('i dadi restano quelli dello stadio (paragon: 3d6)', () => {
            const feats = [feat('cTR67ZKDD1EKntXw', 4), feat('58LYCoLrCzG2Ll8b', 8), feat('R5hdEbfKdIVAQs24', 14)];
            expect(launcher(stats(14, undefined, true, feats)).damage).toBe('3d6+7');
        });

        it('sotto il 7° livello la modifica non c\'è: spunta salvata ignorata, e risalendo torna', () => {
            const low = stats(6, undefined, true);
            expect(low.turret).toBeUndefined();
            expect(low.immobilized).toBe(false);
            expect(launcher(low)).toMatchObject({ damage: '1d4+1', range: 30 });
            expect(launcher(stats(7, undefined, true)).range).toBe(60);
        });

        it('senza il Lanciatore o senza la modifica la spunta salvata non fa nulla', () => {
            expect(stats(7, [turretMod], true)).toMatchObject({ immobilized: false, turret: undefined });
            const without = stats(7, [launcherMod], true);
            expect(without).toMatchObject({ immobilized: false, turret: undefined });
            expect(launcher(without)).toMatchObject({ damage: '1d4+1', range: 30 });
        });
    });

    // Guns & Gears, Breakthrough (7th) and Revolutionary (15th) construct modifications (data/inventorConstructMods.ts)
    describe('modifiche Breakthrough e Revolutionary', () => {
        const mod = (name: string, level: number) => ({ name, level });
        const wonder = mod('Wonder Gears', 1);
        const advanced = [feat('cTR67ZKDD1EKntXw', 4)];
        const build = (level: number, mods: Array<{ name: string; level: number }>, state: Character['inventorConstruct'] = {}, feats: Character['feats'] = [], extra: Partial<Character> = {}) =>
            calculateConstructStats(inventor(level, mods, feats, { ...extra, inventorConstruct: state }))!;
        const skill = (s: ReturnType<typeof build>, name: string) => s.skills.find(k => k.name === name);
        const attack = (s: ReturnType<typeof build>, key: string) => s.attacks.find(a => a.key === key)!;

        it('Durable Construction: PF + livello, dal 7°', () => {
            const durable = [mod('Durable Construction', 7)];
            expect(build(7, durable).hp).toBe(build(7, []).hp + 7);
            expect(build(6, durable).hp).toBe(build(6, []).hp);
        });

        it('Climbing Limbs: scalata a metà della Velocità, per difetto a multipli di 5 piedi', () => {
            const climb = mod('Climbing Limbs', 7);
            expect(build(7, [climb]).speeds.climb).toBe(10);
            expect(build(15, [mod('Accelerated Mobility', 1), climb]).speeds.climb).toBe(20);
            expect(build(6, [climb]).speeds.climb).toBeUndefined();
        });

        it('Antimagic Construction: +2 a CA e tiri salvezza solo con la spunta', () => {
            const anti = [mod('Antimagic Construction', 7)];
            const off = build(7, anti);
            expect(off.antimagic).toEqual({ active: false });
            expect(off.ac).toBe(build(7, []).ac);
            const on = build(7, anti, { antimagicActive: true });
            expect(on.ac).toBe(off.ac + 2);
            expect(on.saves).toEqual({ fortitude: off.saves.fortitude + 2, reflex: off.saves.reflex + 2, will: off.saves.will + 2 });
            expect(on.perception).toBe(off.perception);
            expect(build(7, [], { antimagicActive: true })).toMatchObject({ antimagic: undefined, ac: build(7, []).ac });
        });

        it('Marvelous Gears: un grado in più, e due con l\'Innovazione Rivoluzionaria; serve Wonder Gears', () => {
            const marvelous = mod('Marvelous Gears', 7);
            expect(skill(build(7, [marvelous]), 'Stealth')!.rank).toBe('untrained');
            expect(skill(build(7, [wonder, marvelous]), 'Stealth')!.rank).toBe('expert');
            expect(skill(build(7, [wonder, marvelous], {}, advanced), 'Survival')!.rank).toBe('master');
            expect(skill(build(15, [wonder, marvelous]), 'Intimidation')!.rank).toBe('master');
            const legendary = skill(build(15, [wonder, marvelous], {}, advanced), 'Intimidation')!;
            expect(legendary).toMatchObject({ rank: 'legendary', bonus: 0 + 15 + 8 });
        });

        it('Advanced Weaponry: i tratti della modifica iniziale scelta vanno sul solo attacco scelto', () => {
            const adv = [mod('Advanced Weaponry', 7)];
            const none = build(7, adv);
            const slam = none.advancedWeaponry!.targets.find(t => t.key === 'slam')!;
            expect(slam.modifications).toContain('Entangling Form');
            for (const excluded of ['Blunt Shot', 'Complex Simplicity', 'Dynamic Weighting']) expect(slam.modifications, excluded).not.toContain(excluded);
            expect(none.advancedWeaponry!.targets.map(t => t.key)).toEqual(['slam', 'second']);
            const on = build(7, adv, { advancedWeaponry: { attack: 'slam', modification: 'Entangling Form' } });
            expect([...attack(on, 'slam').traits].sort()).toEqual(['disarm', 'grapple', 'trip']);
            expect(attack(on, 'second').traits).toEqual(['agile', 'finesse']);
            // a modification the attack does not meet is ignored
            expect(attack(build(7, adv, { advancedWeaponry: { attack: 'slam', modification: 'Blunt Shot' } }), 'slam').traits).toEqual([]);
        });

        it('Advanced Weaponry sul Lanciatore: solo le modifiche a distanza o generiche; senza il Lanciatore la scelta salvata non fa nulla', () => {
            const mods = [mod('Projectile Launcher', 1), mod('Advanced Weaponry', 7)];
            const state = { advancedWeaponry: { attack: 'launcher' as const, modification: 'Blunt Shot' } };
            const s = build(7, mods, state);
            const launcher = s.advancedWeaponry!.targets.find(t => t.key === 'launcher')!;
            expect(launcher.modifications).toContain('Blunt Shot');
            expect(launcher.modifications).not.toContain('Entangling Form');
            expect([...attack(s, 'launcher').traits].sort()).toEqual(['concussive', 'propulsive', 'ranged-trip']);
            const without = build(7, [mod('Advanced Weaponry', 7)], state);
            expect(without.attacks.map(a => a.traits)).toEqual([[], ['agile', 'finesse']]);
        });

        it('Flight Chassis e Resistant Coating, dal 15°', () => {
            const mods = [mod('Flight Chassis', 15), mod('Resistant Coating', 15)];
            const s = build(15, mods);
            expect(s.speeds.fly).toBe(25);
            expect(s.resistances).toEqual([{ type: 'all', value: 5, except: 'adamantine' }]);
            // the slot level is what counts: a revolutionary modification stored in the 7th slot is still 15th level
            expect(build(14, mods)).toMatchObject({ resistances: [] });
            expect(build(14, mods).speeds.fly).toBeUndefined();
        });

        it('Miracle Gears: Int +2, due abilità leggendarie di Int o Car e un linguaggio; serve Marvelous Gears', () => {
            const mods = [wonder, mod('Marvelous Gears', 7), mod('Miracle Gears', 15)];
            // the languages are set after the recalculation, which rebuilds them from the ancestry
            const speaking = (state: Character['inventorConstruct']) =>
                calculateConstructStats({ ...inventor(15, mods, [], { inventorConstruct: state }), languages: ['Common', 'Draconic'] })!;
            const s = speaking({ miracleSkills: ['Arcana', 'Intimidation'], miracleLanguage: 'Draconic' });
            expect(s.modifiers.int).toBe(-2);
            expect(skill(s, 'Arcana')).toMatchObject({ rank: 'legendary', bonus: -2 + 15 + 8 });
            expect(skill(s, 'Intimidation')).toMatchObject({ rank: 'legendary', bonus: 0 + 15 + 8 });
            expect(s.miracle).toMatchObject({ skills: ['Arcana', 'Intimidation'], language: 'Draconic' });
            expect(s.miracle!.options).toEqual(expect.arrayContaining(['Arcana', 'Crafting', 'Deception', 'Diplomacy', 'Intimidation', 'Occultism', 'Performance', 'Society']));
            const bad = speaking({ miracleSkills: ['Athletics', 'Arcana', 'Arcana'], miracleLanguage: 'Elven' });
            expect(bad.miracle).toMatchObject({ skills: ['Arcana'], language: undefined });
            expect(skill(bad, 'Athletics')!.rank).not.toBe('legendary');
            const without = build(15, [mod('Miracle Gears', 15)], { miracleSkills: ['Arcana'] });
            expect(without.miracle).toBeUndefined();
            expect(without.modifiers.int).toBe(-4);
        });

        it('Wall Configuration: a muro CA -4 (impreparato e -2 di status), e la torretta non vale', () => {
            const mods = [mod('Projectile Launcher', 1), mod('Turret Configuration', 7), mod('Wall Configuration', 15)];
            const off = build(15, mods);
            expect(off.wall).toEqual({ active: false });
            const on = build(15, mods, { wallMode: true, turretMode: true });
            expect(on.ac).toBe(off.ac - 4);
            expect(on.wall).toEqual({ active: true });
            expect(on.turret!.active).toBe(false);
            expect(on.immobilized).toBe(false);
        });

        // «While your construct is a wall, it can't take any actions except to use the same activity to transform back»
        it('Wall Configuration: a muro non fa azioni di movimento, ogni Velocità che ha vale 0', () => {
            const mods = ['Accelerated Mobility', 'Amphibious Construction', 'Climbing Limbs', 'Flight Chassis', 'Wall Configuration'].map(ranked);
            expect(build(15, mods, { wallMode: true }).speeds).toEqual({ land: 0, swim: 0, climb: 0, fly: 0 });
            expect(build(15, mods, { wallMode: false }).speeds).toEqual({ land: 40, swim: 25, climb: 20, fly: 25 });
            // sotto il 15° la forma a muro non c'è: le Velocità restano
            expect(build(14, mods, { wallMode: true }).speeds).toMatchObject({ land: 40, swim: 25, climb: 20 });
        });

        // «An armor property rune affects your innovation itself if it would affect the wearer of the armor»
        it('Runic Keystone, rune d\'armatura: resistenze, Furtività e volo del costrutto', () => {
            const keystone = [mod('Runic Keystone', 15)];
            expect(build(15, keystone, { runicRune: 'armor:fireResistant' }).resistances).toEqual([{ type: 'fire', value: 5 }]);
            expect(build(15, [...keystone, mod('Resistant Coating', 15)], { runicRune: 'armor:greaterColdResistant' }).resistances)
                .toEqual([{ type: 'all', value: 5, except: 'adamantine' }, { type: 'cold', value: 10 }]);
            const stealth = (s: ReturnType<typeof build>) => skill(s, 'Stealth')!.bonus;
            const withWonder = [wonder, ...keystone];
            expect(stealth(build(15, withWonder, { runicRune: 'armor:greaterShadow' }))).toBe(stealth(build(15, withWonder)) + 2);
            expect(build(15, [...keystone, mod('Flight Chassis', 15)], { runicRune: 'armor:soaring' }).speeds.fly).toBe(35);
            expect(build(15, keystone, { runicRune: 'armor:soaring' }).speeds.fly).toBeUndefined();
        });

        describe('Runic Keystone, rune d\'armatura con bonus sui numeri del costrutto', () => {
            const miracle = [wonder, mod('Marvelous Gears', 7), mod('Miracle Gears', 15), mod('Runic Keystone', 15)];
            /** The construct with that armor rune, and without any */
            const pair = (id: string, extra: Partial<NonNullable<Character['inventorConstruct']>> = {}, mods = miracle) => {
                const picks = { miracleSkills: ['Diplomacy', 'Deception'] };
                return {
                    base: build(15, mods, picks),
                    off: build(15, mods, { ...picks, runicRune: `armor:${id}`, ...extra }),
                    on: build(15, mods, { ...picks, runicRune: `armor:${id}`, runicSituational: true, ...extra }),
                };
            };

            it.each([['shadow', 'Stealth', 1], ['greaterShadow', 'Stealth', 2], ['majorShadow', 'Stealth', 3], ['sinisterKnight', 'Deception', 1]] as const)(
                '%s: bonus di oggetto sempre a %s', (id, name, value) => {
                    const { base, off } = pair(id);
                    expect(skill(off, name)!.bonus).toBe(skill(base, name)!.bonus + value);
                    expect(off.runeSituation).toBeUndefined();
                });

            it.each([['sunweave', 1], ['sunweaveGreater', 2], ['sunweaveMajor', 3]] as const)('%s: bonus di oggetto sempre alla Percezione', (id, value) => {
                const { base, off } = pair(id);
                expect(off.perception).toBe(base.perception + value);
            });

            it.each([
                ['slick', 'Acrobatics', 'escape', 1], ['greaterSlick', 'Acrobatics', 'escape', 2], ['majorSlick', 'Acrobatics', 'escape', 3],
                ['convincing', 'Diplomacy', 'diplomacy', 1], ['convincingGreater', 'Diplomacy', 'diplomacy', 2], ['convincingMajor', 'Diplomacy', 'diplomacy', 3],
            ] as const)('%s: bonus a %s solo con la spunta', (id, name, kind, value) => {
                const { base, off, on } = pair(id);
                expect(off.runeSituation).toEqual({ kind, value, active: false });
                expect(skill(off, name)!.bonus).toBe(skill(base, name)!.bonus);
                expect(on.runeSituation).toEqual({ kind, value, active: true });
                expect(skill(on, name)!.bonus).toBe(skill(base, name)!.bonus + value);
                expect(on.saves).toEqual(base.saves);
            });

            it('convincing senza Diplomazia: niente spunta', () => {
                expect(build(15, [mod('Runic Keystone', 15)], { runicRune: 'armor:convincing', runicSituational: true }).runeSituation).toBeUndefined();
            });

            it('antimagic: +1 di stato ai tiri salvezza, non alla CA; si somma ai +2 della Costruzione Antimagica', () => {
                const { base, off, on } = pair('antimagic');
                expect(off.saves).toEqual(base.saves);
                expect(on.saves).toEqual({ fortitude: base.saves.fortitude + 1, reflex: base.saves.reflex + 1, will: base.saves.will + 1 });
                expect(on.ac).toBe(base.ac);
                const both = build(15, [mod('Antimagic Construction', 7), mod('Runic Keystone', 15)], { runicRune: 'armor:antimagic', runicSituational: true, antimagicActive: true });
                expect(both.saves.will).toBe(base.saves.will + 3);
                expect(both.ac).toBe(base.ac + 2);
            });

            it('rockBraced: CD su Tempra contro lo spostamento forzato, con il bonus di oggetto', () => {
                const { base, off, on } = pair('rockBraced');
                const dc = 10 + base.saves.fortitude + 4;
                expect(off.runeSituation).toEqual({ kind: 'forcedMove', value: 4, active: false, dc });
                expect(on.runeSituation).toEqual({ kind: 'forcedMove', value: 4, active: true, dc });
                expect(on.saves).toEqual(base.saves);
            });

            it('forgefathersSeal occupa due posti: non sta nella Chiave di Volta, che tiene una runa', () => {
                const s = build(15, [mod('Runic Keystone', 15)], { runicRune: 'armor:forgefathersSeal' });
                expect(s.runic).toEqual({ rune: undefined, active: false });
                expect(s.resistances).toEqual([]);
            });

            it('selfSealing: resistenza 10 ai danni ambientali solo mentre è sigillata', () => {
                const { off, on } = pair('selfSealing');
                expect(off.resistances).toEqual([]);
                expect(on.resistances).toEqual([{ type: 'environmental', value: 10 }]);
            });

            it.each([['energyResistant', 5], ['energyResistantGreater', 10], ['energyAbsorbing', 5], ['energyAbsorbingGreater', 10]] as const)(
                '%s: resistenza %s al tipo scelto', (id, value) => {
                    expect(pair(id).off).toMatchObject({ runeEnergy: { type: undefined }, resistances: [] });
                    expect(pair(id, { runicEnergy: 'cold' }).off).toMatchObject({ runeEnergy: { type: 'cold' }, resistances: [{ type: 'cold', value }] });
                    expect(pair(id, { runicEnergy: 'mental' }).off.resistances).toEqual([]);
                });
        });

        it('Advanced Weaponry: il tratto non letale di Pacification Tools e Modular Head è a scelta', () => {
            const adv = [mod('Advanced Weaponry', 7)];
            for (const modification of ['Pacification Tools', 'Modular Head']) {
                const off = build(7, adv, { advancedWeaponry: { attack: 'slam', modification } });
                expect(off.advancedWeaponry!.nonlethal, modification).toBe(false);
                expect(attack(off, 'slam').traits, modification).not.toContain('nonlethal');
                const on = build(7, adv, { advancedWeaponry: { attack: 'slam', modification, nonlethal: true } });
                expect(on.advancedWeaponry!.nonlethal, modification).toBe(true);
                expect(attack(on, 'slam').traits, modification).toContain('nonlethal');
            }
            expect(build(7, adv, { advancedWeaponry: { attack: 'slam', modification: 'Entangling Form', nonlethal: true } }).advancedWeaponry!.nonlethal).toBeUndefined();
        });

        it('Runic Keystone: la runa scelta, con i suoi dadi sui Colpi solo con la spunta', () => {
            const keystone = [mod('Runic Keystone', 15)];
            const off = build(15, keystone, { runicRune: 'weapon:flaming' });
            expect(off.runic).toEqual({ rune: 'weapon:flaming', active: false });
            expect(off.attacks[0].damage).toBe(build(15, []).attacks[0].damage);
            const on = build(15, keystone, { runicRune: 'weapon:flaming', runicDamage: true });
            expect(on.attacks.map(a => a.damage)).toEqual(build(15, []).attacks.map(a => `${a.damage} + 1d6 fire`));
            const armor = build(15, keystone, { runicRune: 'armor:fortification', runicDamage: true });
            expect(armor.attacks[0].damage).toBe(build(15, []).attacks[0].damage);
            expect(build(15, keystone, { runicRune: 'weapon:nope' }).runic).toEqual({ rune: undefined, active: false });
            expect(build(14, keystone, { runicRune: 'weapon:flaming', runicDamage: true }).runic).toBeUndefined();
        });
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
