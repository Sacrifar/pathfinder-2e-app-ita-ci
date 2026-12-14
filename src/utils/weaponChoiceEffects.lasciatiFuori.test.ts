/**
 * The weapon effects left out by the first round of the weapon selector: each one has a real effect on the Strike or on the roll of the picked weapon (or on the picked
 * shield), and nothing on the other weapons. Expected values from the effect descriptions and the item / spell / feat texts.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { effectNameIt, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import type { EquippedItem } from '../types/character';
import { weaponChoiceValues, weaponPickLabel } from './weaponChoiceEffects';
import { activateEffect } from './effectActivation';
import { createActiveEffect } from './effectInstances';
import { getShieldDisplayStats } from './shieldStats';
import { clearArmedModifiers, setArmedModifier, withoutReplacedDice } from './optionalRollStore';
import { previewEffect } from './effectDescribe';
import { activeElementalDice } from './conditionalDamage';
import { listOptionalRollModifiers } from './situationalEffects';
import { classes } from '../data';
import { it as it_ } from '../i18n/it';

const effect = (name: string): EffectDef => {
    const def = getEffectLibrary().find(e => e.name === name);
    if (!def) throw new Error(`effect not in the library: ${name}`);
    return def;
};

const entry = (name: string, instanceId: string, extra: Record<string, unknown> = {}) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`no weapon ${name}`);
    return { id: w.id, name: w.name, bulk: w.bulk, invested: false, containerId: undefined, wielded: { hands: 1 }, instanceId, ...extra } as Character['equipment'][number];
};

// Strength +4 written after the recalculation, which rebuilds the abilities from the boosts
const SCORES = { str: 18, dex: 14, con: 12, int: 10, wis: 10, cha: 10 };
const recalc = (c: Character): Character => ({ ...recalculateCharacter(c), abilityScores: SCORES });
const make = (equipment: Character['equipment'], patch: Partial<Character> = {}): Character => recalc({
    ...createEmptyCharacter(), level: 12, equipment, ...patch,
} as Character);

const switchOn = (c: Character, name: string, picks: Record<string, string>, id = 'fx1'): Character => {
    const def = effect(name);
    return recalc(activateEffect(c, createActiveEffect(def, id, { choices: picks })));
};

/** The fixed part of a damage string («1d8 + 5») */
const flat = (d: string) => Number(/\+\s*(\d+)$/.exec(d)?.[1] ?? 0);

const strikeItem = (c: Character, key: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === key || i.id === key);
    if (!item) throw new Error(`no strike ${key}`);
    return item;
};

const view = (c: Character, key: string) => {
    const item = strikeItem(c, key);
    return buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, false, () => '');
};
const ticks = (c: Character, key: string) => view(c, key).view.optionalModifiers ?? [];
const effectTicks = (c: Character, key: string) => ticks(c, key).filter(m => m.id.includes('fx1') || m.fromEffect === 'fx1');

beforeEach(() => clearArmedModifiers());
afterEach(() => clearArmedModifiers());

