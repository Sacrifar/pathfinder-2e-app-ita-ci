import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from './rogueChoices';

const mistico = (): Character => recalculateCharacter(migrateCharacter(JSON.parse(
    readFileSync(join(process.cwd(), 'scripts/qa/fixtures/QFA-06-ladro-eldritch-trickster-L10.json'), 'utf8'))));

describe('rogueChoices (le opzioni a schermo stanno in RogueModal.scelte.dom.test.tsx)', () => {
    it('il Truffatore ignora il livello della Dedizione ma verifica gli attributi al 1°', () => {
        const c = mistico();
        const base = recalculateCharacter({
            ...c, eldritchTricksterArchetype: undefined,
            abilityBoosts: { ...c.abilityBoosts, background: ['str', 'dex'], free: ['str', 'dex', 'con', 'wis'] },
        });
        expect(base.abilityScores.int).toBeGreaterThanOrEqual(14);
        expect.soft(getEldritchArchetypeOptions(base).map(a => a.id)).not.toContain('wizard');
        expect(chooseEldritchArchetype(base, 'wizard') === base).toBe(true);
        expect(chooseEldritchArchetype(base, 'inventato') === base).toBe(true);
        expect(getEldritchArchetypeOptions(c).map(a => a.id)).toContain('wizard');
    });

    it('accetta anche le alternative Carisma dello Psichico e Forza del Magus', () => {
        const c = { ...mistico(), level: 1, feats: [] };
        const options = (int: number, cha: number, str: number) => getEldritchArchetypeOptions({
            ...c, abilityScores: { ...c.abilityScores, int, cha, str, dex: 10 },
        }).map(a => a.id);
        expect.soft(options(10, 14, 10)).toContain('psychic');
        expect.soft(options(14, 10, 14)).toContain('magus');
        expect(options(14, 10, 10)).not.toContain('magus');
    });

    it('ogni chiamata restituisce elenchi e opzioni indipendenti', () => {
        const c = mistico();
        const mente = { ...c, classSpecializationId: 'racket_mastermind' };
        expect.soft(getMastermindSkillOptions(mente)).not.toBe(getMastermindSkillOptions(mente));
        expect.soft(getEldritchArchetypeOptions(c)).not.toBe(getEldritchArchetypeOptions(c));
        expect(getEldritchArchetypeOptions(c)[0]).not.toBe(getEldritchArchetypeOptions(c)[0]);
    });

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
