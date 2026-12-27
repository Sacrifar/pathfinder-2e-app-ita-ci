import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { setSituationToggle } from './situationalToggles';
import { calculateWeaponDamage } from './pf2e-math';
import { getStrikeExistingBonuses } from './strikeData';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, previewArmedToFormula, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';

const unitedAssaultFighter = (picked: string, on = true): Character => {
    const f = getFeats().find(x => x.name === 'United Assault')!;
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5,
        ancestryId: ancestries.find(a => a.name === 'Goblin')!.id, feats: [{ featId: f.rawId || f.id, level: 1, source: 'class' as const }],
    } as Character);
    const [pick] = listFeatDailyPicks(base);
    const withPick = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, picked));
    return on ? recalculateCharacter(setSituationToggle(withPick, 'united-assault', true)) : withPick;
};
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const tick = (id: string, bonus: number, bonusType: string, selectors: string[]): OptionalRollModifier => ({ id, name: id, bonus, bonusType, selectors, conditions: [], source: id });
/** The formula the dice window rolls for this weapon with the armed ticks: its damage text + what the ticks add */
const rolled = (ch: Character, w: string, selector = 'damage') => {
    const wp = weapon(w);
    const existing = getStrikeExistingBonuses(ch, wp).damage;
    return applyArmedToFormula(selector, calculateWeaponDamage(ch, wp).replace(/\s/g, ''), existing).formula;
};

describe('Strike damage: a ticked bonus keeps only the highest of its type (PC1 Bonuses: same type, highest counts)', () => {
    afterEach(() => clearArmedModifiers());

    it('United Assault +3 circumstance already in the damage + a ticked +2 circumstance: still +3 in total, not +5', () => {
        const ch = unitedAssaultFighter('3');
        const base = calculateWeaponDamage(ch, weapon('Longsword')).replace(/\s/g, '');
        setArmedModifier(tick('anthem', 2, 'circumstance', ['damage']), true);
        expect(rolled(ch, 'Longsword')).toBe(base);
    });

    it('a ticked +4 circumstance raises the total to +4: only the difference (+1) is added', () => {
        const ch = unitedAssaultFighter('3');
        const base = calculateWeaponDamage(ch, weapon('Longsword')).replace(/\s/g, '');
        setArmedModifier(tick('anthem', 4, 'circumstance', ['damage']), true);
        expect(rolled(ch, 'Longsword')).toBe(`${base}+1`);
    });

    it('a ticked bonus of ANOTHER type (status) adds in full on top of the circumstance one', () => {
        const ch = unitedAssaultFighter('3');
        const base = calculateWeaponDamage(ch, weapon('Longsword')).replace(/\s/g, '');
        setArmedModifier(tick('heroism', 2, 'status', ['damage']), true);
        expect(rolled(ch, 'Longsword')).toBe(`${base}+2`);
    });

    it('United Assault off: nothing is already in the damage, so a ticked +2 circumstance adds in full', () => {
        const ch = unitedAssaultFighter('3', false);
        expect(getStrikeExistingBonuses(ch, weapon('Longsword')).damage).toEqual([]);
        const base = calculateWeaponDamage(ch, weapon('Longsword')).replace(/\s/g, '');
        setArmedModifier(tick('anthem', 2, 'circumstance', ['damage']), true);
        expect(rolled(ch, 'Longsword')).toBe(`${base}+2`);
    });

    it('a ranged Strike is absorbed too (United Assault says Strike: the roll asks for ranged-damage)', () => {
        const ch = unitedAssaultFighter('3');
        const base = calculateWeaponDamage(ch, weapon('Shortbow')).replace(/\s/g, '');
        setArmedModifier(tick('anthem', 2, 'circumstance', ['damage']), true);
        expect(rolled(ch, 'Shortbow', 'ranged-damage')).toBe(base);
    });

    it('the button title (preview) agrees with the roll and does not consume the tick', () => {
        const ch = unitedAssaultFighter('3');
        const wp = weapon('Longsword');
        const text = calculateWeaponDamage(ch, wp).replace(/\s/g, '');
        const existing = getStrikeExistingBonuses(ch, wp).damage;
        setArmedModifier(tick('anthem', 4, 'circumstance', ['damage']), true);
        expect(previewArmedToFormula('damage', text, existing).formula).toBe(`${text}+1`);
        expect(previewArmedToFormula('damage', text, existing).formula).toBe(`${text}+1`);
    });

    it('a buff restricted to other weapon traits is not in this weapon\'s damage, so it absorbs nothing', () => {
        const ch = unitedAssaultFighter('3');
        const wp = weapon('Longsword');
        const restricted = { ...ch, buffs: [{ ...ch.buffs.find(b => b.selector === 'strike-damage')!, weaponTraits: ['no-such-trait'] }] } as Character;
        expect(getStrikeExistingBonuses(restricted, wp).damage).toEqual([]);
    });
});

