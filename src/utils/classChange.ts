/**
 * Class change: drop state that belongs to the previous class.
 * Shared by every class-selection path (plain change, skill-overlap modal, bonus skill already matching),
 * so no path can keep a stale specialization or class-specific data.
 */

import type { Character } from '../types';
import { getClassNameById } from '../data/classSpecializations';
import { specializationGrantTag } from './specializationGrantedFeats';
import { planGrantedFeatRemoval } from './grantOwnership';
import { getClasses } from '../data/pf2e-loader';
import { getClassKeyAbilityOptions, sanitizeClassBoost } from './classKeyAbility';
import { clearCastSpellshape } from './spellshapeBar';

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

/** Drops (on the given copy) the top-level fields of a class */
export function dropClassOwnedFields(c: Character, className: string | null | undefined): void {
    for (const key of (className && CLASS_OWNED_FIELDS[className]) || []) delete c[key];
}

export function clearPreviousClassState(character: Character, newClassId: string): Character {
    if (character.classId === newClassId) return character;
    const c = { ...character } as Character;

    // Entries the previous class specialization granted (tagged with its source tag). A copy the player took by hand
    // (no tag, e.g. Battle Medicine from a skill slot) is not the grant: it stays (builder-mode).
    if (typeof c.classSpecializationId === 'string' && c.feats) {
        const oldTag = specializationGrantTag(c.classSpecializationId);
        const leaving = c.feats.filter(f => f.grantedBy === oldTag);
        if (leaving.length) c.feats = planGrantedFeatRemoval(character, leaving).feats;
    }
    // The new class may not have the same specialization options
    c.classSpecializationId = undefined;

    dropClassOwnedFields(c, getClassNameById(character.classId));

    // The saved class key attribute boost must be one the new class offers (Wizard 'int' must not stay on a Champion)
    const newClass = getClasses().find(cl => cl.id === newClassId);
    if (newClass && c.abilityBoosts) {
        const options = getClassKeyAbilityOptions(newClassId, newClass.keyAbility, c);
        // Even a previous Int or Cha is not a subconscious mind.
        const saved = newClass.name === 'Psychic' ? '' : c.abilityBoosts.class;
        c.abilityBoosts = { ...c.abilityBoosts, class: sanitizeClassBoost(saved, options) };
    }
    // The generic spellshape bar's chip (any old class) goes with the Ostentatious Arrival reminder, which lives and dies with it
    return clearCastSpellshape(c);
}
