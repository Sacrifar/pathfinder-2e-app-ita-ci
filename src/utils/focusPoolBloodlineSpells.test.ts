/**
 * Player Core p. 298: ogni incantesimo di focalizzazione (oltre al primo, che crea la Riserva) aggiunge 1 Punto Focalizzazione, fino a 3.
 * Stregone: Stirpe Avanzata e Stirpe Superiore danno l'incantesimo avanzato e quello superiore del lignaggio, quindi 2 e 3 punti (F-3 del QA).
 * Con la Classe Doppia la Riserva resta una sola, al massimo 3.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';

const classFeat = (slug: string, level: number, slotType: 'class' | 'secondClass' = 'class'): CharacterFeat => {
    const feat = getFeats().find(f => f.id === slug)!;
    return { featId: feat.rawId || feat.id, level, source: 'class', slotType };
};
const ADVANCED = (slotType?: 'class' | 'secondClass') => classFeat('advanced-bloodline', 6, slotType);
const GREATER = (slotType?: 'class' | 'secondClass') => classFeat('greater-bloodline', 10, slotType);

function sorcerer(level: number, feats: CharacterFeat[]): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: 'sorc', level,
        classId: getClassIdByName('Sorcerer')!,
        classSpecializationId: 'bloodline_draconic',
        feats,
    });
}
const pool = (c: Character) => c.spellcasting?.focusPool?.max ?? 0;

const poolOf = (c: Character) => c.spellcasting?.focusPool;
const withCurrent = (c: Character, current: number): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current } },
});

describe('F-10: quando la Riserva cresce, il punto nuovo parte disponibile', () => {
    it('riserva piena 1/1, arriva il secondo incantesimo: 2/2, non 1/2', () => {
        const before = sorcerer(6, []);
        expect(poolOf(before)).toEqual({ current: 1, max: 1 });
        const after = recalculateCharacter({ ...before, feats: [ADVANCED()] });
        expect(poolOf(after)).toEqual({ current: 2, max: 2 });
    });

    it('il punto speso davvero resta speso: 0/1 diventa 1/2 (solo il punto nuovo è disponibile)', () => {
        const spent = withCurrent(sorcerer(6, []), 0);
        const after = recalculateCharacter({ ...spent, feats: [ADVANCED()] });
        expect(poolOf(after)).toEqual({ current: 1, max: 2, dormantCurrent: 0, dormantMax: 1 });
    });

    it('stesso massimo: un ricalcolo non riempie né svuota la riserva', () => {
        const half = withCurrent(sorcerer(6, [ADVANCED()]), 1);
        expect(poolOf(recalculateCharacter(half))).toEqual({ current: 1, max: 2 });
    });

    it('terzo punto da 2/2: 3/3; da 1/2: 2/3', () => {
        const feats = [ADVANCED(), GREATER()];
        expect(poolOf(recalculateCharacter({ ...sorcerer(10, [ADVANCED()]), feats }))).toEqual({ current: 3, max: 3 });
        expect(poolOf(recalculateCharacter({ ...withCurrent(sorcerer(10, [ADVANCED()]), 1), feats }))).toEqual({
            current: 2, max: 3, dormantCurrent: 1, dormantMax: 2,
        });
    });
});

describe('Stregone: un punto di Riserva per ogni incantesimo di focalizzazione del lignaggio', () => {
    it('draconico: 1 al 1°, 2 con Stirpe Avanzata, 3 con anche Stirpe Superiore', () => {
        expect(pool(sorcerer(1, []))).toBe(1);
        expect(pool(sorcerer(6, [ADVANCED()]))).toBe(2);
        expect(pool(sorcerer(10, [ADVANCED(), GREATER()]))).toBe(3);
        expect(calculateMaxFocusPoints(sorcerer(18, [ADVANCED(), GREATER()]))).toBe(3);
    });

    it('Oracolo: lo stesso conteggio con Rivelazione Avanzata (Player Core 2: un incantesimo di rivelazione in più, un punto in più)', () => {
        const c = createEmptyCharacter();
        const oracle = (level: number, feats: CharacterFeat[]) => recalculateCharacter({
            ...c, id: 'oracle', level, classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_flames', feats,
        });
        expect(pool(oracle(6, []))).toBe(1);
        expect(pool(oracle(6, [classFeat('advanced-revelation', 6)]))).toBe(2);
    });

    it('builder: i talenti sopra il livello attuale non contano, e tornano salendo di livello', () => {
        const feats = [ADVANCED(), GREATER()];
        expect(pool(sorcerer(5, feats))).toBe(1);
        expect(pool(sorcerer(9, feats))).toBe(2);
        expect(pool(sorcerer(10, feats))).toBe(3);
    });

    it('Classe Doppia: una sola Riserva, al massimo 3', () => {
        const c = createEmptyCharacter();
        const dual = (first: string, second: string, feats: CharacterFeat[]): Character => recalculateCharacter({
            ...c, id: `${first}-${second}`, level: 10,
            classId: getClassIdByName(first)!,
            classSpecializationId: first === 'Sorcerer' ? 'bloodline_draconic' : undefined,
            secondaryClassId: getClassIdByName(second)!,
            secondaryClassSpecializationId: second === 'Sorcerer' ? 'bloodline_draconic' : undefined,
            variantRules: { ...c.variantRules, dualClass: true },
            feats,
        });
        // Stregone primo + Campione secondo: 3 (lignaggio) + 1 (Campione) restano 3
        expect(pool(dual('Sorcerer', 'Champion', [ADVANCED(), GREATER()]))).toBe(3);
        // Guerriero + Stregone secondo: i talenti dello slot della seconda classe contano come quelli del primo
        expect(pool(dual('Fighter', 'Sorcerer', [ADVANCED('secondClass')]))).toBe(2);
        expect(pool(dual('Fighter', 'Sorcerer', [ADVANCED('secondClass'), GREATER('secondClass')]))).toBe(3);
    });
});
