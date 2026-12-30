import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getSpells, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { applyArmedToFormula, armedStrikeDamage, clearArmedModifiers, setArmedModifier, subscribeConsumedModifiers } from './optionalRollStore';
import { persistentStrikeButtons, withoutPersistentRolls } from './persistentStrikeRolls';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { weaponCriticalDamage } from './weaponCriticalDamage';
import {
    getSpellstrikeOptions, getSpellstrikeSpellDamage, isSpellstrikeCastTime, parseSpellstrikeDamage,
    setSelectedSpellstrike, setSpellstrikeCharged, spellstrikeOptionKey, getSpellstrikeStrikeModifiers,
    getOverwhelmingResistanceIgnored, getSpellstrikeRechargeSources, canSpellstrikeWithWeapon,
    spendSpellstrike, resetSpellstrikeOnRest, setDoubleSpellstrikeArmed, setDoubleSpellstrikeUsed, isSpellstrikeCharged,
    getMagusSpellDC, getMagusSpellstrikeDC, getSpellstrikeSelections,
} from './magusSpellstrikeStrike';

const spell = (n: string) => getSpells().find(s => s.name === n)!;
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;

function magus(level = 5): Character {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level } as Character);
    const sc = base.spellcasting!;
    return {
        ...base,
        spellcasting: {
            ...sc,
            knownSpells: [spell('Ray of Frost').id, spell('Electric Arc').id, spell('Fear').id],
            spellcastingType: 'prepared',
            preparedSlots: { 0: [{ spellId: spell('Ray of Frost').id }, { spellId: spell('Electric Arc').id }],
                1: [{ spellId: spell('Fear').id }, { spellId: spell('Force Barrage').id }], 2: [{ spellId: spell('Acid Arrow').id, expended: true }, { spellId: spell('Dehydrate').id }], 3: [{ spellId: spell('Fireball').id }] },
        },
    };
}

describe('Spellstrike spell selection', () => {
    it('L4.1 distingue la Dedizione anche a parità di nome e grado e spende solo la fonte scelta', () => {
        const pg = magus(8);
        const sc = pg.spellcasting!;
        const fear = spell('Fear').id;
        const entry = {
            archetype: 'Wizard Archetype', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared',
            keyAbility: 'int', proficiency: 'trained', cantrips: 2, knownSpells: [fear, spell('Daze').id],
            spellSlots: { 1: { max: 1, used: 0 }, 2: { max: 1, used: 0 } },
        } as const;
        const c: Character = { ...pg, spellcasting: { ...sc, archetypeEntries: [{ ...entry, knownSpells: [...entry.knownSpells] }] } };
        const options = getSpellstrikeOptions(c);
        expect(options.filter(o => o.spellId === fear && o.rank === 1)).toHaveLength(2);
        const opt = options.find(o => o.source === 'wizard' && o.spellId === fear)!;
        const spent = spendSpellstrike(setSelectedSpellstrike(c, opt.key));
        expect(spent.spellcasting!.preparedSlots).toEqual(sc.preparedSlots);
        expect(spent.spellcasting!.archetypeEntries![0].spellSlots[1].used).toBe(1);
        expect(getSpellstrikeOptions(spent).some(o => o.key === opt.key)).toBe(false);
        const cantrip = options.find(o => o.spell.name === 'Daze')!;
        expect(cantrip.rank).toBe(4);
        expect(spendSpellstrike(setSelectedSpellstrike(c, cantrip.key)).spellcasting).toBe(c.spellcasting);
        const first = { ...c.spellcasting!.archetypeEntries![0], spellRanks: { [fear]: 2 } };
        const moved = { ...pg, spellcasting: { ...sc, archetypeEntry: first } };
        expect(getSpellstrikeOptions(moved).find(o => o.source && o.spellId === fear)?.rank).toBe(2);
    });
    it('parses cast times', () => {
        expect(['1', '2', '1 or 2', '1 to 3', '2 or 3'].map(isSpellstrikeCastTime)).toEqual([true, true, true, true, true]);
        expect(['3', 'reaction', '10 minutes', '2 to 2 rounds', '3 or 4', undefined].map(isSpellstrikeCastTime)).toEqual([false, false, false, false, false, false]);
    });

    it('offers attack-roll or save spells of 1-2 actions: cantrips and unexpended prepared slots', () => {
        const names = getSpellstrikeOptions(magus()).map(o => `${o.spell.name}@${o.rank}`);
        expect(names).toContain('Ray of Frost@3');
        expect(names).toContain('Electric Arc@3');
        expect(names).toContain('Fireball@3');
        // no attack roll nor save
        expect(names.some(n => n.startsWith('Force Barrage'))).toBe(false);
        // expended slot excluded
        expect(names.some(n => n.startsWith('Acid Arrow'))).toBe(false);
    });
});

