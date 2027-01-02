import type { Character } from '../types';

/** Top-level fields a class writes and that leave with it (first class or Dual Class second class) */
export const CLASS_OWNED_FIELDS: Partial<Record<string, ReadonlyArray<keyof Character>>> = {
    Wizard: ['wizardSpellbook', 'wizardArcaneSchool', 'wizardRootedBranch', 'wizardElement', 'wizardArmedSpellshape', 'wizardSpellshapeReminder',
        'wizardUmtSpell', 'wizardSpellBlending', 'wizardBondConservation', 'wizardArcaneThesis', 'wizardStaffNexus', 'wizardSpellSubstitution',
        'wizardDailySpellshape'],
    Sorcerer: ['sorcererExemplar'],
    Oracle: ['oracleMysteryLore'],
    // The Psychic Dedication keeps its own conscious mind (psychicArchetype state), not these fields
    Psychic: ['psychicSubconsciousMind', 'psychicConsciousMind'],
};
