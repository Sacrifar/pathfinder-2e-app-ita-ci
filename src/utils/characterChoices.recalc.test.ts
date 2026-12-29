import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { backgrounds, classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { calculateClassDC, normalizeKeyAbilityOptions } from './classProficiency';

const bg = (name: string) => backgrounds.find(b => b.name === name)!;
const cls = (name: string) => classes.find(c => c.name === name)!;

describe('choices applied by recalculation', () => {
    it('background skill ChoiceSet data is loaded and the chosen skill becomes trained', () => {
        const md = bg('Martial Disciple') as { id: string; skillChoices?: string[] };
        expect(md.skillChoices).toEqual(['acrobatics', 'athletics']);
        const base = { ...createEmptyCharacter(), classId: cls('Wizard').id, backgroundId: md.id, level: 1 } as Character;
        const ath = recalculateCharacter({ ...base, backgroundSkillChoice: 'athletics' });
        expect(ath.skills.find(s => s.name === 'Athletics')!.proficiency).toBe('trained');
        expect(ath.skills.find(s => s.name === 'Acrobatics')!.proficiency).toBe('untrained');
        // an invalid choice (not in the ChoiceSet) is ignored
        const bad = recalculateCharacter({ ...base, backgroundSkillChoice: 'stealth' });
        expect(bad.skills.find(s => s.name === 'Stealth')!.proficiency).toBe('untrained');
    });

    it('psychic subconscious mind decides the class DC key attribute', () => {
        const psychic = cls('Psychic');
        const keys = normalizeKeyAbilityOptions((psychic as { keyAbility?: unknown }).keyAbility);
        const ch = { ...createEmptyCharacter(), classId: psychic.id, level: 1, abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 12 } } as Character;
        expect(calculateClassDC({ ...ch, psychicSubconsciousMind: 'gathered-lore' }, keys)!.keyAbility).toBe('int');
        expect(calculateClassDC({ ...ch, psychicSubconsciousMind: 'wandering-reverie' }, keys)!.keyAbility).toBe('cha');
    });

    it('psychic class DC and spell key follow the mind even when the other score is higher (INT 12 / CHA 14)', () => {
        const psychic = cls('Psychic');
        const base = { ...createEmptyCharacter(), classId: psychic.id, level: 1, abilityScores: { str: 10, dex: 10, con: 10, int: 12, wis: 10, cha: 14 } } as Character;
        const intMind = recalculateCharacter({ ...base, psychicSubconsciousMind: 'gathered-lore' });
        const chaMind = recalculateCharacter({ ...base, psychicSubconsciousMind: 'emotional-acceptance' });
        const keys = normalizeKeyAbilityOptions((psychic as { keyAbility?: unknown }).keyAbility);
        expect(intMind.classKeyAbility).toBe('int');
        expect(chaMind.classKeyAbility).toBe('cha');
        const dcInt = calculateClassDC({ ...intMind, abilityScores: base.abilityScores }, keys)!.value;
        const dcCha = calculateClassDC({ ...chaMind, abilityScores: base.abilityScores }, keys)!.value;
        expect(dcCha - dcInt).toBe(1);
        if (intMind.spellcasting) expect(intMind.spellcasting.keyAbility).toBe('int');
        if (chaMind.spellcasting) expect(chaMind.spellcasting.keyAbility).toBe('cha');
    });
});
