import { describe, it, expect } from 'vitest';
import { getSlotsWithClassExtras } from './classSpellExtras';
import { getFamiliarBonusAbilities, getStaffPreparationCapacity, hasSpellSubstitution, WIZARD_ARCANE_THESES } from './wizardArcaneThesis';
import type { Character } from '../types/character';

const ch = (thesis: string, level: number) => ({ wizardArcaneThesis: thesis, level } as unknown as Character);

describe('wizard school slots', () => {
    it('non aggiunge lo slot di curriculum al 10o rango', () => {
        expect(getSlotsWithClassExtras('Wizard', { 9: 2, 10: 1 }, 19, true)).toEqual({ 9: 3, 10: 1 });
    });
});

describe('wizard arcane thesis (testo Foundry)', () => {
    it('Improved Familiar Attunement: +1 base, +1 ai livelli 6/12/18', () => {
        expect(getFamiliarBonusAbilities(ch('improved-familiar-attunement', 1))).toBe(1);
        expect(getFamiliarBonusAbilities(ch('improved-familiar-attunement', 6))).toBe(2);
        expect(getFamiliarBonusAbilities(ch('improved-familiar-attunement', 12))).toBe(3);
        expect(getFamiliarBonusAbilities(ch('improved-familiar-attunement', 18))).toBe(4);
        expect(getFamiliarBonusAbilities(ch('staff-nexus', 18))).toBe(0);
    });
    it('Staff Nexus: 1 incantesimo, 2 dal 8, 3 dal 16', () => {
        expect(getStaffPreparationCapacity(ch('staff-nexus', 7))).toBe(1);
        expect(getStaffPreparationCapacity(ch('staff-nexus', 8))).toBe(2);
        expect(getStaffPreparationCapacity(ch('staff-nexus', 16))).toBe(3);
    });
    it('Spell Substitution senza limite giornaliero', () => {
        expect(hasSpellSubstitution(ch('spell-substitution', 1))).toBe(true);
        expect(hasSpellSubstitution(ch('staff-nexus', 1))).toBe(false);
    });
    it('ha esattamente le 5 tesi', () => {
        expect(Object.keys(WIZARD_ARCANE_THESES)).toHaveLength(5);
    });
});
