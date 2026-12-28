/**
 * L5-8b: numeri propri del Runesmith che non stanno nei campi base della spec di riferimento.
 * Valori scritti a mano dal manuale (Impossible Magic, cap. "Runesmith": `PF 2e - Impossible Magic.txt` righe ~2791-3080), non dalle funzioni del motore:
 * - Runic Repertoire: 4 rune al 1°, 6 al 5°, 8 al 9°, 10 al 13°, 12 al 17°; rune incise al massimo 2, 3 al 5°, 4 al 9°, 5 al 13°, 6 al 17° (tabella ~2914-2934);
 * - le rune hanno il livello del PG e il rango di annullamento è metà livello per eccesso (~2874-2887: "if you're 5th level ... 3rd rank");
 * - le rune con tiro salvezza usano la CD di classe del Runesmith = 10 + Int + competenza (~2872);
 * - Invoke Rune: fino a due rune entro 30 piedi (~2836-2846);
 * - Runic Crafter (2°): "At 4th level and every 2 levels thereafter" una formula di runa-proprietà (~2928-2947); le formule delle rune fondamentali
 *   si imparano "as soon as your level equals each item's" (livelli degli oggetti dai JSON Foundry: potenza arma 2/10/16, colpitrice 4/12/19,
 *   potenza armatura 5/11/18, resiliente 8/14/20, rinforzante 4/7/10/13/16/19);
 * - Runic Optimization (7°): +2 / +3 / +4 di danno con un'arma con runa colpitrice normale / maggiore / superiore; Greater (15°): +4 / +6 / +8 (~2974-3060);
 * - il 1° livello concede Shield Block (dote generale) e il 2° Magical Crafting (~2937, ~2930).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import {
    getInvokeRange, getInvokeRuneCount, getMaxEtchedRunes, getRepertoireSize, getRuneCounteractRank, getRuneDC, getRuneLevel, getRunicOptimizationDamage,
} from '../runesmithRunes';
import { getFundamentalFormulas, getPropertyFormulaSlots } from '../runesmithFormulas';
import { buildReference } from './buildReference';
import spec from './specs/runesmith';

const LEVELS = [1, 5, 10, 20] as const;
const REPERTOIRE: Record<number, number> = { 1: 4, 5: 6, 10: 8, 20: 12 };
const ETCHED: Record<number, number> = { 1: 2, 5: 3, 10: 4, 20: 6 };
const COUNTERACT_RANK: Record<number, number> = { 1: 1, 5: 3, 10: 5, 20: 10 };
// CD delle rune = CD di classe: 10 + Int (+3/+4/+4/+5) + competenza (T fino al 6°, E 7-14, M 15-18, L dal 19°)
const RUNE_DC: Record<number, number> = { 1: 10 + 3 + (1 + 2), 5: 10 + 4 + (5 + 2), 10: 10 + 4 + (10 + 4), 20: 10 + 5 + (20 + 8) };
// Formule di rune-proprietà: 0 prima del 4°, poi una ogni due livelli (4, 6, 8, ...)
const PROPERTY_SLOTS: Record<number, number> = { 1: 0, 5: 1, 10: 4, 20: 9 };
// Rune fondamentali comuni con livello ≤ livello del PG (livelli dei JSON Foundry): vedi il commento in testa
const FUNDAMENTAL_COUNT: Record<number, number> = {
    1: 0,
    5: 4, // potenza arma +1 (2), colpitrice (4), rinforzante minore (4), potenza armatura +1 (5)
    10: 8, // + rinforzante inferiore (7) e moderata (10), potenza arma +2 (10), resiliente (8)
    20: 18, // tutte: 3 potenza arma, 3 colpitrice, 3 potenza armatura, 3 resiliente, 6 rinforzanti
};
// [striking, greater striking, major striking]
const OPTIMIZATION: Record<number, [number, number, number]> = { 1: [0, 0, 0], 5: [0, 0, 0], 10: [2, 3, 4], 20: [4, 6, 8] };

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

describe.each(LEVELS)('Runesmith di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(spec, level); }); });

    it('repertorio runico e rune incise al massimo', () => {
        expect(getRepertoireSize(level, character)).toBe(REPERTOIRE[level]);
        expect(getMaxEtchedRunes(level)).toBe(ETCHED[level]);
    });

    it('le rune hanno il livello del PG e rango di annullamento = metà livello per eccesso', () => {
        expect(getRuneLevel(level)).toBe(level);
        expect(getRuneCounteractRank(level)).toBe(COUNTERACT_RANK[level]);
    });

    it('CD delle rune = CD di classe (10 + Int + competenza)', () => {
        quietly(() => { expect(getRuneDC(character), `CD rune L${level}`).toBe(RUNE_DC[level]); });
    });

    it('Invoke Rune: due rune entro 30 piedi', () => {
        expect(getInvokeRuneCount(character)).toBe(2);
        expect(getInvokeRange(character)).toBe(30);
    });

    it('Runic Crafter: formule di rune-proprietà e rune fondamentali automatiche', () => {
        expect(getPropertyFormulaSlots(level)).toBe(PROPERTY_SLOTS[level]);
        expect(getFundamentalFormulas(level)).toHaveLength(FUNDAMENTAL_COUNT[level]);
    });

    it('Runic Optimization / Greater Runic Optimization: danno fisso per grado della runa colpitrice (0 senza runa)', () => {
        expect(getRunicOptimizationDamage(level, 0)).toBe(0);
        for (const rank of [1, 2, 3]) {
            expect(getRunicOptimizationDamage(level, rank), `L${level} runa colpitrice ${rank}`).toBe(OPTIMIZATION[level][rank - 1]);
        }
    });

    it('doti concesse dalla classe: Shield Block (1°, generale) e Magical Crafting (2°, abilità)', () => {
        const granted = (character.feats ?? []).filter(f => f.grantedBy?.startsWith('class-feature:runesmith:'));
        expect(granted.map(f => [f.featId, f.level, f.slotType])).toEqual([['shield-block', 1, 'general'], ['magical-crafting', 2, 'skill']]);
    });
});
