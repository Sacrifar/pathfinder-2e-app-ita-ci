import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots, getSpellsKnown } from '../data/spellSlotProgression';
import { getBaseRepertoireLimits, getSorcererGiftSpells } from './sorcererBloodlineSpells';

// B379/B380: il repertorio degli spontanei è «uno per slot» (Player Core 2, Spell Repertoire); il Dono del lignaggio/mistero ne fa parte.
function caster(className: 'Sorcerer' | 'Oracle' | 'Bard', level: number, specialization?: string): Character {
    return {
        classId: getClassIdByName(className) ?? '',
        classSpecializationId: specialization,
        level,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
        spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 } },
    } as unknown as Character;
}

/** Totale come lo mostra la scheda: repertorio di base + un Dono per rango (SpellsPanel/readSheet sommano i Doni sopra) */
function total(c: Character): Record<number, number> {
    const limits = getBaseRepertoireLimits(c);
    for (const g of getSorcererGiftSpells(c)) if (g.rank >= 1) limits[g.rank] = (limits[g.rank] || 0) + 1;
    return limits;
}

describe('B379 — repertorio Oracolo: uno incantesimo per slot', () => {
    it('Fiamme L10: rango 4 e 5 = 4 (nessun Dono a quel rango), ranghi 1-3 = 4 con il Dono', () => {
        const c = caster('Oracle', 10, 'mystery_flames');
        expect(getBaseRepertoireLimits(c)).toMatchObject({ 1: 3, 2: 3, 3: 3, 4: 4, 5: 4 });
        expect(total(c)).toEqual({ 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 });
    });
    it('Fiamme L9: rango 5 = 3 (tre slot al rango appena sbloccato)', () => {
        expect(total(caster('Oracle', 9, 'mystery_flames'))[5]).toBe(3);
    });
    it('Fiamme L20: ranghi 1-9 = 4, rango 10 = 2', () => {
        const t = total(caster('Oracle', 20, 'mystery_flames'));
        for (let r = 1; r <= 9; r++) expect(t[r]).toBe(4);
        expect(t[10]).toBe(2);
    });
    it('Cosmo (Doni a ranghi non consecutivi): il totale segue sempre gli slot', () => {
        const ranks = getSorcererGiftSpells(caster('Oracle', 20, 'mystery_cosmos')).map(g => g.rank).filter(r => r >= 1);
        expect(ranks.length).toBeGreaterThan(0);
        expect(ranks.length).toBeLessThan(9); // non un Dono per ogni rango
        for (const level of [3, 4, 7, 12, 15, 19, 20]) {
            const c = caster('Oracle', level, 'mystery_cosmos');
            const slots = calculateSpellSlots(c.classId, level);
            const t = total(c);
            for (const [rank, slot] of Object.entries(slots)) if (Number(rank) <= 9) expect(t[Number(rank)], `L${level} rango ${rank}`).toBe(slot.max);
        }
    });
    it('per ogni mistero e ogni livello il totale coincide con gli slot (ranghi 1-9)', () => {
        for (const mystery of ['flames', 'cosmos', 'ancestors', 'battle', 'bones', 'life', 'lore', 'tempest']) {
            for (let level = 1; level <= 20; level++) {
                const c = caster('Oracle', level, `mystery_${mystery}`);
                const slots = calculateSpellSlots(c.classId, level);
                const t = total(c);
                for (const [rank, slot] of Object.entries(slots)) if (Number(rank) <= 9) expect(t[Number(rank)], `${mystery} L${level} rango ${rank}`).toBe(slot.max);
            }
        }
    });
});

describe('B380 — rango 10: due incantesimi', () => {
    it.each(['Sorcerer', 'Oracle', 'Bard'] as const)('%s L19 e L20: repertorio di 10° rango = 2', cls => {
        const id = getClassIdByName(cls) ?? '';
        expect(getSpellsKnown(id, 19)[10]).toBe(2);
        expect(getSpellsKnown(id, 20)[10]).toBe(2);
    });
    it('Stregone con lignaggio L20: rango 10 = 2 e ranghi 1-9 = 4', () => {
        const t = total(caster('Sorcerer', 20, 'bloodline_aberrant'));
        for (let r = 1; r <= 9; r++) expect(t[r]).toBe(4);
        expect(t[10]).toBe(2);
    });
    it('Bardo invariato: 3 per rango (2 al rango appena sbloccato), nessun Dono', () => {
        const c = caster('Bard', 9);
        expect(getBaseRepertoireLimits(c)).toEqual({ 1: 3, 2: 3, 3: 3, 4: 3, 5: 2 });
    });
});

// B383: Psichico, Dark Archive Remastered «Each time you get a spell slot, you add a spell to your repertoire of the same rank»
describe('B383 — repertorio Psichico: uno per slot', () => {
    const id = getClassIdByName('Psychic') ?? '';
    it('slot e repertorio coincidono a ogni livello, mente cosciente esclusa', () => {
        expect(id).not.toBe('');
        for (let level = 1; level <= 20; level++) {
            const slots = calculateSpellSlots(id, level);
            const known = getSpellsKnown(id, level);
            // 10° rango: Infinite Mind dà 2 incantesimi di repertorio per un solo slot (B388)
            for (const [rank, count] of Object.entries(known)) expect(count).toBe(Number(rank) === 10 ? 2 : slots[Number(rank)]?.max);
            expect(Object.keys(known).length).toBe(Object.values(slots).filter(s => s.max > 0).length);
        }
    });
    it('L1: un solo incantesimo di 1° rango (più i psi cantrip della mente cosciente, fuori dal limite)', () => {
        expect(getSpellsKnown(id, 1)).toEqual({ 1: 1 });
    });
    it('L2: due di 1° rango; L3: 2 di 1° + 1 di 2°', () => {
        expect(getSpellsKnown(id, 2)).toEqual({ 1: 2 });
        expect(getSpellsKnown(id, 3)).toEqual({ 1: 2, 2: 1 });
    });
    it('L4: 2 di 1° e 2 di 2°', () => {
        expect(getSpellsKnown(id, 4)).toEqual({ 1: 2, 2: 2 });
    });
    it('L20: 2 per ranghi 1-9 e 2 di 10° (Infinite Mind), con un solo slot di 10°', () => {
        const k = getSpellsKnown(id, 20);
        for (let r = 1; r <= 9; r++) expect(k[r]).toBe(2);
        expect(k[10]).toBe(2);
        expect(calculateSpellSlots(id, 20)[10]?.max).toBe(1);
    });
    it('B388: L19 repertorio 10° = 2, slot 10° = 1; L18 senza 10° rango; Stregone/Oracolo/Evocatore invariati', () => {
        expect(getSpellsKnown(id, 19)[10]).toBe(2);
        expect(calculateSpellSlots(id, 19)[10]?.max).toBe(1);
        expect(getSpellsKnown(id, 18)[10]).toBeUndefined();
        expect(getSpellsKnown(getClassIdByName('Sorcerer') ?? '', 20)[10]).toBe(2);
        expect(getSpellsKnown(getClassIdByName('Oracle') ?? '', 20)[10]).toBe(2);
        expect(getSpellsKnown(getClassIdByName('Summoner') ?? '', 20)[10]).toBeUndefined();
    });
});
