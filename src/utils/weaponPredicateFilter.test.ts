import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { clearArmedModifiers } from './optionalRollStore';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { evaluateWeaponPredicate, filterConditionsForWeapon, type PredicateWeapon } from './weaponPredicateFilter';

afterEach(() => clearArmedModifiers());

const weapon = (name: string): LoadedWeapon => getWeapons().find(w => w.name === name)!;
const fist = (): LoadedWeapon => ({ ...weapon('Dagger'), name: 'Fist', group: 'brawling', category: 'unarmed', range: null, traits: ['agile', 'finesse', 'nonlethal', 'unarmed'], damage: '1d4', damageType: 'bludgeoning' });
const pw = (w: LoadedWeapon): PredicateWeapon => ({ name: w.name, group: w.group, category: w.category, baseItem: w.baseItem, traits: w.traits, range: w.range, damageType: w.damageType, hands: w.hands });

const runesmith = (): Character => {
    const feat = getFeats().find(f => f.name === 'Smithing Weapons')!;
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Runesmith')!.id, level: 3, feats: [{ featId: feat.rawId || feat.id, level: 1 }] } as unknown as Character);
    return recalculateCharacter(setSituationToggle(c, 'target-bears-rune', true));
};
const smithing = (c: Character, w: LoadedWeapon) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => m.source === 'Smithing Weapons');

describe('Smithing Weapons: only on hammer / knife / pick weapons', () => {
    it.each(['Warhammer', 'Dagger'])('%s gets the +1 fire tick, still bound to target-bears-rune', name => {
        const m = smithing(runesmith(), weapon(name));
        expect(m).toHaveLength(1);
        expect(m[0]).toMatchObject({ bonus: 1, damageType: 'fire' });
        // The weapon group is satisfied by the card itself: what is left to confirm is the target
        expect(m[0].conditions).toEqual(['target-bears-rune']);
        expect(m[0]).not.toHaveProperty('weaponPredicate');
    });

    it.each(['Longsword', 'Shortbow', 'Crossbow'])('%s gets no Smithing Weapons tick', name => {
        expect(smithing(runesmith(), weapon(name))).toEqual([]);
    });

    it('the Fist gets none', () => {
        expect(smithing(runesmith(), fist())).toEqual([]);
    });
});

