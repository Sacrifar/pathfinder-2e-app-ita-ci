/**
 * Il Colpo lanciato di un'arma da mischia (Light Hammer): un Colpo a distanza (Player Core: «make a ranged Strike with a thrown weapon»; Foundry:
 * la versione lanciata e' `item:ranged`, `item:thrown` e `item:thrown-melee`, mai `item:melee`; Destrezza per l'attacco, Forza intera al danno di un'arma
 * da lancio). Il costruttore e' uno (buildWeaponStrikeView): i due Colpi escono dalle stesse funzioni, uno sull'arma com'e', l'altro su asThrownWeapon.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { asThrownWeapon } from './weaponRange';
import { buildWeaponStrikeView, buildWeaponStrikeViews, countDiceTerms } from './weaponStrikeView';
import { buildStrikeAtoms } from './classFeatureStrikes';
import { incrementOf, pickStrikeView, resolveWeaponStrike } from './thrownStrike';
import { weaponAtomOutcome } from './weaponPredicateFilter';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import type { WeaponRollData } from '../types/dice';

const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const item = (w: { id: string }) => ({ id: w.id, instanceId: `${w.id}-1`, quantity: 1, wielded: true } as unknown as EquippedItem);
type Buff = NonNullable<Character['buffs']>[number];
const buff = (selector: string, bonus: number, type = 'status'): Buff => ({ id: `b-${selector}`, name: `b-${selector}`, source: 'test', type, selector, bonus } as unknown as Buff);
const fighter = (str: number, dex: number, buffs: Buff[] = []): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5 } as Character),
    abilityScores: { str, dex, con: 10, int: 10, wis: 10, cha: 10 } as Character['abilityScores'],
    buffs,
});
const noElemental = () => '';
const views = (c: Character, name: string) => {
    const w = weaponOf(name);
    return {
        melee: buildWeaponStrikeView(c, w, item(w), false, noElemental).view,
        thrown: buildWeaponStrikeView(c, asThrownWeapon(w), item(w), false, noElemental).view,
    };
};
/** La parte «+N» finale del danno: la Forza e i bonus dei selettori */
const flatOf = (damage: string): number => (damage.replace(/\s/g, '').match(/[+-]\d+(?!d)/g) ?? []).reduce((s, m) => s + Number(m), 0);