describe('Spellstrike damage', () => {
    it('heightens a slot spell and auto-heightens a cantrip', () => {
        expect(getSpellstrikeSpellDamage(spell('Fireball'), 3, 5)).toBe('6d6 fire');
        expect(getSpellstrikeSpellDamage(spell('Fireball'), 4, 7)).toBe('8d6 fire');
        expect(getSpellstrikeSpellDamage(spell('Ray of Frost'), 3, 5)).toBe('4d4 cold');
    });
    it('splits typed parts and drops persistent damage', () => {
        expect(parseSpellstrikeDamage('1d6 fire + 1d4 sonic')).toEqual([{ formula: '1d6', damageType: 'fire' }, { formula: '1d4', damageType: 'sonic' }]);
        expect(parseSpellstrikeDamage('2d6 fire + 1d4 persistent fire').length).toBe(1);
        expect(parseSpellstrikeDamage(null)).toEqual([]);
    });
});

describe('Spellstrike on the weapon Strike', () => {
    afterEach(() => clearArmedModifiers());
    function select(name: string, rank: number) {
        const c = magus(2 * rank - 1);
        const id = spell(name).id;
        return setSelectedSpellstrike({ ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { [rank]: [{ spellId: id }] } } }, spellstrikeOptionKey(id, rank));
    }

    it('Colpo Magico conserva la condizione dei persistenti su un colpo a segno anche sui moltiplicatori', () => {
        const comet = persistentStrikeButtons(getSpellstrikeStrikeModifiers(select('Comet Charge', 7), false));
        expect(comet.map(b => b.multiply?.factor)).toEqual([undefined, 2, 3]);
        for (const b of comet) {
            expect(b.formula).toBe('4d6');
            expect(b.trigger).toBe('hit');
            expect(b.requirement?.it).toContain('Cometa');
        }
        const grasp = persistentStrikeButtons(getSpellstrikeStrikeModifiers(select('Shocking Grasp', 2), false));
        expect(grasp.map(b => b.multiply?.factor)).toEqual([undefined]);
        for (const b of grasp) {
            expect(b.formula).toBe('1d4+1');
            expect(b.requirement?.it).toContain('metallo');
            expect(b.requirement?.en).toContain('metal');
        }
    });

    it('Disidratare spende una carica e uno slot senza aggiungere dadi al Colpo', () => {
        let c = select('Dehydrate', 3);
        const all = getWeaponOptionalModifiers(c, longsword(), undefined, undefined, 'k');
        expect(persistentStrikeButtons(all)).toMatchObject([{ formula: '4d6', damageType: 'fire', kind: 'base' }]);
        const tick = withoutPersistentRolls(all).find(m => m.spends === 'spellstrike')!;
        setArmedModifier(tick, true);
        const off = subscribeConsumedModifiers(used => { if (used.includes(tick)) c = spendSpellstrike(c); });
        try {
            const hit = armedStrikeDamage('damage', '1d8', [], 'k', 3, () => true, true, 'slashing');
            expect(hit).toMatchObject({ formula: '1d8', spellDamage: [] });
            expect(isSpellstrikeCharged(c)).toBe(false);
            expect(c.spellcasting!.preparedSlots![3][0]?.expended).toBe(true);
            expect(getSpellstrikeStrikeModifiers(c, false)).toEqual([]);
            expect(persistentStrikeButtons(all.filter(m => !m.spends))).toHaveLength(1);
        } finally { off(); }
    });

    for (const [name, rank, direct, rolls] of [
        ['Acid Splash', 5, '3d6', ['2 splash', '3 criticalOnly']],
        ['Exploding Earth', 4, '6d6', ['2d6 splash']],
        ['Teeth to Terror', 5, '4d4', ['2d4 base']],
        ['Sticky Fire', 4, '2d8', ['2d8 base', '2d8 critical', '2d8 triple']],
    ] as const) {
        it(`${name} separa i tiri del Colpo al grado ${rank}`, () => {
            const all = getWeaponOptionalModifiers(select(name, rank), longsword(), undefined, undefined, 'k');
            expect(withoutPersistentRolls(all).filter(m => m.spends)).toMatchObject([{ dice: direct }]);
            expect(persistentStrikeButtons(all).map(b => b.formula + ' ' + (b.splash ? 'splash' : b.kind))).toEqual(rolls);
        });
    }
    const mods = (c: Character) => getWeaponOptionalModifiers(c, longsword(), undefined, undefined, 'k').filter(m => m.id.includes('magus:spellstrike'));

    it('has no modifier before a spell is chosen, when spent, or for a non-Magus', () => {
        const c = magus();
        expect(mods(c)).toEqual([]);
        const chosen = setSelectedSpellstrike(c, spellstrikeOptionKey(spell('Ray of Frost').id, 3));
        expect(mods(chosen).length).toBe(1);
        expect(mods(setSpellstrikeCharged(chosen, false))).toEqual([]);
        expect(getSpellstrikeStrikeModifiers({ ...chosen, classId: classes.find(x => x.name === 'Fighter')!.id }, false)).toEqual([]);
    });

    it('attack-roll spell: dice are doubled by a critical hit', () => {
        const c = setSelectedSpellstrike(magus(), spellstrikeOptionKey(spell('Ray of Frost').id, 3));
        const [m] = mods(c);
        expect(m.dice).toBe('4d4');
        expect(m.undoubled).toBe(false);
        setArmedModifier(m, true);
        const crit = applyArmedToFormula('damage', '1d8+3', [], 'k', true);
        // i dadi del Colpo Incantato attack-roll fanno parte del danno: tirati una volta, ×2 sul totale
        const roll = weaponCriticalDamage({ formula: crit.formula, criticalExtra: crit.criticalExtra });
        expect(roll.rollFormula).toBe('1d8+3+4d4');
        expect(roll.plan.undoubledDice).toBe(0);
    });

    it('save spell: dice are not doubled on a critical hit, and carry the save and DC', () => {
        const c = setSelectedSpellstrike(magus(), spellstrikeOptionKey(spell('Fireball').id, 3));
        const [m] = mods(c);
        expect(m.dice).toBe('6d6');
        expect(m.undoubled).toBe(true);
        expect(m.source).toMatch(/fire, basic Reflex DC \d+/);
        expect(m.sourceIt).toMatch(/Riflessi base CD \d+/);
        setArmedModifier(m, true);
        const crit = applyArmedToFormula('damage', '1d8+3', [], 'k', true);
        const roll = weaponCriticalDamage({ formula: crit.formula, criticalExtra: crit.criticalExtra });
        expect(roll.rollFormula).toBe('1d8+3+6d6');
        expect(roll.plan.undoubledDice).toBe(1);
        setArmedModifier(m, true);
        const hit = applyArmedToFormula('damage', '1d8+3', [], 'k', false);
        expect(hit.formula).toBe('1d8+3+6d6');
    });

    it('consuming the dice notifies listeners', () => {
        const c = setSelectedSpellstrike(magus(), spellstrikeOptionKey(spell('Ray of Frost').id, 3));
        const seen: string[] = [];
        const off = subscribeConsumedModifiers(u => seen.push(...u.map(m => m.id)));
        setArmedModifier(mods(c)[0], true);
        applyArmedToFormula('damage', '1d8', [], 'k');
        off();
        expect(seen.length).toBe(1);
    });
});


