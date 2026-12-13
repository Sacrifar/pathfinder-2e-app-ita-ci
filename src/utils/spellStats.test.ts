import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';
import { getSpellcastingStats } from './spellStats';

/**
 * Attacco e CD degli incantesimi mostrati da SpellsPanel (intestazione di classe, riga della dedica, righe innate).
 * I valori attesi sono calcolati a mano con la regola (CD = 10 + caratteristica + competenza; competenza = livello + 2/4/6/8,
 * 0 se non addestrato) e sono gli stessi che il pannello calcolava inline prima dell'estrazione.
 */
const base = (level: number, scores: Partial<Character['abilityScores']>, over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores },
    ...over,
});

const withSpellcasting = (c: Character, sc: Partial<NonNullable<Character['spellcasting']>>): Character => ({
    ...c,
    classId: 'class-1',
    spellcasting: {
        tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
        spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        ...sc,
    } as NonNullable<Character['spellcasting']>,
});

const buff = (id: string, selector: Buff['selector'], type: Buff['type'], bonus: number): Buff =>
    ({ id, name: id, selector, type, bonus, enabled: true } as unknown as Buff);

describe('getSpellcastingStats: incantatore di classe', () => {
    it('Mago L5, Int 18 (+4), esperto: competenza 5+4=9, attacco +13, CD 23', () => {
        const c = withSpellcasting(base(5, { int: 18 }), { keyAbility: 'int', proficiency: 'expert' });
        const s = getSpellcastingStats(c);
        expect(s.keyAbility).toBe('int');
        expect(s.keyMod).toBe(4);
        expect(s.profBonus).toBe(9);
        expect(s.spellAttack).toBe(13);
        expect(s.spellDC).toBe(23);
    });

    it('Chierico L5, Sag 16 (+3), addestrato (con Int 18 e Car 14 che non contano): competenza 7, attacco +10, CD 20', () => {
        const c = withSpellcasting(base(5, { int: 18, wis: 16, cha: 14 }), { tradition: 'divine', keyAbility: 'wis', proficiency: 'trained' });
        const s = getSpellcastingStats(c);
        expect(s.keyAbility).toBe('wis');
        expect(s.keyMod).toBe(3);
        expect(s.spellAttack).toBe(10);
        expect(s.spellDC).toBe(20);
    });

    it('Stregone L12, Car 18 (+4), maestro: competenza 12+6=18, attacco +22, CD 32', () => {
        const c = withSpellcasting(base(12, { cha: 18 }), { tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'master' });
        const s = getSpellcastingStats(c);
        expect(s.spellAttack).toBe(22);
        expect(s.spellDC).toBe(32);
    });

    it('senza blocco spellcasting: Int, non addestrato, nessun livello nella competenza (attacco = Int, CD 10 + Int)', () => {
        const s = getSpellcastingStats(base(5, { int: 14 }));
        expect(s.proficiency).toBe('untrained');
        expect(s.profBonus).toBe(0);
        expect(s.spellAttack).toBe(2);
        expect(s.spellDC).toBe(12);
    });

    it('buff e condizioni: Spaventato 2 (−2 di stato) e buff +1 di stato alla CD (Mago L5 esperto, 13 / 23 senza)', () => {
        const c = withSpellcasting(
            { ...base(5, { int: 18 }), conditions: [{ id: 'frightened', value: 2 }], buffs: [buff('d', 'spell-dc', 'status', 1)] },
            { keyAbility: 'int', proficiency: 'expert' },
        );
        const s = getSpellcastingStats(c);
        // L'attacco prende solo la penalità (−2); la CD prende il bonus di stato +1 e la penalità di stato −2, che si sommano (−1)
        expect(s.spellAttack).toBe(11);
        expect(s.spellDC).toBe(22);
        // i valori senza buff e condizioni restano a disposizione
        expect(s.baseSpellAttack).toBe(13);
        expect(s.baseSpellDC).toBe(23);
    });
});

describe('getSpellcastingStats: voce di una dedica', () => {
    it('Dedica del Chierico su un Guerriero L5, Sag 14 (+2), addestrato: competenza 7, attacco +9, CD 19', () => {
        const c = base(5, { wis: 14, int: 18 });
        const s = getSpellcastingStats(c, { kind: 'archetype', entry: { keyAbility: 'wis', proficiency: 'trained' } });
        expect(s.keyAbility).toBe('wis');
        expect(s.keyMod).toBe(2);
        expect(s.profBonus).toBe(7);
        expect(s.spellAttack).toBe(9);
        expect(s.spellDC).toBe(19);
    });

    it('voce non addestrata: nessuna competenza (attacco = caratteristica)', () => {
        const s = getSpellcastingStats(base(5, { int: 16 }), { kind: 'archetype', entry: { keyAbility: 'int', proficiency: 'untrained' } });
        expect(s.spellAttack).toBe(3);
        expect(s.spellDC).toBe(13);
    });
});

describe('getSpellcastingStats: incantesimi innati', () => {
    it('solo innati, L5, Car 14 (+2): Car di default, addestrato, attacco +9, CD 19', () => {
        const s = getSpellcastingStats(base(5, { cha: 14, int: 18 }), { kind: 'innate' });
        expect(s.keyAbility).toBe('cha');
        expect(s.proficiency).toBe('trained');
        expect(s.spellAttack).toBe(9);
        expect(s.spellDC).toBe(19);
    });

    it('esperto dal 12° livello: L12, Car 14 (+2): 12+4=16, attacco +18, CD 28', () => {
        const s = getSpellcastingStats(base(12, { cha: 14 }), { kind: 'innate' });
        expect(s.proficiency).toBe('expert');
        expect(s.spellAttack).toBe(18);
        expect(s.spellDC).toBe(28);
    });

    it('fonte con un\'altra caratteristica (Esoterica: Int 18 → +4), L5: attacco +11, CD 21', () => {
        const s = getSpellcastingStats(base(5, { cha: 10, int: 18 }), { kind: 'innate', keyAbility: 'int' });
        expect(s.keyAbility).toBe('int');
        expect(s.spellAttack).toBe(11);
        expect(s.spellDC).toBe(21);
    });

    it('Mago L5 esperto con Int 18, Car 14 e un innato: l\'innato usa Car (+2) con la competenza più alta (esperto, 9): attacco +11, CD 21; la classe resta +13 / 23', () => {
        const c = withSpellcasting(base(5, { int: 18, cha: 14 }), { keyAbility: 'int', proficiency: 'expert' });
        const innate = getSpellcastingStats(c, { kind: 'innate' });
        expect(innate.keyAbility).toBe('cha');
        expect(innate.proficiency).toBe('expert');
        expect(innate.spellAttack).toBe(11);
        expect(innate.spellDC).toBe(21);
        const cls = getSpellcastingStats(c);
        expect(cls.spellAttack).toBe(13);
        expect(cls.spellDC).toBe(23);
    });

    it('i buff di CD valgono anche per gli innati (+1 di stato alla CD: 19 → 20)', () => {
        const c = { ...base(5, { cha: 14 }), buffs: [buff('d', 'spell-dc', 'status', 1)] };
        const s = getSpellcastingStats(c, { kind: 'innate' });
        expect(s.spellDC).toBe(20);
        expect(s.baseSpellDC).toBe(19);
    });
});
