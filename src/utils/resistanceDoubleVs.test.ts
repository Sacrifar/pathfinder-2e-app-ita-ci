/**
 * `Resistance.doubleVs`: the resistance is doubled against some damage. It depends on the damage taken, so the sheet never applies it: it writes it
 * next to the entry, with the doubled number.
 * Ghostly Resistance (Book of the Dead): «You gain resistance 1 to all damage except …. This resistance increases to 2 if the source is
 * non-magical. At 10th level, the resistance increases to 2, or 4 if the source is non-magical.»
 * Ancestral Form (Player Core 2): «resistance 10 to all damage … and this resistance is doubled against non-magical damage or Strikes that
 * include precision damage.»
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { buildPrintPage1 } from './printSheet';

const feat = (name: string, level = 4): CharacterFeat => ({ featId: getFeats().find(f => f.name === name)!.id, level, source: 'class', slotType: 'class' });
const effect = (name: string, id: string, rank: number): ActiveEffect => ({ id, effectId: getEffectLibrary().find(e => e.name === name)!.id, rank });

const build = (level: number, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ...extra,
} as Character);
const ghost = (level: number) => build(level, { feats: [feat('Ghost Dedication', 2), feat('Ghostly Resistance')] });
const allDamage = (c: Character) => c.resistances.filter(r => r.type === 'all-damage');

describe('resistance doubled against some damage', () => {
    it.each([[4, 1], [9, 1], [10, 2], [15, 2]])('Ghostly Resistance at level %i: %i, doubled against non-magical, never added to the number', (level, value) => {
        const entries = allDamage(ghost(level));
        expect(entries).toHaveLength(1);
        expect(entries[0]).toMatchObject({ value, doubleVs: ['non-magical'] });
    });

    it('Ancestral Form: 10, doubled against non-magical and precision', () => {
        const c = build(12, { activeEffects: [effect('Ancestral Form', 'af', 6)] });
        expect(allDamage(c)).toMatchObject([{ value: 10, doubleVs: ['non-magical', 'precision'] }]);
    });

    it('print, Italian and English: the note with the doubled number', () => {
        expect(buildPrintPage1(ghost(10), 'it').defenses.resistances.join(' | ')).toContain('(doppia contro non magico: 4)');
        expect(buildPrintPage1(ghost(10), 'en').defenses.resistances.join(' | ')).toContain('(double against non-magical: 4)');
        const form = build(12, { activeEffects: [effect('Ancestral Form', 'af', 6)] });
        expect(buildPrintPage1(form, 'it').defenses.resistances.join(' | ')).toContain('(doppia contro non magico, precisione: 20)');
    });

    // «The highest one applies» to each damage: a lower resistance that doubles above the highest one is still the one that counts against that damage
    it('a doubled resistance below the highest one stays when its double is higher, and goes when it is not', () => {
        const both = build(12, { activeEffects: [effect('Ancestral Form', 'af', 6), effect('Enduring Might', 'em', 6)] });
        const values = allDamage(both).map(r => r.value).sort((a, b) => a - b);
        expect(values).toHaveLength(2);
        expect(values[0]).toBe(10);
        expect(values[1]).toBeGreaterThan(10);
        expect(values[1]).toBeLessThan(20);
        // Ghostly 2 (double 4) under an Ancestral Form 10: it can never be the highest
        const hidden = build(12, { feats: [feat('Ghost Dedication', 2), feat('Ghostly Resistance')], activeEffects: [effect('Ancestral Form', 'af', 6)] });
        expect(allDamage(hidden).map(r => r.value)).toEqual([10]);
    });
});
