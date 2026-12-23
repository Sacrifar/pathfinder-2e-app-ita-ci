import { describe, it, expect } from 'vitest';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getAutoHeightenRank, getAutoHeightenedSpellData } from './spellHeightening';
import { getDivineFontSlotCount, getSlotsWithClassExtras, getClassExtraCantrips } from './classSpellExtras';
import { computeArchetypeSlots } from './dedicationSpellcasting';
import { getInnateSpellSource, getInnateSpellsFromSource, INNATE_SPELL_SOURCES } from '../data/innateSpellSources';

const rayOfFrost = {
    id: 'ray-of-frost', name: 'Ray of Frost', rank: 0, traits: ['cantrip', 'cold'],
    damage: '2d4 cold', area: null, description: '',
    heightening: { type: 'interval', interval: 1, damage: { '0': '1d4' } },
} as unknown as LoadedSpell;

describe('cantrip auto-heightening', () => {
    it('rank is ceil(level/2), minimum 1', () => {
        expect([1, 2, 3, 4, 5, 10, 19, 20].map(getAutoHeightenRank)).toEqual([1, 1, 2, 2, 3, 5, 10, 10]);
    });
    it('heightens Ray of Frost damage with level', () => {
        expect(getAutoHeightenedSpellData(rayOfFrost, 1).damage).toBe('2d4 cold');
        expect(getAutoHeightenedSpellData(rayOfFrost, 5).damage).toBe('4d4 cold');
        expect(getAutoHeightenedSpellData(rayOfFrost, 9).damage).toBe('6d4 cold');
    });
});

describe('divine font slots', () => {
    it('is 4 / 5 / 6 at levels 1 / 5 / 15', () => {
        expect(getDivineFontSlotCount(1)).toBe(4);
        expect(getDivineFontSlotCount(4)).toBe(4);
        expect(getDivineFontSlotCount(5)).toBe(5);
        expect(getDivineFontSlotCount(14)).toBe(5);
        expect(getDivineFontSlotCount(15)).toBe(6);
    });
    it('does not merge font slots into normal cleric slots (dedicated restricted slots)', () => {
        expect(getSlotsWithClassExtras('Cleric', { 1: 2 }, 1, false)).toEqual({ 1: 2 });
        expect(getSlotsWithClassExtras('Cleric', { 1: 3, 2: 3, 3: 2 }, 5, false)).toEqual({ 1: 3, 2: 3, 3: 2 });
    });
    it('wizard school adds one slot per rank, only with a school', () => {
        expect(getSlotsWithClassExtras('Wizard', { 1: 3, 2: 2 }, 3, true)).toEqual({ 1: 4, 2: 3 });
        expect(getSlotsWithClassExtras('Wizard', { 1: 3, 2: 2 }, 3, false)).toEqual({ 1: 3, 2: 2 });
    });
});

describe('caster dedication slots by level', () => {
    const basic = { basic: true, expert: false, master: false };
    it('basic: 1st at 4, 2nd at 6, 3rd at 8', () => {
        expect(computeArchetypeSlots(4, basic)).toEqual({ 1: 1 });
        expect(computeArchetypeSlots(6, basic)).toEqual({ 1: 1, 2: 1 });
        expect(computeArchetypeSlots(8, basic)).toEqual({ 1: 1, 2: 1, 3: 1 });
    });
    it('no feats, no slots', () => {
        expect(computeArchetypeSlots(20, { basic: false, expert: false, master: false })).toEqual({});
    });
    it('expert adds 4th/5th/6th at 12/14/16, master 7th/8th at 18/20', () => {
        const ex = { basic: true, expert: true, master: false };
        expect(computeArchetypeSlots(12, ex)).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1 });
        expect(computeArchetypeSlots(16, ex)[6]).toBe(1);
        const ma = { basic: true, expert: true, master: true };
        expect(computeArchetypeSlots(18, ma)[7]).toBe(1);
        expect(computeArchetypeSlots(20, ma)[8]).toBe(1);
    });
});

describe('innate spell registry', () => {
    it('heritage entries are keyed by Foundry _id, not slug', () => {
        expect(getInnateSpellSource('jEtVesbqYcWGbBYk')?.name).toBe('Seer Elf'); // seer-elf
        expect(getInnateSpellSource('seer-elf')).toBeUndefined();
        expect(getInnateSpellSource('D3hTAqgwSank8OyO')?.name).toBe('Fey-Touched Gnome');
        for (const [key, src] of Object.entries(INNATE_SPELL_SOURCES)) {
            if (src.type === 'heritage') expect(key).toBe(src.id);
            if (src.type === 'heritage') expect(key).toMatch(/^[A-Za-z0-9]{16}$/);
        }
    });
    it('grants Detect Magic for Seer Elf by _id', () => {
        expect(getInnateSpellsFromSource('jEtVesbqYcWGbBYk', 'heritage').map(s => s.spellId)).toEqual(['gpzpAAAJ1Lza2JVl']);
    });
    it('First World Magic is a single-cantrip feat source', () => {
        const src = getInnateSpellSource('yJ8Ez5dEscIk1xr5');
        expect(src?.spellSelections?.[0].filter.rank).toBe(0);
        const spells = getInnateSpellsFromSource('yJ8Ez5dEscIk1xr5', 'feat', { cantrip: 'someCantrip' });
        expect(spells[0]).toMatchObject({ spellId: 'someCantrip', tradition: 'primal' });
    });
});

describe('wizard curriculum extra cantrip', () => {
    it('adds one cantrip only for a wizard with a school', () => {
        expect(getClassExtraCantrips('Wizard', true)).toBe(1);
        expect(getClassExtraCantrips('Wizard', false)).toBe(0);
        expect(getClassExtraCantrips('Cleric', true)).toBe(0);
    });
});
