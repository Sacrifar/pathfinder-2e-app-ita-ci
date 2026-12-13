/**
 * Le spunte armate di una finestra d'arma con due Colpi (mischia e lanciato): `syncWeaponScope` le tiene contro l'elenco mostrato ORA,
 * `startingStrikeTicks` da' l'elenco del Colpo da cui la finestra parte (quello contro cui si sincronizza all'apertura).
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { OptionalRollModifier } from './situationalEffects';
import type { WeaponRollData } from '../types/dice';
import { beginWeaponWindow, clearArmedModifiers, getArmedForScope, getArmedModifiers, markAutoArmed, scopedModifierId, setArmedModifier, syncWeaponScope, wasAutoArmed } from './optionalRollStore';
import { pickStrikeView, resolveWeaponStrike, startingStrikeTicks } from './thrownStrike';
import { DEFAULT_RANGE_RULES } from './weaponRange';

const tick = (scope: string | null, id: string, bonus = 1): OptionalRollModifier => ({
    id: scope ? scopedModifierId(scope, id) : id, name: id, bonus, bonusType: 'circumstance', selectors: ['attack'], conditions: [], source: id,
});
const ids = () => getArmedModifiers().map(m => m.id).sort();

afterEach(() => clearArmedModifiers());

describe('syncWeaponScope: le spunte armate di UN\'arma contro l\'elenco che la finestra mostra', () => {
    it('disarma le spunte dello scope che l\'elenco non ha, tiene quelle che ha (con l\'oggetto dell\'elenco, intero)', () => {
        const kept = tick('a', 'kept'); const gone = tick('a', 'gone');
        setArmedModifier(kept, true); setArmedModifier(gone, true);
        const fresh = { ...kept, bonus: 5 };
        syncWeaponScope('a', [fresh]);
        expect(ids()).toEqual([kept.id]);
        expect(getArmedModifiers()[0]).toBe(fresh);
    });

    it('lascia stare le spunte di un altro scope (un\'altra arma) e quelle senza scope (pannello situazionale)', () => {
        const other = tick('b', 'x'); const general = tick(null, 'general'); const mine = tick('a', 'y');
        [other, general, mine].forEach(m => setArmedModifier(m, true));
        syncWeaponScope('a', []);
        expect(ids()).toEqual([general.id, other.id].sort());
        expect(getArmedForScope('a').map(m => m.id)).toEqual([general.id]);
    });

    it('senza scope non fa nulla; con un elenco uguale non cambia lo stato', () => {
        const mine = tick('a', 'y');
        setArmedModifier(mine, true);
        syncWeaponScope(undefined, []);
        expect(ids()).toEqual([mine.id]);
        syncWeaponScope('a', [mine]);
        expect(getArmedModifiers()[0]).toBe(mine);
    });

    it('NON azzera il registro delle spunte «armate da sole» (lo fa solo l\'apertura della finestra, beginWeaponWindow)', () => {
        const auto = tick('a', 'auto');
        setArmedModifier(auto, true);
        markAutoArmed(auto.id);
        syncWeaponScope('a', [auto]);
        expect(wasAutoArmed(auto.id)).toBe(true);
        beginWeaponWindow('a', [auto]);
        expect(wasAutoArmed(auto.id)).toBe(false);
    });
});

describe('le spunte che leggono target:range-increment:1 seguono l\'incremento scelto (Flying Blade, Final Shot, Point Blank Stance)', () => {
    const cond = (id: string, conditions: string[]): OptionalRollModifier => ({ ...tick('k', id), conditions });
    const a = cond('a', ['target:range-increment:1', 'x']); const b = cond('b', ['target:range-increment:1']); const c = cond('c', []);
    const bow = (over: Partial<WeaponRollData> = {}): WeaponRollData => ({
        weaponId: 'bow', scopeKey: 'k', weaponName: 'Bow', damage: '1d8', damageType: 'piercing', attackBonus: 9, isTwoHanded: false, isAgile: false, isRanged: true,
        range: { incrementFt: 60, rules: DEFAULT_RANGE_RULES }, optionalModifiers: [a, b, c], ...over,
    });
    const conditionsAt = (w: WeaponRollData, n: number) => resolveWeaponStrike(w, n).optionalModifiers?.map(m => [m.id.split('|')[1], m.conditions]);

    it('incremento 1: la condizione e\' soddisfatta e sparisce dal testo (le altre restano); oltre il 1°: la spunta non c\'e\'', () => {
        expect(conditionsAt(bow(), 1)).toEqual([['a', ['x']], ['b', []], ['c', []]]);
        expect(conditionsAt(bow(), 2)).toEqual([['c', []]]);
        expect(conditionsAt(bow(), 6)).toEqual([['c', []]]);
    });

    it('i dati risolti (il tiro li conserva) tornano all\'elenco intero: 3 → 1 rida\' le spunte', () => {
        const at3 = resolveWeaponStrike(bow(), 3);
        expect(at3.optionalModifiers).toHaveLength(1);
        expect(resolveWeaponStrike(at3, 1)).toEqual(resolveWeaponStrike(bow(), 1));
        expect(pickStrikeView(resolveWeaponStrike(at3, 0)).optionalModifiers).toEqual([a, b, c]);
        expect(resolveWeaponStrike(resolveWeaponStrike(bow(), 3), 3)).toEqual(at3);
    });

    it('un\'arma senza dati di gittata o la mischia (incremento 0) non cambia; il Colpo lanciato ha lo stesso filtro', () => {
        const noRange = bow({ range: undefined });
        expect(resolveWeaponStrike(noRange, 3)).toBe(noRange);
        const melee = bow({ isRanged: false, optionalModifiers: [c], range: { incrementFt: 20, rules: DEFAULT_RANGE_RULES, canMelee: true }, thrown: { attackBonus: 5, damage: '1d6', isRanged: true, optionalModifiers: [a, b, c] } });
        expect(resolveWeaponStrike(melee, 0).optionalModifiers).toEqual([c]);
        expect(conditionsAt(melee, 1)).toEqual([['a', ['x']], ['b', []], ['c', []]]);
        expect(conditionsAt(melee, 4)).toEqual([['c', []]]);
        expect(resolveWeaponStrike(resolveWeaponStrike(melee, 4), 0).optionalModifiers).toEqual([c]);
    });

    it('startingStrikeTicks: all\'apertura una spunta armata che non e\' piu\' mostrata (oltre il 1°) non c\'e\' piu\' da disarmare: parte dall\'incremento di partenza', () => {
        expect(startingStrikeTicks(bow()).map(m => m.id.split('|')[1])).toEqual(['a', 'b', 'c']);
    });
});

describe('startingStrikeTicks: l\'elenco del Colpo da cui parte la finestra', () => {
    const meleeTick = tick('k', 'melee'); const thrownTick = tick('k', 'thrown');
    const data = (over: Partial<WeaponRollData> = {}): WeaponRollData => ({
        weaponId: 'h', scopeKey: 'k', weaponName: 'H', damage: '1d6', damageType: 'bludgeoning', attackBonus: 9, isTwoHanded: false, isAgile: false, isRanged: false,
        optionalModifiers: [meleeTick], ...over,
    });

    it('un\'arma da mischia lanciabile parte in mischia: l\'elenco di mischia, non quello del lanciato', () => {
        const w = data({ range: { incrementFt: 20, rules: DEFAULT_RANGE_RULES, canMelee: true }, thrown: { attackBonus: 5, damage: '1d6', isRanged: true, optionalModifiers: [thrownTick] } });
        expect(startingStrikeTicks(w)).toEqual([meleeTick]);
    });

    it('un\'arma a distanza o senza il Colpo lanciato: il proprio elenco; senza elenco, vuoto', () => {
        expect(startingStrikeTicks(data({ range: { incrementFt: 60, rules: DEFAULT_RANGE_RULES }, isRanged: true }))).toEqual([meleeTick]);
        expect(startingStrikeTicks(data())).toEqual([meleeTick]);
        expect(startingStrikeTicks(data({ optionalModifiers: undefined }))).toEqual([]);
    });

    it('apertura: una spunta armata nel lanciato di una finestra precedente viene disarmata (beginWeaponWindow contro l\'elenco di partenza)', () => {
        const w = data({ range: { incrementFt: 20, rules: DEFAULT_RANGE_RULES, canMelee: true }, thrown: { attackBonus: 5, damage: '1d6', isRanged: true, optionalModifiers: [thrownTick] } });
        setArmedModifier(thrownTick, true);
        setArmedModifier(meleeTick, true);
        beginWeaponWindow(w.scopeKey, startingStrikeTicks(w));
        expect(ids()).toEqual([meleeTick.id]);
    });
});
