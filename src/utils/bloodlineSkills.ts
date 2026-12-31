/**
 * Sorcerer bloodline skills (Player Core + Secrets of Magic / Book of the Dead): each bloodline trains two skills.
 * They apply to a Sorcerer and to a character with the Sorcerer Dedication (which grants the chosen bloodline's skills).
 * Draconic trains Intimidation and one more skill that depends on the dragon exemplar (the class's, or the Dedication's own).
 */

import type { Character, CharacterFeat } from '../types/character';
import { getSorcererTraditionForBloodline, normalizeBloodlineId, type SpellcastingTradition } from '../data/spellSlotProgression';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { lookupBySpecialization } from './specializationKeys';
import { featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';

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

/** The bloodline saved on a Sorcerer Dedication entry. */
export function getDedicationBloodlineKey(entry: Pick<CharacterFeat, 'choices' | 'choiceMap'>): string | undefined {
    for (const choice of [...(entry.choices || []), ...Object.values(entry.choiceMap || {})]) {
        const key = typeof choice === 'string' ? bloodlineKeyFromChoice(choice) : undefined;
        if (key) return key;
    }
    return undefined;
}

/** The dragon traditions an exemplar can have, in the order they are offered */
export const DRACONIC_EXEMPLARS = Object.keys(DRACONIC_EXEMPLAR_SKILL);

/** A Sorcerer in either class: the draconic exemplar then belongs to the class, asked in its own row */
export function isSorcererClass(character: Character): boolean {
    const sorcerer = getClassIdByName('Sorcerer');
    // As summonerDedication does: importing secondaryClassView here would close an import cycle through dedicationSpellcasting
    return character.classId === sorcerer || (!!character.variantRules?.dualClass && character.secondaryClassId === sorcerer);
}

const DRAGONBLOOD_LINEAGE_TRADITIONS: Record<string, SpellcastingTradition> = {
    'oqWclVuvEOh7R5og': 'arcane',   // arcane-dragonblood
    'axDwTLGN32Qfv0SD': 'divine',   // divine-dragonblood
    '4xP7rC0gmEb66bAY': 'occult',   // occult-dragonblood
    'XAsPe0mfxfQpgvCR': 'primal',   // primal-dragonblood
    'arcane-dragonblood': 'arcane',
    'divine-dragonblood': 'divine',
    'occult-dragonblood': 'occult',
    'primal-dragonblood': 'primal',
};

/** What a lineage feat is read from (a whole Character, or the part of it a caller has) */
type LineageBuild = Partial<Pick<Character, 'level' | 'variantRules'>>
    & { feats?: Array<{ featId: string; level?: number; slotType?: CharacterFeat['slotType']; grantedBy?: string }> };

/**
 * The tradition a Dragonblood lineage feat requires of the draconic exemplar («If you choose a draconic exemplar, you must choose
 * an arcane dragon», and so on for the others). A feat above the level or inactive binds nothing. No heritage check: the sheet
 * never voids the feat of a versatile heritage (`isAncestryFeatInvalid` looks at ancestry traits only).
 */
export function getDragonbloodLineageTradition(character: LineageBuild): SpellcastingTradition | undefined {
    for (const feat of getEffectiveFeats(character as Character)) {
        const tradition = DRAGONBLOOD_LINEAGE_TRADITIONS[feat.featId];
        if (tradition) return tradition;
    }
    return undefined;
}

/** A draconic exemplar a Dragonblood lineage forbids stays saved and counts as not chosen; an element or a genie is not bound */
function allowedExemplar(character: Character, saved: string | undefined): string | undefined {
    if (!saved || !DRACONIC_EXEMPLARS.includes(saved)) return saved;
    const lineage = getDragonbloodLineageTradition(character);
    return lineage && lineage !== saved ? undefined : saved;
}

/** The Sorcerer class's exemplar as it counts on the sheet. Every reader goes through here, not through `sorcererExemplar`. */
export function getClassExemplar(character: Character): string | undefined {
    return allowedExemplar(character, character.sorcererExemplar);
}

/** What the spell tradition of a draconic sorcerer follows: the exemplar, else the only one the lineage leaves */
export function getClassExemplarTradition(character: Character): string | undefined {
    return getClassExemplar(character) ?? getDragonbloodLineageTradition(character);
}

/**
 * The exemplar of a Sorcerer Dedication: its own choice on the feat entry (it leaves with the feat), or the class's
 * (`sorcererExemplar`) for a Sorcerer. Only a tradition counts: the class field also holds elements and genies.
 */
export function getDedicationExemplar(character: Character, entry: Pick<CharacterFeat, 'choiceMap'>): string | undefined {
    const saved = isSorcererClass(character) ? character.sorcererExemplar : entry.choiceMap?.draconicExemplar;
    return allowedExemplar(character, DRACONIC_EXEMPLARS.find(tradition => tradition === saved));
}

/** As `getClassExemplarTradition`, for the Dedication */
export function getDedicationExemplarTradition(character: Character, entry: Pick<CharacterFeat, 'choiceMap'>): string | undefined {
    return getDedicationExemplar(character, entry) ?? getDragonbloodLineageTradition(character);
}

/** A prerequisite names the bloodline, not a cached casting tradition or Crossblooded Evolution. */
export function qualifyingBloodlineTradition(character: Character): SpellcastingTradition | undefined {
    const own = character.classId === getClassIdByName('Sorcerer');
    const dedication = !own && getEffectiveFeats(character).find(f => featIdMatches(f.featId, 'sorcerer-dedication'));
    const line = normalizeBloodlineId(own ? character.classSpecializationId : dedication && getDedicationBloodlineKey(dedication));
    if (!line) return undefined;
    const exemplar = dedication ? getDedicationExemplarTradition(character, dedication) : getClassExemplarTradition(character);
    if (line === 'bloodline_draconic' && !DRACONIC_EXEMPLARS.includes(exemplar ?? '')) return undefined;
    return getSorcererTraditionForBloodline(line, exemplar);
}

/** Skills of the bloodline chosen with Sorcerer Dedication, in the bloodline's order (draconic adds the exemplar's). */
export function getDedicationBloodlineSkills(character: Character): string[] {
    const skills = new Set<string>();
    const dedication = getFeats().find(f => f.id === 'sorcerer-dedication');
    if (dedication) {
        for (const feat of getEffectiveFeats(character)) {
            if (feat.level > (character.level || 1)) continue;
            if (!featIdMatches(feat.featId, dedication.rawId || dedication.id) && feat.featId !== dedication.id) continue;
            const key = getDedicationBloodlineKey(feat);
            if (key) getBloodlineSkillIds(key, getDedicationExemplar(character, feat)).forEach(s => skills.add(s));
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
        if (key) getBloodlineSkillIds(key, getClassExemplar(character)).forEach(s => skills.add(s));
    }

    if (!classOnly) getDedicationBloodlineSkills(character).forEach(s => skills.add(s));
    return Array.from(skills);
}
