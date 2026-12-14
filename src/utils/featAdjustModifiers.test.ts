import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { setSituationToggle } from './situationalToggles';
import { calculateConditionPenalties, getBuffBonus, withStrikeDamageBuffs } from './conditionModifiers';
import { getSpellDamageBuffBonus } from './spellRollModifiers';
import { getAC } from './sheetStats';
import { getWeapons } from '../data/pf2e-loader';
import { getInitiativeCheck } from './initiativeSkill';
import { calculateDamageBreakdown } from './damageBreakdown';
import { calculateSavingThrow, calculateWeaponDamage } from './pf2e-math';

const feat = (name: string, level = 1) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' as const };
};
const build = (name: string, ancestry = 'Goblin', className = 'Fighter', level = 5): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ancestryId: ancestries.find(a => a.name === ancestry)!.id, feats: [feat(name, 1)] } as Character);
const toggle = (ch: Character, atom: string, on: boolean) => recalculateCharacter(setSituationToggle(ch, atom, on));
const initiative = (ch: Character) => getBuffBonus(ch.buffs, 'initiative');
/** Bonus on the damage of a Strike (always-on buffs of the weapon roll) */
const damage = (ch: Character) => getBuffBonus(withStrikeDamageBuffs(ch.buffs), 'damage');
const flatOf = (ch: Character, weaponName: string) => {
    const w = getWeapons().find(x => x.name === weaponName)!;
    return Number(calculateWeaponDamage(ch, w).replace(/\s/g, '').match(/^\d+d\d+([+-]\d+)?/)?.[1] ?? 0);
};

describe('Twitchy: +1 initiative, +4 when an opponent rolls Deception or Diplomacy', () => {
    it('toggle off: +1 circumstance to initiative; on: +4 (not +5: same circumstance bonus, upgraded)', () => {
        const base = build('Twitchy');
        expect(initiative(base)).toBe(1);
        const on = toggle(base, 'twitchy-initiative', true);
        expect(initiative(on)).toBe(4);
        expect(initiative(toggle(on, 'twitchy-initiative', false))).toBe(1);
    });

    it('the initiative roll itself uses the number: Perception +5 gives 6 off and 9 on', () => {
        const base = build('Twitchy');
        expect(getInitiativeCheck(base, 5, []).modifier).toBe(6);
        expect(getInitiativeCheck(toggle(base, 'twitchy-initiative', true), 5, []).modifier).toBe(9);
    });

    it('the panel offers the toggle as a group that adds the difference (+3, so the total is +4)', () => {
        const group = collectSituationalEffects(build('Twitchy')).groups.find(g => g.toggle === 'twitchy-initiative');
        expect(group).toBeDefined();
        expect(group!.effects).toHaveLength(1);
        expect(group!.effects[0]).toMatchObject({ kind: 'modifier', value: 3, selectors: ['initiative'], bonusType: 'circumstance' });
    });

    it('the initiative toggle never touches AC or saves (the hazard defence bonus is a separate rule)', () => {
        const base = build('Twitchy');
        const on = toggle(base, 'twitchy-initiative', true);
        expect(getBuffBonus(on.buffs, 'ac')).toBe(getBuffBonus(base.buffs, 'ac'));
        expect(getBuffBonus(on.buffs, 'all-saves')).toBe(getBuffBonus(base.buffs, 'all-saves'));
    });
});

describe('United Assault: circumstance damage bonus = other creatures that damaged the target (max +4)', () => {
    const fighter = () => build('United Assault', 'Human', 'Fighter', 4);

    it('off: no bonus; on with the default pick: +1', () => {
        const base = fighter();
        expect(damage(base)).toBe(0);
        expect(damage(toggle(base, 'united-assault', true))).toBe(1);
    });

    it.each([1, 2, 3, 4])('on with %i creatures picked: +%i circumstance to Strike damage', n => {
        const base = fighter();
        const [pick] = listFeatDailyPicks(base);
        expect(pick).toMatchObject({ flag: 'unitedAssault', options: ['1', '2', '3', '4'], value: '1' });
        const picked = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, String(n)));
        expect(damage(picked)).toBe(0);
        expect(damage(toggle(picked, 'united-assault', true))).toBe(n);
        expect(damage(toggle(toggle(picked, 'united-assault', true), 'united-assault', false))).toBe(0);
    });

    it('the Strike damage roll takes the number: a longsword does the same damage +3 with 3 picked', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const flat = (ch: Character) => Number(calculateWeaponDamage(ch, longsword).replace(/\s/g, '').match(/^\d+d\d+([+-]\d+)?/)?.[1] ?? 0);
        const base = fighter();
        const [pick] = listFeatDailyPicks(base);
        const picked = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, '3'));
        const off = flat(picked);
        expect(flat(toggle(picked, 'united-assault', true))).toBe(off + 3);
        expect(flat(toggle(toggle(picked, 'united-assault', true), 'united-assault', false))).toBe(off);
        // the breakdown shown on the sheet agrees with the roll
        const total = (ch: Character) => calculateDamageBreakdown(ch, longsword).total.replace(/\s/g, '');
        expect(total(toggle(picked, 'united-assault', true))).toBe(calculateWeaponDamage(toggle(picked, 'united-assault', true), longsword).replace(/\s/g, ''));
    });

    it('the bonus is for Strikes only: a spell and an impulse keep their damage with 3 picked and the toggle on', () => {
        const base = fighter();
        const [pick] = listFeatDailyPicks(base);
        const on = toggle(recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, '3')), 'united-assault', true);
        expect(damage(on)).toBe(3);
        expect(getSpellDamageBuffBonus(on.buffs)).toBe(0);
        expect(getSpellDamageBuffBonus(on.buffs, 6)).toBe(6); // an unrelated status bonus of the spell is untouched
        expect(getBuffBonus(on.buffs, 'damage')).toBe(0);
        // the Strike-only buff exists under its own selector
        expect(on.buffs.find(b => b.source === 'feat:United Assault')?.selector).toBe('strike-damage');
    });

    it('a ranged and a melee weapon both get it (the talent says Strike)', () => {
        const base = fighter();
        const [pick] = listFeatDailyPicks(base);
        const picked = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, '3'));
        const on = toggle(picked, 'united-assault', true);
        for (const name of ['Longsword', 'Shortbow']) expect(flatOf(on, name)).toBe(flatOf(picked, name) + 3);
    });

    it('the panel group shows the picked number, not the base +1', () => {
        const base = fighter();
        const [pick] = listFeatDailyPicks(base);
        const picked = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, '3'));
        const group = collectSituationalEffects(picked).groups.find(g => g.toggle === 'united-assault');
        expect(group?.effects.map(e => e.value)).toEqual([3]);
        expect(group?.on).toBe(false);
    });
});

