import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes } from '../data';
import { getArmor, getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName, getInventorModificationOptions } from '../data/classFeatures';
import { processClassFeatureFlatModifiers } from './recalcModifiers';
import { recalculateResistances } from './recalcDefenses';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage, buildStrikeAtoms, getStrikeOtherTypeFlat, getStrikePrecisionFlat, formatTypedDamageNote, getStrikeMapModifiers } from './classFeatureStrikes';
import { calculateWeaponDamage, getWeaponDamageParts } from './pf2e-math';
import { asThrownWeapon } from './weaponRange';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { getAllHybridStudies, setMagusHybridStudy } from './magusHybridStudy';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const build = (className: string, level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classId(className), level, ...extra } as Character);
const toggle = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));
const resistance = (c: Character, type: string) => c.resistances.find(r => r.type === type)?.value;
const dmgMod = (c: Character, w: string) => Number(calculateWeaponDamage(c, weapon(w)).split('+')[1] ?? 0);

describe('strike atoms', () => {
    it('builds item atoms from the weapon', () => {
        const atoms = buildStrikeAtoms(weapon('Rapier'));
        expect(atoms.has('item:melee')).toBe(true);
        expect(atoms.has('item:trait:finesse')).toBe(true);
        expect(atoms.has('item:group:sword')).toBe(true);
        expect(atoms.has('item:category:martial')).toBe(true);
        expect(atoms.has('item:slug:rapier')).toBe(true);
        expect(atoms.has('item:thrown')).toBe(false);
        const javelin = buildStrikeAtoms(weapon('Javelin'));
        expect(javelin.has('item:ranged')).toBe(true);
        expect(javelin.has('item:thrown')).toBe(true);
        expect(buildStrikeAtoms(weapon('Dagger')).has('item:thrown')).toBe(false);
    });

    it('a melee weapon thrown (asThrownWeapon) is ranged, thrown and thrown-melee, never melee; thrown in melee or a thrown-only weapon is not thrown-melee', () => {
        const thrownDagger = buildStrikeAtoms(asThrownWeapon(weapon('Dagger')));
        expect(thrownDagger.has('item:ranged')).toBe(true);
        expect(thrownDagger.has('item:thrown')).toBe(true);
        expect(thrownDagger.has('item:thrown-melee')).toBe(true);
        expect(thrownDagger.has('item:melee')).toBe(false);
        const melee = buildStrikeAtoms(weapon('Dagger'));
        expect(melee.has('item:melee')).toBe(true);
        expect(melee.has('item:thrown-melee')).toBe(false);
        // a Javelin is a thrown weapon, not a melee weapon thrown (Foundry: thrown-melee is the thrown use of a melee weapon)
        expect(buildStrikeAtoms(weapon('Javelin')).has('item:thrown-melee')).toBe(false);
    });
});

describe('Precise Strike', () => {
    const panache = (c: Character) => toggle(c, 'self:effect:panache');

    it('adds flat precision damage with panache and an agile or finesse melee weapon', () => {
        const lv1 = panache(build('Swashbuckler', 1));
        expect(getClassFeatureStrikeDamage(lv1, weapon('Rapier')).flat.map(f => f.value)).toEqual([2]);
        expect(dmgMod(lv1, 'Rapier') - dmgMod(build('Fighter', 1), 'Rapier')).toBe(2);
        expect(getClassFeatureStrikeDamage(panache(build('Swashbuckler', 5)), weapon('Rapier')).flat.map(f => f.value)).toEqual([3]);
    });

    // Archives of Nethys (Classes 63) e la description di Foundry: nessun requisito di panache (era del testo Legacy)
    it('needs no panache: the flat damage and the finisher dice are there without it', () => {
        const without = build('Swashbuckler', 1);
        expect(getClassFeatureStrikeDamage(without, weapon('Rapier')).flat.map(f => f.value)).toEqual([2]);
        expect(getClassFeatureStrikeDamage(without, weapon('Rapier')).optional.map(o => o.dice)).toEqual(['2d6']);
        expect(dmgMod(without, 'Rapier')).toBe(dmgMod(panache(without), 'Rapier'));
    });

    it('gives nothing with a weapon that is neither agile nor finesse', () => {
        expect(getClassFeatureStrikeDamage(panache(build('Swashbuckler', 1)), weapon('Longsword')).flat).toEqual([]);
        expect(getClassFeatureStrikeDamage(panache(build('Swashbuckler', 1)), weapon('Longsword')).optional).toEqual([]);
    });

    it('offers the finisher dice as an optional modifier', () => {
        const damage = getClassFeatureStrikeDamage(panache(build('Swashbuckler', 1)), weapon('Rapier'));
        expect(damage.optional.map(o => o.dice)).toEqual(['2d6']);
        expect(damage.optional[0].conditions).toEqual(['finisher']);
        expect(damage.optional[0].bonusType).toBe('precision');
        expect(damage.dice).toEqual([]);
        expect(getClassFeatureStrikeDamage(panache(build('Swashbuckler', 5)), weapon('Rapier')).optional.map(o => o.dice)).toEqual(['3d6']);
    });
});

