/**
 * Deadly Aim (Ranger 8, flourish): «Make a ranged Strike against your hunted prey at a –2 penalty. You gain a +4 circumstance bonus to damage on that Strike
 * (+6 at 11th level, +8 at 15th).» It is the tick of ONE ranged Strike (strikeOutcomeTicks.ts): −2 on its attack roll and the bonus on its damage roll, spent
 * once both were rolled. No toggle in the situational panel and no always-on buff; never on a melee weapon or the Fist.
 */
import { afterEach, describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getStrikeOutcomeNoteTicks } from './strikeOutcomeTicks';
import { getFistWeapon } from './fistStrike';
import { applyArmedModifiers, applyArmedToFormula, beginStrike, beginWeaponWindow, clearArmedModifiers, getArmedModifiers, scopedModifierId, setArmedModifier } from './optionalRollStore';
import { optionalModifierValueText } from './optionalModifierLabel';

afterEach(() => clearArmedModifiers());

const ranger = classes.find(c => c.name === 'Ranger')!;
const deadlyAim = getFeats().find(f => f.name === 'Deadly Aim')!;
const build = (level: number): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: ranger.id, level,
        feats: [{ featId: deadlyAim.rawId || deadlyAim.id, level: 8, source: 'class' }],
    } as unknown as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const tickFor = (c: Character, w = weapon('Shortbow')) => getStrikeOutcomeNoteTicks(c, w, { weaponDice: 1 }).find(t => t.id === 'strike-deadly-aim');

describe('Deadly Aim', () => {
    it.each([[8, 4], [10, 4], [11, 6], [14, 6], [15, 8], [20, 8]])('level %i: a ranged weapon has the tick, +%i damage and −2 attack', (level, bonus) => {
        const tick = tickFor(build(level))!;
        expect(tick).toMatchObject({ bonus, bonusType: 'circumstance', bonusBySelector: { 'ranged-attack': -2 } });
        expect(tick.selectors).toEqual(['ranged-attack', 'damage']);
    });

    it('i numeri vengono dalle regole del talento: con regole falsate (−3 / +5) la spunta e i tiri li seguono', () => {
        const rules = (deadlyAim.rules ?? []) as Array<{ key?: string; selector?: unknown; value?: unknown }>;
        const attackRule = rules.find(r => r.key === 'FlatModifier' && r.selector === 'attack')!;
        const damageRule = rules.find(r => r.key === 'FlatModifier' && r.selector === 'strike-damage')!;
        const [attackBefore, damageBefore] = [attackRule.value, damageRule.value];
        try {
            attackRule.value = -3;
            damageRule.value = 5;
            const tick = tickFor(build(8))!;
            expect(tick.bonus).toBe(5);
            expect(tick.bonusBySelector).toEqual({ 'ranged-attack': -3 });
            // the tick as the dice window uses it: −3 on the attack roll, +5 on the damage roll
            setArmedModifier({ ...tick, id: scopedModifierId('k', tick.id) }, true);
            expect(applyArmedModifiers('ranged-attack', 10, [], 'k').modifier).toBe(7);
            expect(applyArmedToFormula('ranged-damage', '1d6', [], 'k').formula).toBe('1d6+5');
        } finally {
            attackRule.value = attackBefore;
            damageRule.value = damageBefore;
        }
        expect(tickFor(build(8))!.bonus).toBe(4);
    });

    it('never on a melee weapon, a Fist or a character without the talent', () => {
        const c = build(8);
        expect(tickFor(c, weapon('Longsword'))).toBeUndefined();
        expect(tickFor(c, getFistWeapon(c))).toBeUndefined();
        expect(tickFor(recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level: 8 } as Character))).toBeUndefined();
    });

    it('the panel has no Deadly Aim toggle and the toggle stored by an older sheet adds no always-on buff', () => {
        const c = build(8);
        expect(collectSituationalEffects(c).groups.some(g => g.toggle === 'deadly-aim' || g.effects.some(e => e.source.slug === 'deadly-aim'))).toBe(false);
        const on = recalculateCharacter(setSituationToggle(c, 'deadly-aim', true));
        expect(on.buffs.filter(b => b.source === 'feat:Deadly Aim')).toEqual([]);
    });

    // the tick as the weapon card arms it: its id carries the weapon's scope; the rolls ask for the selectors the dice window really uses
    const scoped = () => { const t = tickFor(build(8))!; return { ...t, id: scopedModifierId('k', t.id) }; };
    const attack = (scope = 'k') => applyArmedModifiers('ranged-attack', 10, [], scope).modifier;
    const damage = (scope = 'k') => applyArmedToFormula('ranged-damage', '1d6', [], scope).formula;

    it('armed: −2 on the ranged attack roll and +4 on the damage roll (`ranged-damage`), spent after both', () => {
        setArmedModifier(scoped(), true);
        // a melee attack roll never takes it
        expect(applyArmedModifiers('attack', 10, [], 'k', undefined, false).modifier).toBe(10);
        expect(attack()).toBe(8);
        expect(getArmedModifiers()).toHaveLength(1); // the damage roll is still to come
        expect(damage()).toBe('1d6+4');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('the attack misses (no damage rolled) and the next attack of the window opens a new Strike: no −2, no +4 for it', () => {
        setArmedModifier(scoped(), true);
        expect(attack()).toBe(8);
        beginStrike('k'); // attack roll 2
        expect(getArmedModifiers()).toHaveLength(0);
        expect(attack()).toBe(10);
        expect(damage()).toBe('1d6');
    });

    it('only the damage is rolled: the next Strike takes no −2', () => {
        setArmedModifier(scoped(), true);
        expect(damage()).toBe('1d6+4');
        beginStrike('k');
        expect(attack()).toBe(10);
    });

    it('a tick no roll has used yet stays armed for the Strike that begins', () => {
        setArmedModifier(scoped(), true);
        beginStrike('k');
        expect(attack()).toBe(8);
        expect(damage()).toBe('1d6+4');
    });

    it('another weapon\'s Strike does not spend this weapon\'s half-used tick', () => {
        setArmedModifier(scoped(), true);
        expect(attack()).toBe(8);
        beginStrike('other');
        expect(damage()).toBe('1d6+4');
    });

    it('the window closing and opening again (a half-used tick) spends it', () => {
        const tick = scoped();
        setArmedModifier(tick, true);
        expect(attack()).toBe(8);
        beginWeaponWindow('k', [tick]);
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('the label of the tick gives both numbers, in English and Italian', () => {
        const t = (lang: 'en' | 'it') => (key: string) => ({ en: { 'situational.tickShortAttack': 'atk', 'situational.tickShortDamage': 'dmg' }, it: { 'situational.tickShortAttack': 'att.', 'situational.tickShortDamage': 'danni' } })[lang][key as 'situational.tickShortAttack'];
        expect(optionalModifierValueText(tickFor(build(8))!, t('en'), 'en')).toBe('-2 atk / +4 dmg');
        expect(optionalModifierValueText(tickFor(build(8))!, t('it'), 'it')).toBe('-2 att. / +4 danni');
    });
});