describe('Conductive Weapon', () => {
    const sheet = () => make([entry('Longsword', 'w1'), entry('Dagger', 'w2')]);

    it('+1 shock weapon: potency 1 and 1d6 electricity on the picked weapon only', () => {
        const before = view(sheet(), 'w1').view;
        const on = switchOn(sheet(), 'Conductive Weapon', { weapon: 'w1' });
        const after = view(on, 'w1').view;
        expect(after.attackBonus).toBe(before.attackBonus + 1);
        expect(after.extraTypedDice).toEqual([...(before.extraTypedDice ?? []), { dice: '1d6', damageType: 'electricity' }]);
        expect(view(on, 'w2').view.extraTypedDice).toEqual(view(sheet(), 'w2').view.extraTypedDice);
    });

    it.each(['shock', 'shockGreater'])('a weapon that already has the %s rune does not get a second 1d6; the metal die takes the place of the rune one', runeId => {
        const base = make([entry('Longsword', 'w1', { runes: { potencyRune: 1, propertyRunes: [runeId] } })], { activeConditionalDamage: [`w1|${runeId}`] });
        const on = switchOn(base, 'Conductive Weapon', { weapon: 'w1' });
        const item = strikeItem(on, 'w1');
        const v = buildWeaponStrikeViews(on, item.weaponData, item as unknown as EquippedItem, false, runes => activeElementalDice(runes, on.activeConditionalDamage, 'w1')).view;
        expect(v.extraTypedDice).toEqual([{ dice: '1d6', damageType: 'electricity' }]);
        const metal = (v.optionalModifiers ?? []).find(m => m.dice === '1d12')!;
        setArmedModifier({ ...metal, id: `w1::${metal.id}` }, true);
        expect(withoutReplacedDice(v.damage, v.extraTypedDice, 'w1').extra).toEqual([]);
    });

    it('metal target: a tick of 1d12 electricity that takes the place of the 1d6', () => {
        const on = switchOn(sheet(), 'Conductive Weapon', { weapon: 'w1' });
        const metal = effectTicks(on, 'w1').filter(m => m.dice);
        expect(metal).toHaveLength(1);
        expect(metal[0]).toMatchObject({ dice: '1d12', conditions: ['target:metal'], replacesDice: { dice: '1d6', damageType: 'electricity' } });
        const v = view(on, 'w1').view;
        expect(withoutReplacedDice(v.damage, v.extraTypedDice, 'w1')).toMatchObject({ damage: v.damage, extra: v.extraTypedDice });
        setArmedModifier({ ...metal[0], id: `w1::${metal[0].id}` }, true);
        const replaced = withoutReplacedDice(v.damage, v.extraTypedDice, 'w1');
        expect(replaced.extra).toEqual([]);
        expect(replaced.damage).toBe(v.damage.replace('+1d6', ''));
    });

    it('with a second 1d6 of another type, the metal die takes out the electricity one and its colour, not the fire one', () => {
        const on = switchOn(switchOn(sheet(), 'Conductive Weapon', { weapon: 'w1' }), 'Consume Energy (Augment Strike)', { strike: 'w1', damageType: 'fire' }, 'fx2');
        const v = view(on, 'w1').view;
        expect(v.extraTypedDice?.map(d => d.damageType).sort()).toEqual(['electricity', 'fire']);
        const metal = effectTicks(on, 'w1').find(m => m.dice === '1d12')!;
        setArmedModifier({ ...metal, id: `w1::${metal.id}` }, true);
        const replaced = withoutReplacedDice(v.damage, v.extraTypedDice, 'w1', v.diceGroupTypes);
        expect(replaced.extra).toEqual([{ dice: '1d6', damageType: 'fire' }]);
        expect(replaced.damage.match(/\d+d\d+/g)).toEqual(['1d8', '1d6']);
        expect(replaced.groupTypes).toEqual([undefined, 'fire']);
    });

    it('the shock critical effect is a note of a critical hit', () => {
        const on = switchOn(sheet(), 'Conductive Weapon', { weapon: 'w1' });
        const notes = view(on, 'w1').view.outcomeNotes ?? [];
        expect(notes.map(n => n.outcomes)).toEqual([['criticalSuccess']]);
        expect(notes[0].textIt).toContain('Runa Scossa');
    });
});

describe('Extract Poison', () => {
    it('asks the level (1-25) and gives that many d6 of poison once, then switches off', () => {
        const def = effect('Extract Poison');
        expect(def.choices.find(c => c.flag === 'level')!.options.map(o => o.value).slice(0, 3)).toEqual(['1', '2', '3']);
        const on = switchOn(make([entry('Longsword', 'w1')]), 'Extract Poison', { weapon: 'w1', level: '3' });
        const mine = effectTicks(on, 'w1');
        expect(mine).toHaveLength(1);
        expect(mine[0]).toMatchObject({ dice: '3d6', diceType: 'poison', endsEffect: 'fx1', conditions: [] });
        expect(view(on, 'w1').view.damage).not.toContain('3d6');
    });
});