describe('Kineticist gate junctions', () => {
    const fire = getClassFeatureByName('Fire Gate')!.id;
    const kineticist = () => build('Kineticist', 5, {
        classSpecializationId: fire,
        kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['fire_gate_elemental_resistance'] } },
    } as Partial<Character>);

    it('resistance junction gives fire and cold resistance only with the kinetic aura on', () => {
        const off = kineticist();
        expect(resistance(off, 'fire')).toBeUndefined();
        const on = toggle(off, 'self:effect:kinetic-aura');
        expect(resistance(on, 'fire')).toBe(5);
        expect(resistance(on, 'cold')).toBe(5);
        expect(resistance(toggle(on, 'self:effect:kinetic-aura', false), 'fire')).toBeUndefined();
    });
});

describe('Inventor armor innovation', () => {
    const armorInnovation = getClassFeatureByName('Armor Innovation')!.id;
    const powerSuit = getArmor().find(a => a.name === 'Power Suit')!;
    const worn: EquippedItem = { id: powerSuit.id, name: powerSuit.name, bulk: 2, worn: true };
    const inventor = (mods: Array<{ name: string; level: number }>, level = 5) =>
        build('Inventor', level, { classSpecializationId: armorInnovation, inventorModifications: mods, equippedArmor: powerSuit.id, equipment: [worn] } as Partial<Character>);

    it('Harmonic Oscillator: force and sonic resistance, higher after an Overdrive success', () => {
        const base = inventor([{ name: 'Harmonic Oscillator', level: 1 }]);
        expect(resistance(base, 'force')).toBe(3 + Math.floor(5 / 2));
        expect(resistance(base, 'sonic')).toBe(3 + Math.floor(5 / 2));
        const success = toggle(base, 'self:effect:overdrive-success');
        expect(resistance(success, 'force')).toBe(5 + Math.floor(5 / 2));
    });

    it('is not active without the innovation armor worn', () => {
        const c = build('Inventor', 5, { classSpecializationId: armorInnovation, inventorModifications: [{ name: 'Harmonic Oscillator', level: 1 }] } as Partial<Character>);
        expect(resistance(c, 'force')).toBeUndefined();
    });

    it('Muscular Exoskeleton: circumstance bonus to Athletics during Overdrive', () => {
        const athletics = (c: Character) => (c.buffs || []).filter(b => b.selector === 'skill-athletics' && b.source?.startsWith('classFeature:'));
        const base = inventor([{ name: 'Muscular Exoskeleton', level: 1 }]);
        expect(athletics(base)).toEqual([]);
        const on = toggle(base, 'self:effect:overdrive-success');
        expect(athletics(on).map(b => [b.bonus, b.type])).toEqual([[1, 'circumstance']]);
    });

    it('Overdrive adds Strike damage per weapon and shows up in the situational panel', () => {
        const base = inventor([], 7);
        const on = toggle(base, 'self:effect:overdrive-success');
        const flat = getClassFeatureStrikeDamage(on, weapon('Rapier')).flat;
        expect(flat.length).toBe(1);
        expect(getClassFeatureStrikeDamage(base, weapon('Rapier')).flat).toEqual([]);
        expect(collectSituationalEffects(base).groups.some(g => g.toggle === 'self:effect:overdrive-success')).toBe(true);
    });
});

