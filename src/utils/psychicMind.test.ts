import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { calculateClassDC, normalizeKeyAbilityOptions } from './classProficiency';

// Mirrors CharacterSheetPage.handleCharacterUpdate + the choice modal's patch
const sheetUpdate = (c: Character) => updateSpellSlotsForLevel(recalculateCharacter(c));
const displayedDC = (c: Character, keys: ReturnType<typeof normalizeKeyAbilityOptions>) => calculateClassDC(c, keys)!.value;

describe('psychic subconscious mind through the sheet path', () => {
    it('class DC and spell key move with the class boost (INT 12 / CHA 14 before the mind)', () => {
        const psychic = classes.find(c => c.name === 'Psychic')!;
        const keys = normalizeKeyAbilityOptions((psychic as { keyAbility?: unknown }).keyAbility);
        let c = { ...createEmptyCharacter(), classId: psychic.id, level: 1,
            abilityBoosts: { ancestry: ['cha'], background: [], class: 'cha', free: ['int', 'cha'], levelUp: {} } } as Character;
        c = sheetUpdate(initializeSpellcastingForClass(sheetUpdate(c)));
        expect(c.abilityScores.int).toBe(12);
        expect(c.abilityScores.cha).toBe(14);
        c = sheetUpdate({ ...c, psychicSubconsciousMind: 'gathered-lore' });
        expect(c.abilityScores).toMatchObject({ int: 14, cha: 14 });
        const intDC = displayedDC(c, keys);
        expect(c.spellcasting?.keyAbility).toBe('int');
        c = migrateCharacter(JSON.parse(JSON.stringify(sheetUpdate({ ...c, psychicSubconsciousMind: 'emotional-acceptance' }))));
        const chaDC = displayedDC(c, keys);
        expect(c.abilityScores).toMatchObject({ int: 12, cha: 16 });
        expect(c.spellcasting?.keyAbility).toBe('cha');
        expect(chaDC - intDC).toBe(1);
        // a stale stored key attribute must not win over the mind
        const stale = { ...sheetUpdate({ ...c, psychicSubconsciousMind: 'precise-discipline' }), classKeyAbility: 'cha' as const };
        expect(displayedDC(stale, keys)).toBe(intDC);
    });

    it('sheet load path (migrate + recalc + initializeSpellcastingForClass) fixes a stale spellcasting key', () => {
        const psychic = classes.find(c => c.name === 'Psychic')!;
        let c = { ...createEmptyCharacter(), classId: psychic.id, level: 1,
            abilityBoosts: { ancestry: ['cha'], background: [], class: 'cha', free: ['int'] } } as unknown as Character;
        c = sheetUpdate(initializeSpellcastingForClass(sheetUpdate(c)));
        const stored = JSON.parse(JSON.stringify({ ...c, psychicSubconsciousMind: 'emotional-acceptance',
            spellcasting: { ...c.spellcasting, keyAbility: 'int' } }));
        // same order as CharacterSheetPage's load effect
        const loaded = initializeSpellcastingForClass(recalculateCharacter(migrateCharacter(stored)));
        expect(loaded.spellcasting?.keyAbility).toBe('cha');
        // SpellsPanel: keyMod + (level + rank bonus); spell DC = 10 + that
        const sc = loaded.spellcasting!;
        const rank = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 }[sc.proficiency];
        const attack = Math.floor((loaded.abilityScores[sc.keyAbility] - 10) / 2) + (loaded.level + rank);
        expect(attack).toBe(5);
        expect(10 + attack).toBe(15);
        const intLoaded = initializeSpellcastingForClass(recalculateCharacter(migrateCharacter({ ...stored, psychicSubconsciousMind: 'gathered-lore' })));
        expect(intLoaded.spellcasting?.keyAbility).toBe('int');
    });
});