describe('Commanding Draw', () => {
    it('a tick that rolls the attack twice and keeps the higher, once', () => {
        const on = switchOn(make([entry('Longsword', 'w1'), entry('Dagger', 'w2')]), 'Commanding Draw', { weapon: 'w1' });
        const mine = effectTicks(on, 'w1');
        expect(mine).toHaveLength(1);
        expect(mine[0]).toMatchObject({ rollTwice: 'higher', endsEffect: 'fx1' });
        expect(mine[0].selectors).toContain('attack');
        expect(effectTicks(on, 'w2')).toEqual([]);
    });
});

describe('Mutate Weapon', () => {
    const livingWeapon = () => make([], {
        feats: [{ featId: 'living-weapon', level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['claw'] } as never],
    });
    const claw = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => i.id.startsWith('granted-living-weapon-'))!;

    it('offers only the Living Weapon attacks; the die goes up one step and accuracy gives +1 to attack', () => {
        const c = livingWeapon();
        const choice = effect('Mutate Weapon').choices.find(x => x.weapon)!;
        const values = weaponChoiceValues(c, choice);
        expect(values).toEqual([`strike:${claw(c).id}`]);
        expect(weaponPickLabel(c, values[0], 'it', '-')).not.toBe('-');
        const before = view(c, claw(c).id).view;
        expect(before.damage.startsWith('1d4')).toBe(true);
        const on = switchOn(c, 'Mutate Weapon', { mutateWeaponTarget: values[0], effectMutateWeapon: 'accuracy' });
        const after = view(on, claw(c).id).view;
        expect(after.damage.startsWith('1d6')).toBe(true);
        expect(after.attackBonus).toBe(before.attackBonus + 1);
        expect(claw(on).weaponData.traits).not.toContain('reach');
        expect(view(on, 'fist').view).toEqual(view(c, 'fist').view);
    });

    it('reach: the trait instead of the bonus', () => {
        const c = livingWeapon();
        const id = claw(c).id;
        const on = switchOn(c, 'Mutate Weapon', { mutateWeaponTarget: `strike:${id}`, effectMutateWeapon: 'reach' });
        expect(claw(on).weaponData.traits).toContain('reach');
        expect(view(on, id).view.attackBonus).toBe(view(c, id).view.attackBonus);
    });
});

describe('Drop of Convergent Waters', () => {
    it('the chosen unarmed attack (the Fist too) gains magical, reach and water, and says it keeps no property runes', () => {
        const c = make([entry('Longsword', 'w1')]);
        const choice = effect('Drop of Convergent Waters').choices.find(x => x.weapon)!;
        expect(weaponChoiceValues(c, choice)).toContain('strike:fist');
        expect(weaponChoiceValues(c, choice)).not.toContain('w1');
        const on = switchOn(c, 'Drop of Convergent Waters', { attack: 'strike:fist' });
        expect(strikeItem(on, 'fist').weaponData.traits).toEqual(expect.arrayContaining(['magical', 'reach', 'water']));
        expect(strikeItem(on, 'w1').weaponData.traits).not.toContain('water');
        expect((view(on, 'fist').view.outcomeNotes ?? []).map(n => n.textIt).join(' ')).toContain('rune fondamentali');
    });
});

describe('Starlit Transformation', () => {
    it('+1 status damage; the bolt is a tick: d4 force without Strength', () => {
        const c = make([entry('Longsword', 'w1')]);
        const before = view(c, 'w1').view;
        const on = switchOn(c, 'Starlit Transformation', { weapon: 'w1' });
        const after = view(on, 'w1').view;
        expect(flat(after.damage)).toBe(flat(before.damage) + 1);
        const mine = effectTicks(on, 'w1');
        expect(mine).toHaveLength(1);
        expect(mine[0]).toMatchObject({ bonus: -4, dieChange: { size: 'd4' }, setsDamageType: 'force', nameIt: 'Dardo di luce stellare (18 m, arcano, forza)' });
    });
});

