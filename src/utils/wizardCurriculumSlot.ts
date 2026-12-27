/**
 * Slot di curriculum del Mago: la scuola arcana concede, per ogni rango da 1 a 9, uno slot in piu' che puo' contenere
 * solo incantesimi del curriculum (di qualunque rango <= a quello dello slot, innalzati). Non si fissa quale slot sia:
 * per ogni rango almeno uno degli slot preparati deve essere di curriculum, quindi l'ultimo slot libero accetta
 * solo incantesimi di curriculum. Niente curriculum con la Teoria Magica Unificata.
 */
import type { Character } from '../types/character';
import { isWizardClass } from './wizardBond';
import { getCharacterArcaneSchoolId, getAllCurriculumSpells } from './wizardArcaneSchool';
import { schoolGrantsCurriculum } from './classSpellExtras';
import { getVisiblePreparedSlots } from './preparedSlots';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function hasCurriculumSlot(character: Character, rank: number): boolean {
    return isWizardClass(character) && rank >= 1 && rank <= 9 && !!getCharacterArcaneSchoolId(character) && schoolGrantsCurriculum(character);
}

export function isCurriculumSpell(character: Character, spellId: string): boolean {
    const id = norm(spellId);
    return getAllCurriculumSpells(character).some(c => norm(c) === id);
}

/** True when slot `index` of `rank` is the one that must hold a curriculum spell (all the others are already filled without one). */
export function mustPrepareCurriculumSpell(character: Character, rank: number, index: number): boolean {
    if (!hasCurriculumSlot(character, rank)) return false;
    const others = getVisiblePreparedSlots(character, rank).filter((_, i) => i !== index);
    if (others.some(s => !s.spellId)) return false;
    return !others.some(s => s.spellId && isCurriculumSpell(character, s.spellId));
}

/** Whether `spellId` may be prepared in the slot (the second spell of a Split Slot / Combination is not restricted). */
export function canPrepareInSlot(character: Character, rank: number, index: number, spellId: string): boolean {
    return !mustPrepareCurriculumSpell(character, rank, index) || isCurriculumSpell(character, spellId);
}

/** Ranks whose slots hold no curriculum spell although they are all filled (warning after a school change). */
export function getRanksMissingCurriculumSpell(character: Character): number[] {
    const out: number[] = [];
    for (let rank = 1; rank <= 9; rank++) {
        if (!hasCurriculumSlot(character, rank)) continue;
        const slots = getVisiblePreparedSlots(character, rank);
        if (slots.length && slots.every(s => s.spellId) && !slots.some(s => isCurriculumSpell(character, s.spellId!))) out.push(rank);
    }
    return out;
}
