/**
 * BF2: parcheggio residuo (B335, B336, B337). Stesse regole di dormantSlots.test.ts (decisione utente 2026-11-13).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getConditions } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { MAX_STATE_FIXTURES } from './__fixtures__/maxState';
import { parkRestrictedUses } from './dormantSlots';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

const roundTrip = (c: Character): Character => JSON.parse(JSON.stringify(c));
const goTo = (c: Character, level: number) => recalculateCharacter({ ...roundTrip(c), level });

describe('B335: Prosciugato preso durante la scesa di livello', () => {
    it('PF parcheggiati, scesa, Prosciugato, risalita: i PF rispettano il massimo ridotto', () => {
        const base = MAX_STATE_FIXTURES.champion();
        const drained = getConditions().find(x => x.name === 'Drained')!;
        const full = base.hitPoints.max;
        const hurt = recalculateCharacter({ ...base, hitPoints: { ...base.hitPoints, current: full - 8 } });
        const down = goTo(hurt, 1);
        expect(down.hitPoints.dormantCurrent).toBe(full - 8);
        const drainedDown = recalculateCharacter({ ...down, conditions: [{ id: drained.id, name: 'Drained', value: 2 }] } as unknown as Character);
        const up = goTo(drainedDown, hurt.level);
        expect(up.hitPoints.max).toBeLessThan(full);
        expect(up.hitPoints.current).toBeLessThanOrEqual(up.hitPoints.max);
        expect(up.hitPoints.current).toBe(up.hitPoints.max);
        // il valore parcheggiato resta (Prosciugato taglia il massimo, non lo cancella): tolto, torna al piu` quanto si aveva prima
        const cleared = recalculateCharacter({ ...up, conditions: [] });
        expect(cleared.hitPoints.max).toBe(full);
        expect(cleared.hitPoints.current).toBe(full - 8);
        expect(cleared.hitPoints.dormantCurrent).toBeUndefined();
    });
    it('Prosciugato preso mentre i PF sono parcheggiati: il parcheggio resta finche` il livello e` basso', () => {
        const base = MAX_STATE_FIXTURES.champion();
        const drained = getConditions().find(x => x.name === 'Drained')!;
        const hurt = recalculateCharacter({ ...base, hitPoints: { ...base.hitPoints, current: base.hitPoints.max - 8 } });
        const down = goTo(hurt, 1);
        const drainedDown = recalculateCharacter({ ...down, conditions: [{ id: drained.id, name: 'Drained', value: 2 }] } as unknown as Character);
        expect(drainedDown.hitPoints.dormantCurrent).toBe(hurt.hitPoints.current);
        // senza Prosciugato la risalita restituisce i PF parcheggiati
        expect(goTo(down, hurt.level).hitPoints.current).toBe(hurt.hitPoints.current);
    });
});

describe('B336: slot ristretti con piu` ranghi della stessa fonte', () => {
    const slot = (rank: number, used: number, max = 1) => ({ source: 'conscious-spell-specialization' as const, rank, max, used, allowed: ['x'] });
    it('due ranghi parcheggiati e ripristinati separatamente', () => {
        const prev = [slot(1, 1), slot(2, 0), slot(3, 1), slot(4, 0)];
        // livello sceso: la specializzazione sparisce, il parcheggio tiene i ranghi 1 e 3 con chiavi distinte
        const down = parkRestrictedUses(prev, undefined, undefined);
        expect(down.dormant).toEqual({ 'conscious-spell-specialization:1': 1, 'conscious-spell-specialization:3': 1 });
        // ritorno: ogni rango riprende il proprio valore
        const next = [slot(1, 0), slot(2, 0), slot(3, 0), slot(4, 0)];
        const up = parkRestrictedUses(undefined, down.dormant, next);
        expect(up.restrictedSlots!.map(s => s.used)).toEqual([1, 0, 1, 0]);
        expect(up.dormant).toEqual({});
    });
    it('un solo rango recuperato: l\'altro resta parcheggiato', () => {
        const down = parkRestrictedUses([slot(1, 1), slot(2, 1)], undefined, undefined);
        const up = parkRestrictedUses(undefined, down.dormant, [slot(1, 0)]);
        expect(up.restrictedSlots![0].used).toBe(1);
        expect(up.dormant).toEqual({ 'conscious-spell-specialization:2': 1 });
    });
    it('salvataggio vecchio (chiave semplice): ancora leggibile, migrata a source:rank', () => {
        const up = parkRestrictedUses(undefined, { 'conscious-spell-specialization': 1 }, [slot(1, 0), slot(2, 0)]);
        expect(up.restrictedSlots!.map(s => s.used)).toEqual([1, 0]);
    });
    it('fonte con una sola voce: chiave semplice invariata (Fonte Divina)', () => {
        const font = { source: 'divine-font' as const, rank: 3, max: 4, used: 4, allowed: ['heal'] };
        const down = parkRestrictedUses([font], undefined, [{ ...font, max: 3, used: 3 }]);
        expect(down.dormant).toEqual({ 'divine-font': 4 });
    });
});

describe('B337: blocco di non incantatore con parcheggio dentro', () => {
    it('il blocco con slot spesi parcheggiati (dormantSlotsUsed) non viene scartato', () => {
        const c = {
            ...createEmptyCharacter(), level: 3,
            spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [], dormantSlotsUsed: { 2: 1 } },
        } as unknown as Character;
        const out = initializeSpellcastingForClass(c);
        expect(out.spellcasting?.dormantSlotsUsed).toEqual({ 2: 1 });
    });
    it('il blocco con restricted parcheggiati (dormantRestrictedUsed) non viene scartato', () => {
        const c = {
            ...createEmptyCharacter(), level: 3,
            spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [], dormantRestrictedUsed: { 'divine-font': 1 } },
        } as unknown as Character;
        const out = initializeSpellcastingForClass(c);
        expect(out.spellcasting?.dormantRestrictedUsed).toEqual({ 'divine-font': 1 });
    });
});
