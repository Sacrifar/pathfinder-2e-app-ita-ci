import { afterEach, describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { checkRankProgression, validateGameRules, getValidationSummary } from './gameRuleValidator';
import { classProgressions, classSpecializationOverrides, type ClassProgression } from './classProgressions';
import { getClassIdByName } from './classMetadata';

/** Gradi per livello: `[livello, grado]` a ogni aumento, dal grado del 1° */
const ranks = (start: number, ...steps: Array<[number, number]>) =>
    Array.from({ length: 20 }, (_, i) => steps.reduce((rank, [level, value]) => (i + 1 >= level ? value : rank), start));
const outside = (level: number, value: number) => ({ level, value, problem: 'rank outside 0-4' });
const lowers = (level: number, value: number) => ({ level, value, problem: 'rank lowers' });

describe('gameRuleValidator', () => {
    it('si importa senza side-effect e restituisce un risultato coerente', () => {
        const result = validateGameRules();
        const summary = getValidationSummary(result);
        expect(summary.total).toBe(result.errors.length + result.warnings.length + result.info.length);
        expect(summary.passed).toBe(result.errors.length === 0);
        if (process.env.GRV_DUMP) {
            writeFileSync(process.env.GRV_DUMP, JSON.stringify(result, null, 2));
        }
    });
});

// QA n265: a ogni caricamento in sviluppo uscivano avvisi «reaches expert at level 5 (usually level 7+)». La vecchia soglia del validatore (esperto al 7°,
// maestro e leggendario al 15°) non è una regola per le competenze date dai privilegi di classe, che arrivano anche molto prima.
describe('gradi di competenza delle progressioni di classe', () => {
    it('sui dati veri il validatore non segnala nulla', () => {
        const { errors, warnings } = validateGameRules();
        expect([...errors, ...warnings].filter(issue => issue.category === 'proficiency').map(issue => issue.message)).toEqual([]);
    });

    // Player Core 2: Barbaro (Brutalità 5°, armature medie 13°, Maestria nelle armi 13°, Maestria nelle armature 19°) e Campione (5°, 7°, 13°, 17°)
    const barbarianWeapons = ranks(1, [5, 2], [13, 3]);
    const barbarianArmor = ranks(1, [13, 2], [19, 3]);
    const championWeapons = ranks(1, [5, 2], [13, 3]);
    const championArmor = ranks(1, [7, 2], [13, 3], [17, 4]);
    it.each([
        ['Barbarian', 'weaponProficiencies', 'simple', barbarianWeapons],
        ['Barbarian', 'weaponProficiencies', 'martial', barbarianWeapons],
        ['Barbarian', 'weaponProficiencies', 'unarmed', barbarianWeapons],
        ['Barbarian', 'armorProficiencies', 'light', barbarianArmor],
        ['Barbarian', 'armorProficiencies', 'medium', barbarianArmor],
        ['Barbarian', 'armorProficiencies', 'unarmored', barbarianArmor],
        ['Champion', 'weaponProficiencies', 'simple', championWeapons],
        ['Champion', 'weaponProficiencies', 'martial', championWeapons],
        ['Champion', 'weaponProficiencies', 'unarmed', championWeapons],
        ['Champion', 'armorProficiencies', 'light', championArmor],
        ['Champion', 'armorProficiencies', 'medium', championArmor],
        ['Champion', 'armorProficiencies', 'heavy', championArmor],
        ['Champion', 'armorProficiencies', 'unarmored', championArmor],
    ])('%s, %s.%s: come sul manuale', (className, group, key, expected) => {
        const progression = classProgressions[getClassIdByName(className)!];
        expect((progression[group as 'weaponProficiencies' | 'armorProficiencies'] as Record<string, number[]>)[key]).toEqual(expected);
    });

    it.each([
        ['maestro e leggendario presto (Guerriero)', 0, ranks(2, [5, 3], [13, 4]), []],
        ['non addestrato, poi addestrato', 0, ranks(0, [3, 1]), []],
        ['un grado che scende', 1, ranks(2, [9, 1]), [lowers(9, 1)]],
        ['un grado oltre leggendario', 1, ranks(1, [20, 5]), [outside(20, 5)]],
        ['un grado negativo', 20, ranks(-1), Array.from({ length: 20 }, (_, i) => outside(i + 1, -1))],
        ['un grado non intero', 1, ranks(1, [20, 1.5]), [outside(20, 1.5)]],
        // il confronto è con l'ultimo grado valido: un valore fuori scala non inventa un calo e non ne nasconde uno
        ['dopo un grado fuori scala nessun falso calo', 1, ranks(1, [10, 5], [11, 2]), [outside(10, 5)]],
        ['un calo dopo un grado negativo', 2, ranks(2, [10, -1], [11, 1]), [outside(10, -1), lowers(11, 1)]],
        ['un calo dopo un grado che non è un numero', 2, ranks(2, [10, NaN], [11, 1]), [outside(10, NaN), lowers(11, 1)]],
    ])('%s: %i segnalazioni', (_name, count, array, expected) => {
        expect(expected).toHaveLength(count);
        expect(checkRankProgression(array)).toEqual(expected);
    });
});

// Con dati finti, dalla porta usata in sviluppo (validateGameRules): ogni serie di gradi della progressione deve arrivare tra gli ERRORI
describe('validateGameRules controlla ogni serie di gradi', () => {
    const CLASS = 'custom:qa265-finta';
    const SPEC = 'spec-finta';
    /** Sale a 2 al 5° e scende a 1 al livello dato: un solo errore, riconoscibile dal livello */
    const drop = (level: number) => ranks(1, [5, 2], [level, 1]) as ClassProgression['classDC'] & number[];
    const good = ranks(1) as ClassProgression['classDC'] & number[];

    afterEach(() => {
        delete classProgressions[CLASS];
        delete classSpecializationOverrides[CLASS];
    });

    it('armature, armi, gruppi d\'armi, tiri salvezza, Percezione, CD di classe, incantesimi e specializzazioni', () => {
        classProgressions[CLASS] = {
            armorProficiencies: { light: drop(6), medium: good, heavy: good, unarmored: good },
            weaponProficiencies: { simple: drop(7), martial: good, unarmed: good },
            weaponGroupProficiencies: [{ group: 'bomb', nonAdvanced: drop(8), advanced: drop(9) }],
            savingThrows: { fortitude: drop(10), reflex: good, will: good },
            perception: drop(11),
            classDC: drop(12),
            spellcasting: drop(13),
        };
        classSpecializationOverrides[CLASS] = { [SPEC]: { classDC: drop(14) } };

        const found = validateGameRules().errors.filter(issue => issue.message.startsWith(CLASS)).map(issue => issue.message);
        expect(found).toEqual([
            `${CLASS}: armor:light rank lowers at level 6 (1)`,
            `${CLASS}: weapon:simple rank lowers at level 7 (1)`,
            `${CLASS}: group:bomb:nonAdvanced rank lowers at level 8 (1)`,
            `${CLASS}: group:bomb:advanced rank lowers at level 9 (1)`,
            `${CLASS}: save:fortitude rank lowers at level 10 (1)`,
            `${CLASS}: perception rank lowers at level 11 (1)`,
            `${CLASS}: classDC rank lowers at level 12 (1)`,
            `${CLASS}: spellcasting rank lowers at level 13 (1)`,
            `${CLASS} (${SPEC}): classDC rank lowers at level 14 (1)`,
        ]);
    });

    // Una serie facoltativa scritta ma vuota (`advanced: undefined`, ammessa dal tipo) non è un errore e non deve fermare il controllo delle altre
    it('una serie presente ma undefined si salta, nelle competenze, nei gruppi d\'armi e negli override', () => {
        classProgressions[CLASS] = {
            armorProficiencies: { light: good, medium: good, heavy: good, unarmored: good },
            weaponProficiencies: { simple: good, martial: good, unarmed: good, advanced: undefined },
            weaponGroupProficiencies: [{ group: 'bomb', nonAdvanced: good, advanced: undefined as unknown as typeof good }],
        };
        classSpecializationOverrides[CLASS] = {
            [SPEC]: { weaponProficiencies: { simple: drop(6), martial: good, unarmed: good, advanced: undefined } },
        };

        const found = validateGameRules().errors.filter(issue => issue.message.startsWith(CLASS)).map(issue => issue.message);
        expect(found).toEqual([`${CLASS} (${SPEC}): weapon:simple rank lowers at level 6 (1)`]);
    });
});