describe('Ranger Precision', () => {
    const ranger = () => build('Ranger', 1, { classSpecializationId: 'edge_precision' } as Partial<Character>);

    it('offers the precision dice only while hunting prey', () => {
        expect(getClassFeatureStrikeDamage(ranger(), weapon('Shortbow')).optional).toEqual([]);
        const hunting = toggle(ranger(), 'self:effect:hunt-prey');
        const optional = getClassFeatureStrikeDamage(hunting, weapon('Shortbow')).optional;
        expect(optional.map(o => o.dice)).toEqual(['1d8']);
        expect(optional[0].conditions).toContain('target:mark:hunted-prey');
        expect(optional[0].bonusType).toBe('precision');
    });

    it('the situational panel lists Hunt Prey; switching it on/off adds/removes the optional 1d8', () => {
        const base = ranger();
        const group = collectSituationalEffects(base).groups.find(g => g.toggle === 'self:effect:hunt-prey');
        expect(group).toBeDefined();
        expect(group!.on).toBe(false);
        expect(group!.linked).toBe(true);
        expect(group!.effects.some(e => e.kind === 'damage-dice' && e.dice === '1d8')).toBe(true);

        const on = recalculateCharacter(setSituationToggle(base, group!.toggle, true));
        expect(collectSituationalEffects(on).groups.find(g => g.toggle === 'self:effect:hunt-prey')?.on).toBe(true);
        expect(getClassFeatureStrikeDamage(on, weapon('Shortbow')).optional.map(o => o.dice)).toEqual(['1d8']);

        const off = recalculateCharacter(setSituationToggle(on, group!.toggle, false));
        expect(getClassFeatureStrikeDamage(off, weapon('Shortbow')).optional).toEqual([]);
        expect(collectSituationalEffects(off).groups.find(g => g.toggle === 'self:effect:hunt-prey')?.on).toBe(false);
    });
});

describe('Ranger Flurry and Outwit', () => {
    const edge = (id: string) => build('Ranger', 1, { classSpecializationId: id } as Partial<Character>);
    const huntRow = (c: Character) => collectSituationalEffects(c).groups.find(g => g.toggle === 'self:effect:hunt-prey');

    it('Flurry: Hunt Prey row appears (off, then on); on, the reduced MAP is an optional attack modifier', () => {
        const base = edge('edge_flurry');
        expect(huntRow(base)?.on).toBe(false);
        expect(huntRow(base)!.effects.some(e => e.kind === 'map')).toBe(true);
        expect(getStrikeMapModifiers(base, weapon('Longsword'))).toEqual([]);
        const on = toggle(base, 'self:effect:hunt-prey');
        expect(huntRow(on)?.on).toBe(true);
        const normal = getStrikeMapModifiers(on, weapon('Longsword'));
        expect(normal.map(m => m.mapPenalty)).toEqual([3]);
        expect(normal[0].conditions).toContain('target:mark:hunted-prey');
        expect(getStrikeMapModifiers(on, weapon('Dagger')).map(m => m.mapPenalty)).toEqual([2]);
        expect(getStrikeMapModifiers(toggle(on, 'self:effect:hunt-prey', false), weapon('Longsword'))).toEqual([]);
        // never a plain +N attack bonus
        expect(listOptionalRollModifiers(on).some(m => m.mapPenalty !== undefined)).toBe(false);
    });

    it('Outwit: Hunt Prey row appears; on, +2 to Deception/Intimidation/Stealth/Recall Knowledge and +1 AC are optional vs the prey', () => {
        const base = edge('edge_outwit');
        const row = huntRow(base);
        expect(row?.on).toBe(false);
        expect(row!.effects.filter(e => e.kind === 'modifier' && e.source.slug === 'outwit').length).toBe(2);
        // Hunt Prey itself: +2 Perception when you Seek and +2 Survival when you Track
        expect(row!.effects.filter(e => e.kind === 'modifier' && e.source.slug === 'hunt-prey').length).toBe(2);
        expect(getOptionalRollModifiers(base, 'skill-deception')).toEqual([]);
        const on = toggle(base, 'self:effect:hunt-prey');
        expect(huntRow(on)?.on).toBe(true);
        const dec = getOptionalRollModifiers(on, 'skill-deception');
        expect(dec.map(m => [m.bonus, m.bonusType])).toEqual([[2, 'circumstance']]);
        expect(dec[0].conditions).toContain('target:mark:hunted-prey');
        expect(getOptionalRollModifiers(on, 'ac').map(m => m.bonus)).toEqual([1]);
        // never always on: the sheet skill/AC are unchanged
        expect((on.buffs || []).filter(b => b.source?.startsWith('classFeature:Outwit'))).toEqual([]);
    });
});

