/**
 * Sorcerer bloodline skills (Player Core + Secrets of Magic / Book of the Dead): each bloodline trains two skills.
 * They apply to a Sorcerer and to a character with the Sorcerer Dedication (which grants the chosen bloodline's skills).
 * Draconic trains Intimidation and one more skill that depends on the dragon exemplar (added from the class exemplar).
 */

import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { lookupBySpecialization } from './specializationKeys';
import { featIdMatches } from './featIdMatch';
import { getActiveFeats } from './featSlotUsage';

export const BLOODLINE_SKILLS: Record<string, string[]> = {
    aberrant: ['intimidation', 'occultism'],
    aesir: ['intimidation', 'religion'],
    angelic: ['diplomacy', 'religion'],
    demonic: ['intimidation', 'religion'],
    diabolic: ['deception', 'religion'],
    draconic: ['intimidation'],
    elemental: ['intimidation', 'nature'],
    fey: ['deception', 'nature'],
    genie: ['arcana', 'deception'],
    hag: ['deception', 'occultism'],
    harrow: ['occultism', 'performance'],
    imperial: ['arcana', 'society'],
    nymph: ['diplomacy', 'nature'],
    phoenix: ['diplomacy', 'nature'],
    psychopomp: ['intimidation', 'religion'],
    shadow: ['occultism', 'stealth'],
    undead: ['intimidation', 'religion'],
    wyrmblessed: ['intimidation', 'religion'],
};

/** Skill granted by the Draconic exemplar (Draconic trains Intimidation plus this one). */
const DRACONIC_EXEMPLAR_SKILL: Record<string, string> = {
    arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature',
};

/** Trained skill ids; Draconic adds the exemplar's skill once chosen. */
export function getBloodlineSkillIds(bloodline: string, exemplar?: string): string[] {
    const base = [...(BLOODLINE_SKILLS[bloodline] ?? [])];
    if (bloodline === 'draconic' && exemplar && DRACONIC_EXEMPLAR_SKILL[exemplar]) base.push(DRACONIC_EXEMPLAR_SKILL[exemplar]);
    return base;
}

function bloodlineKeyFromChoice(choice: string): string | undefined {
    const c = choice.toLowerCase().replace('celestial', 'angelic'); // legacy pre-Remaster value stored by older saves
    return Object.keys(BLOODLINE_SKILLS).find(k => c.includes(k));
}

/** Skills of the bloodline chosen with Sorcerer Dedication, in the bloodline's order. */
export function getDedicationBloodlineSkills(character: Character): string[] {
    const skills = new Set<string>();
    const dedication = getFeats().find(f => f.id === 'sorcerer-dedication');
    if (dedication) {
        for (const feat of getActiveFeats(character)) {
            if (feat.level > (character.level || 1)) continue;
            if (!featIdMatches(feat.featId, dedication.rawId || dedication.id) && feat.featId !== dedication.id) continue;
            const choices = [...(feat.choices || []), ...Object.values(feat.choiceMap || {})];
            for (const choice of choices) {
                const key = typeof choice === 'string' ? bloodlineKeyFromChoice(choice) : undefined;
                if (key) { BLOODLINE_SKILLS[key].forEach(s => skills.add(s)); break; }
            }
        }
    }
    return Array.from(skills);
}

/**
 * Skills trained by the character's sorcerer bloodline (class) or by the bloodline chosen with Sorcerer Dedication.
 * `classOnly`: the Dedication's are trained by its skill grant (featSkillGrants), which offers its own replacement when one of
 * them is already trained — neither the recalculation nor the level-1 overlap slots may count them a second time.
 */
export function getBloodlineTrainedSkills(character: Character, { classOnly = false }: { classOnly?: boolean } = {}): string[] {
    const skills = new Set<string>();

    if (character.classId && character.classId === getClassIdByName('Sorcerer')) {
        const key = Object.keys(BLOODLINE_SKILLS).find(k => BLOODLINE_SKILLS[k] === lookupBySpecialization(character, BLOODLINE_SKILLS));
        if (key) getBloodlineSkillIds(key, character.sorcererExemplar).forEach(s => skills.add(s));
    }

    if (!classOnly) getDedicationBloodlineSkills(character).forEach(s => skills.add(s));
    return Array.from(skills);
}
