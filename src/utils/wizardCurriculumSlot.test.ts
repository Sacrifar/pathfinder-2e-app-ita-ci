import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getAllArcaneSchools, getAllCurriculumSpells } from './wizardArcaneSchool';
import { prepareSpellInSlot } from './preparedSlots';
import { applyClassSpecializationSelection } from './characterSelections';
import { mustPrepareCurriculumSpell, canPrepareInSlot, getRanksMissingCurriculumSpell, hasCurriculumSlot } from './wizardCurriculumSlot';

const base = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Wizard')!.id, level: 5,
});
const withSchool = (name: RegExp) => {
    const school = getAllArcaneSchools().find(s => name.test(s.name))!;
    return recalculateCharacter({ ...applyClassSpecializationSelection(base(), school.id), wizardArcaneSchool: undefined });
};

describe('Slot di curriculum del Mago', () => {
    it('l ultimo slot libero di un rango accetta solo incantesimi di curriculum', () => {
        const c = withSchool(/Mentalism/);
        expect(hasCurriculumSlot(c, 1)).toBe(true);
        const max = c.spellcasting!.spellSlots[1].max;
        const curriculum = getAllCurriculumSpells(c);
        expect(curriculum.length).toBeGreaterThan(0);
        const outside = 'magic-missile';
        expect(curriculum.includes(outside)).toBe(false);
        let ch = c;
        for (let i = 0; i < max - 1; i++) ch = prepareSpellInSlot(ch, 1, i, outside, 1);
        expect(mustPrepareCurriculumSpell(ch, 1, max - 1)).toBe(true);
        expect(canPrepareInSlot(ch, 1, max - 1, outside)).toBe(false);
        // uno slot di curriculum gia presente: nessun vincolo
        const spell = curriculum[0];
        expect(canPrepareInSlot(ch, 1, max - 1, spell)).toBe(true);
        const filled = prepareSpellInSlot(ch, 1, max - 1, spell, 1);
        expect(getRanksMissingCurriculumSpell(filled)).not.toContain(1);
        // tutti gli slot senza curriculum (cambio scuola): avviso
        expect(getRanksMissingCurriculumSpell(prepareSpellInSlot(ch, 1, max - 1, outside, 1))).toContain(1);
    });

    it('con la Teoria Magica Unificata o senza scuola non c e nessun vincolo', () => {
        expect(hasCurriculumSlot(withSchool(/Unified/), 1)).toBe(false);
        expect(hasCurriculumSlot(base(), 1)).toBe(false);
        expect(mustPrepareCurriculumSpell(base(), 1, 0)).toBe(false);
    });
});
