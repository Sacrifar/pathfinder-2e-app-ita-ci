import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from './rogueChoices';

const mistico = (): Character => recalculateCharacter(migrateCharacter(JSON.parse(
    readFileSync(join(process.cwd(), 'scripts/qa/fixtures/QFA-06-ladro-eldritch-trickster-L10.json'), 'utf8'))));

describe('rogueChoices (le opzioni a schermo stanno in RogueModal.scelte.dom.test.tsx)', () => {
    it('con un altro racket la Mente non è offerta, che è diverso da un elenco vuoto', () => {
        expect(getMastermindSkillOptions(mistico())).toBeNull();
        expect(getEldritchArchetypeOptions(mistico()).length).toBeGreaterThan(0);
    });

    it('le trasformazioni non modificano il personaggio di partenza', () => {
        const character = mistico();
        const prima = JSON.stringify(character);
        chooseEldritchArchetype(character, 'bard');
        chooseMastermindSkill(character, 'arcana');
        expect(JSON.stringify(character)).toBe(prima);
    });
});