describe('Temper Armament and Emblazon Armament', () => {
    const shield = () => getShields().find(s => s.name === 'Steel Shield')!;
    const sheet = () => make(
        [entry('Longsword', 'w1'), { id: shield().id, name: shield().name, bulk: 1, instanceId: 's1' } as never],
        { equippedShield: shield().id, equippedShieldInstanceId: 's1' },
    );
    const hardness = (c: Character) => getShieldDisplayStats(c, { id: shield().id, hardness: shield().hardness, maxHp: shield().maxHp }, c.equipment.find(e => e.instanceId === 's1')).hardness;

    it.each(['Temper Armament', 'Emblazon Armament'])('%s: a weapon takes +1 damage, a shield +1 Hardness', name => {
        const choice = effect(name).choices.find(c => c.weapon)!;
        expect(weaponChoiceValues(sheet(), choice)).toEqual(expect.arrayContaining(['w1', 's1']));
        expect(weaponPickLabel(sheet(), 's1', 'it', '-')).not.toBe('-');
        const flag = choice.flag;
        const onWeapon = switchOn(sheet(), name, { [flag]: 'w1' });
        expect(flat(view(onWeapon, 'w1').view.damage)).toBe(flat(view(sheet(), 'w1').view.damage) + 1);
        expect(hardness(onWeapon)).toBe(hardness(sheet()));
        const onShield = switchOn(sheet(), name, { [flag]: 's1' });
        expect(hardness(onShield)).toBe(hardness(sheet()) + 1);
        // No Strike of the sheet (the Longsword, the Fist, a bash if there were one) gets the weapon half
        const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()).map(i => {
            const v = buildWeaponStrikeViews(c, i.weaponData, i as unknown as EquippedItem, false, () => '').view;
            return [i.id, v.attackBonus, v.damage, v.optionalModifiers?.length ?? 0];
        });
        expect(strikes(onShield)).toEqual(strikes(sheet()));
    });

    it('the two together raise the shield by 2', () => {
        const flag = (name: string) => effect(name).choices.find(c => c.weapon)!.flag;
        const both = switchOn(switchOn(sheet(), 'Temper Armament', { [flag('Temper Armament')]: 's1' }), 'Emblazon Armament', { [flag('Emblazon Armament')]: 's1' }, 'fx2');
        expect(hardness(both)).toBe(hardness(sheet()) + 2);
    });
});

describe('situational panel', () => {
    it('the new entries add no row, whatever the roll', () => {
        const c = make([entry('Longsword', 'w1')], { feats: [{ featId: 'living-weapon', level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['claw'] } as never] });
        const rows = (x: Character) => listOptionalRollModifiers(x).map(m => `${m.name}|${m.selectors.join(',')}`).sort();
        const extra: string[] = [];
        for (const name of ['Conductive Weapon', 'Extract Poison', 'Commanding Draw', 'Drop of Convergent Waters', 'Mutate Weapon', 'Starlit Transformation',
            'Consume Energy (Augment Strike)', 'Helpful Tinkering', 'Temper Armament', 'Celestial Armaments']) {
            const picks = Object.fromEntries(effect(name).choices.map(x => [x.flag, x.weapon ? weaponChoiceValues(c, x)[0] : x.options[0].value]));
            for (const row of rows(switchOn(c, name, picks))) if (!rows(c).includes(row)) extra.push(`${name}: ${row}`);
        }
        expect(extra).toEqual([]);
    });
});