describe('other Strike-damage toggles stay per weapon / per roll, never always-on buffs', () => {
    const strikeBuffs = (ch: Character, name: string) => ch.buffs.filter(b => b.source === `feat:${name}` && (b.selector === 'damage' || b.selector === 'strike-damage'));

    it('Deadly Aim (ranged Strikes only, +4/+6/+8): the toggle on changes no Strike damage, in melee or at range, nor a spell', () => {
        const base = build('Deadly Aim', 'Human', 'Ranger', 8);
        const on = toggle(base, 'deadly-aim', true);
        expect(strikeBuffs(on, 'Deadly Aim')).toEqual([]);
        for (const name of ['Longsword', 'Shortbow']) expect(flatOf(on, name)).toBe(flatOf(base, name));
        expect(getSpellDamageBuffBonus(on.buffs)).toBe(getSpellDamageBuffBonus(base.buffs));
    });

    it('Bone Missile (void damage on a drawn rib): no always-on buff, on or off', () => {
        const base = build('Bone Missile', 'Human', 'Fighter', 9);
        const on = toggle(base, 'bone-missile', true);
        expect(strikeBuffs(on, 'Bone Missile')).toEqual([]);
        expect(flatOf(on, 'Longsword')).toBe(flatOf(base, 'Longsword'));
        expect(getSpellDamageBuffBonus(on.buffs)).toBe(getSpellDamageBuffBonus(base.buffs));
    });

    it('Commitment to Justice (3 x weapon dice, an `@weapon` value): no buff of 0, nothing changes', () => {
        const base = build('Commitment to Justice', 'Human', 'Fighter', 6);
        const on = toggle(base, 'commitment-to-justice', true);
        expect(on.buffs.some(b => b.source === 'feat:Commitment to Justice')).toBe(false);
        expect(flatOf(on, 'Longsword')).toBe(flatOf(base, 'Longsword'));
    });
});

describe('Rune Ward (reaction): +1 circumstance to AC and saves against the incoming spell, only while its toggle is on', () => {
    const runesmith = () => build('Rune Ward', 'Human', 'Runesmith', 5);
    const none = calculateConditionPenalties([]);

    it('off: no bonus; on: +1 to AC and to every save; off again: back to the base', () => {
        const base = runesmith();
        const on = toggle(base, 'rune-ward', true);
        expect(getAC(on, none)).toBe(getAC(base, none) + 1);
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(calculateSavingThrow(on, save)).toBe(calculateSavingThrow(base, save) + 1);
        const off = toggle(on, 'rune-ward', false);
        expect(getAC(off, none)).toBe(getAC(base, none));
        expect(calculateSavingThrow(off, 'will')).toBe(calculateSavingThrow(base, 'will'));
    });

    it('the bonus is circumstance: it does not stack with another circumstance bonus to AC (the higher wins)', () => {
        const base = runesmith();
        const on = toggle(base, 'rune-ward', true);
        const withOther = { ...on, buffs: [...on.buffs, { id: 'x', name: 'Cover', bonus: 2, type: 'circumstance', selector: 'ac', source: 'effect:Cover' } as never] };
        expect(getAC(withOther, none)).toBe(getAC(base, none) + 2);
    });

    it('the panel offers the toggle with the AC and save rows', () => {
        const group = collectSituationalEffects(runesmith()).groups.find(g => g.toggle === 'rune-ward');
        expect(group?.on).toBe(false);
        expect(group?.effects.map(e => [e.selectors?.[0], e.value, e.bonusType])).toEqual([['ac', 1, 'circumstance'], ['saving-throw', 1, 'circumstance']]);
    });

    it('a character without the feat has no toggle and no bonus', () => {
        expect(collectSituationalEffects(build('Twitchy')).groups.some(g => g.toggle === 'rune-ward')).toBe(false);
    });
});
