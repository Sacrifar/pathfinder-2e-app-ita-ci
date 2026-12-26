/**
 * Vera Metamorfosi (True Shapeshift, Player Core p. 135): «Requirements You're under the effects of untamed form; Effect You change
 * into any other shape on your untamed form list. If the duration of that shape is different from the one you were previously in,
 * use the shorter duration to determine your duration remaining.»
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getUntamedFormRank, isWildShaped } from './druidWildShape';
import { canTrueShapeshift, getUntamedFormVariants, takeUntamedForm, trueShapeshift, trueShapeshiftDuration } from './druidWildShapeBattleForm';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';

const druid = (feats: string[] = ['true-shapeshifter'], level = 20): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Druid')!,
    feats: ['untamed-form', 'form-control', ...feats].map(featId => ({ featId, level: featId === 'true-shapeshifter' ? 20 : 1, source: 'class' as const })),
});
const take = (c: Character, family: string, formControl = false) => recalculateCharacter(takeUntamedForm(c, family, { formControl }));
const shift = (c: Character, family: string, variantId?: string) => recalculateCharacter(trueShapeshift(c, family, { variantId }));
const turns = (c: Character, n: number) => Array.from({ length: n }).reduce<Character>(x => recalculateCharacter(applyTurnStartEffects(tickTurnEffects(x))), c);
const left = (c: Character) => [c.druidWildShape?.durationRemaining, c.battleForm?.roundsRemaining];
const temp = (c: Character) => c.hitPoints.temporary ?? 0;
const PEST = 'pest-form';
const ANIMAL = 'animal-form';
const DRAGON = 'dragon-form';

describe('Vera Metamorfosi', () => {
    it('serve il talento, e una forma presa con Forma Selvaggia', () => {
        expect(canTrueShapeshift(druid())).toBe(false);
        expect(canTrueShapeshift(take(druid(), ANIMAL))).toBe(true);
        const without = take(druid([]), ANIMAL);
        expect(canTrueShapeshift(without)).toBe(false);
        expect(trueShapeshift(without, PEST)).toBe(without);
        const low = take(druid(['true-shapeshifter'], 19), ANIMAL);
        expect(canTrueShapeshift(low)).toBe(false);
    });

    it('non vale per Incarnare Natura presa col talento (la forma non è di Forma Selvaggia)', () => {
        const c = take(druid(), ANIMAL);
        const fromFeat = { ...c, battleForm: { ...c.battleForm!, source: 'feat' as const, grantedBy: 'True Shapeshifter' } };
        expect(canTrueShapeshift(fromFeat)).toBe(false);
        expect(trueShapeshift(fromFeat, PEST)).toBe(fromFeat);
    });

    it('cambia le due schede insieme, col tempo già passato e al rango di partenza', () => {
        const start = turns(take(druid(), ANIMAL), 3);
        const other = getUntamedFormVariants(start, ANIMAL)[1];
        const next = shift(start, ANIMAL, other.id);
        expect(next.battleForm).toMatchObject({ formId: other.id, rank: getUntamedFormRank(start), source: 'untamed-form' });
        expect(isWildShaped(next)).toBe(true);
        expect(left(next)).toEqual([7, 7]);
    });

    it('vale la durata più breve: dalla forma di parassita (10 minuti) a una di 1 minuto, e ritorno', () => {
        const pest = turns(take(druid(), PEST), 3);
        const animal = shift(pest, ANIMAL);
        expect(left(animal)).toEqual([7, 7]);
        // tornare alla forma lunga non ridà tempo: la più breve resta quella
        const back = shift(turns(animal, 2), PEST);
        expect(left(back)).toEqual([5, 5]);
        expect(left(shift(turns(back, 1), ANIMAL))).toEqual([4, 4]);
    });

    it('dalla forma lunga, passato più di un minuto, quella corta non si può prendere', () => {
        const late = turns(take(druid(), PEST), 12);
        expect(trueShapeshiftDuration(late, ANIMAL).left).toBeLessThanOrEqual(0);
        expect(trueShapeshift(late, ANIMAL)).toBe(late);
    });

    it('lanciata con Form Control (due ranghi sotto): rango e durata di quel lancio restano', () => {
        const start = turns(take(druid(), ANIMAL, true), 3);
        const next = shift(start, PEST);
        expect(next.battleForm?.rank).toBe(getUntamedFormRank(start) - 2);
        expect(left(next)).toEqual(left(start));
    });

    // Plant Shape dà resistenza al veleno nelle forme non vegetali: non deve passare per la scelta di Dragon Shape
    it('la resistenza di Dragon Shape scelta al lancio resta, anche con quella di Plant Shape accanto', () => {
        const c = druid(['true-shapeshifter', 'dragon-shape', 'plant-shape']);
        const dragonOf = (x: Character) => (x.resistances ?? []).filter(r => r.source?.name === 'Dragon Shape').map(r => r.type);
        expect(dragonOf(shift(take(c, ANIMAL), DRAGON))).toEqual(['bludgeoning']);
        const poisoned = recalculateCharacter(takeUntamedForm(c, ANIMAL, { dragonResistance: 'poison' }));
        expect(dragonOf(shift(poisoned, DRAGON))).toEqual(['poison']);
    });

    it('i PF temporanei restano quelli rimasti: la nuova forma non ne dà', () => {
        const start = take(druid(['true-shapeshifter', 'dragon-shape']), DRAGON);
        const hurt = recalculateCharacter({ ...start, hitPoints: { ...start.hitPoints, temporary: 3 } });
        const next = shift(hurt, ANIMAL);
        expect(temp(next)).toBe(3);
        expect(temp(shift(next, DRAGON))).toBe(3);
    });
});