describe('Spellstrike slot use and Double Spellstrike', () => {
    it('L4.1 riserva il primo slot anche nel menu del secondo incantesimo e ricontrolla alla spesa', () => {
        const c = magus(20);
        const fear = spell('Fear').id;
        const thunder = spell('Thunderstrike').id;
        const key = (id: string) => spellstrikeOptionKey(id, 1, 'wizard');
        const first = (used: number) => setSelectedSpellstrike(setDoubleSpellstrikeArmed({
            ...c, spellcasting: { ...c.spellcasting!, archetypeEntry: {
                archetype: 'Wizard Archetype', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared',
                keyAbility: 'int', proficiency: 'trained', cantrips: 2, knownSpells: [fear, thunder, spell('Daze').id],
                spellSlots: { 1: { max: 2, used } },
            } },
        }, true), key(fear));
        const menu = getSpellstrikeOptions(first(1), true).map(o => o.key);
        expect.soft(menu).not.toContain(key(fear));
        expect.soft(menu).not.toContain(key(thunder));
        expect(menu).toContain(spellstrikeOptionKey(fear, 1));
        expect(menu).toContain(spellstrikeOptionKey(spell('Daze').id, 10, 'wizard'));
        for (const id of [fear, thunder]) {
            const stale = setSelectedSpellstrike(first(1), key(id), true);
            expect.soft(getSpellstrikeSelections(stale)).toHaveLength(1);
            expect.soft(spendSpellstrike(stale).magusSpellstrike?.doubleUsed).toBeFalsy();
            const valid = setSelectedSpellstrike(first(0), key(id), true);
            expect(getSpellstrikeSelections(valid)).toHaveLength(2);
            expect(spendSpellstrike(valid).spellcasting?.archetypeEntry?.spellSlots[1].used).toBe(2);
        }
        const different = spendSpellstrike(setSelectedSpellstrike(first(1), spellstrikeOptionKey(fear, 1), true));
        expect(different.spellcasting?.preparedSlots?.[1][0].expended).toBe(true);
        expect(different.spellcasting?.archetypeEntry?.spellSlots[1].used).toBe(2);
    });

    it('una preparazione del Magus non basta per lanciare due volte la stessa formula', () => {
        const key = spellstrikeOptionKey(spell('Fireball').id, 3);
        const first = setSelectedSpellstrike(setDoubleSpellstrikeArmed(magus(19), true), key);
        expect(getSpellstrikeSelections(setSelectedSpellstrike(first, key, true))).toHaveLength(1);
    });

    it('una preparazione salvata come slug si spende e vale un solo lancio anche accanto a un ID', () => {
        const c = magus(19);
        const id = spell('Fireball').id;
        const key = spellstrikeOptionKey(id, 3);
        for (const ids of [['fireball'], ['fireball', id]]) {
            const preparedSlots = { 3: ids.map(spellId => ({ spellId })) };
            const pg = setDoubleSpellstrikeArmed({ ...c, spellcasting: { ...c.spellcasting!, preparedSlots } }, true);
            const both = setSelectedSpellstrike(setSelectedSpellstrike(pg, key), key, true);
            expect.soft(getSpellstrikeStrikeModifiers(both, false)).toHaveLength(ids.length);
            expect.soft(spendSpellstrike(both).spellcasting?.preparedSlots?.[3].map(s => s.expended)).toEqual(ids.map(() => true));
        }
    });

    it('spending the Spellstrike expends the prepared slot, not a cantrip', () => {
        const slot = spendSpellstrike(setSelectedSpellstrike(magus(), spellstrikeOptionKey(spell('Fireball').id, 3)));
        expect(isSpellstrikeCharged(slot)).toBe(false);
        expect(slot.spellcasting!.preparedSlots![3][0].expended).toBe(true);
        const cantrip = spendSpellstrike(setSelectedSpellstrike(magus(), spellstrikeOptionKey(spell('Ray of Frost').id, 3)));
        expect(isSpellstrikeCharged(cantrip)).toBe(false);
        expect(cantrip.spellcasting!.preparedSlots).toEqual(magus().spellcasting!.preparedSlots);
    });

    it('Double Spellstrike (level 19): two spells, combined rank <= 10, once per day', () => {
        const base = (): Character => {
            const c = magus(19);
            return { ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 5: [{ spellId: spell('Fireball').id }], 4: [{ spellId: spell('Fireball').id }] } } };
        };
        const pick = (c: Character, rank: number, second = false) => setSelectedSpellstrike(c, spellstrikeOptionKey(spell('Fireball').id, rank), second);
        const mods = (c: Character) => getSpellstrikeStrikeModifiers(c, false);
        // not armed: only the first spell
        let c = pick(pick(base(), 5), 4, true);
        expect(mods(c).length).toBe(1);
        c = setDoubleSpellstrikeArmed(c, true);
        expect(mods(c).length).toBe(2);
        expect(new Set(mods(c).map(m => m.id)).size).toBe(2);
        // combined rank 5 + 6 > 10: only the first
        expect(mods(pick(c, 6, true)).length).toBe(1);
        // before level 19 it cannot be armed
        expect(getSpellstrikeStrikeModifiers(setDoubleSpellstrikeArmed(pick(pick(magus(5), 3), 3, true), true), false).length).toBe(1);
        // using it marks the daily use and disarms
        const spent = spendSpellstrike(c);
        expect(spent.magusSpellstrike).toMatchObject({ isCharged: false, doubleUsed: true, doubleActive: false });
        expect(setDoubleSpellstrikeUsed(spent, false).magusSpellstrike?.doubleUsed).toBe(false);
        expect(spent.spellcasting!.preparedSlots![5][0].expended).toBe(true);
        expect(spent.spellcasting!.preparedSlots![4][0].expended).toBe(true);
        // long rest: recharged and Double Spellstrike available again
        const rested = resetSpellstrikeOnRest(spent);
        expect(rested.magusSpellstrike).toMatchObject({ isCharged: true, doubleUsed: false, doubleActive: false });
        const noState = magus(5);
        expect(resetSpellstrikeOnRest(noState)).toBe(noState);
    });

    it('Volatile Spark: ranged Spellstrike only with a firearm', () => {
        const c = { ...magus(5), classSpecializationId: 'study_volatile-spark' } as Character;
        expect(canSpellstrikeWithWeapon(c, true, true)).toBe(true);
        expect(canSpellstrikeWithWeapon(c, true, false)).toBe(false);
        expect(canSpellstrikeWithWeapon(magus(5), true, true)).toBe(false);
        expect(canSpellstrikeWithWeapon(magus(5), false)).toBe(true);
    });

    it('Overwhelming Spellstrike ignores resistance equal to level for elemental types, noted on the modifier', () => {
        const base = magus(12);
        const feat = { featId: 'overwhelming-spellstrike' } as never;
        const c = { ...base, feats: [...(base.feats ?? []), feat] } as Character;
        expect(getOverwhelmingResistanceIgnored(c, ['fire'])).toBe(12);
        expect(getOverwhelmingResistanceIgnored(c, ['force'])).toBe(0);
        expect(getOverwhelmingResistanceIgnored(base, ['fire'])).toBe(0);
    });

    it('lists the feats that recharge the Spellstrike', () => {
        const base = magus(12);
        const c = { ...base, feats: [...(base.feats ?? []), { featId: '8uyo7y5zqRUT1kbt' }, { featId: 'spell-retaliation' }] } as unknown as Character;
        expect(getSpellstrikeRechargeSources(c).map(x => x.id)).toEqual(['recharging-flurry', 'spell-retaliation']);
        expect(getSpellstrikeRechargeSources(base)).toEqual([]);
    });
});