describe('Magus Arcane Cascade', () => {
    const magus = () => {
        const study = getAllHybridStudies()[0];
        return build('Magus', 1, { classSpecializationId: study.id, magusHybridStudy: setMagusHybridStudy({ ...createEmptyCharacter(), classId: classId('Magus') } as Character, study.id).magusHybridStudy } as Partial<Character>);
    };

    it('adds melee Strike damage while the cascade is active, not at range', () => {
        const off = magus();
        expect(getClassFeatureStrikeDamage(off, weapon('Rapier')).flat).toEqual([]);
        const on = toggle(off, 'self:effect:arcane-cascade');
        expect(on.magusHybridStudy?.cascadeActive).toBe(true);
        expect(getClassFeatureStrikeDamage(on, weapon('Rapier')).flat.map(f => f.value)).toEqual([1]);
        expect(getClassFeatureStrikeDamage(on, weapon('Shortbow')).flat).toEqual([]);
        expect(getClassFeatureStrikeDamage(toggle(on, 'self:effect:arcane-cascade', false), weapon('Rapier')).flat).toEqual([]);
    });
});

describe('review fixes', () => {
    const panacheOn = (c: Character) => toggle(c, 'self:effect:panache');
    const armorInnovation = getClassFeatureByName('Armor Innovation')!.id;
    const powerSuit = getArmor().find(a => a.name === 'Power Suit')!;
    const suitInventor = (mods: Array<{ name: string; level: number }>, level: number, extra: Partial<Character> = {}) =>
        build('Inventor', level, {
            classSpecializationId: armorInnovation, inventorModifications: mods, equippedArmor: powerSuit.id,
            equipment: [{ id: powerSuit.id, name: powerSuit.name, bulk: 2, worn: true }], ...extra,
        } as Partial<Character>);

    it('Persistent Boost on the ARMOR innovation: the unarmed Strike gets the persistent piece too (never dice of the damage roll)', () => {
        const feats = ['offensive-boost', 'persistent-boost'].map(featId => ({ featId, level: 8, source: 'class' })) as unknown as Character['feats'];
        const c = suitInventor([], 16, { feats, inventorWeaponChoices: { offensiveBoost: 'fire' } } as Partial<Character>);
        const fist = { name: 'Fist', category: 'unarmed', traits: [], range: null } as never;
        const tick = getClassFeatureStrikeDamage(c, fist).optional.find(o => o.id === 'inventor:persistent-boost');
        expect(tick).toBeDefined();
        expect([tick!.persistent, tick!.persistentDice, tick!.damageType, tick!.dice, tick!.bonus]).toEqual([true, '1d8', 'fire', undefined, 0]);
        // a thrown / ranged weapon does not take the armor's boost
        expect(getClassFeatureStrikeDamage(c, { name: 'Dart', category: 'simple', traits: [], range: 20 } as never).optional.some(o => o.id === 'inventor:persistent-boost')).toBe(false);
    });

    it('finisher dice replace the flat Precise Strike damage (optional modifier takes the flat off)', () => {
        const damage = getClassFeatureStrikeDamage(panacheOn(build('Swashbuckler', 1)), weapon('Rapier'));
        expect(damage.flat.map(f => f.value)).toEqual([2]);
        expect(damage.optional.map(o => [o.dice, o.bonus])).toEqual([['2d6', -2]]);
    });

    it('Arcane Cascade extra damage is force, separate from the weapon damage type', () => {
        const study = getAllHybridStudies()[0];
        const c = toggle(build('Magus', 1, { classSpecializationId: study.id, magusHybridStudy: setMagusHybridStudy({ ...createEmptyCharacter(), classId: classId('Magus') } as Character, study.id).magusHybridStudy } as Partial<Character>), 'self:effect:arcane-cascade');
        expect(getClassFeatureStrikeDamage(c, weapon('Rapier')).flat[0].damageType).toBe('force');
    });

    it('Arcane Cascade damage type follows the chosen type; weapon-damage uses the weapon type; total unchanged', () => {
        const study = getAllHybridStudies()[0];
        const base = toggle(build('Magus', 1, { classSpecializationId: study.id, magusHybridStudy: setMagusHybridStudy({ ...createEmptyCharacter(), classId: classId('Magus') } as Character, study.id).magusHybridStudy } as Partial<Character>), 'self:effect:arcane-cascade');
        const fire = { ...base, arcaneCascadeDamageType: 'fire' } as Character;
        const weaponType = { ...base, arcaneCascadeDamageType: 'weapon-damage' } as Character;
        const f = getClassFeatureStrikeDamage(fire, weapon('Rapier')).flat[0];
        const w = getClassFeatureStrikeDamage(weaponType, weapon('Rapier')).flat[0];
        expect(f.damageType).toBe('fire');
        expect(w.damageType).toBeUndefined();
        expect(f.value).toBe(getClassFeatureStrikeDamage(base, weapon('Rapier')).flat[0].value);
        expect(w.value).toBe(f.value);
    });

    it('Arcane Cascade shows as a separate damage part with the chosen type in the inline breakdown', () => {
        const study = getAllHybridStudies()[0];
        const base = toggle(build('Magus', 1, { classSpecializationId: study.id, magusHybridStudy: setMagusHybridStudy({ ...createEmptyCharacter(), classId: classId('Magus') } as Character, study.id).magusHybridStudy } as Partial<Character>), 'self:effect:arcane-cascade');
        const rapier = weapon('Rapier');
        const item = { id: rapier.id, name: rapier.name, bulk: 1 } as never;
        const inline = (c: Character) => formatDamageInline(calculateDamageBreakdown(c, rapier, false, item, []), []);
        expect(inline(base)).toMatch(/\+1 force/);
        expect(inline({ ...base, arcaneCascadeDamageType: 'fire' } as Character)).toMatch(/\+1 fire/);
        // weapon-damage: same type as the weapon, fused into its modifier
        expect(inline({ ...base, arcaneCascadeDamageType: 'weapon-damage' } as Character)).not.toMatch(/\+1 (force|fire)/);
    });

    it('roll reports the cascade flat of another type apart; weapon-damage stays fused; total unchanged', () => {
        const study = getAllHybridStudies()[0];
        const base = toggle(build('Magus', 1, { classSpecializationId: study.id, magusHybridStudy: setMagusHybridStudy({ ...createEmptyCharacter(), classId: classId('Magus') } as Character, study.id).magusHybridStudy } as Partial<Character>), 'self:effect:arcane-cascade');
        const rapier = weapon('Rapier');
        const extra = getStrikeOtherTypeFlat(base, rapier, rapier.damageType);
        expect(extra).toEqual([{ damageType: 'force', value: 1 }]);
        expect(formatTypedDamageNote(extra)).toBe('+1 force');
        expect(formatTypedDamageNote(extra, true)).toBe('+2 force');
        expect(getStrikeOtherTypeFlat({ ...base, arcaneCascadeDamageType: 'weapon-damage' } as Character, rapier, rapier.damageType)).toEqual([]);
        expect(getStrikeOtherTypeFlat({ ...base, arcaneCascadeDamageType: rapier.damageType } as Character, rapier, rapier.damageType)).toEqual([]);
        expect(formatTypedDamageNote([])).toBe('');
        // Lotto H1 (old expectation: «the total formula keeps the +1 inside the modifier»): the +1 force is NOT in the rapier's piercing total, it is a value of its own with its type
        // (resistances, weaknesses and immunities work per damage type: Player Core, «Damage Rolls»); fused with the weapon's damage it is inside the total again
        expect(dmgMod({ ...base, arcaneCascadeDamageType: 'weapon-damage' } as Character, 'Rapier') - dmgMod(base, 'Rapier')).toBe(1);
        expect(getWeaponDamageParts(base, rapier)!.typedOther).toEqual([{ damageType: 'force', value: 1 }]);
        expect(getWeaponDamageParts({ ...base, arcaneCascadeDamageType: 'weapon-damage' } as Character, rapier)!.typedOther).toEqual([]);
    });

    it('Panache precision flat stays apart from the plain modifier in the inline string; total unchanged', () => {
        const rapier = weapon('Rapier');
        const item = { id: rapier.id, name: rapier.name, bulk: 1 } as never;
        const inline = (c: Character) => formatDamageInline(calculateDamageBreakdown(c, rapier, false, item, []), []);
        const off = build('Swashbuckler', 1);
        const on = toggle(off, 'self:effect:panache');
        // Precise Strike needs no panache: the precision shows both ways
        expect(inline(off)).toBe(inline(on));
        const m = inline(on).match(/^1d6\+?(-?\d*) piercing \+2 precision$/);
        expect(m).not.toBeNull();
        // flat modifier without the precision part equals the modifier of a class with no Precise Strike
        expect(Number(m![1] || 0)).toBe(dmgMod(build('Fighter', 1), 'Rapier'));
        expect(dmgMod(on, 'Rapier') - dmgMod(build('Fighter', 1), 'Rapier')).toBe(2);
        // Lotto H1: precision is a category of the Strike's own damage, not a type: it stays in the total (checked above) and only names itself in the label (getStrikePrecisionFlat),
        // never apart from the total (getStrikeOtherTypeFlat; old expectation: `[{ precision, 2 }]`)
        expect(getStrikeOtherTypeFlat(on, rapier, rapier.damageType)).toEqual([]);
        expect(getStrikePrecisionFlat(on, rapier)).toEqual([{ damageType: 'precision', value: 2 }]);
        expect(formatTypedDamageNote(getStrikePrecisionFlat(on, rapier), true)).toBe('+4 precision');
    });

    it('ordinary medium armor is not the innovation armor', () => {
        const chain = getArmor().find(a => a.category === 'medium' && a.name === 'Chain Mail')!;
        const c = build('Inventor', 5, {
            classSpecializationId: armorInnovation, inventorModifications: [{ name: 'Harmonic Oscillator', level: 1 }],
            equippedArmor: chain.id, equipment: [{ id: chain.id, name: chain.name, bulk: 2, worn: true }],
        } as Partial<Character>);
        expect(resistance(c, 'force')).toBeUndefined();
    });

    it('Enhanced Resistance: Harmonic Oscillator resistance is 3 + full level (5 + level in Overdrive)', () => {
        const mods = [{ name: 'Harmonic Oscillator', level: 1 }, { name: 'Enhanced Resistance', level: 7 }];
        const c = suitInventor(mods, 7);
        expect(resistance(c, 'force')).toBe(3 + 7);
        expect(resistance(toggle(c, 'self:effect:overdrive-success'), 'force')).toBe(5 + 7);
    });

    it('Otherworldly Protection follows void healing without a manual toggle', () => {
        const mods = [{ name: 'Otherworldly Protection', level: 1 }];
        const normal = suitInventor(mods, 5);
        expect(resistance(normal, 'void')).toBe(3 + 2);
        expect(resistance(normal, 'vitality')).toBeUndefined();
        // void healing comes from feats (generalFeatEffects), which run before the resistances
        const dhampir = recalculateResistances({ ...normal, generalStats: { ...normal.generalStats!, negativeHealing: true } });
        expect(resistance(dhampir, 'vitality')).toBe(3 + 2);
        expect(resistance(dhampir, 'void')).toBeUndefined();
        expect(collectSituationalEffects(dhampir).groups.some(g => g.toggle === 'self:negative-healing')).toBe(false);
        expect(collectSituationalEffects(normal).groups.some(g => g.toggle === 'self:negative-healing')).toBe(false);
    });

    it('Muscular Exoskeleton upgrades to +2 with master Crafting (AdjustModifier, skill rank operand)', () => {
        const base = toggle(suitInventor([{ name: 'Muscular Exoskeleton', level: 1 }], 5), 'self:effect:overdrive-success');
        const athletics = (c: Character) => (c.buffs || []).filter(b => b.selector === 'skill-athletics' && b.source?.startsWith('classFeature:')).map(b => b.bonus);
        expect(athletics(base)).toEqual([1]);
        const master = processClassFeatureFlatModifiers({ ...base, skills: base.skills.map(s => s.name === 'Crafting' ? { ...s, proficiency: 'master' as const } : s) });
        expect(athletics(master)).toEqual([2]);
    });

    it('Hyper Boosters lists Speed Boosters as a prerequisite', () => {
        const options = getInventorModificationOptions('armor', 15);
        expect(options.find(o => o.name === 'Hyper Boosters')?.requires).toEqual(['speed-boosters']);
        expect(options.find(o => o.name === 'Energy Barrier')?.requires).toEqual(['harmonic-oscillator', 'metallic-reactance', 'phlogistonic-regulator']);
        expect(options.find(o => o.name === 'Speed Boosters')?.requires).toBeUndefined();
    });

    it('caches the weapon-independent part per character object', () => {
        const c = panacheOn(build('Swashbuckler', 5));
        expect(getClassFeatureStrikeDamage(c, weapon('Rapier'))).toEqual(getClassFeatureStrikeDamage(c, weapon('Rapier')));
        expect(getClassFeatureStrikeDamage(c, weapon('Longsword')).flat).toEqual([]);
    });
});