describe('i due Colpi di un\'arma da mischia lanciabile (Light Hammer), dallo stesso costruttore', () => {
    it('l\'attacco: Forza in mischia, Destrezza lanciato; il Colpo lanciato e\' a distanza', () => {
        const strong = views(fighter(18, 10), 'Light Hammer');
        expect(strong.melee.isRanged).toBe(false);
        expect(strong.thrown.isRanged).toBe(true);
        expect(strong.melee.attackBonus - strong.thrown.attackBonus).toBe(4);
        const nimble = views(fighter(10, 18), 'Light Hammer');
        expect(nimble.thrown.attackBonus - nimble.melee.attackBonus).toBe(4);
    });

    it('il danno lanciato aggiunge la Forza intera, come in mischia (con Forza 18: +4 in entrambi)', () => {
        const v = views(fighter(18, 10), 'Light Hammer');
        expect(flatOf(v.melee.damage)).toBe(4);
        expect(flatOf(v.thrown.damage)).toBe(4);
        const weak = views(fighter(10, 18), 'Light Hammer');
        expect(flatOf(weak.thrown.damage)).toBe(0); // la Destrezza non va al danno
    });

    it('un bonus al danno di un effetto attivo (selettore damage) entra in entrambi i Colpi (ranged-damage e melee-damage sono spunte sul tiro: nei test della finestra)', () => {
        const base = views(fighter(18, 10), 'Light Hammer');
        const w = views(fighter(18, 10, [buff('damage', 2)]), 'Light Hammer');
        expect(flatOf(w.thrown.damage) - flatOf(base.thrown.damage)).toBe(2);
        expect(flatOf(w.melee.damage) - flatOf(base.melee.damage)).toBe(2);
    });

    it('un bonus ranged-attack (buff) entra solo nell\'attacco lanciato', () => {
        const base = views(fighter(18, 10), 'Light Hammer');
        const w = views(fighter(18, 10, [buff('ranged-attack', 1, 'circumstance')]), 'Light Hammer');
        expect(w.thrown.attackBonus - base.thrown.attackBonus).toBe(1);
        expect(w.melee.attackBonus).toBe(base.melee.attackBonus);
    });

    it('le spunte dei due Colpi vengono dallo stesso elenco filtrato per modo: Apertura Opportuna (solo mischia) sta nell\'elenco di mischia e non nel lanciato', () => {
        const feat = (name: string) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level: 1, source: 'class' as const, slotType: 'class' as const }; };
        const c = { ...fighter(18, 10), feats: [{ ...feat('Blackjacket Dedication'), level: 2 }, feat('Opportune Opening')] } as Character;
        const sources = (v: { optionalModifiers?: { source: string }[] }) => (v.optionalModifiers ?? []).map(m => m.source);
        const v = views(c, 'Light Hammer');
        expect(sources(v.melee)).toContain('Opportune Opening');
        expect(sources(v.thrown)).not.toContain('Opportune Opening');
    });

    it('le spunte: i selettori di mischia nell\'elenco di mischia, quelli a distanza nel lanciato (predicati: item:ranged / item:thrown-melee veri solo lanciato)', () => {
        const c = fighter(18, 10);
        const hammer = weaponOf('Light Hammer');
        const melee = buildPredicateWeapon(c, hammer, undefined);
        const thrown = buildPredicateWeapon(c, asThrownWeapon(hammer), undefined);
        expect(thrown.thrownUse).toBe(true);
        expect(weaponAtomOutcome('item:ranged', thrown)).toBe('pass');
        expect(weaponAtomOutcome('item:thrown-melee', thrown)).toBe('pass');
        expect(weaponAtomOutcome('item:melee', thrown)).toBe('fail');
        // in mischia l'arma lanciabile e' una mischia e basta: ne' a distanza ne' lanciata (le spunte «solo lanciando», Strong Arm o i finisher del Duellante, non la raggiungono)
        expect(weaponAtomOutcome('item:ranged', melee)).toBe('fail');
        expect(weaponAtomOutcome('item:melee', melee)).toBe('pass');
        expect(weaponAtomOutcome('item:thrown', melee)).toBe('fail');
        expect(weaponAtomOutcome('item:thrown-melee', melee)).toBe('fail');
        // un Giavellotto (a distanza e da lancio) non e' una mischia lanciata: nessun marcatore
        expect(buildPredicateWeapon(c, weaponOf('Javelin'), undefined).thrownUse).toBeUndefined();
    });

    it('i due valutatori (predicati sulla scheda e atomi del Colpo) non si contraddicono su melee / ranged / thrown / thrown-melee, per Dagger in mischia e lanciato, Javelin, Shortbow e Longsword', () => {
        const c = fighter(14, 14);
        const cases: Array<[string, ReturnType<typeof weaponOf>]> = [
            ['Dagger (mischia)', weaponOf('Dagger')], ['Dagger (lanciato)', asThrownWeapon(weaponOf('Dagger'))], ['Javelin', weaponOf('Javelin')],
            ['Shortbow', weaponOf('Shortbow')], ['Longsword', weaponOf('Longsword')],
        ];
        for (const [label, w] of cases) {
            const predicate = buildPredicateWeapon(c, w, undefined);
            const atoms = buildStrikeAtoms(w);
            for (const atom of ['item:melee', 'item:ranged', 'item:thrown', 'item:thrown-melee']) {
                const outcome = weaponAtomOutcome(atom, predicate);
                if (outcome === 'pass') expect(atoms.has(atom), `${label} ${atom}`).toBe(true);
                if (outcome === 'fail') expect(atoms.has(atom), `${label} ${atom}`).toBe(false);
            }
        }
        // e il caso che prima non si vedeva: il pugnale lanciato e' thrown-melee per entrambi
        expect(weaponAtomOutcome('item:thrown-melee', buildPredicateWeapon(c, asThrownWeapon(weaponOf('Dagger')), undefined))).toBe('pass');
        expect(buildStrikeAtoms(asThrownWeapon(weaponOf('Dagger'))).has('item:thrown-melee')).toBe(true);
    });

    it('buildWeaponStrikeViews decide il Colpo lanciato: solo per le armi da mischia lanciabili (Light Hammer, Dagger); Shortbow, Javelin e Longsword no', () => {
        const c = fighter(14, 14);
        for (const name of ['Light Hammer', 'Dagger']) {
            const w = weaponOf(name);
            const r = buildWeaponStrikeViews(c, w, item(w), false, noElemental);
            expect(r.range?.canMelee, name).toBe(true);
            expect(r.thrown, name).toBeDefined();
            expect(r.thrown!.isRanged, name).toBe(true);
            expect(r.view.isRanged, name).toBe(false);
        }
        for (const name of ['Shortbow', 'Javelin']) {
            const w = weaponOf(name);
            const r = buildWeaponStrikeViews(c, w, item(w), false, noElemental);
            expect(r.range, name).toBeDefined();
            expect(r.range!.canMelee, name).toBeUndefined();
            expect(r.thrown, name).toBeUndefined();
        }
        const sword = weaponOf('Longsword');
        const r = buildWeaponStrikeViews(c, sword, item(sword), false, noElemental);
        expect(r.range).toBeUndefined();
        expect(r.thrown).toBeUndefined();
    });
});