describe('preview in the picker', () => {
    const say = (c: Character, name: string, picks: Record<string, string>) =>
        previewEffect(c, createActiveEffect(effect(name), 'fx1', { choices: picks }), key => it_[key as keyof typeof it_] ?? key, 'it');

    it('a shield pick says the Hardness, a weapon pick the Strike', () => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        const c = make([entry('Longsword', 'w1'), { id: shield.id, name: shield.name, bulk: 1, instanceId: 's1' } as never]);
        const flag = effect('Emblazon Armament').choices.find(x => x.weapon)!.flag;
        expect(say(c, 'Emblazon Armament', { [flag]: 's1' }).join(' | ')).toContain('+1 alla Durezza');
        expect(say(c, 'Emblazon Armament', { [flag]: 'w1' }).join(' | ')).toContain('Nel Colpo di');
    });

    it('no internal id or placeholder in the lines of the new entries', () => {
        const c = make([entry('Longsword', 'w1')], { feats: [{ featId: 'living-weapon', level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['claw'] } as never] });
        const names = ['Conductive Weapon', 'Extract Poison', 'Commanding Draw', 'Drop of Convergent Waters', 'Mutate Weapon', 'Starlit Transformation',
            'Consume Energy (Augment Strike)', 'Helpful Tinkering', 'Temper Armament', 'Celestial Armaments'];
        const bad: string[] = [];
        for (const name of names) {
            const def = effect(name);
            const picks = Object.fromEntries(def.choices.map(x => [x.flag, x.weapon ? weaponChoiceValues(c, x)[0] : x.options[0].value]));
            const lines = say(c, name, picks);
            if (lines.length === 0) bad.push(`${name}: empty`);
            for (const line of lines) if (/[{}]|strike:|\bw1\b|granted-|fx1/.test(line)) bad.push(`${name}: ${line}`);
        }
        expect(bad).toEqual([]);
    });
});

describe('Celestial Armaments', () => {
    it('the save of the critical hit is a note of that weapon only', () => {
        const on = switchOn(make([entry('Longsword', 'w1'), entry('Dagger', 'w2')]), 'Celestial Armaments', { weapon: 'w1' });
        const notes = view(on, 'w1').view.outcomeNotes ?? [];
        expect(notes).toHaveLength(1);
        expect(notes[0]).toMatchObject({ outcomes: ['criticalSuccess'] });
        expect(notes[0].textIt).toContain('su Tempra');
        expect(view(on, 'w2').view.outcomeNotes ?? []).toEqual([]);
    });
});

const notesOf = (c: Character, key: string) => view(c, key).view.outcomeNotes ?? [];

describe('Phantasmal Doorknob, Emblazon Antimagic, Shining Arms: the critical hit note of the picked weapon', () => {
    const sheet = (level = 13) => make([entry('Longsword', 'w1'), entry('Dagger', 'w2'), entry('Composite Longbow', 'b1')], { level });
    const weaponFlag = (name: string) => effect(name).choices.find(c => c.weapon)!.flag;
    const version = (grade: string) => `Compendium.pf2e.equipment-srd.Item.${grade}`;

    it.each([
        ['Phantasmal Doorknob', 'Abbagliato'],
        ['Phantasmal Doorknob (Greater)', 'Accecato'],
        ['Phantasmal Doorknob (Major)', 'Accecato'],
    ])('%s: %s', (grade, condition) => {
        const name = 'Phantasmal Doorknob - Weapon';
        const on = switchOn(sheet(), name, { [weaponFlag(name)]: 'w1', 'phantasmal-doorknob': version(grade) });
        const notes = notesOf(on, 'w1');
        expect(notes).toHaveLength(1);
        expect(notes[0].outcomes).toEqual(['criticalSuccess']);
        expect(notes[0].textIt).toContain(condition);
        expect(notesOf(on, 'w2')).toEqual([]);
    });

    it('Emblazon Antimagic: counteract at half the level rounded up', () => {
        const on = switchOn(sheet(13), 'Emblazon Antimagic', { [weaponFlag('Emblazon Antimagic')]: 'w1' });
        const notes = notesOf(on, 'w1');
        expect(notes).toHaveLength(1);
        expect(notes[0].textIt).toContain('rango di controbilanciamento 7');
        expect(notes[0].text).toContain('counteract rank 7');
        expect(notesOf(on, 'w2')).toEqual([]);
        // Picked on a weapon: nothing on the saving throws (the shield half is in emblazonShield.test.ts)
        expect(on.buffs?.filter(b => /emblazon/i.test(`${b.id} ${b.name}`)) ?? []).toEqual([]);
    });

    it('Shining Arms: melee weapons only, a note on the critical hit', () => {
        const choice = effect('Shining Arms').choices.find(c => c.weapon)!;
        expect(weaponChoiceValues(sheet(), choice)).toEqual(['w1', 'w2']);
        const on = switchOn(sheet(), 'Shining Arms', { [choice.flag]: 'w2' });
        expect(notesOf(on, 'w2').map(n => n.outcomes)).toEqual([['criticalSuccess']]);
        expect(notesOf(on, 'w2')[0].textIt).toContain('Abbagliato');
        expect(notesOf(on, 'w1')).toEqual([]);
    });

    it.each(['Phantasmal Doorknob - Weapon', 'Emblazon Antimagic', 'Shining Arms'])('%s has an Italian name', name => {
        expect(effectNameIt(effect(name))).toBeTruthy();
    });
});