describe('Strike attack: the potency rune is an item bonus already in the roll', () => {
    afterEach(() => clearArmedModifiers());

    it('a ticked +1 item attack bonus does not stack with a +1 potency rune; +2 adds only the difference', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character);
        const wp = weapon('Longsword');
        const existing = getStrikeExistingBonuses(ch, wp, { potencyRune: 1 }).attack;
        expect(existing).toContainEqual({ type: 'item', bonus: 1, selector: 'attack' });
        setArmedModifier(tick('rune-tick', 1, 'item', ['attack']), true);
        expect(applyArmedModifiers('attack', 10, existing, undefined, undefined, false).modifier).toBe(10);
        clearArmedModifiers();
        setArmedModifier(tick('rune-tick', 2, 'item', ['attack']), true);
        expect(applyArmedModifiers('attack', 10, existing, undefined, undefined, false).modifier).toBe(11);
    });

    it('Frightened 1 (-1 status) already in the roll: a ticked -1 status penalty gives -1 in total, not -2; a worse -2 adds only -1', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, conditions: [{ id: 'frightened', value: 1 }] } as Character);
        const existing = getStrikeExistingBonuses(ch, weapon('Longsword')).attack;
        expect(existing).toContainEqual({ type: 'status', bonus: -1, selector: 'attack' });
        setArmedModifier(tick('shaken', -1, 'status', ['attack']), true);
        expect(applyArmedModifiers('attack', 10, existing, undefined, undefined, false).modifier).toBe(10);
        clearArmedModifiers();
        setArmedModifier(tick('shaken', -2, 'status', ['attack']), true);
        expect(applyArmedModifiers('attack', 10, existing, undefined, undefined, false).modifier).toBe(9);
    });

    it('Enfeebled 1 (-1 status to Strength damage) is in the melee damage; a ranged non-thrown weapon has none', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, conditions: [{ id: 'enfeebled', value: 1 }] } as Character);
        expect(getStrikeExistingBonuses(ch, weapon('Longsword')).damage).toContainEqual({ type: 'status', bonus: -1, selector: 'damage' });
        expect(getStrikeExistingBonuses(ch, weapon('Shortbow')).damage).toEqual([]);
        setArmedModifier(tick('weak', -1, 'status', ['damage']), true);
        const text = calculateWeaponDamage(ch, weapon('Longsword')).replace(/\s/g, '');
        expect(applyArmedToFormula('damage', text, getStrikeExistingBonuses(ch, weapon('Longsword')).damage).formula).toBe(text);
    });

    it('a propulsive ranged weapon takes Enfeebled on its damage (Strength-based): a ticked -1 status is absorbed', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, conditions: [{ id: 'enfeebled', value: 1 }] } as Character);
        const sling = getWeapons().find(w => w.traits.some(t => t.startsWith('propulsive')) && w.range)!;
        expect(sling).toBeDefined();
        expect(getStrikeExistingBonuses(ch, sling).damage).toContainEqual({ type: 'status', bonus: -1, selector: 'damage' });
    });

    it('a typed flat bonus of a class feature already in the damage (status +2) absorbs a ticked status +2; untyped ones absorb nothing', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character);
        const existing = getStrikeExistingBonuses(ch, weapon('Longsword'), undefined, undefined, [
            { value: 2, bonusType: 'status' }, { value: 1, bonusType: 'untyped' }, { value: 2, bonusType: 'precision' },
        ]).damage;
        expect(existing).toEqual([{ type: 'status', bonus: 2, selector: 'damage' }]);
    });

    it('a ticked circumstance attack bonus adds in full when the sheet has no circumstance attack buff', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character);
        const existing = getStrikeExistingBonuses(ch, weapon('Longsword')).attack;
        setArmedModifier(tick('flank', 2, 'circumstance', ['attack']), true);
        expect(applyArmedModifiers('attack', 10, existing, undefined, undefined, false).modifier).toBe(12);
    });
});
