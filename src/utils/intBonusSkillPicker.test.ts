import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import {
    applyIntBonusSkills,
    countPreviousIntBonusPicks,
    getIntBonusUnavailableSkills,
    normalizeIntBonusPick,
} from './intBonusSkills';

// Int 16 -> boosts at 5 and 7 give a full modifier gain each (16->18 gives +1, then 18->19 none), so use two separated levels
function withInt(levelUp: Record<number, Array<'int'>>, level: number, baseInt = 12): Character {
    const empty = createEmptyCharacter();
    return { ...empty, level, abilityBaseScores: { int: baseInt }, abilityBoosts: { ...empty.abilityBoosts, levelUp } } as Character;
}

describe('normalizeIntBonusPick', () => {
    it('rejects the generic Lore label, Perception and blanks', () => {
        expect(normalizeIntBonusPick('Lore')).toBe('');
        expect(normalizeIntBonusPick(' lore ')).toBe('');
        expect(normalizeIntBonusPick('Perception')).toBe('');
        expect(normalizeIntBonusPick('  ')).toBe('');
    });
    it('keeps the canonical name of a base skill and normalises named Lores', () => {
        expect(normalizeIntBonusPick('arcana')).toBe('Arcana');
        expect(normalizeIntBonusPick('terrain')).toBe('Terrain Lore');
        expect(normalizeIntBonusPick('terrain lore')).toBe('Terrain Lore');
    });
});

describe('countPreviousIntBonusPicks', () => {
    it('sums only the picks at lower levels, keyed by level (not by array index)', () => {
        const picks = { 5: ['Arcana'], 7: ['Crafting', 'Occultism'], 9: ['Society'] };
        expect(countPreviousIntBonusPicks(picks, 7)).toBe(1);
        expect(countPreviousIntBonusPicks(picks, 9)).toBe(3);
        expect(countPreviousIntBonusPicks(picks, 5)).toBe(0);
        expect(countPreviousIntBonusPicks({ 7: ['Crafting'] }, 7)).toBe(0);
        expect(countPreviousIntBonusPicks(undefined, 7)).toBe(0);
    });
});

describe('getIntBonusUnavailableSkills', () => {
    it('excludes already trained skills, the generic Lore and picks of other levels, but not this level\'s own picks', () => {
        // (il 7° ha un aumento solo con gli aumenti graduali: senza, la sua scelta è dormiente e non dà il grado, ma la sua abilità
        // resta riservata nelle altre caselle di Intelligenza, R14 della #824)
        const empty = createEmptyCharacter();
        const base = recalculateCharacter({ ...withInt({ 5: ['int'], 7: ['int'] }, 7), intBonusSkills: { 5: ['Arcana'], 7: ['Crafting'] },
            variantRules: { ...empty.variantRules!, gradualAbilityBoosts: true } });
        const unavailable = getIntBonusUnavailableSkills(base, 7);
        expect(unavailable.has('lore')).toBe(true);
        expect(unavailable.has('perception')).toBe(true);
        expect(unavailable.has('arcana')).toBe(true); // picked at another level
        expect(unavailable.has('crafting')).toBe(false); // this level's own pick stays selectable
        expect(getIntBonusUnavailableSkills(base, 5).has('crafting')).toBe(true);
    });
    it('excludes skills trained by manual training and skill increases', () => {
        const base = recalculateCharacter({ ...withInt({ 5: ['int'] }, 5), manualSkillTraining: ['Deception'], skillIncreases: { 3: 'Stealth' } });
        const unavailable = getIntBonusUnavailableSkills(base, 5);
        expect(unavailable.has('deception')).toBe(true);
        expect(unavailable.has('stealth')).toBe(true);
        expect(unavailable.has('medicine')).toBe(false);
    });
});

describe('INT picks that name a Lore', () => {
    it('creates and trains the named Lore, and removing the pick removes it', () => {
        const ch = recalculateCharacter(withInt({ 5: ['int'] }, 5));
        const withLore = applyIntBonusSkills(ch, { 5: ['terrain'] });
        expect(withLore.intBonusSkills[5]).toEqual(['Terrain Lore']);
        const lore = withLore.skills.find(s => s.name === 'Terrain Lore');
        expect(lore?.proficiency).toBe('trained');
        expect(lore?.ability).toBe('int');
        const removed = applyIntBonusSkills(withLore, {});
        expect(removed.skills.find(s => s.name === 'Terrain Lore')).toBeUndefined();
    });
    it('does not create a skill for the generic "Lore" and drops the pick', () => {
        const ch = recalculateCharacter(withInt({ 5: ['int'] }, 5));
        const res = applyIntBonusSkills(ch, { 5: ['Lore'] });
        expect(res.skills.find(s => s.name.toLowerCase() === 'lore')).toBeUndefined();
        expect(res.intBonusSkills[5]).toBeUndefined();
    });
    it('keeps the Lore stored but inactive above the current level, restored on level up', () => {
        const ch = applyIntBonusSkills(recalculateCharacter(withInt({ 5: ['int'] }, 5)), { 5: ['Terrain Lore'] });
        const down = recalculateCharacter({ ...ch, level: 3 });
        expect(down.intBonusSkills[5]).toEqual(['Terrain Lore']);
        expect(down.skills.find(s => s.name === 'Terrain Lore')).toBeUndefined();
        const up = recalculateCharacter({ ...down, level: 5 });
        expect(up.skills.find(s => s.name === 'Terrain Lore')?.proficiency).toBe('trained');
    });
    it('treats an already owned Lore as unavailable', () => {
        const ch = applyIntBonusSkills(recalculateCharacter(withInt({ 5: ['int'], 7: ['int'] }, 7)), { 5: ['Terrain Lore'] });
        expect(getIntBonusUnavailableSkills(ch, 7).has('terrain lore')).toBe(true);
    });
});
