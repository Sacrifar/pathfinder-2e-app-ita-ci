import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes, ancestries } from '../data';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { calculateSavingThrow } from './pf2e-math';
import { listOptionalRollModifiers } from './situationalEffects';
import { getItemRuleChoices } from './itemRuleChoices';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, ancestryId: human.id, level: 17, ...extra } as Character);
const gear = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear not found: ${name}`);
    return g;
};
const worn = (name: string, ruleChoices?: Record<string, string>, invested = true): EquippedItem =>
    ({ id: gear(name).id, name, bulk: 0, worn: true, invested, ruleChoices } as EquippedItem);

describe('Pharasmin Visor: the picked mode sets its sense', () => {
    const senses = (choice?: Record<string, string>, invested = true) =>
        recalculateCharacter(base({ equipment: [worn('Pharasmin Visor', choice, invested)] })).senses ?? [];
    it('pierce-the-night gives darkvision, reveal-the-unseen does not', () => {
        expect(senses({ pharasminVisor: 'pierce-the-night' })).toContain('darkvision');
        expect(senses({ pharasminVisor: 'reveal-the-unseen' })).not.toContain('darkvision');
        expect(senses()).not.toContain('darkvision');
    });
    it('the effect goes away when the visor is not invested', () => {
        expect(senses({ pharasminVisor: 'pierce-the-night' }, false)).not.toContain('darkvision');
    });
});

// The flag of a RollOption is its camelCased slug; the ':' of the Foundry option stays
const SEASON = 'shawlOfSeasons:changeOfSeasons';

describe('Shawl of Seasons: season pick and current-season toggle', () => {
    const run = (choice?: Record<string, string>, extra: Partial<Character> = {}, invested = true) =>
        recalculateCharacter(base({ equipment: [worn('Shawl of Seasons', choice, invested)], ...extra }));
    it('spring gives +5 feet Speed, the other seasons do not', () => {
        const none = run().speed.land;
        expect(run({ [SEASON]: 'spring' }).speed.land).toBe(none + 5);
        expect(run({ [SEASON]: 'summer' }).speed.land).toBe(none);
        expect(run({ [SEASON]: 'spring' }, {}, false).speed.land).toBe(none);
    });
    it('+1 Fortitude only with a season picked and the current-season toggle on', () => {
        const fort = (c: Character) => calculateSavingThrow(c, 'fortitude');
        const toggles = { activeToggles: ['shawl-of-seasons:current-season'] };
        const off = fort(run({ [SEASON]: 'winter' }));
        expect(fort(run({ [SEASON]: 'winter' }, toggles))).toBe(off + 1);
        expect(fort(run(undefined, toggles))).toBe(fort(run()));
    });
});

describe('Cloak of Waves & Clouds: the mode sets the movement Speed', () => {
    const speed = (choice?: Record<string, string>, invested = true) =>
        recalculateCharacter(base({ equipment: [worn('Cloak of Waves & Clouds', choice, invested)] })).speed;
    it('swim 60 or fly 40 according to the pick, nothing without it', () => {
        expect(speed({ cutAirAndSea: 'swim' }).swim).toBe(60);
        expect(speed({ cutAirAndSea: 'swim' }).fly).toBeUndefined();
        expect(speed({ cutAirAndSea: 'fly' }).fly).toBe(40);
        expect(speed({ cutAirAndSea: 'fly' }).swim).toBeUndefined();
        expect(speed().fly).toBeUndefined();
        expect(speed({ cutAirAndSea: 'fly' }, false).fly).toBeUndefined();
    });
});

describe('Nosoi Charm: the mode picks which skill gets the +2 item bonus', () => {
    const selectors = (choice?: Record<string, string>) =>
        listOptionalRollModifiers(recalculateCharacter(base({ equipment: [worn('Nosoi Charm', choice)] })))
            .filter(m => m.source === 'Nosoi Charm' && m.bonus === 2).flatMap(m => m.selectors);
    it('performance mode: Performance only; diplomacy mode: Diplomacy only; no pick: none', () => {
        expect(selectors({ nosoiCharm: 'performance' })).toEqual(['skill-performance']);
        expect(selectors({ nosoiCharm: 'diplomacy' })).toEqual(['skill-diplomacy']);
    });
    it('without a pick both are offered, each behind its mode condition (never always on)', () => {
        const mods = listOptionalRollModifiers(recalculateCharacter(base({ equipment: [worn('Nosoi Charm')] }))).filter(m => m.source === 'Nosoi Charm');
        expect(mods.length).toBe(2);
        expect(mods.every(m => (m.conditions ?? []).some(c => c.startsWith('nosoi-charm:')))).toBe(true);
    });
});

describe('Nosoi Charm (Greater): same mode as the base charm, with +3', () => {
    const mods = (choice?: Record<string, string>) =>
        listOptionalRollModifiers(recalculateCharacter(base({ equipment: [worn('Nosoi Charm (Greater)', choice)] })))
            .filter(m => m.source === 'Nosoi Charm (Greater)');
    it('performance mode: +3 Performance only; diplomacy mode: +3 Diplomacy only', () => {
        expect(mods({ nosoiCharmGreater: 'performance' }).filter(m => m.bonus === 3).flatMap(m => m.selectors)).toEqual(['skill-performance']);
        expect(mods({ nosoiCharmGreater: 'diplomacy' }).filter(m => m.bonus === 3).flatMap(m => m.selectors)).toEqual(['skill-diplomacy']);
    });
    it('without a pick both are offered, each behind its mode condition (never always on)', () => {
        const m = mods();
        expect(m.length).toBe(2);
        expect(m.every(x => x.bonus === 3 && (x.conditions ?? []).some(c => c.startsWith('nosoi-charm-greater:')))).toBe(true);
    });
});

describe('Chimera Flail: the head sets the extra damage', () => {
    const w = getWeapons().find(x => x.name === 'Chimera Flail')!;
    const mods = (choice?: Record<string, string>, toggles: string[] = []) => {
        const c = base({ equipment: [{ id: w.id, name: w.name, bulk: 1, wielded: { hands: 1 }, ruleChoices: choice } as EquippedItem], activeToggles: toggles });
        return getWeaponOptionalModifiers(c, w, undefined, undefined, 'k');
    };
    const HEAD = 'chimeraFlail:head';
    it('dragon head: +1 of the picked type (fire), only while the breath is unused (the weapon\'s own switch settles it: no confirmation; breath used, no piece)', () => {
        const m = mods({ [HEAD]: 'dragon', dragonHeadDamage: 'fire' });
        expect(m).toHaveLength(1);
        expect(m[0]).toMatchObject({ bonus: 1, damageType: 'fire', conditions: [] });
        expect(mods({ [HEAD]: 'dragon', dragonHeadDamage: 'fire' }, ['chimera-flail:bursting-breath-used'])).toHaveLength(0);
    });
    it('dragon head without a damage type: still no raw template as type', () => {
        const m = mods({ [HEAD]: 'dragon' });
        expect(m).toHaveLength(1);
        expect(m[0].damageType).toBeUndefined();
    });
    it('lion head: only lion modifiers; the "nor" options are the weapon\'s own switches, settled by them (only the target\'s condition is left to confirm)', () => {
        const m = mods({ [HEAD]: 'lion' });
        // Pouncing Whirl off: the +1 precision (nor Whirl / Whirl used) against an off-guard target is the only piece; the precision die waits for the Whirl switch
        expect(m).toHaveLength(1);
        expect(m.every(x => !(x.conditions ?? []).some(c => c.includes('goat') || c.includes('dragon')))).toBe(true);
        expect(m[0]).toMatchObject({ bonus: 1, conditions: ['target:condition:off-guard'] });
        // Whirl on: the die (1d4 precision) instead, the +1 (nor) is not offered; Whirl used on: neither
        const whirl = mods({ [HEAD]: 'lion' }, ['chimera-flail:pouncing-whirl']);
        expect(whirl).toHaveLength(1);
        expect(whirl[0]).toMatchObject({ dice: '1d4', conditions: ['target:condition:off-guard'] });
        expect(mods({ [HEAD]: 'lion' }, ['chimera-flail:pouncing-whirl-used'])).toHaveLength(0);
    });
    it('goat head: force dice only, each behind its own switch (Stride Half / Charging Horns)', () => {
        expect(mods({ [HEAD]: 'goat' })).toHaveLength(0);
        const stride = mods({ [HEAD]: 'goat' }, ['chimera-flail:stride-half']);
        expect(stride).toHaveLength(1);
        expect(stride[0]).toMatchObject({ dice: '1d4', diceType: 'force', conditions: [] });
        expect(mods({ [HEAD]: 'goat' }, ['chimera-flail:stride-half', 'chimera-flail:charging-horns-used'])).toHaveLength(0);
        const charge = mods({ [HEAD]: 'goat' }, ['chimera-flail:charging-horns']);
        expect(charge).toHaveLength(1);
        expect(charge[0]).toMatchObject({ dice: '1d6', diceType: 'force', conditions: [] });
    });
    it('without a pick every head-bound modifier keeps its head condition (never settled)', () => {
        const none = mods();
        expect(none.length).toBeGreaterThan(0);
        for (const m of none) expect((m.conditions ?? []).some(c => c.startsWith('chimera-flail:head:'))).toBe(true);
    });
    it('exposes the head and the dragon damage type as choices of the weapon', () => {
        const choices = getItemRuleChoices(w.rules);
        expect(choices.find(c => c.flag === HEAD)?.options).toEqual(['dragon', 'lion', 'goat']);
        expect(choices.find(c => c.flag === 'dragonHeadDamage')?.options).toContain('poison');
    });
});

describe("Chimera's Claw: the head sets the extra damage", () => {
    const w = getWeapons().find(x => x.name === "Chimera's Claw")!;
    const mods = (choice?: Record<string, string>) => {
        const c = base({ equipment: [{ id: w.id, name: w.name, bulk: 1, wielded: { hands: 1 }, ruleChoices: choice } as EquippedItem] });
        return getWeaponOptionalModifiers(c, w, undefined, undefined, 'k');
    };
    it('dragon head: +2 persistent poison as a reminder (never in the roll total, sf2-formule-weapon), no remaining condition', () => {
        const m = mods({ chimerasClaw: 'dragon-head' });
        expect(m).toHaveLength(1);
        expect(m[0]).toMatchObject({ bonus: 0 });
        expect(m[0].degreeNote).toContain('+2 persistent poison damage');
        expect(m[0].conditions).toEqual([]);
    });
    it('a weapon just added from the Weapons tab (not wielded) applies the picked head too', () => {
        const c = base({ equipment: [{ id: w.id, name: w.name, bulk: 1, ruleChoices: { chimerasClaw: 'dragon-head' } } as EquippedItem] });
        const picked = getWeaponOptionalModifiers(c, w, undefined, undefined, 'k');
        expect(picked).toHaveLength(1);
        expect(picked[0].conditions).toEqual([]);
        // without a pick the poison tick is still behind its "only if: Dragon Head" condition, never settled
        const none = base({ equipment: [{ id: w.id, name: w.name, bulk: 1 } as EquippedItem] });
        const unpicked = getWeaponOptionalModifiers(none, w, undefined, undefined, 'k');
        expect(unpicked).toHaveLength(1);
        expect((unpicked[0].conditions ?? []).length).toBeGreaterThan(0);
    });
    it('cat or goat head, or no pick: no poison modifier', () => {
        expect(mods({ chimerasClaw: 'cat-head' })).toHaveLength(0);
        expect(mods({ chimerasClaw: 'goat-head' })).toHaveLength(0);
    });
});
