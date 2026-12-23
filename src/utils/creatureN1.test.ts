import { describe, expect, it } from 'vitest';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { monsterSkillsTextIt } from './monsterTextIt';
import { abilityNameIt } from './summonLocalization';
import { traitNameIt } from './traitLabel';

/* Creature N1 (nomi degli animali evocabili, approvati dall'utente il 2026-12-02 in blocco): tabella, Colpi, tratti, marcatore e riga composta. */
describe('N1: nomi di creatura, Colpi e tratti', () => {
    it('creature: già nei testi e nuove, anche con numerazione e qualificatori', () => {
        expect(creatureNameIt('Sky Fisher')).toBe('Pescatore del Cielo');
        expect(creatureNameIt('Empress Lava Worm')).toBe('Verme di Lava Imperatrice');
        expect(creatureNameIt('Pirate Gorilla')).toBe('Gorilla Pirata');
        expect(creatureNameIt('Keff The Lion (1-2)')).toBe('Keff il Leone (1-2)');
        expect(creatureNameIt('Whippoorwill Piranha Swarm')).toBe('Sciame di Piranha di Whippoorwill');
        expect(creatureNameIt('Fading Fox')).toBe('Volpe Evanescente');
    });

    it('Colpi della tabella', () => {
        expect(strikeTableNameIt('Radula')).toBe('Radula');
        expect(strikeTableNameIt('Electrical Burst')).toBe('Scarica Elettrica');
        expect(strikeTableNameIt('Stinging Tentacle')).toBe('Tentacolo Urticante');
    });

    it('tratti: Dinosauro, Servitore, Truppa, Astrale; boggard e xulgath restano in originale', () => {
        expect(traitNameIt('dinosaur')).toBe('Dinosauro');
        expect(traitNameIt('minion')).toBe('Servitore');
        expect(traitNameIt('troop')).toBe('Truppa');
        expect(traitNameIt('astral')).toBe('Astrale');
        expect(traitNameIt('boggard')).toBeUndefined();
        expect(isLeftOriginal('traits', 'boggard')).toBe(true);
        expect(isLeftOriginal('traits', 'xulgath')).toBe(true);
    });

    it('«in originale»: nomi senza resa diversa e Colpi in codice', () => {
        expect(isLeftOriginal('names', 'Two Tusk')).toBe(true);
        expect(isLeftOriginal('names', 'Rt5rrmn')).toBe(true);
        expect(isLeftOriginal('names', 'Velociraptor')).toBe(true);
        expect(isLeftOriginal('strikes', 'b9000')).toBe(true);
        expect(creatureNameIt('Two Tusk')).toBe('Two Tusk');
        expect(isLeftOriginal('names', 'Fading Fox')).toBe(false);
    });
});

describe('N1: veleni delle creature nuove', () => {
    // I «names» dei lotti non li ripetono più: la regola «<creatura> Venom» con i nomi nuovi dà la stessa resa di prima
    it('la resa dei quattro veleni è quella di prima', () => {
        expect(abilityNameIt('Benthic Worm Venom')).toBe('Veleno di Verme Bentonico');
        expect(abilityNameIt('Emperor Cobra Venom')).toBe('Veleno di Cobra Imperiale');
        expect(abilityNameIt('Sky Fisher Venom')).toBe('Veleno di Pescatore del Cielo');
        expect(abilityNameIt('Spiny Eurypterid Venom')).toBe('Veleno di Euripteride Spinoso');
    });
});

describe('N1: nota «to Climb or Swim» delle abilità', () => {
    it('diventa «a Scalare o Nuotare»; le altre note restano', () => {
        expect(monsterSkillsTextIt('Acrobatics +9, Athletics +11 (+13 to Climb or Swim), Stealth +9')).toBe('Acrobazia +9, Atletica +11 (+13 a Scalare o Nuotare), Furtività +9');
        expect(monsterSkillsTextIt('Athletics +11 (+13 to Swim)')).toBe('Atletica +11 (+13 a Nuotare)');
        // Creature N4 (tabella B1 approvata dall'utente 2026-12-03): le note dei luoghi ora si traducono; una nota ignota resta
        expect(monsterSkillsTextIt('Stealth +9 (+11 in forests)')).toBe('Furtività +9 (+11 nelle foreste)');
        expect(monsterSkillsTextIt('Stealth +9 (+11 zzz unknown)')).toBe('Furtività +9 (+11 zzz unknown)');
    });
});