describe('Investigator class features', () => {
    it('offers Pursue a Lead as a manual toggle that raises to +2 at level 9', () => {
        const lv5 = build('Investigator', 5);
        expect(collectSituationalEffects(lv5).groups.some(g => g.toggle === 'self:effect:pursue-a-lead')).toBe(true);
        const off = lv5.buffs.filter(b => b.name === 'On the Case');
        expect(off).toEqual([]);
        const on = toggle(lv5, 'self:effect:pursue-a-lead');
        expect(on.buffs.filter(b => b.name === 'On the Case').map(b => b.bonus)).toContain(1);
        const lv9 = toggle(build('Investigator', 9), 'self:effect:pursue-a-lead');
        expect(lv9.buffs.filter(b => b.name === 'On the Case').every(b => b.bonus === 2)).toBe(true);
    });

    it('offers Keen Recollection as an optional Recall Knowledge modifier equal to the level', () => {
        const c = build('Investigator', 5);
        const mods = listOptionalRollModifiers(c).filter(m => m.source === 'Keen Recollection');
        expect(mods.map(m => m.bonus)).toEqual([5]);
    });

    it("Detective's Readiness extends the Pursue a Lead toggle to saving throws", () => {
        const base = build('Investigator', 5, { feats: [{ featId: "detective's-readiness", level: 4 }] as unknown as Character['feats'] });
        const on = toggle(base, 'self:effect:pursue-a-lead');
        const saves = on.buffs.filter(b => b.name === "Detective's Readiness" && ['fortitude', 'reflex', 'will'].includes(b.selector));
        expect(saves.map(b => b.bonus)).toEqual([1, 1, 1]);
        expect(base.buffs.some(b => b.name === "Detective's Readiness")).toBe(false);
    });
});

