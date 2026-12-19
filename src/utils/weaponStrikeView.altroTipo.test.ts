/**
 * Lotto H1 (punto 3): i numeri del Colpo che la finestra dei dadi tira (`buildWeaponStrikeView`) e quelli della carta (`calculateDamageBreakdown`): il danno piatto di un tipo diverso
 * da quello del Colpo non e' nel totale, e' un valore a parte con il suo tipo. Player Core, «Damage Rolls» (p. 407-408): immunita', debolezze e resistenze si applicano a ogni tipo separatamente.
 */
import { describe, expect, it } from 'vitest';
import { classes, getWeapons } from '../data';
import { getClassIdByName as getSpecClassId } from '../data/classSpecializations';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { calculateDamageBreakdown } from './damageBreakdown';
import { buildWeaponStrikeView, buildWeaponStrikeViews } from './weaponStrikeView';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const sword = getWeapons().find(w => w.name === 'Longsword')!;
const entry = (customization?: Record<string, unknown>) => ({ id: sword.id, name: sword.name, bulk: 1, ...(customization ? { customization } : {}) }) as never;
const barbarian = (instinct: string, over: Partial<Character> = {}) => recalculateCharacter({
    ...createEmptyCharacter(), classId, level: 3, classSpecializationId: `instinct_${instinct}`, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 }, ...over,
} as Character);
const spirit = (c: Character, on: boolean) => ({ ...c, activeRage: { ...c.activeRage!, instinctEmpowered: on } }) as Character;
const view = (c: Character, customization?: Record<string, unknown>) => buildWeaponStrikeView(c, sword, entry(customization), false, () => '').view;
/** The flat bonus of a formula («1d8 + 4», «1d8 + 4+3»): the sum of its flat terms */
const flat = (formula: string) => [...formula.matchAll(/\+\s*(\d+)(?!\d*d)/g)].reduce((n, m) => n + Number(m[1]), 0);

describe('Colpo: danno piatto di un altro tipo fuori dalla formula e dal totale', () => {
    it('Furore dell\'istinto dello spirito: il +3 spirituale non e\' nella formula del Colpo tagliente, e\' a parte; senza il Furore potenziato il +2 e\' nel totale', () => {
        const off = barbarian('spirit');
        const on = spirit(off, true);
        expect(view(on).extraTypedDamage).toEqual([{ damageType: 'spirit', value: 3 }]);
        expect(view(off).extraTypedDamage).toEqual([]);
        // la formula perde tutto il Furore (-2), non ne guadagna 1: il Furore spirituale e' un danno spirituale a parte
        expect(flat(view(on).damage)).toBe(flat(view(off).damage) - 2);
        // la carta (riga del Colpo) lo elenca a parte come prima, il totale numerico non lo include piu'
        const bOn = calculateDamageBreakdown(on, sword, false, entry(), []);
        const bOff = calculateDamageBreakdown(off, sword, false, entry(), []);
        expect(flat(bOn.total)).toBe(flat(bOff.total) - 2);
        expect(flat(bOn.total)).toBe(flat(view(on).damage));
    });

    it('danno extra personalizzato: «+3 fuoco» a parte, «+3 tagliente» (il tipo del Colpo) nel totale, «+3 precision» nel totale', () => {
        const c = barbarian('fury');
        const base = flat(view(c).damage);
        const fire = view(c, { extraDamage: [{ id: 'a', amount: '3', damageType: 'fire' }] });
        expect(flat(fire.damage)).toBe(base);
        expect(fire.extraTypedDamage).toEqual([{ damageType: 'fire', value: 3 }]);
        expect(flat(calculateDamageBreakdown(c, sword, false, entry({ extraDamage: [{ id: 'a', amount: '3', damageType: 'fire' }] }), []).total)).toBe(base);
        const own = view(c, { extraDamage: [{ id: 'a', amount: '3', damageType: 'slashing' }] });
        expect(flat(own.damage)).toBe(base + 3);
        expect(own.extraTypedDamage).toEqual([]);
        const precision = view(c, { extraDamage: [{ id: 'a', amount: '3', damageType: 'precision' }] });
        expect(flat(precision.damage)).toBe(base + 3);
        expect(precision.extraTypedDamage).toEqual([]);
        expect(precision.labelTypedDamage).toContainEqual({ damageType: 'precision', value: 3 });
    });

    it('Esemplare: lo Spirit Striking (+2 esperto, +6 maestro dal 15°) e\' danno SPIRITUALE a parte, non nel totale tagliente (Player Core 2, Spirit Striking)', () => {
        const exemplarId = getSpecClassId('Exemplar')!;
        const at = (level: number) => {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: exemplarId, level } as Character);
            return buildWeaponStrikeView(c, sword, entry(), false, () => '').view;
        };
        // l'arma e' quella del PG di riferimento; a 10 esperto (+2), a 20 maestro, Greater Spirit Striking (+6)
        for (const [level, spiritValue] of [[10, 2], [20, 6]] as const) {
            const v = at(level);
            expect(v.extraTypedDamage, `livello ${level}`).toEqual([{ damageType: 'spirit', value: spiritValue }]);
        }
    });

    it('pugnale lanciato con Raging Thrower e Furore spirituale: il Furore (tratto thrown-10) e\' a parte come sulla carta, mai perso ne\' doppio (una sola fonte: getWeaponDamageParts)', () => {
        const dagger = getWeapons().find(w => w.name === 'Dagger')!;
        const raging = spirit(barbarian('spirit', { feats: [{ featId: 'raging-thrower', level: 1, source: 'class', slotType: 'class' }] as never }), true);
        const views = buildWeaponStrikeViews(raging, dagger, { id: dagger.id, name: dagger.name, bulk: 0 } as never, false, () => '');
        const thrown = views.thrown!;
        expect(thrown).toBeDefined();
        // il Furore (agile: meta') e' di tipo spirituale: a parte, e il totale del Colpo lanciato non lo contiene
        expect(thrown.extraTypedDamage).toEqual([{ damageType: 'spirit', value: 1 }]);
        const plain = buildWeaponStrikeViews(barbarian('spirit', { feats: [{ featId: 'raging-thrower', level: 1, source: 'class', slotType: 'class' }] as never }), dagger, { id: dagger.id, name: dagger.name, bulk: 0 } as never, false, () => '').thrown!;
        // senza il Furore potenziato il +1 e' dell'arma (tagliente... perforante): nel totale, nessun valore a parte
        expect(plain.extraTypedDamage).toEqual([]);
        expect(flat(plain.damage) - flat(thrown.damage)).toBe(1);
    });

    it('due fonti dello stesso tipo si sommano a parte (Furore spirituale +3 e un «+2 spirituale» personalizzato = +5 spirituale)', () => {
        const on = spirit(barbarian('spirit'), true);
        expect(view(on, { extraDamage: [{ id: 'a', amount: '2', damageType: 'spirit' }] }).extraTypedDamage).toEqual([{ damageType: 'spirit', value: 5 }]);
    });
});