describe('Spellstrike spell DC and conditions', () => {
    const withConditions = (conditions: { id: string; value?: number }[]) => ({ ...magus(), conditions });
    const baseDC = () => getMagusSpellDC(magus())!;

    it('Frightened 2 lowers the Spellstrike DC by 2; Clumsy 2 leaves it unchanged', () => {
        expect(getMagusSpellstrikeDC(withConditions([{ id: 'frightened', value: 2 }]))).toBe(baseDC() - 2);
        expect(getMagusSpellstrikeDC(withConditions([{ id: 'clumsy', value: 2 }]))).toBe(baseDC());
    });

    it('Stupefied 1 lowers the Intelligence DC by 1; Frightened 2 + Stupefied 1 gives -2 (worst status penalty)', () => {
        expect(getMagusSpellstrikeDC(withConditions([{ id: 'stupefied', value: 1 }]))).toBe(baseDC() - 1);
        expect(getMagusSpellstrikeDC(withConditions([{ id: 'frightened', value: 2 }, { id: 'stupefied', value: 1 }]))).toBe(baseDC() - 2);
    });

    it('getMagusSpellDC (also the Eidolon DC) ignores the Summoner\'s conditions', () => {
        expect(getMagusSpellDC(withConditions([{ id: 'frightened', value: 2 }]))).toBe(baseDC());
        expect(getMagusSpellDC(withConditions([{ id: 'stupefied', value: 1 }]))).toBe(baseDC());
    });

    it('the DC shown on the Spellstrike modifier follows the conditions', () => {
        const c = setSelectedSpellstrike({ ...withConditions([{ id: 'frightened', value: 2 }]) }, spellstrikeOptionKey(spell('Fireball').id, 3));
        expect(getSpellstrikeSelections(c)[0].dc).toBe(baseDC() - 2);
    });
});

describe('Spellstrike manual charge toggle', () => {
    it('setSpellstrikeCharged flips the state both ways', () => {
        const c = createEmptyCharacter();
        expect(isSpellstrikeCharged(c)).toBe(true);
        const spent = setSpellstrikeCharged(c, false);
        expect(isSpellstrikeCharged(spent)).toBe(false);
        expect(isSpellstrikeCharged(setSpellstrikeCharged(spent, true))).toBe(true);
    });
});