describe("Thaumaturge Implement's Empowerment", () => {
    const held = (c: Character) => toggle(c, 'implement-held');

    it('adds 2 damage per weapon damage die only while an implement is held', () => {
        const c = build('Thaumaturge', 1);
        expect(getClassFeatureStrikeDamage(c, weapon('Longsword')).flat).toEqual([]);
        const on = held(c);
        expect(getClassFeatureStrikeDamage(on, { ...weapon('Longsword'), damageDice: 1 }).flat.map(f => f.value)).toEqual([2]);
        expect(getClassFeatureStrikeDamage(on, { ...weapon('Longsword'), damageDice: 3 }).flat.map(f => f.value)).toEqual([6]);
        expect(dmgMod(on, 'Longsword') - dmgMod(c, 'Longsword')).toBe(2);
    });

    it('offers the held-implement toggle in the situational panel', () => {
        const group = collectSituationalEffects(build('Thaumaturge', 1)).groups.find(g => g.toggle === 'implement-held');
        expect(group).toBeDefined();
    });
});

describe('Runic Optimization (Runesmith)', () => {
    const flat = (c: Character, strikingBonus: number) =>
        getClassFeatureStrikeDamage(c, { ...weapon('Longsword'), strikingBonus }).flat.filter(f => f.name === 'Runic Optimization').reduce((s, f) => s + f.value, 0);

    it('adds 2/3/4 damage for striking/greater/major striking and nothing without a striking rune', () => {
        const c = build('Runesmith', 7);
        expect(flat(c, 0)).toBe(0);
        expect(flat(c, 1)).toBe(2);
        expect(flat(c, 2)).toBe(3);
        expect(flat(c, 3)).toBe(4);
        expect(flat(build('Runesmith', 6), 1)).toBe(0);
    });

    it('Greater Runic Optimization doubles it at level 15', () => {
        const c = build('Runesmith', 15);
        expect(flat(c, 1)).toBe(4);
        expect(flat(c, 2)).toBe(6);
        expect(flat(c, 3)).toBe(8);
    });
});