describe('diceGroupTypes: un elemento per termine di dado, nello stesso ordine dei dadi della formula (colora i dadi 3D)', () => {
    const countTerms = (formula: string) => (formula.match(/\d+d\d+/g) ?? []).length;
    it('countDiceTerms conta i termini "NdM" di una formula con spazi, costanti e piu\' dadi', () => {
        expect(countDiceTerms('1d6 + 4')).toBe(1);
        expect(countDiceTerms('1d6+4+2d8+1d4')).toBe(3);
        expect(countDiceTerms('7')).toBe(0);
    });

    it('lunghezza = termini di dado del danno, con un dado delle rune elementali e un dado extra tipizzato (fuoco) al proprio indice', () => {
        const c = fighter(14, 14);
        const w = weaponOf('Light Hammer');
        const extra = { ...item(w), customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } } as unknown as EquippedItem;
        const { view } = buildWeaponStrikeView(c, w, extra, false, () => '1d6');
        expect(countTerms(view.damage)).toBe(3); // 1d6 dell'arma + 1d6 della runa + 1d4 extra
        expect(view.diceGroupTypes).toHaveLength(3);
        expect(view.diceGroupTypes![2]).toBe('fire'); // l'extra e' il terzo dado della formula
        expect(view.diceGroupTypes!.slice(0, 2)).toEqual([undefined, undefined]);
        // senza rune ne' extra: un solo termine
        const plain = buildWeaponStrikeView(c, w, item(w), false, noElemental).view;
        expect(plain.diceGroupTypes).toHaveLength(countTerms(plain.damage));
    });
});

describe('resolveWeaponStrike: un solo risolutore, idempotente, che conserva i due Colpi', () => {
    const data = (): WeaponRollData => ({
        weaponId: 'h', scopeKey: 'k', weaponName: 'H', damage: '1d6+4', damageType: 'bludgeoning', attackBonus: 9, isTwoHanded: false, isAgile: false, isRanged: false,
        range: { incrementFt: 20, rules: { step: 2, plus: 0, ignoreUpTo: 0 }, canMelee: true },
        thrown: { attackBonus: 5, damage: '1d6+4+2', isRanged: true },
    });

    it('incremento 0: il Colpo di mischia; 1-6: il lanciato (a distanza); un\'arma senza il Colpo lanciato non cambia', () => {
        expect(resolveWeaponStrike(data(), 0).attackBonus).toBe(9);
        const t = resolveWeaponStrike(data(), 2);
        expect([t.attackBonus, t.damage, t.isRanged]).toEqual([5, '1d6+4+2', true]);
        const plain = { ...data(), thrown: undefined };
        expect(resolveWeaponStrike(plain, 3)).toEqual(plain);
    });

    it('idempotente: risolvere il gia\' risolto da' + ' lo stesso, e dal lanciato si torna alla mischia identica', () => {
        const t = resolveWeaponStrike(data(), 2);
        expect(resolveWeaponStrike(t, 2)).toEqual(t);
        const back = resolveWeaponStrike(t, 0);
        expect(back.meleeView).toBeUndefined();
        expect(pickStrikeView(back)).toEqual(pickStrikeView(data()));
        expect(back.thrown).toEqual(data().thrown);
    });

    it('incrementOf: la scelta, o la partenza dell\'arma (0 per la mischia lanciabile, 1 per un\'arma a distanza)', () => {
        expect(incrementOf(data(), undefined)).toBe(0);
        expect(incrementOf(data(), 3)).toBe(3);
        expect(incrementOf({ ...data(), range: { incrementFt: 60, rules: { step: 2, plus: 0, ignoreUpTo: 0 } } }, undefined)).toBe(1);
    });
});