describe('evaluateWeaponPredicate', () => {
    const longsword = pw(weapon('Longsword'));
    const bow = pw(weapon('Shortbow'));
    const dagger = pw(weapon('Dagger'));

    it('group, category, base / slug', () => {
        expect(evaluateWeaponPredicate('item:group:sword', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:group:hammer', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:category:martial', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:category:simple', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:slug:longsword', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:slug:fireball', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:base:longsword', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:base:scimitar', longsword)).toBe('fail');
        // A specific weapon shares the base of its standard weapon; a custom weapon without base is not decidable
        const aerekostes = getWeapons().find(w => w.name === 'Aerekostes');
        if (aerekostes) expect(evaluateWeaponPredicate('item:base:falcata', pw(aerekostes))).toBe('pass');
        expect(evaluateWeaponPredicate('item:base:scimitar', { ...longsword, name: 'My blade', baseItem: undefined })).toBe('unknown');
    });

    it('traits: the weapon trait list answers, runes may add the others', () => {
        expect(evaluateWeaponPredicate('item:trait:versatile-p', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:trait:agile', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:trait:agile', dagger)).toBe('pass');
        expect(evaluateWeaponPredicate('item:trait:fatal', bow)).toBe('fail');
        expect(evaluateWeaponPredicate('item:trait:deadly', bow)).toBe('pass');
        expect(evaluateWeaponPredicate('item:trait:fire', longsword)).toBe('unknown');
        expect(evaluateWeaponPredicate('item:trait:magical', longsword)).toBe('unknown');
        expect(evaluateWeaponPredicate('item:trait:some-unknown-trait', longsword)).toBe('unknown');
    });

    it('melee / ranged; a thrown weapon can be either', () => {
        expect(evaluateWeaponPredicate('item:melee', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:ranged', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:ranged', bow)).toBe('pass');
        expect(evaluateWeaponPredicate('item:melee', bow)).toBe('fail');
        expect(evaluateWeaponPredicate('item:melee', { ...dagger, traits: ['thrown-10'], range: 10 })).toBe('unknown');
        expect(evaluateWeaponPredicate('item:ranged', { ...dagger, traits: ['thrown-10'], range: 10 })).toBe('unknown');
    });

    it('hands, item type, damage type', () => {
        expect(evaluateWeaponPredicate('item:usage:hands:1', { ...longsword, hands: 1 })).toBe('pass');
        expect(evaluateWeaponPredicate('item:usage:hands:2', { ...longsword, hands: 1 })).toBe('fail');
        expect(evaluateWeaponPredicate('item:type:weapon', longsword)).toBe('pass');
        expect(evaluateWeaponPredicate('item:type:spell', longsword)).toBe('fail');
        expect(evaluateWeaponPredicate('item:damage:type:slashing', longsword)).toBe('pass');
        // The damage type of a Strike can change (versatile, runes): never ruled out
        expect(evaluateWeaponPredicate('item:damage:type:fire', longsword)).toBe('unknown');
    });

    it('combinators: or / not / and, with unknowns kept', () => {
        expect(evaluateWeaponPredicate(['target-bears-rune', { or: ['item:group:hammer', 'item:group:knife', 'item:group:pick'] }], longsword)).toBe('fail');
        expect(evaluateWeaponPredicate(['target-bears-rune', { or: ['item:group:hammer', 'item:group:knife', 'item:group:pick'] }], dagger)).toBe('unknown');
        expect(evaluateWeaponPredicate({ not: 'item:trait:agile' }, longsword)).toBe('pass');
        expect(evaluateWeaponPredicate({ not: 'item:trait:agile' }, dagger)).toBe('fail');
        expect(evaluateWeaponPredicate({ nor: ['item:group:sword', 'item:group:axe'] }, longsword)).toBe('fail');
        expect(evaluateWeaponPredicate({ and: ['item:melee', 'target:flat-footed'] }, longsword)).toBe('unknown');
        expect(evaluateWeaponPredicate({ and: ['item:ranged', 'target:flat-footed'] }, longsword)).toBe('fail');
        expect(evaluateWeaponPredicate({ gte: ['item:level', 3] }, longsword)).toBe('unknown');
        // Unresolved choices and non-item atoms are never decided here
        expect(evaluateWeaponPredicate('item:group:{item|flags.system.rulesSelections.group}', longsword)).toBe('unknown');
        expect(evaluateWeaponPredicate('self:effect:rage', longsword)).toBe('unknown');
    });
});

describe('filterConditionsForWeapon', () => {
    const mod = (weaponPredicate: unknown, conditions: string[]) => ({ id: 'x', conditions, weaponPredicate });

    it('a modifier without a predicate is untouched', () => {
        expect(filterConditionsForWeapon({ id: 'x', conditions: ['visual'] }, pw(weapon('Longsword')))).toEqual({ id: 'x', conditions: ['visual'] });
    });

    it('a condition the app cannot read stays visible', () => {
        const m = filterConditionsForWeapon(mod(['item:magical', 'item:melee'], ['item:magical', 'item:melee']), pw(weapon('Longsword')));
        expect(m?.conditions).toEqual(['item:magical']);
        const noWeaponCondition = filterConditionsForWeapon(mod('item:trait:fire', ['item:trait:fire']), pw(weapon('Longsword')));
        expect(noWeaponCondition?.conditions).toEqual(['item:trait:fire']);
    });

    it('a rule that the weapon rules out is dropped', () => {
        expect(filterConditionsForWeapon(mod('item:group:bow', ['item:group:bow']), pw(weapon('Longsword')))).toBeNull();
        expect(filterConditionsForWeapon(mod('item:group:bow', ['item:group:bow']), pw(weapon('Shortbow')))?.conditions).toEqual([]);
    });

    // The finishers' rules: `item:melee` OR (feat:flying-blade, item:thrown, target:range-increment:1). The rule's atoms are flattened into the tick's conditions;
    // the weapon decides which alternative it takes, and the atoms of the other one are no condition of this Strike
    describe('an `or` of alternatives: only the atoms of the alternative the weapon takes stay', () => {
        const FIRST = 'target:range-increment:1';
        const finisherRule = ['lethal-result:critical-success', { or: ['item:melee', { and: ['feat:flying-blade', 'item:thrown', FIRST] }] }, { or: ['item:trait:agile', 'item:trait:finesse'] }];
        const conditions = ['lethal-result:critical-success', FIRST];

        it('a melee weapon takes `item:melee`: the first increment is no condition', () => {
            expect(filterConditionsForWeapon(mod(finisherRule, conditions), pw(weapon('Rapier')))?.conditions).toEqual(['lethal-result:critical-success']);
        });

        it('the thrown Strike of a melee weapon takes the other alternative: the first increment stays', () => {
            const thrown = { ...pw(weapon('Dagger')), range: 10, thrownUse: true };
            expect(filterConditionsForWeapon(mod(finisherRule, conditions), thrown)?.conditions).toEqual(['lethal-result:critical-success', FIRST]);
        });

        it('a ranged thrown weapon (dart): the first increment stays; a condition that is not in the predicate is never dropped', () => {
            expect(filterConditionsForWeapon(mod(finisherRule, [...conditions, 'not:target:trait:fungus']), pw(weapon('Dart')))?.conditions).toEqual(['lethal-result:critical-success', FIRST, 'not:target:trait:fungus']);
        });

        it('an `or` no alternative of which the weapon settles keeps the atoms of the alternatives not ruled out', () => {
            const rule = [{ or: ['item:group:bow', { and: ['feat:x', 'item:melee', 'self:a'] }] }];
            expect(filterConditionsForWeapon(mod(rule, ['self:a']), pw(weapon('Longsword')))?.conditions).toEqual(['self:a']);
            expect(filterConditionsForWeapon(mod(rule, ['self:a']), pw(weapon('Shortbow')))?.conditions).toEqual([]);
        });
    });
});

describe('feats bound to a kind of weapon, on the weapon cards', () => {
    const withFeat = (name: string): Character => {
        const f = getFeats().find(x => x.name === name)!;
        let c = recalculateCharacter({ ...createEmptyCharacter(), level: 20, feats: [{ featId: f.rawId || f.id, level: 1 }] } as unknown as Character);
        for (const g of collectSituationalEffects(c).groups) c = setSituationToggle(c, g.toggle, true);
        return recalculateCharacter(c);
    };
    const offered = (c: Character, source: string, w: LoadedWeapon) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').some(m => m.source === source);

    it('Fatal Shot (bow / crossbow): on bows and crossbows only', () => {
        const c = withFeat('Fatal Shot');
        expect(offered(c, 'Fatal Shot', weapon('Shortbow'))).toBe(true);
        expect(offered(c, 'Fatal Shot', weapon('Crossbow'))).toBe(true);
        expect(offered(c, 'Fatal Shot', weapon('Warhammer'))).toBe(false);
        expect(offered(c, 'Fatal Shot', fist())).toBe(false);
    });

    it('Bullet Split (firearm / crossbow): a bow is not offered it', () => {
        const c = withFeat('Bullet Split');
        expect(offered(c, 'Bullet Split', weapon('Crossbow'))).toBe(true);
        expect(offered(c, 'Bullet Split', weapon('Shortbow'))).toBe(false);
    });

    it('item:melee: a melee weapon, not a bow (Enlarged Chassis)', () => {
        const c = withFeat('Enlarged Chassis');
        expect(offered(c, 'Enlarged Chassis', weapon('Longsword'))).toBe(true);
        expect(offered(c, 'Enlarged Chassis', weapon('Shortbow'))).toBe(false);
    });

    it('item:category:unarmed: the Fist, not a sword (Electrogenesis)', () => {
        const c = withFeat('Electrogenesis');
        expect(offered(c, 'Electrogenesis', fist())).toBe(true);
        expect(offered(c, 'Electrogenesis', weapon('Longsword'))).toBe(false);
    });

    it('a condition the app cannot read stays visible, one it can read rules the weapon out (Scalpel point: Devise a Stratagem; damage type)', () => {
        const c = withFeat("Scalpel's Point");
        for (const n of ['Longsword', 'Shortbow']) expect(offered(c, "Scalpel's Point", weapon(n))).toBe(true);
        // QA giro F, riga 8: «piercing or slashing damage» e' scritto nel talento: un'arma solo contundente (Warhammer, il Pugno) non lo prende
        expect(offered(c, "Scalpel's Point", weapon('Warhammer'))).toBe(false);
        expect(offered(c, "Scalpel's Point", fist())).toBe(false);
    });
});
