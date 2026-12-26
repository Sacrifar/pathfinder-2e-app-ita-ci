import { describe, it, expect } from 'vitest';
import {
    listWeaponGroups, setMonkPathChoice, monkPathOptions, getPsychicKeyAbility, availableLanguages, setChosenLanguage,
    computeAbpSkillPotency, abpSkillSlotOptions, setAbpSkillChoice, resolveBackgroundSkillChoice, effectiveLegendGroup,
} from './characterChoices';

describe('weapon groups', () => {
    it('lists distinct real groups, sorted', () => {
        expect(listWeaponGroups([{ group: 'Sword' }, { group: 'axe' }, { group: 'sword' }, { group: 'other' }, { group: '' }, { group: null }]))
            .toEqual(['axe', 'sword']);
    });
    it('legend group defaults to the mastery group', () => {
        expect(effectiveLegendGroup({ fighterWeaponGroup: 'sword' })).toBe('sword');
        expect(effectiveLegendGroup({ fighterWeaponGroup: 'sword', fighterWeaponLegendGroup: 'axe' })).toBe('axe');
    });
});

describe('monk path to perfection', () => {
    it('fills defaults and sets a level', () => {
        expect(setMonkPathChoice(undefined, 7, 'reflex')).toEqual(['reflex', 'fortitude', 'reflex']);
    });
    it('third choice must be one of the first two', () => {
        expect(setMonkPathChoice(['will', 'fortitude', 'will'], 15, 'fortitude')).toEqual(['will', 'fortitude', 'fortitude']);
        expect(monkPathOptions(['will', 'fortitude', 'will'], 15).sort()).toEqual(['fortitude', 'will']);
    });
    it('changing an earlier choice re-points an invalid third choice instead of leaving it dangling', () => {
        expect(setMonkPathChoice(['will', 'fortitude', 'fortitude'], 7, 'reflex')).toEqual(['reflex', 'fortitude', 'fortitude']);
        expect(setMonkPathChoice(['will', 'fortitude', 'will'], 11, 'reflex')).toEqual(['will', 'reflex', 'will']);
        expect(setMonkPathChoice(['will', 'fortitude', 'fortitude'], 11, 'reflex')[2]).toBe('will');
    });
    it('second path excludes the first save', () => {
        expect(monkPathOptions(['will', 'fortitude', 'will'], 11)).toEqual(['fortitude', 'reflex']);
    });
});

describe('psychic subconscious mind', () => {
    it('maps the mind to its key attribute (slug or Foundry id)', () => {
        expect(getPsychicKeyAbility({ psychicSubconsciousMind: 'gathered-lore' })).toBe('int');
        expect(getPsychicKeyAbility({ psychicSubconsciousMind: 'EMErBnhrgUHEKAsZ' })).toBe('cha');
        expect(getPsychicKeyAbility({})).toBeUndefined();
    });
});

describe('languages', () => {
    it('excludes known languages but keeps the slot own value', () => {
        expect(availableLanguages(['Common', 'elven'])).not.toContain('Elven');
        expect(availableLanguages(['Common', 'Elven'], 'Elven')).toContain('Elven');
        expect(availableLanguages([])).toContain('Aklo');
    });
    it('sets slots without duplicates or blanks', () => {
        expect(setChosenLanguage(['Draconic'], 1, 'Elven')).toEqual(['Draconic', 'Elven']);
        expect(setChosenLanguage(['Draconic', 'Elven'], 0, '')).toEqual(['Elven']);
        expect(setChosenLanguage(['Draconic'], 1, 'draconic')).toEqual(['Draconic']);
    });
});