describe('Celestial Armaments: the save DC in the note', () => {
    const CELESTIAL = { featId: 'celestial-armaments', level: 16, source: 'class', slotType: 'class' } as never;
    const classId = (name: string) => classes.find(c => c.name === name)!.id;
    const note = (patch: Partial<Character>, after: Partial<Character>) => {
        const base = make([entry('Longsword', 'w1')], { level: 16, ...patch });
        const on = { ...switchOn(base, 'Celestial Armaments', { weapon: 'w1' }), ...after };
        return notesOf(on, 'w1')[0];
    };

    it('a martial: the class DC (10 + 4 + 16 + expert 4)', () => {
        const n = note({ classId: classId('Fighter'), feats: [CELESTIAL] }, { classKeyAbility: 'str', classDCProficiency: 'expert' });
        expect(n.textIt).toContain('CD 34');
        expect(n.text).toContain('DC 34');
    });

    it('a caster whose spell DC is higher (10 + 5 + 16 + master 6)', () => {
        const n = note({ classId: classId('Wizard'), feats: [CELESTIAL] }, {
            abilityScores: { str: 10, dex: 10, con: 10, int: 20, wis: 10, cha: 10 }, classKeyAbility: 'int', classDCProficiency: 'trained',
            spellcasting: { tradition: 'arcane', type: 'prepared', keyAbility: 'int', proficiency: 'master', slots: [], spells: [] } as never,
        });
        expect(n.textIt).toContain('CD 37');
    });

    it('without the feat the DC is not this sheet\'s: no number', () => {
        const n = note({ classId: classId('Fighter') }, {});
        expect(n.textIt).not.toMatch(/CD \d/);
        expect(n.textIt).toContain('chi ha benedetto');
        expect(n.text).not.toMatch(/DC \d|[{}]/);
    });

    it('the Allies version has no save', () => {
        const name = 'Celestial Armaments (Allies)';
        const on = switchOn(make([entry('Longsword', 'w1')]), name, { [effect(name).choices.find(c => c.weapon)!.flag]: 'w1' });
        expect(notesOf(on, 'w1')).toEqual([]);
    });
});

describe('Consume Energy and Helpful Tinkering', () => {
    it.each([['Consume Energy (Augment Strike)', 'strike'], ['Helpful Tinkering', 'helpfulTinkeringWeapon']])('%s: 1d6 of the chosen type on the picked weapon', (name, flag) => {
        const on = switchOn(make([entry('Longsword', 'w1'), entry('Dagger', 'w2')]), name, { [flag]: 'w1', damageType: 'fire' });
        expect(view(on, 'w1').view.extraTypedDice).toContainEqual({ dice: '1d6', damageType: 'fire' });
        expect(view(on, 'w2').view.extraTypedDice ?? []).toEqual([]);
    });
});

describe('Italian names', () => {
    it.each(['Conductive Weapon', 'Extract Poison', 'Commanding Draw', 'Drop of Convergent Waters', 'Mutate Weapon', 'Starlit Transformation', 'Consume Energy (Augment Strike)', 'Helpful Tinkering', 'Temper Armament'])('%s has one', name => {
        expect(effectNameIt(effect(name))).toBeTruthy();
    });
});
