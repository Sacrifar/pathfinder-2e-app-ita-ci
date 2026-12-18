import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWizardArcaneSchools } from './wizardArcaneSchool';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';

const wizardId = getClassIdByName('Wizard') ?? '';
const maxes = (c: Character) =>
    Object.fromEntries(Object.entries(c.spellcasting?.spellSlots ?? {}).filter(([r]) => Number(r) >= 1).map(([r, s]) => [r, s.max]));
/** Same pipeline as CharacterSheetPage.handleCharacterUpdate */
const sheetUpdate = (c: Character) => updateSpellSlotsForLevel(recalculateCharacter(c));

function wizard(level: number, school?: string): Character {
    const c = {
        classId: wizardId, level, feats: [], wizardArcaneSchool: school,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
    } as unknown as Character;
    return sheetUpdate(recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c))));
}

describe('wizard school extra slot on level change', () => {
    const schools = Object.keys(getWizardArcaneSchools());
    it('has schools to test', () => expect(schools.length).toBeGreaterThan(0));

    for (const school of schools) {
        // Unified Magical Theory: "No Curriculum" (testo Foundry) -> nessuno slot extra
        const noCurriculum = getWizardArcaneSchools()[school]?.name === 'School of Unified Magical Theory';
        it(`${school}: level 4 -> 5 gives ${noCurriculum ? 'base slots (3/3/2)' : 'base + 1 per rank (4/4/3)'}`, () => {
            const l4 = wizard(4, school);
            expect(maxes(l4)).toEqual(noCurriculum ? { '1': 3, '2': 3 } : { '1': 4, '2': 4 });
            const l5 = sheetUpdate({ ...l4, level: 5 });
            expect(maxes(l5)).toEqual(noCurriculum ? { '1': 3, '2': 3, '3': 2 } : { '1': 4, '2': 4, '3': 3 });
        });
    }

    it('wizard without a school keeps base slots (3/3/2)', () => {
        const l5 = sheetUpdate({ ...wizard(4), level: 5 });
        expect(maxes(l5)).toEqual({ '1': 3, '2': 3, '3': 2 });
    });
});