describe('automatic bonus progression skill potency', () => {
    const ch = {
        3: ['stealth'], 6: ['athletics'], 9: ['athletics'], 13: ['arcana'], 15: ['crafting'],
        17: ['athletics', 'medicine'], 20: ['stealth', 'crafting', 'nature'],
    };
    it('follows the GM Core table', () => {
        expect(computeAbpSkillPotency(2, ch)).toEqual({});
        expect(computeAbpSkillPotency(3, ch)).toEqual({ stealth: 1 });
        expect(computeAbpSkillPotency(6, ch)).toEqual({ stealth: 1, athletics: 1 });
        expect(computeAbpSkillPotency(9, ch)).toEqual({ stealth: 1, athletics: 2 });
        // 13: second skill rises to +2, third at +1
        expect(computeAbpSkillPotency(13, ch)).toEqual({ stealth: 2, athletics: 2, arcana: 1 });
        // 15: three at +2, one at +1
        expect(computeAbpSkillPotency(15, ch)).toEqual({ stealth: 2, athletics: 2, arcana: 2, crafting: 1 });
        // 17: one +3, two +2, two +1
        const l17 = computeAbpSkillPotency(17, ch);
        expect(Object.values(l17).sort()).toEqual([1, 1, 2, 2, 3]);
        // 20: two +3, two +2, two +1
        const l20 = computeAbpSkillPotency(20, ch);
        expect(Object.values(l20).sort()).toEqual([1, 1, 2, 2, 3, 3]);
    });
    it('ignores picks above the current level and invalid picks, and never mutates stored choices', () => {
        expect(computeAbpSkillPotency(5, ch)).toEqual({ stealth: 1 });
        expect(computeAbpSkillPotency(9, { 3: ['stealth'], 6: ['athletics'], 9: ['arcana'] })).toEqual({ stealth: 1, athletics: 1 });
    });
    it('riconosce le Sapienze specifiche salvate anche nel calcolo della sola progressione', () => {
        const choices = { 3: ['Warfare Lore'], 6: ['Scribing Lore'], 9: ['warfare lore'] };
        expect(computeAbpSkillPotency(9, choices)).toEqual({ 'warfare lore': 2, 'scribing lore': 1 });
        expect(abpSkillSlotOptions(9, 0, choices)).toEqual(['warfare lore', 'scribing lore']);
        expect(abpSkillSlotOptions(3, 0, choices, ['lore', 'unknown', 'warfare lore'])).toEqual(['warfare lore']);
    });
    it('non promuove valori che non sono abilità selezionabili nella casella iniziale', () => {
        for (const id of ['lore', 'unknown']) {
            const choices = { 3: [id], 6: ['athletics'], 9: [id] };
            expect(computeAbpSkillPotency(9, choices)).toEqual({ athletics: 1 });
            expect(abpSkillSlotOptions(9, 0, choices, ['athletics'])).toEqual(['athletics']);
        }
    });
    it('offers only valid skills for each slot', () => {
        const all = ['stealth', 'athletics', 'arcana'];
        expect(abpSkillSlotOptions(6, 0, { 3: ['stealth'] }, all)).toEqual(['athletics', 'arcana']);
        expect(abpSkillSlotOptions(9, 0, { 3: ['stealth'], 6: ['athletics'] }, all).sort()).toEqual(['athletics', 'stealth']);
        expect(abpSkillSlotOptions(17, 0, { 3: ['stealth'], 6: ['athletics'], 9: ['stealth'], 13: ['arcana'], 15: ['crafting'] }, [...all, 'crafting']).sort()).toEqual(['arcana', 'athletics', 'stealth']);
    });
    it('setAbpSkillChoice keeps other levels', () => {
        const next = setAbpSkillChoice({ 3: ['stealth'] }, 20, 2, 'nature');
        expect(next[3]).toEqual(['stealth']);
        expect(next[20]).toEqual(['', '', 'nature']);
    });
});

describe('background skill choice', () => {
    it('accepts only listed skills', () => {
        expect(resolveBackgroundSkillChoice(['acrobatics', 'athletics'], 'Athletics')).toBe('athletics');
        expect(resolveBackgroundSkillChoice(['acrobatics', 'athletics'], 'stealth')).toBeUndefined();
        expect(resolveBackgroundSkillChoice([], 'stealth')).toBeUndefined();
    });
});
